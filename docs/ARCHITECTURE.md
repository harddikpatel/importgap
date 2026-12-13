# Architecture

FasalFit is an Astro site on AWS Amplify Gen 3 in Asia Pacific (Mumbai), `ap-south-1`. All pages but one are static. The one server route writes the FPO brief with Amazon Bedrock and keeps it in Amazon S3.

## Data flow

```mermaid
%%{init: {'flowchart': {'htmlLabels': false}}}%%
flowchart LR
  subgraph Refresh["Monthly data refresh (GitHub Actions)"]
    SRC["TradeStat imports,<br/>NASA POWER, SoilGrids,<br/>CACP costs, MSP and duty tables"]
    PY["Python pipeline<br/>(pipeline/*.py)"]
  end
  subgraph Browser["Browser (Astro pages, /en and /hi)"]
    UI["District map,<br/>crop and district pages,<br/>duty slider"]
  end
  subgraph Server["Server route (Amplify Gen 3)"]
    BR["GET / POST<br/>/[lang]/brief/[lgd]/[crop]"]
  end
  SRC --> PY
  PY -- "data/*.json,<br/>pull request" --> CDN["Amplify CDN<br/>static pages"]
  CDN --> UI
  UI -- "on click only" --> BR
  BR -- "saved brief,<br/>daily cap" --> S3[("S3<br/>briefs bucket")]
  BR -- "new brief only,<br/>at most 2 calls" --> BED["Amazon Bedrock<br/>Nova Lite (apac)"]
  CFN["CloudFormation<br/>infra/app.yaml"] -. "app, roles,<br/>integrations" .-> Server
```

1. **Refresh.** On the 20th of each month a GitHub Actions workflow runs the pipeline: imports from TradeStat (DGCI&S), landed price after duty, and profit per acre. If `data/` changed, it opens a pull request and starts the tests.
2. **Build.** `npm run build` turns `data/*.json` into 275 static pages in English and Hindi. The Amplify adapter packages them with the one server route.
3. **Browse.** Visitors get static pages from the Amplify CDN. The duty slider recalculates in the browser.
4. **Brief.** A GET on the brief page shows a saved brief or a button. Only the button's POST can call the model.

## How a brief is made

1. The route checks the district, crop and language against the data. Anything else is a 404.
2. If S3 has a brief for this district, crop, language and import data month, it is shown. No model call.
3. Otherwise, on POST only: check the off switch, take one slot from today's limit, then call the model.
4. `facts()` builds the words and a list of named numbers from `data/`. The model writes the text with `{name}` where a number goes. `fill()` puts in the values and rejects the text if it holds any other number. A rejected brief is written once more, then given up.
5. The brief is saved in S3, so the next visitor gets it without a model call.

## Decisions

| Decision | Why |
|---|---|
| Static pages from committed JSON | Every number on the site can be traced to a commit and a source row in `config/`. No database to run or pay for |
| The model writes words, the code writes numbers | A bank-ready brief must not contain a figure the site cannot back up |
| Nova Lite through the `apac` inference profile | Lowest price of the models tried, and it writes usable English and Hindi; any Bedrock model works by changing one setting |
| S3 for saved briefs and the daily counter | Two small prefixes, conditional writes for the counter, no table to manage |
| CloudFormation for the Amplify app | The app, both environments, their roles and integrations are reviewed in a pull request and created the same way every time; code is deployed separately with `aws amplifygen3 deploy` |
| Own roles instead of the default role | The default role has `PowerUserAccess` and the build runs with the whole role; ours give the build nothing and the runtime three S3 prefixes and one model |

## Security

- **Identity.** Each environment has its own role. The trust policy allows only `amplifygen3.amazonaws.com`, only for this account and this app's environment (`aws:SourceAccount`, `aws:SourceArn`).
- **Permissions.** S3 `GetObject` and `PutObject` on `briefs/*` and `limits/*`, `PutObject` only on `reports/*`, `ListBucket` on the bucket (so a missing brief is a 404, not a 403), `InvokeModel` on one inference profile and its model, and log writes. Both environments run in `SCOPED` mode, so Amplify narrows the runtime again to what the integrations need.
- **Data.** The bucket blocks public access, encrypts at rest (SSE-S3) and refuses requests without HTTPS. Briefs hold only public data: no names, phone numbers or sign-in.
- **Abuse.** The model runs only on POST, within a daily limit, behind an off switch. Brief pages are `noindex`. Amplify's managed firewall (AWS WAF managed rules) is on by default.
- **Secrets.** None in the repo. AWS access comes from the environment role. The budget email is passed at deploy time.

## Cost

| Item | Monthly cost |
|---|---|
| Amplify Gen 3 hosting, Basic plan | $0 within the free allowance |
| Bedrock Nova Lite, at the full daily limit of 50 briefs | up to about $1.20 |
| S3 storage and requests | under $0.05 |
| CloudFormation, IAM, integrations | $0 |
| AWS Budgets alert (no actions) | $0 |

## Tests and checks

| Check | Where |
|---|---|
| Number check: fills names, rejects rounded, converted or unknown numbers | `tests/fill.test.ts` |
| Break-even duty maths | `tests/duty.test.ts` |
| Site build, pipeline compile, CloudFormation lint, branch name | `.github/workflows/tests.yml` |
