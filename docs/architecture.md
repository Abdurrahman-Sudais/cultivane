# Architecture

Status: **proposed**. The website and demo dashboard run entirely in the browser on simulated data. None of the AWS services below are deployed or connected.

## Today: browser-only demo

- Vite + React single-page app, served as static files (`dist/`).
- Simulated fermentation batches, sensor series and LIMS samples are generated in the browser (`src/data`).
- Comparisons, screening and data-quality checks are deterministic functions in `src/lib` with unit tests.
- Demo state (investigations, notes, audit log) persists in `localStorage`. Roles are switched in the UI, not authenticated.

## Why AWS

A single fermentation campaign produces millions of sensor readings that must stay tied to batch, recipe, vessel and phase. On AWS, edge capture, time-series storage, processing and model access run as managed services, and each customer’s data stays isolated as they grow from one line to many sites.

## Proposed production service

| Stage | Services | What happens |
|---|---|---|
| 1. Capture | AWS IoT SiteWise, AWS IoT Greengrass | An edge connector reads the plant historian (OPC UA / PI) and controller tags, buffering through network drops |
| 2. Ingest & store | Amazon Kinesis Data Streams, Amazon Timestream, Amazon S3 | Sensor series stream into a time-series store with batch and phase attached; LIMS files and raw exports are archived to S3 |
| 3. Align & compare | AWS Lambda, AWS Step Functions | Deterministic jobs align runs by phase, check comparability, build matched reference ranges, flag sustained differences, measure completeness |
| 4. Explain | Amazon Bedrock | Evidence summaries and assistant answers are written from calculated results and the records a user may see |
| 5. Review & record | Amazon RDS for PostgreSQL, Amazon Cognito, Amazon SES | Batches, investigations, notes and the audit log, isolated per customer; sign-in with roles; email notifications |
| Across every stage | AWS Lambda, Amazon CloudWatch, AWS KMS | Processing rules, monitoring and alarms, customer-specific encryption keys |

Website lead capture: the early-access and contact forms post to HubSpot (see `docs/crm-plan.md`). If a server-side intake is needed later, Amazon API Gateway + Lambda can validate and forward submissions, with Amazon SES notifying the founders.

### Design rules

1. **Rules decide status.** Alignment, comparability and screening are deterministic and versioned. The same input always gives the same result.
2. **AI only explains.** Bedrock is given calculated numbers and record IDs; it never supplies numbers, causes, dosing or release decisions.
3. **Every number traceable.** Derived values link back to raw series and the rule version that produced them.
4. **Isolated by customer.** Separate partitions and KMS keys per customer, with role checks on every request.

## Roles and permissions

Demo roles mirror the identity-provider groups planned for Cognito (`src/lib/access.ts`), checked again on the server in production.

| Action | Production manager | Process engineer | Data analyst | Reviewer |
|---|---|---|---|---|
| Assign investigations | ✓ | ✓ | | |
| Add engineer notes | ✓ | ✓ | ✓ | |
| Change investigation status | ✓ | ✓ | | |
| Edit reference runs | ✓ | ✓ | | |
| Open investigations | ✓ | ✓ | ✓ | |
| Change analysis thresholds | ✓ | | | |
| Read and export the audit log | ✓ | | | |

## Audit log

Every change made in the demo is appended to an audit log with person, role, time and before/after values, exportable as CSV by managers. In production the log is append-only in PostgreSQL, with database-level protection against updates and deletes.

## Assistant grounding

The assistant (`src/lib/assistant.ts`) answers only from calculated results and records the current role may see, lists the records it used, and refuses requests for causes, dosing changes, yield forecasts or release decisions.
