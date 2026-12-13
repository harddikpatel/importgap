# Configuration

## Settings (`.env`)

Copy `.env.example` to `.env`. `.env` is not committed. On Amplify the same names are set as environment variables of the app; the S3 and Bedrock integrations set four of them.

| Setting | Needed for | Example | Set on Amplify by |
|---|---|---|---|
| `BEDROCK_MODEL_ID` | Brief | `apac.amazon.nova-lite-v1:0` | Bedrock integration |
| `BEDROCK_REGION` | Brief | `ap-south-1` | Bedrock integration |
| `BUCKET_NAME` | Brief | `importgap-briefs-<account-id>` | S3 integration |
| `BUCKET_REGION` | Brief | `ap-south-1` | S3 integration |
| `BRIEFS_ENABLED` | Off switch | `true` (set `false` to stop new briefs) | Environment variable |
| `BRIEFS_DAILY_CAP` | Daily limit | `50` | Environment variable |

### Choosing a model

Any Bedrock text model works. Change `BEDROCK_MODEL_ID` and restart; no code change is needed.

| Model ID | Runs in | Input / output per 1M tokens (Mumbai) | Note |
|---|---|---|---|
| `apac.amazon.nova-lite-v1:0` | Asia-Pacific Regions | $0.071 / $0.284 | Default; numbers are checked, wording is basic |
| `global.amazon.nova-2-lite-v1:0` | Any Region | $0.35 / $2.95 | |
| `global.anthropic.claude-haiku-5-5` | Any Region | $0.10 / $0.50 | Needs the one-time Anthropic use-case form |

Prices are from the AWS Price List API on 2026-12-12.

## Data rules (`config/`)

| File | One row per | Used by |
|---|---|---|
| `crop_hs_codes.csv` | HS-8 code: which crop and form (grain, oil, kernel) it is | `imports.py`, `landed.py` |
| `import_duty.csv` | HS code: all-in duty, validity dates, confidence, source | `landed.py` (see [duty update flow](duty-update-flow.md)) |
| `duty_free_origins.csv` | HS code and country with zero duty, the scheme and a confidence level | `landed.py` |
| `msp.csv` | Crop and season: minimum support price | `landed.py`, `margins.py` |
| `cost_of_cultivation.csv` | Crop and state: yield and cost of production (CACP) | `margins.py` |
| `crop_requirements.csv` | Crop: temperature, rain, pH and soil ranges (FAO ECOCROP) | `suitability.py` |
| `new_district_parents.csv` | New district: the older district its data comes from | `districts.py` |

Every row that holds a number has a `source` column. Change a rule in the CSV, rerun the pipeline from that step, and commit both the CSV and `data/`.
