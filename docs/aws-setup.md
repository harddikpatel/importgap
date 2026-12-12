# AWS setup

ImportGap uses AWS only for the FPO brief and, later, for hosting. Everything runs in Asia Pacific (Mumbai), `ap-south-1`.

| Part | Service | Status |
|---|---|---|
| Brief storage and daily limit | Amazon S3 | In use |
| Brief text | Amazon Bedrock | In use |
| Hosting | AWS Amplify Gen 3 | Planned |
| Cost alert | AWS Budgets | Planned |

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

## 3. Hosting on Amplify Gen 3 (planned)

The site builds with `@aws-amplifygen3/adapter-astro`: static pages plus one server route for the brief.

```bash
export AWS_AMPLIFY_TELEMETRY=0
npm run build                                          # check the build locally first
aws amplifygen3 create --region ap-south-1             # app with preview and production environments
aws amplifygen3 deploy                                 # deploys to preview

# Bucket from step 1: gives BUCKET_NAME and BUCKET_REGION
aws amplifygen3 integration connect s3 --name briefs --id $BUCKET

# Model as a system-defined inference profile: gives BEDROCK_MODEL_ID and BEDROCK_REGION
aws amplifygen3 integration connect bedrock --name brief-model   --arn arn:aws:bedrock:ap-south-1:$ACCOUNT:inference-profile/apac.amazon.nova-lite-v1:0
```

Both integrations connect to the `preview` environment unless `--env` is given. A deploy to production is a separate step (`aws amplifygen3 deploy -e production`).

The app's server code can only reach the resources of its integrations (default `scoped` mode). The managed firewall (AWS WAF managed rules) is on by default.

## 4. Cost alert (planned)

An AWS Budgets alert at $10 a month, by email.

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
aws s3 rm s3://$BUCKET --recursive --region ap-south-1
aws s3api delete-bucket --bucket $BUCKET --region ap-south-1
```
