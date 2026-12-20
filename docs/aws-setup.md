# AWS setup

FasalFit uses AWS for hosting and for the FPO brief. Everything runs in Asia Pacific (Mumbai), `ap-south-1`.

| Part | Service | Status |
|---|---|---|
| Brief storage and daily limit | Amazon S3 | In use |
| Brief text | Amazon Bedrock | In use |
| Hosting | AWS Amplify Gen 3 | `infra/app.yaml` |
| Cost alert | AWS Budgets | `infra/budget.yaml` |

Every step below creates or changes something in your AWS account. Run each one only when you mean to. Run all commands in Git Bash from the repository root (the folder that has `infra/` and `amplify.jsonc`).

## 0. Before you start

| Need | Check |
|---|---|
| AWS CLI 2.43 or later (has `aws amplifygen3`) | `aws --version` |
| Signed in to your account | `aws login`, then `aws sts get-caller-identity` |
| Node.js 24 or later | `node --version` |
| The repository, on the branch you want to deploy | `git status` |

Set the values the later steps use:

```bash
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
BUCKET=importgap-briefs-$ACCOUNT
ROLE=arn:aws:iam::$ACCOUNT:role/fasalfit-cfn-deploy
```

First-time order: steps 1 to 7 once, in order. For later changes, see step 8.

## 1. S3 bucket

The bucket holds saved briefs (`briefs/`), the daily counters (`limits/`) and reports of wrong numbers (`reports/`). It must not be public.

```bash
aws s3api create-bucket --bucket $BUCKET --region ap-south-1 \
  --create-bucket-configuration LocationConstraint=ap-south-1
```

New buckets block public access and encrypt objects (SSE-S3) by default. Add a policy that refuses requests without HTTPS:

```bash
cat > policy.json <<JSON
{"Version":"2012-10-17","Statement":[{"Sid":"DenyInsecureTransport","Effect":"Deny","Principal":"*",
 "Action":"s3:*","Resource":["arn:aws:s3:::$BUCKET","arn:aws:s3:::$BUCKET/*"],
 "Condition":{"Bool":{"aws:SecureTransport":"false"}}}]}
JSON
aws s3api put-bucket-policy --bucket $BUCKET --policy file://policy.json --region ap-south-1
```

Check:

```bash
aws s3api get-public-access-block --bucket $BUCKET --region ap-south-1
aws s3api get-bucket-encryption --bucket $BUCKET --region ap-south-1
```

## 2. Bedrock model access

All serverless models are available by default. Check a model before you use it:

```bash
aws bedrock get-foundation-model-availability --model-id amazon.nova-lite-v1:0 --region ap-south-1
```

`agreementAvailability.status` must be `AVAILABLE` and `authorizationStatus` `AUTHORIZED`.

Anthropic (Claude) models need a one-time use-case form per account:

1. In the AWS console, open Amazon Bedrock in Asia Pacific (Mumbai).
2. Open **Model catalog**, filter by provider **Anthropic** and open the model.
3. Choose **Open in playground** or **Submit use case details**, fill in the form and submit.
4. Send one test message in the playground, then run the check above with `anthropic.claude-haiku-5-5`.

