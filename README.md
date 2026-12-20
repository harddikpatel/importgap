# FasalFit

Grow what India imports.

In the 12 months to September 2026, India spent ₹1,64,365 crore importing 10 crops that farmers in Gujarat, Maharashtra and Madhya Pradesh can grow: edible oils, pulses, cashew and dates. FasalFit shows, district by district, which of these crops can grow there and whether growing them pays at today's prices and import duty. A Farmer Producer Organisation (FPO) can turn that into a one-page brief for its bank, in English or Hindi.

Coverage: 10 crops, 125 districts in 3 states, English and Hindi.

## Key features

- **District map.** Pick a district on the map of Gujarat, Maharashtra and Madhya Pradesh and see which of the 10 crops fit its climate and soil (Good fit, Possible, Not suited).
- **Crop pages.** For each crop: imports in the last 12 months (tonnes, value, change against the year before), the main source countries, the import price after duty, and that price against the minimum support price (MSP).
- **Profit per acre by state.** Profit at MSP and at the import price, from official cost of cultivation and yield figures.
- **Duty slider.** Move the import duty from 0% to 60% and see how the import price and the profit per acre change, and the duty from which growing pays in each state.
- **District pages.** Rain, temperature, topsoil pH and texture, and the fit of every crop.
- **FPO opportunity brief.** A printable one-page brief for one district and crop, written by Amazon Bedrock. Every number in it comes from the site's data, never from the model.
- **Report a wrong number.** A short form linked from every page. Reports are kept without names or contact details and checked against the source.
- **Good fit, little grown here.** District pages show the area sown with each crop (DES) and list crops that are a good fit but grown on under 1,000 hectares a year. The method page checks the fit rating against where each crop is grown.
- **Where each figure comes from.** The page for district officials and its CSV mark each figure as official or calculated by FasalFit. A method page gives the fit rules and the crop ranges they use.
- **English and Hindi** on every page, and a sources page that names each data source.

## Architecture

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

All pages except the brief are built at build time from the JSON files in `data/`, so browsing costs no AWS call. The brief route runs on the server only when a visitor asks for a brief. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Engineering and security highlights

| Area | What is in place | Where |
|---|---|---|
| Static by default | Every page except the brief is prerendered; the brief page is `noindex` and the model runs only on a form POST, so link crawlers never start it | `src/pages/[lang]/brief/[lgd]/[crop].astro` |
| Numbers you can trust | The model writes `{name}` where a number belongs and the code fills in the value; a brief with any other number is rejected and written once more, then given up | `src/lib/brief.ts`, `src/lib/fill.ts`, `tests/fill.test.ts` |
| Cost cap | A daily limit of new briefs (10 on preview, 50 on production), counted in S3 with conditional writes so two requests cannot take the same slot; a saved brief is shown again and never calls the model | `src/lib/briefStore.ts` |
| Off switch | `BRIEFS_ENABLED=false` stops new briefs at once; no bucket configured also means no new briefs | `src/lib/brief.ts`, `src/lib/briefStore.ts` |
| Least privilege | One IAM role per environment, trusted only by Amplify for this account and app; the build gets no AWS access, and the runtime gets S3 on two prefixes and one Bedrock model, narrowed again by Amplify's scoped session policy | `infra/app.yaml` |
| No keys in code | The app uses the environment role's credentials; S3 and Bedrock settings come from Amplify integrations; the bucket refuses plain HTTP and blocks public access | `infra/app.yaml`, [docs/aws-setup.md](docs/aws-setup.md) |
| Cost alert | AWS Budgets alert at 80% of $10 actual and 100% forecast | `infra/budget.yaml` |
| Quality gates | Every pull request runs the tests, the site build, a compile of the pipeline, a CloudFormation lint and a branch name check | `.github/workflows/tests.yml` |

## How to use

The site runs on AWS Amplify Gen 3 in Asia Pacific (Mumbai). Preview: https://preview-2qeb--fasalfit.amplify.app/en/ (Hindi: /hi/).

To run it on your computer (Node.js 24 or later):

```bash
npm install
npm run dev      # http://localhost:4321/en/ (Hindi: /hi/)
npm test
npm run build
```

The FPO brief needs a Bedrock model and an S3 bucket in your own AWS account: see [Local setup](docs/local-setup.md#fpo-brief-on-your-computer). Without them the brief page says it is switched off and the rest of the site works.

## Repository map

```text
src/
  pages/      Astro pages: home, crop, district, sources, brief (server route)
  components/ District map, duty slider, fit chip
  lib/        Data access, translations, brief writer, number check, S3 store
pipeline/     Python scripts that download the sources and write data/
config/       Rules with a source per row: HS codes, duty, MSP, costs, crop needs
data/         Generated JSON and CSV the site is built from
infra/        CloudFormation: Amplify app, roles, integrations, budget
tests/        Node tests for the number check and the duty maths
docs/         Architecture, setup, configuration, deploy and duty update flow
.github/      Tests on every pull request, monthly data refresh
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md): data flow, decisions, security and cost
- [Local setup](docs/local-setup.md): install, run the site, rebuild the data, run the brief
- [Configuration](docs/configuration.md): `.env` settings, model choice, files in `config/`
- [AWS setup and deploy](docs/aws-setup.md): bucket, Bedrock, CloudFormation stacks, deploy, costs
- [Import duty update flow](docs/duty-update-flow.md): where duty rates come from and how they are kept current
- [Production release](docs/production.md): checklist, deploy, checks, rollback and monthly release
- [Why FasalFit, and what comes next](docs/about.md): the problem it solves, future features and AWS services
