# CRM plan: pilot requests and contact messages

Status: **proposed**. Both forms work without a CRM: they save in the browser (early access) or open a pre-filled email to the founders.

## Where leads come from

| Source | Component | HubSpot form |
|---|---|---|
| `/contact` | `LeadForm` (`?plan=` preselects a plan) | Early access (`VITE_HUBSPOT_FORM_GUID`) |
| Home `#early-access` | `LeadForm compact` | Early access |
| Home `#contact`, `/contact` | `ContactForm` | Contact (`VITE_HUBSPOT_CONTACT_FORM_GUID`) |

## HubSpot set-up

1. Create two HubSpot forms with the fields below, and the custom contact properties marked *custom*.
2. Set `VITE_HUBSPOT_PORTAL_ID`, `VITE_HUBSPOT_FORM_GUID` and `VITE_HUBSPOT_CONTACT_FORM_GUID` (see `.env.example`), then rebuild.
3. Optional: create a "Product updates" subscription type and set `VITE_HUBSPOT_MARKETING_SUBSCRIPTION_ID`.
4. Update the privacy notice with the confirmed processor and retention period **before** going live.

### Early-access form

| Form field | HubSpot property | Type |
|---|---|---|
| Full name | `firstname`, `lastname` | standard |
| Work email | `email` | standard |
| Company | `company` | standard |
| Company size | `company_size` | custom, dropdown (1–10, 11–50, 51–200, 201–1,000, 1,000+ employees) |
| Role | `jobtitle` | standard |
| Fermenters | `fermenter_count` | custom, dropdown (1–4, 5–20, 21–60, More than 60) |
| Primary use case | `primary_use_case` | custom, dropdown |
| Plan of interest | `plan_of_interest` | custom, dropdown |
| What would you like to discuss? | `enquiry_message` | custom, multi-line text |
| Consent (required) | `legalConsentOptions.consent` | sent as consent |
| Product updates (optional) | `communications[subscriptionTypeId]` | only when ticked and configured |

### Contact form

| Form field | HubSpot property | Type |
|---|---|---|
| Name | `firstname`, `lastname` | standard |
| Email | `email` | standard |
| Company (optional) | `company` | standard |
| Topic | `contact_topic` | custom, dropdown (Product question, Pilot programme, Partnership or integration, Technical or security question, Press or media, Other) |
| Message | `enquiry_message` | custom, multi-line text |
| Consent (required) | `legalConsentOptions.consent` | sent as consent |

The hidden `website` field on both forms is a honeypot: if it is filled, nothing is sent.

## Pipelines (suggested)

- **Pilots:** New request → Qualified (fermentation operation, historian or LIMS data available) → Walkthrough booked → Pilot scoped (one line) → Pilot live → Customer.
- **Contact:** route by `contact_topic` — security questions to the CTO, partnerships and press to the CEO.

Owner: Mariam Suleiman, Founder/CEO. Reply target: two working days.