Source: [Amazon Bedrock model catalog](https://docs.aws.amazon.com/help-panel/bedrock/latest/console/hp-model-catalog.html).

## 3. Amplify service role (once per account)

Amplify Gen 3 uses the role `AmplifyGen3ServiceRole` to check the S3 bucket and the Bedrock model before it connects them to the app, and to deliver logs. `aws amplifygen3 create` makes it; this project creates the app with CloudFormation, so make it once yourself from the AWS role template. The template sets the path `/service-role/`, a trust policy for `amplifygen3.amazonaws.com` in your account, and the AWS managed policy `AmplifyGen3ServiceRolePolicy`.

```bash
aws iam acquire-role \
  --template-arn arn:aws:iam::aws:role-template/amplifygen3.amazonaws.com/AmplifyGen3ServiceRole:1 \
  --replacement-values '{"SourceAccountId":{"Values":["'$ACCOUNT'"]}}'
aws iam get-role --role-name AmplifyGen3ServiceRole --query Role.Arn   # .../role/service-role/AmplifyGen3ServiceRole
```

Don't make it with `aws iam create-role`: a role with that name at another path blocks the template, and the app stack fails with `Unable to assume the role 'AmplifyGen3ServiceRole'`.

## 4. CloudFormation deploy role (once per account)

The stacks run with their own role, `fasalfit-cfn-deploy`, not with your sign-in. Only CloudFormation in your account can use it. It can manage only `fasalfit-*` IAM roles and policies, pass those roles and `AmplifyGen3ServiceRole` to Amplify, use the Amplify role template, manage Amplify Gen 3 in `ap-south-1` and the `fasalfit-monthly` budget. The files are in `infra/deploy-role/` with `ACCOUNT_ID` in place of your account ID. The first lines below fill it in from your sign-in and write the result to `.deploy-role/`, which is not committed.

```bash
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
mkdir -p .deploy-role
for f in trust policy; do sed "s/ACCOUNT_ID/$ACCOUNT_ID/g" infra/deploy-role/$f.json > .deploy-role/$f.json; done
aws iam create-role --role-name fasalfit-cfn-deploy --tags Key=app,Value=fasalfit \
  --assume-role-policy-document file://.deploy-role/trust.json
aws iam put-role-policy --role-name fasalfit-cfn-deploy --policy-name fasalfit-cfn-deploy \
  --policy-document file://.deploy-role/policy.json
sleep 15   # a new role takes a few seconds to work
```

Without it, stacks created with `aws login` credentials fail with `The security token included in the request is invalid`.

## 5. Amplify app, roles and integrations (CloudFormation)

`infra/app.yaml` creates the Amplify Gen 3 app `fasalfit` with its `preview` and `production` environments, one IAM role per environment, and the S3 and Bedrock integrations. The integrations set `BUCKET_NAME`, `BUCKET_REGION`, `BEDROCK_MODEL_ID` and `BEDROCK_REGION` in both environments.

```bash
aws cloudformation deploy --region ap-south-1 --stack-name fasalfit-app --template-file infra/app.yaml \
  --capabilities CAPABILITY_NAMED_IAM --role-arn "$ROLE" \
  --parameter-overrides BriefsBucketName=$BUCKET --tags app=fasalfit
```

To see the plan first, add `--no-execute-changeset`, then run `aws cloudformation execute-change-set --region ap-south-1 --change-set-name <ARN it prints>`.

Change app settings in `infra/app.yaml` and deploy the stack again. A change made with `aws amplifygen3 env edit` or in the console is undone by the next stack update.

## 6. Deploy the site

```bash
export AWS_AMPLIFY_TELEMETRY=0
npm ci && npm run build                        # check the build locally first
aws amplifygen3 deploy --region ap-south-1     # preview
```

`deploy` reads `amplify.jsonc`, uploads the working tree without ignored files (`.env` is ignored), builds on Amplify and prints the Visit URL. It uploads uncommitted changes too, so commit first. The preview URL is public, so anyone with the link can make briefs up to the preview limit of 10 a day.

Production, when the preview is checked: follow [Production release](production.md), which has the checklist, the checks after the deploy and the rollback.

```bash
aws amplifygen3 deploy -e production --region ap-south-1
```

## 7. Cost alert

`infra/budget.yaml` creates a $10 monthly cost budget with email alerts at 80% of actual spend and 100% of forecast spend. Budgets without actions are free.

```bash
aws cloudformation deploy --region ap-south-1 --stack-name fasalfit-budget --template-file infra/budget.yaml \
  --role-arn "$ROLE" --parameter-overrides AlertEmail=<your email>
```

## 8. Change and redeploy

After the first setup, find the kind of change and run only its steps. Set `ACCOUNT`, `BUCKET` and `ROLE` from step 0 first.

| Change | Files | Steps |
|---|---|---|
| Pages, text, data, pipeline output | `src/`, `data/`, `config/`, `public/` | A, then C |
| Build settings | `amplify.jsonc`, `astro.config.mjs`, `package.json` | A, then C |
| App variable, such as `BRIEFS_DAILY_CAP` or `BRIEFS_ENABLED` | `infra/app.yaml` | B, then C (a deployment keeps the values it was built with) |
| Another AWS service or integration for the app | `infra/app.yaml`, and `infra/deploy-role/policy.json` if the stack needs new IAM actions | D, then B, then C |
| Budget amount or email | `infra/budget.yaml` | Step 7 again |

**A. Check locally.** On a branch, then merge the pull request and switch back to `main`:

```bash
git checkout main && git pull
npm ci && npm test && npm run build
git status    # must be clean: deploy uploads uncommitted files too
```

**B. Update the app stack.** Shows the change set first, then applies it:

```bash
aws cloudformation deploy --region ap-south-1 --stack-name fasalfit-app --template-file infra/app.yaml \
  --capabilities CAPABILITY_NAMED_IAM --role-arn "$ROLE" \
  --parameter-overrides BriefsBucketName=$BUCKET --tags app=fasalfit --no-execute-changeset
aws cloudformation execute-change-set --region ap-south-1 --change-set-name <ARN it prints>
aws cloudformation wait stack-update-complete --region ap-south-1 --stack-name fasalfit-app
aws amplifygen3 var list --all -e preview --region ap-south-1    # check the values
```

**C. Deploy to preview and check it.**

```bash
export AWS_AMPLIFY_TELEMETRY=0
aws amplifygen3 deploy --region ap-south-1
U=https://preview-2qeb--fasalfit.amplify.app
for p in /en/ /hi/ /en/crop/soybean/ /en/district/390/ /en/brief/390/groundnut/ /en/nope/; do
  printf "%-26s " $p; curl -s -o /dev/null -w "%{http_code}\n" "$U$p"
done    # 200 for all, 404 for /en/nope/
```

Then open one brief page in a browser and choose **Make the brief** once. Production follows only after the preview is checked (step 6).

**D. Give the deploy role new permissions.** Add the actions to `infra/deploy-role/policy.json`, fill in the account ID as in step 4, check the file, then apply it:

```bash
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
mkdir -p .deploy-role
sed "s/ACCOUNT_ID/$ACCOUNT_ID/g" infra/deploy-role/policy.json > .deploy-role/policy.json
aws accessanalyzer validate-policy --region ap-south-1 --policy-type IDENTITY_POLICY \
  --policy-document file://.deploy-role/policy.json    # no findings
aws iam put-role-policy --role-name fasalfit-cfn-deploy --policy-name fasalfit-cfn-deploy \
  --policy-document file://.deploy-role/policy.json
sleep 15
```

If a stack still fails with `AccessDenied`, look up the denied action in CloudTrail (`us-east-1` for IAM calls, `ap-south-1` for the rest) and add it.

**When a deploy fails or the site breaks:**

```bash
aws amplifygen3 deployment list -e preview --region ap-south-1               # (ACTIVE) marks the live one
aws amplifygen3 logs get --log-type build -d <deployment-id> --region ap-south-1
aws amplifygen3 logs get --since 1h --region ap-south-1                      # server (brief page) logs
aws amplifygen3 rollback --env preview --region ap-south-1                   # serve the previous deployment, no rebuild
```

A rollback lasts until the next deploy, so fix the code and deploy again.

Keep `trailingSlash: "ignore"` in `astro.config.mjs`. Amplify passes the brief page its path without the trailing slash, and `"always"` makes that page redirect to itself forever.

## When a step fails

| Message | Cause | Fix |
|---|---|---|
| `Invalid template path infra/app.yaml` | Wrong folder or a branch without `infra/` | `cd` to the repository root; `git status` shows the branch |
| `The security token included in the request is invalid` | Stack ran with `aws login` credentials | Add `--role-arn "$ROLE"` (step 4) |
| `Unable to assume the role 'AmplifyGen3ServiceRole'` | Service role missing or made by hand at path `/`, or the deploy role lacks a permission. CloudTrail in `us-east-1` shows `AcquireRole` `AccessDenied` with the missing action | Delete a hand-made role, run step 3, then the `put-role-policy` line of step 4 with the current `policy.json` |
| Stack status `ROLLBACK_COMPLETE` | A first create failed; the stack can't be updated | `aws cloudformation delete-stack --region ap-south-1 --stack-name fasalfit-app`, wait, then run step 5 again |

To see why a stack failed:

```bash
aws cloudformation describe-stack-events --region ap-south-1 --stack-name fasalfit-app \
  --query 'StackEvents[?contains(ResourceStatus,`FAILED`)].[LogicalResourceId,ResourceStatusReason]'
```

## Costs and limits

| Item | Cost |
|---|---|
| One brief with Nova Lite v1 | under $0.001 |
| Daily limit | 50 new briefs (UTC day), set by `BRIEFS_DAILY_CAP` |
| S3 | about $0.01 a month at this size |

Limits in the code:

- A saved brief is shown again and never calls the model; a new data month allows a new brief.
- New briefs only on the form POST; a GET never calls the model. Brief pages are `noindex` and the links `nofollow`.
- Only valid district, crop and language combinations reach the model.
- `BRIEFS_ENABLED=false` stops new briefs at once.
- No bucket configured: no new briefs.
- Reports of wrong numbers: at most 30 a day (separate counter), 500 characters per box, only for pages on the site. No name, phone or email is asked for.

## Read the reports of wrong numbers

Each report is one JSON file under `reports/<date>/`. To list and download them:

```bash
aws s3 ls s3://$BUCKET/reports/ --recursive --region ap-south-1
aws s3 cp s3://$BUCKET/reports/ ./reports/ --recursive --region ap-south-1
```

Check each report against the source, fix the data in a pull request, then delete the report (`aws s3 rm s3://$BUCKET/reports/<date>/<file> --region ap-south-1`).

## Remove

```bash
aws cloudformation delete-stack --stack-name fasalfit-app --region ap-south-1 --role-arn "$ROLE"
aws cloudformation delete-stack --stack-name fasalfit-budget --region ap-south-1 --role-arn "$ROLE"
```

After both stacks are gone, the deploy role can go too. Keep `AmplifyGen3ServiceRole`: every Amplify Gen 3 app in the account shares it, and it costs nothing.

```bash
aws iam delete-role-policy --role-name fasalfit-cfn-deploy --policy-name fasalfit-cfn-deploy
aws iam delete-role --role-name fasalfit-cfn-deploy
```

The bucket is not part of a stack. To delete it with its briefs:

```bash
aws s3 rm s3://$BUCKET --recursive --region ap-south-1
aws s3api delete-bucket --bucket $BUCKET --region ap-south-1
```
