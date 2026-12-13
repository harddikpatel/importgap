# AWS setup

FasalFit uses AWS for hosting and for the FPO brief. Everything runs in Asia Pacific (Mumbai), `ap-south-1`.

| Part | Service | Status |
|---|---|---|
| Brief storage and daily limit | Amazon S3 | In use |
| Brief text | Amazon Bedrock | In use |
| Hosting | AWS Amplify Gen 3 | `infra/app.yaml` |
| Cost alert | AWS Budgets | `infra/budget.yaml` |

Every step below creates or changes something in your AWS account. Run each one only when you mean to.

## 1. S3 bucket

The bucket holds saved briefs (`briefs/`) and the daily counter (`limits/`). It must not be public.

```bash
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
BUCKET=importgap-briefs-$ACCOUNT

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

## 3. Amplify app, roles and integrations (CloudFormation)

`infra/app.yaml` creates the Amplify Gen 3 app `fasalfit` with its `preview` and `production` environments, one IAM role per environment, and the S3 and Bedrock integrations. The integrations set `BUCKET_NAME`, `BUCKET_REGION`, `BEDROCK_MODEL_ID` and `BEDROCK_REGION` in both environments.

```bash
aws cloudformation deploy --region ap-south-1 --stack-name fasalfit-app   --template-file infra/app.yaml --capabilities CAPABILITY_NAMED_IAM   --parameter-overrides BriefsBucketName=$BUCKET
```

Check the plan first with `--no-execute-changeset`, then run `aws cloudformation execute-change-set` with the change set it prints.

Change app settings in `infra/app.yaml` and deploy the stack again. A change made with `aws amplifygen3 env edit` or in the console is undone by the next stack update.

## 4. Deploy the site

```bash
export AWS_AMPLIFY_TELEMETRY=0
npm run build                                  # check the build locally first
aws amplifygen3 deploy --region ap-south-1     # preview
aws amplifygen3 deploy -e production --region ap-south-1
```

`deploy` reads `amplify.jsonc`, uploads the working tree without ignored files (`.env` is ignored), builds on Amplify and prints the URL. The preview URL is public, so anyone with the link can make briefs up to the preview limit of 10 a day.

## 5. Cost alert

`infra/budget.yaml` creates a $10 monthly cost budget with email alerts at 80% of actual spend and 100% of forecast spend. Budgets without actions are free.

```bash
aws cloudformation deploy --region ap-south-1 --stack-name fasalfit-budget   --template-file infra/budget.yaml --parameter-overrides AlertEmail=<your email>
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

## Remove

```bash
aws cloudformation delete-stack --stack-name fasalfit-app --region ap-south-1
aws cloudformation delete-stack --stack-name fasalfit-budget --region ap-south-1
```

The bucket is not part of a stack. To delete it with its briefs:

```bash
aws s3 rm s3://$BUCKET --recursive --region ap-south-1
aws s3api delete-bucket --bucket $BUCKET --region ap-south-1
```
