# Why FasalFit, and what comes next

## Why we built it

In the 12 months to September 2026, India spent ₹1,64,365 crore importing 10 crops that farmers in Gujarat, Maharashtra and Madhya Pradesh can grow: soybean and sunflower oil, groundnut and mustard, tur, urad, chana and masoor, cashew and dates. Soybean alone was ₹70,838 crore.

Farmer Producer Organisations (FPOs) are the groups that could grow more of these crops. They buy inputs and sell produce together, and they need bank credit to start a new crop. Under the 10,000-FPO scheme, these three states had 1,620 registered FPOs by June 2024 (PIB). NABARD reports that only about 1,600 FPOs in the whole country had received bank credit. A bank asks for a business case, and most FPOs have no analyst to write one.

The numbers for that case exist, but they are spread over eight government and research sources:

| Question | Source |
|---|---|
| How much does India import, from where, at what price? | DGCI&S monthly trade data (TradeStat) |
| What is the support price? | Union Cabinet MSP decisions (PIB) |
| What does an acre cost to grow, and what does it yield? | CACP cost of cultivation |
| How much does the district grow today? | DES district area statistics |
| What duty does an importer pay? | CBIC customs notifications |
| Does the climate suit the crop? | NASA POWER, FAO ECOCROP |
| Does the soil suit the crop? | ISRIC SoilGrids |

No farmer group reads customs notifications to work out the landed price of imported tur. FasalFit joins these sources and answers two questions for each of 125 districts: which of the 10 crops can grow here, and does growing them pay at MSP and at the import price?

An example: Ahilyanagar in Maharashtra grows 29,886 hectares of urad a year. The climate and soil suit it, but at MSP an acre of urad in Maharashtra loses ₹2,158 after its full cost. Tur on the same fields makes ₹9,832 an acre, and tur in kharif followed by masoor in rabi makes ₹17,935 an acre in a year. Sunflower also fits the district, yet it grew only 305 hectares, while India imported ₹35,320 crore of sunflower oil.

### Who it is for

| User | What they get |
|---|---|
| FPO board or CEO | The crops that fit their district, profit per acre, and a printable brief for the bank |
| District agriculture officer | One board of all 1,250 district and crop ratings, and the 174 good-fit crops that are little grown |
| Krishi Vigyan Kendra (KVK) | A first check to confirm or correct with field knowledge |

### What it does not do

- It is a first check from long-term averages at one point per district, not a field survey.
- Profit uses state average yield and cost; a farm's own figures can differ.
- It does not give advice on a single farm, seed variety or loan.

## Future scope: features

| Feature | What it adds | Depends on |
|---|---|---|
| Where to sell | Links to mandi prices, eNAM and buyer lists for each crop | Agmarknet or eNAM data access |
| Nearby buyers | Oil mills and dal mills that import today, with distance from the district | A buyer list and a map service |
| Saved FPO plans | Sign in, save a plan, and use the FPO's own yield and cost in the brief | User accounts and a database |
| Watchlist alerts | An email or WhatsApp message when duty, MSP or imports change for a saved crop | Saved plans, a scheduler and a messaging service |
| Audio brief in Hindi | The brief read aloud, for members who prefer listening | Text-to-speech |
| Marathi and Gujarati | The site and briefs in the main language of two of the three states | Translation, checked by a native speaker |
| More states and crops | Other states, and other crops India imports | The same sources, more rows |
| Seed and input prices | Seed cost per acre for the oil crops in the profit sum | A reliable seed price source |
| KVK review | A "checked by KVK" mark on districts a KVK has reviewed | A partner KVK |
| District yield | District yield instead of the state average where DES has it | DES yield data |

## Future scope: AWS services

All the services below are available in Asia Pacific (Mumbai), `ap-south-1`, where FasalFit runs today (checked with the AWS regional availability list for the API each feature would call).

| Service | Use in FasalFit | Feature |
|---|---|---|
| AWS Amplify Gen 3 backend (managed Postgres, sign-in, row level security) | FPO accounts and saved plans, each FPO sees only its own rows | Saved FPO plans |
| Amazon SES | Monthly and change alerts by email | Watchlist alerts |
| AWS End User Messaging Social | WhatsApp messages for alerts and brief links | Watchlist alerts |
| Amazon EventBridge Scheduler | Run the alert check once a month after the data refresh | Watchlist alerts |
| Amazon Polly | Read the Hindi brief aloud; the Aditi voice speaks Hindi and Indian English | Audio brief |
| Amazon Translate | First draft of Marathi (`mr`) and Gujarati (`gu`) text, checked by a person before release | More languages |
| Amazon Location Service | Distance and route from a district to mills and mandis | Nearby buyers |
| Amazon Bedrock Guardrails | A second check on brief text before it is shown | Opportunity brief |
| Amazon Bedrock Knowledge Bases | Answers to FPO questions grounded in CACP reports and duty notifications | Question and answer |

The current rules stay in place for each addition: static pages by default, one IAM role per environment with only the access it needs, no access keys in the app, a daily limit on anything that calls a model, and the $10 budget alert.

Sources for the figures on this page are listed on the site's [Sources page](https://fasalfit.amplify.app/en/sources/) and in [Architecture](ARCHITECTURE.md).
