# Production release

How to put FasalFit live on the `production` environment, check it, undo a bad release, and keep the two environments in step. Every step here is manual. Run the commands in Git Bash from the repository root.

The one-time AWS setup (bucket, roles, app stack, budget) is in [AWS setup](aws-setup.md). Do that first.

| Environment | Address | Use |
|---|---|---|
| `preview` | `https://preview-2qeb--fasalfit.amplify.app` | Staging: every change goes here first |
| `production` | `https://fasalfit.amplify.app` (confirm after the first deploy) | The public site and the address to share |

Release order, every time: **main, then preview, then checks, then production.** Never deploy to production a commit that has not run on preview.

## 1. Before you deploy

Tick every line before a production deploy.

| # | Check | How |
|---|---|---|
| 1 | The release is merged to `main` and your copy is clean | `git checkout main && git pull && git status` shows nothing to commit |
| 2 | Tests and build pass | `npm ci && npm test && npm run build` |
| 3 | The same commit is on preview | Deploy it there (step C of [AWS setup, step 8](aws-setup.md#8-change-and-redeploy)) |
| 4 | Preview pages work | Section 3 below, with the preview address |
| 5 | Preview looks right on a phone | Open the home, one district and the officer page on a phone, in English and Hindi |
| 6 | The data month is the one you want | The footer of any page says "Imports up to YYYY-MM". If the monthly refresh pull request is open, merge it first and start again from line 1 |
| 7 | The model can be called | `aws bedrock get-foundation-model-availability --model-id amazon.nova-lite-v1:0 --region ap-south-1` shows `AVAILABLE` and `AUTHORIZED` |
| 8 | Production settings are right | `aws amplifygen3 var list --all -e production --region ap-south-1` shows `BRIEFS_ENABLED=true`, `BRIEFS_DAILY_CAP=50`, the bucket and the model |
| 9 | The cost alert exists | `aws cloudformation describe-stacks --stack-name fasalfit-budget --region ap-south-1 --query 'Stacks[0].StackStatus'` |

## 2. Deploy to production

```bash
export AWS_AMPLIFY_TELEMETRY=0
aws amplifygen3 deploy -e production --region ap-south-1
```

The command uploads your working copy, builds it on Amplify and prints two lines to keep:

- `Visit:` the production address.
- `Monitor:` the deployment in the AWS console.

A new address can take up to a minute to reach every edge location, so an error in the first minute is not a failed deployment.

**First deploy only.** If `Visit:` is not `https://fasalfit.amplify.app` (Amplify adds a suffix when the name is taken), the link previews, canonical links and sitemap point to the wrong address. Fix it:

1. In `infra/app.yaml`, add `- { Key: SITE_URL, Value: "<the Visit address>", Type: PLAINTEXT }` to `ProductionEnvironment.EnvironmentVariables`.
2. Update the app stack (step B of [AWS setup, step 8](aws-setup.md#8-change-and-redeploy)).
3. Deploy to production again.

## 3. Check after the deploy

```bash
U=https://fasalfit.amplify.app    # the Visit address
for p in /en/ /hi/ /en/officer/ /en/crop/soybean/ /hi/district/466/ /en/sources/ \
         /robots.txt /sitemap.xml /assets/og.png /assets/favicon.svg /en/brief/390/groundnut/ /en/nope/; do
  printf "%-28s " $p; curl -s -o /dev/null -w "%{http_code}\n" "$U$p"
done    # 200 for all, 404 for /en/nope/
curl -s $U/robots.txt | tail -1                   # Sitemap: <the Visit address>/sitemap.xml
curl -s $U/en/ | grep -o 'og:url" content="[^"]*'  # starts with the Visit address
```

Then in a browser:

1. Open `/en/nope/`: the FasalFit page in English and Hindi, not a plain error.
2. Open one brief page and choose **Make the brief** once. It counts against the daily limit of 50.
3. Send the home page link to yourself on WhatsApp: the preview shows the FasalFit card.

Read the logs if anything fails:

```bash
aws amplifygen3 deployment list -e production --region ap-south-1          # (ACTIVE) marks the live one
aws amplifygen3 logs get --log-type build -d <deployment-id> -e production --region ap-south-1
aws amplifygen3 logs get -e production --since 1h --region ap-south-1      # brief page (server) logs
```

Production samples 5% of access logs by default, so the access log does not show every request.

## 4. Undo a bad release

Serve the previous production deployment again. Nothing is rebuilt and the address does not change:

```bash
aws amplifygen3 rollback --env production --region ap-south-1
aws amplifygen3 deployment list -e production --region ap-south-1    # check which one is (ACTIVE)
```

To pick a specific earlier deployment instead:

```bash
aws amplifygen3 deployment promote --id <deployment-id> --env production --region ap-south-1
```

A rollback lasts until the next production deploy. Fix the problem on a branch, merge it, check it on preview, then deploy to production again.

To stop new briefs at once without a rollback, set `BRIEFS_ENABLED` to `"false"` for production in `infra/app.yaml`, update the app stack and deploy again. Saved briefs and every other page keep working.

## 5. Monthly release

The data refresh workflow runs on the 20th of each month at 09:00 IST and opens a pull request with the new import month.

1. Review the pull request: the new month, the totals, and any row that changed a lot.
2. Merge it.
3. Run section 1, deploy to preview and check it.
4. Deploy to production (section 2) and check it (section 3).

Duty changes follow [Import duty update flow](duty-update-flow.md), then the same steps 2 to 4.

## 6. After the first launch

Point everything to the production address:

| Where | What to change |
|---|---|
| `README.md` | Add the production address under the title |
| GitHub repository | `"/c/Program Files/GitHub CLI/gh.exe" repo edit --homepage <address>` |
| Hackathon article | The "Live app" line |
| Demo video | Record it on production |
| Builder Center project | The app URL field |

Keep preview as the staging environment. It stays public, with a limit of 10 briefs a day.

## 7. Own domain (optional)

To serve production on a domain you own, for example `www.example.in`:

```bash
aws amplifygen3 domain add <your domain> -e production --region ap-south-1
```

The environment needs a deployment first. Amplify issues and renews the HTTPS certificate. The command prints the DNS records to add at your domain registrar, or adds them itself when the domain is in Route 53. After the domain works, set `SITE_URL` to it as in section 2 and deploy again.

## Cost

Hosting and builds fall under the Amplify plan; the Basic plan's allowances are on the [Amplify pricing page](https://aws.amazon.com/amplify/pricing/). Briefs cost under $0.001 each, at most 50 a day per environment. See [Architecture, Cost](ARCHITECTURE.md#cost). The budget alert emails you at 80% of $10 actual spend.
