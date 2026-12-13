# Import duty: how rates stay current

FasalFit shows what imported produce costs after duty ("landed price"). A wrong duty means a wrong landed price, and a wrong number in a bank-ready brief costs more than a few days' delay. This page describes where duty rates come from, how a change reaches the app, and who does what.

## 1. Where duty rates come from

There is no official API or table that gives "the duty today" for an HS code. The effective rate is built from several legal texts:

| Part | Published by | Where | Format |
|---|---|---|---|
| Basic customs duty (BCD): base tariff rate | CBIC, Ministry of Finance | Customs Tariff Act, First Schedule (cbic.gov.in) | PDF |
| BCD changes and exemptions (e.g. Notification 31/2026-Customs on edible oils) | CBIC | cbic.gov.in, e-Gazette (egazette.gov.in) | PDF notifications that amend earlier notifications |
| Agriculture Infrastructure and Development Cess (AIDC) | CBIC | Same | PDF notifications |
| Social welfare surcharge (SWS): 10% of duty, where not exempted | CBIC | Same | PDF notifications |
| Import policy: free / restricted, and duty-free windows (e.g. tur and urad until 31 Mar 2027) | DGFT, Ministry of Commerce | dgft.gov.in | PDF notifications |
| Lower or zero duty for trade-agreement partners (DFTP for least-developed countries, SAFTA, India-UAE CEPA) | CBIC / Ministry of Commerce | Agreement-specific notifications | PDF notifications |

Trade sites (aggregators) combine these into one rate per HS code. They are convenient, but they can lag behind new notifications. FasalFit uses them only as a fallback, marked `low` confidence.

## 2. Where rates live in the repo

| File | One row per | Key columns |
|---|---|---|
| `config/import_duty.csv` | HS code | `mfn_duty_pct` (all-in: BCD + AIDC + SWS), `valid_from`, `valid_to`, `confidence` (high / medium / low), `source` (notification or page URL), `note` |
| `config/duty_free_origins.csv` | HS code x country | `scheme`, `confidence`, `source` |

Confidence levels:

| Level | Meaning |
|---|---|
| `high` | Checked against the official notification PDF |
| `medium` | Several independent secondary sources agree |
| `low` | One secondary source, or base tariff only |

`pipeline/landed.py` reads both files. Every landed price carries the confidence of the weakest rate behind it.

## 3. How a change reaches the app

```
Government issues a notification (PDF)
        |
  [1] Duty watch (GitHub Actions, weekly)
      - reads the latest CBIC customs notification list and DGFT notification list
      - matches HS codes, chapters (07, 08, 12, 15) and keywords
        ("edible oil", "pulses", "AIDC", crop names)
      - checks valid_to dates in import_duty.csv
        |
        | match found, or a rate ends within 30 days
        v
  [2] GitHub issue opened automatically
      "Possible duty change: Notification X" + link + matched HS codes
        |
  [3] Draft pull request changing config/import_duty.csv
      new rate, valid_from, notification link, confidence = high
        |
  [4] Owner checks the rate against the PDF and merges (about 5 minutes)
        |
  [5] Pipeline reruns: landed.py -> data/landed_prices.json -> scores -> briefs
        |
  [6] Amplify rebuilds the site
      app shows "Duty as of <date> · <notification> · <confidence>"
```

Why a person stays in the loop: notifications amend other notifications in legal language. Automatic parsing would be brittle, and a silent wrong rate is the worst outcome.

## 4. Roles

| Step | Who |
|---|---|
| Watch, issue, expiry warning | Automated (GitHub Actions) |
| Draft the CSV change | Maintainer (phase 2: pre-filled automatically) |
| Check against the PDF and merge | Repo owner |
| Rebuild data and site | Automated after merge |

## 5. Schedule and checks

| Check | When | Action |
|---|---|---|
| New CBIC / DGFT notifications | Weekly (Monday) | Issue per matching notification |
| `valid_to` within 30 days | Weekly | Issue: "Rate for <HS> ends on <date>: extended or not?" |
| `valid_to` in the past | Every pipeline run | Pipeline fails until the row is updated |
| Rows still `low` | Monthly summary in the pipeline log | Pick the largest by import value and verify |
| Budget days (1 Feb) and mid-year reviews | Yearly | Full review of all rows |

## 6. What the app shows

- Each landed price shows: duty %, "as of" date, the source notification, and a confidence badge.
- `low` confidence prices are labelled "estimate" and are not used as the headline number in briefs.
- Crops where most imports enter duty-free show a "duty-free imports" badge.

## 7. Phases

| Phase | Scope | Status |
|---|---|---|
| 1 | CSV maintained by hand, with source and confidence per row | Done |
| 2 | Weekly duty watch + expiry warning (GitHub issues) | Planned |
| 3 | Draft PR pre-filled from the notification PDF by a Bedrock model; owner approves | Idea |
| 4 | Lower duty for trade-agreement partners (SAFTA, CEPA, all least-developed countries) | Partly done: zero-duty rows for DFTP (soybean) and SAFTA (Nepal oils); lower non-zero rates and CEPA planned |

## 8. Cost

| Item | Cost |
|---|---|
| Weekly duty watch (GitHub Actions, a few minutes a week) | Free |
| GitHub issues | Free |
| Phase 3 extraction (one model call per matching notification) | A few rupees a year |
