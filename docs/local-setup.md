# Local setup

## Requirements

- Node.js 24 or later
- Python 3.12 or later (only to rebuild the data)
- AWS CLI v2 and an AWS account (only for the FPO brief)
- Git, with the repo hook turned on once per clone:

  ```bash
  git config core.hooksPath tools/git-hooks
  ```

  The hook blocks pushes to `main` and branch names that do not match `f-xxxx-name`.

## Run the site

```bash
npm install
npm run dev      # http://localhost:4321/en/ (Hindi: /hi/)
npm run build    # static pages in dist/, server part in .amplify/
```

All pages except the FPO brief are built from the JSON files in `data/`, so the site works without AWS.

## Rebuild the data

The Python scripts in `pipeline/` download the sources and write `data/`. Run them in this order:

```bash
python -m venv .venv
source .venv/Scripts/activate        # Windows Git Bash; Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt

python pipeline/districts.py         # district list and map
python pipeline/climate_soil.py      # climate and topsoil per district
python pipeline/suitability.py       # can each crop grow in each district
python pipeline/district_area.py     # area sown per district and crop (DES), and the check of the fit rating
python pipeline/imports.py           # monthly imports from TradeStat
python pipeline/landed.py            # landed price after import duty
python pipeline/margins.py           # profit per acre at MSP and at the import price
```

Downloads are cached in `data/raw/` (not committed).

## FPO brief on your computer

The brief page writes its text with an Amazon Bedrock model and saves it in an S3 bucket, both in your own AWS account. The numbers in a brief always come from `data/`.

1. Sign in to AWS on the command line (`aws configure`, or `aws sso login` with `AWS_PROFILE` set).
2. Create a private S3 bucket and check model access in Bedrock: see [AWS setup](aws-setup.md).
3. Copy `.env.example` to `.env` and fill in the settings ([Configuration](configuration.md)).
4. Run `npm run dev`, open a district page and choose "Brief" next to a crop, then "Make the brief".

Without a model or a bucket the brief page shows "switched off"; the rest of the site works.

## Check a brief without a browser

```bash
curl -X POST http://localhost:4321/en/brief/481/tur/     # tur in Latur, English
```

A saved brief is shown again on the next visit and does not call the model. To make it again, delete its file in the bucket (`briefs/<data month>/<district>-<crop>-<lang>.txt`).
