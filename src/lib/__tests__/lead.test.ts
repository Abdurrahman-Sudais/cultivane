import { describe, expect, it } from 'vitest';
import { COMPANY_SIZES, CONTACT_TOPICS, contactPayload, emptyContact, emptyLead, hubspotContactConfig, leadPayload, validateContact, validateLead } from '../lead';

const ctx = { pageUri: 'https://cultivane.site/', pageName: 'Cultivane' };

describe('early-access lead', () => {
  it('requires company size and sends it to HubSpot', () => {
    const lead = { ...emptyLead(), name: 'Ada Obi', email: 'ada@example.com', company: 'Lagos Bio', fermenters: '5–20', message: 'We run twelve fermenters and compare batches by hand.', consent: true };
    expect(validateLead(lead).companySize).toBeTruthy();
    const ok = { ...lead, companySize: COMPANY_SIZES[1]! };
    expect(validateLead(ok)).toEqual({});
    const names = leadPayload(ok, ctx).fields.map((f) => f.name);
    expect(names).toContain('company_size');
    expect(names).toContain('fermenter_count');
  });
});

describe('contact form', () => {
  it('validates topic, message and consent', () => {
    const e = validateContact(emptyContact());
    expect(Object.keys(e).sort()).toEqual(['consent', 'email', 'message', 'name', 'topic']);
  });
  it('builds a separate HubSpot payload with the topic', () => {
    const c = { ...emptyContact(), name: 'Tunde Bello', email: 't@example.com', topic: CONTACT_TOPICS[0]!, message: 'Do you support OPC UA historians?', consent: true };
    expect(validateContact(c)).toEqual({});
    const p = contactPayload(c, ctx);
    expect(p.fields.find((f) => f.name === 'contact_topic')?.value).toBe('Product question');
    expect(p.fields.find((f) => f.name === 'lastname')?.value).toBe('Bello');
  });
  it('uses its own form GUID', () => {
    expect(hubspotContactConfig({ VITE_HUBSPOT_PORTAL_ID: '1', VITE_HUBSPOT_FORM_GUID: 'lead' })).toBeNull();
    expect(hubspotContactConfig({ VITE_HUBSPOT_PORTAL_ID: '1', VITE_HUBSPOT_CONTACT_FORM_GUID: 'c' })).toEqual({ portalId: '1', formGuid: 'c' });
  });
});
