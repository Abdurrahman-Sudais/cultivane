/** Early-access / contact lead: validation and the HubSpot Forms API payload. */

export interface Lead {
  name: string;
  email: string;
  company: string;
  companySize: string;
  role: string;
  plan: string;
  fermenters: string;
  useCase: string;
  message: string;
  consent: boolean;
  marketing: boolean;
  /** Honeypot: real visitors never see or fill this. */
  website: string;
}

export type LeadErrors = Partial<Record<keyof Lead, string>>;

export const emptyLead = (plan = ''): Lead => ({ name: '', email: '', company: '', companySize: '', role: '', plan, fermenters: '', useCase: '', message: '', consent: false, marketing: false, website: '' });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateLead(f: Lead): LeadErrors {
  const e: LeadErrors = {};
  if (f.name.trim().length < 2) e.name = 'Enter your full name.';
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid work email address.';
  if (f.company.trim().length < 2) e.company = 'Enter your company or organisation.';
  if (!f.companySize) e.companySize = 'Select your company size.';
  if (!f.fermenters) e.fermenters = 'Select the number of fermenters.';
  if (f.message.trim().length < 20) e.message = 'Tell us a little more (at least 20 characters).';
  if (f.message.length > 2000) e.message = 'Please keep your message under 2,000 characters.';
  if (!f.consent) e.consent = 'Please confirm we may contact you about this enquiry.';
  return e;
}

export interface HubspotConfig {
  portalId: string;
  formGuid: string;
  marketingSubscriptionTypeId?: string | undefined;
}

export function hubspotConfig(env: Record<string, string | undefined> = (import.meta.env ?? {}) as Record<string, string | undefined>): HubspotConfig | null {
  const portalId = env.VITE_HUBSPOT_PORTAL_ID?.trim();
  const formGuid = env.VITE_HUBSPOT_FORM_GUID?.trim();
  if (!portalId || !formGuid) return null;
  return { portalId, formGuid, marketingSubscriptionTypeId: env.VITE_HUBSPOT_MARKETING_SUBSCRIPTION_ID?.trim() || undefined };
}

export const COMPANY_SIZES = ['1–10 employees', '11–50 employees', '51–200 employees', '201–1,000 employees', '1,000+ employees'];

/* ---------- General contact (questions, partnerships, press) ---------- */

export const CONTACT_TOPICS = ['Product question', 'Pilot programme', 'Partnership or integration', 'Technical or security question', 'Press or media', 'Other'];

export interface ContactMessage {
  name: string;
  email: string;
  company: string;
  topic: string;
  message: string;
  consent: boolean;
  /** Honeypot. */
  website: string;
}

export type ContactErrors = Partial<Record<keyof ContactMessage, string>>;

export const emptyContact = (): ContactMessage => ({ name: '', email: '', company: '', topic: '', message: '', consent: false, website: '' });

export function validateContact(f: ContactMessage): ContactErrors {
  const e: ContactErrors = {};
  if (f.name.trim().length < 2) e.name = 'Enter your name.';
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email address.';
  if (!CONTACT_TOPICS.includes(f.topic)) e.topic = 'Choose a topic.';
  if (f.message.trim().length < 10) e.message = 'Write a short message (at least 10 characters).';
  if (f.message.length > 2000) e.message = 'Please keep your message under 2,000 characters.';
  if (!f.consent) e.consent = 'Please confirm we may reply to you.';
  return e;
}

/** The contact form uses its own HubSpot form (VITE_HUBSPOT_CONTACT_FORM_GUID) so enquiries and pilot requests stay separate. */
export function hubspotContactConfig(env: Record<string, string | undefined> = (import.meta.env ?? {}) as Record<string, string | undefined>): HubspotConfig | null {
  const portalId = env.VITE_HUBSPOT_PORTAL_ID?.trim();
  const formGuid = env.VITE_HUBSPOT_CONTACT_FORM_GUID?.trim();
  return portalId && formGuid ? { portalId, formGuid } : null;
}

export function contactPayload(c: ContactMessage, context: { pageUri: string; pageName: string }) {
  const [first, ...rest] = c.name.trim().split(/\s+/);
  const fields = (
    [
      ['firstname', first],
      ['lastname', rest.join(' ')],
      ['email', c.email.trim()],
      ['company', c.company.trim()],
      ['contact_topic', c.topic],
      ['enquiry_message', c.message.trim()],
    ] as const
  )
    .filter(([, v]) => v)
    .map(([name, value]) => ({ objectTypeId: '0-1', name, value }));
  return { fields, context, legalConsentOptions: { consent: { consentToProcess: true, text: 'I agree that Cultivane may reply to this message.', communications: [] } } };
}

export function leadPayload(l: Lead, context: { pageUri: string; pageName: string }, config: Partial<HubspotConfig> = {}) {
  const [first, ...rest] = l.name.trim().split(/\s+/);
  const fields = (
    [
      ['firstname', first],
      ['lastname', rest.join(' ')],
      ['email', l.email.trim()],
      ['company', l.company.trim()],
      ['company_size', l.companySize],
      ['jobtitle', l.role.trim()],
      ['fermenter_count', l.fermenters],
      ['primary_use_case', l.useCase],
      ['plan_of_interest', l.plan],
      ['enquiry_message', l.message.trim()],
    ] as const
  )
    .filter(([, v]) => v)
    .map(([name, value]) => ({ objectTypeId: '0-1', name, value }));
  return {
    fields,
    context,
    legalConsentOptions: {
      consent: {
        consentToProcess: true,
        text: 'I agree that Cultivane may contact me about this enquiry.',
        communications: l.marketing && config.marketingSubscriptionTypeId ? [{ value: true, subscriptionTypeId: Number(config.marketingSubscriptionTypeId), text: 'Send me occasional product updates.' }] : [],
      },
    },
  };
}
