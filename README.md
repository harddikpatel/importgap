# ImportGap

India imports large amounts of crops its own districts could grow, such as edible oils, pulses, cashew and dates. ImportGap links what India imports to what a district can grow and whether growing it pays, so that Farmer Producer Organisations (FPOs) can build a business case for a bank.

Status: in development. First focus: Gujarat, Maharashtra and Madhya Pradesh, in English and Hindi.

## Features (planned)

- **District view:** imported crops suited to a district, the demand gap, estimated income per acre compared with the current crop, risk flags and schemes that apply
- **Crop view:** map of suitable districts, import trend, source countries, landed price including duty
- **Break-even simulator:** how a change in import duty changes the margin from growing locally
- **FPO opportunity brief:** a one-page brief for the bank, in English and Hindi

Launch crops: soybean, sunflower, groundnut, mustard, tur, chana, masoor, urad, cashew, dates.

## How to use

A public web link will be added here once the first version is live.

To run the site on your computer (Node.js 24 or later):

```bash
npm install
npm run dev      # opens on http://localhost:4321/en/ (Hindi: /hi/)
npm run build    # static site in dist/
```

The site reads the JSON files in `data/`, which the Python scripts in `pipeline/` produce.

### FPO brief on your computer

The brief page writes its text with an Amazon Bedrock model and saves it in an S3 bucket, both in your own AWS account. The numbers in a brief always come from `data/`.

1. Sign in to AWS on the command line (`aws configure` or `aws sso login`).
2. Create a private S3 bucket and check that your account can call the model you want in Amazon Bedrock.
3. Copy `.env.example` to `.env` and set `BEDROCK_MODEL_ID`, `BEDROCK_REGION`, `BUCKET_NAME` and `BUCKET_REGION`.
4. Run `npm run dev` and open a district page, then a crop's "Brief" link.

Any Bedrock text model works; change `BEDROCK_MODEL_ID` to switch. Without a model or a bucket the brief page stays switched off. `BRIEFS_DAILY_CAP` (default 50) limits new briefs per day.
