# FasalFit

Grow what India imports.

India imports large amounts of crops its own districts could grow, such as edible oils, pulses, cashew and dates. FasalFit links what India imports to what a district can grow and whether growing it pays, so that Farmer Producer Organisations (FPOs) can build a business case for a bank.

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

To run the FPO brief locally (needs your own AWS account), see [Local setup](docs/local-setup.md#fpo-brief-on-your-computer).

## Documentation

- [Local setup](docs/local-setup.md): install, run the site, rebuild the data, run the brief
- [Configuration](docs/configuration.md): `.env` settings, model choice, files in `config/`
- [AWS setup](docs/aws-setup.md): S3 bucket, Bedrock access, Amplify hosting, costs
- [Import duty update flow](docs/duty-update-flow.md): where duty rates come from and how they are kept current
