import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { site } from '@/config/site';
import { CONTACT_TOPICS, contactPayload, emptyContact, hubspotContactConfig, validateContact, type ContactErrors, type ContactMessage } from '@/lib/lead';

/**
 * General contact form (questions, partnerships, press), separate from the early-access request.
 * With VITE_HUBSPOT_CONTACT_FORM_GUID set it posts to HubSpot; otherwise it offers a pre-filled email.
 */
export function ContactForm() {
  const hubspot = hubspotContactConfig();
  const [form, setForm] = useState<ContactMessage>(emptyContact);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState<'hubspot' | 'local' | null>(null);

  const set = <K extends keyof ContactMessage>(k: K, v: ContactMessage[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const mailto = `mailto:${site.email}?subject=${encodeURIComponent(`${form.topic || 'Question'} — ${form.name}`)}&body=${encodeURIComponent(`${form.message}\n\nName: ${form.name}\nCompany: ${form.company}`)}`;

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setFailed(false);
    if (form.website) return;
    const e = validateContact(form);
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`c-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    if (!hubspot) {
      setSent('local');
      return;
    }
    setBusy(true);
    try {
      const r = await fetch(`https://api.hsforms.com/submissions/v3/integration/submit/${encodeURIComponent(hubspot.portalId)}/${encodeURIComponent(hubspot.formGuid)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactPayload(form, { pageUri: location.href.split('#')[0] ?? location.href, pageName: document.title })),
      });
      if (!r.ok) throw new Error(String(r.status));
      setSent('hubspot');
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const field = (k: keyof ContactMessage) => ({ id: `c-${k}`, 'aria-invalid': errors[k] ? true : undefined, 'aria-describedby': errors[k] ? `c-e-${k}` : undefined });
  const Err = ({ k }: { k: keyof ContactMessage }) => (errors[k] ? <p id={`c-e-${k}`} className="mt-1 text-xs text-brick-700">{errors[k]}</p> : null);

  if (sent) {
    return (
      <div role="status" className="py-8 text-center">
        <CheckCircle2 className="mx-auto h-9 w-9 text-forest-600" aria-hidden />
        <h3 className="mt-3 text-lg font-semibold text-navy-900">Thanks, {form.name.split(' ')[0]}.</h3>
        {sent === 'hubspot' ? (
          <p className="mx-auto mt-2 max-w-sm text-sm text-navy-600">Your message has reached the founders. We reply by email.</p>
        ) : (
          <>
            <p className="mx-auto mt-2 max-w-sm text-sm text-navy-600">No form backend is connected yet, so please send your message as an email — it’s pre-filled.</p>
            <a href={mailto} className="btn-primary mt-4"><Mail className="h-4 w-4" aria-hidden /> Email {site.email}</a>
          </>
        )}
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="relative grid gap-4 sm:grid-cols-2" aria-label="Send a message">
      <div>
        <label className="label" htmlFor="c-name">Name *</label>
        <input className="input" autoComplete="name" maxLength={100} value={form.name} onChange={(e) => set('name', e.target.value)} {...field('name')} />
        <Err k="name" />
      </div>
      <div>
        <label className="label" htmlFor="c-email">Email *</label>
        <input className="input" type="email" autoComplete="email" maxLength={200} value={form.email} onChange={(e) => set('email', e.target.value)} {...field('email')} />
        <Err k="email" />
      </div>
      <div>
        <label className="label" htmlFor="c-company">Company (optional)</label>
        <input className="input" autoComplete="organization" maxLength={150} value={form.company} onChange={(e) => set('company', e.target.value)} {...field('company')} />
      </div>
      <div>
        <label className="label" htmlFor="c-topic">Topic *</label>
        <select className="input" value={form.topic} onChange={(e) => set('topic', e.target.value)} {...field('topic')}>
          <option value="">Select a topic…</option>
          {CONTACT_TOPICS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <Err k="topic" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="c-message">Message *</label>
        <textarea className="input min-h-28" value={form.message} onChange={(e) => set('message', e.target.value)} {...field('message')} />
        <Err k="message" />
      </div>
      <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden>
        <label>Leave this field empty<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set('website', e.target.value)} /></label>
      </div>
      <div className="sm:col-span-2">
        <label className="flex items-start gap-2 text-sm text-navy-700">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-forest-700" checked={form.consent} onChange={(e) => set('consent', e.target.checked)} {...field('consent')} />
          I agree that Cultivane may reply to this message. *
        </label>
        <Err k="consent" />
      </div>
      {failed && <p role="alert" className="text-sm text-brick-700 sm:col-span-2">Sorry, that could not be sent. Please email {site.email}.</p>}
      <div className="sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={busy}><Send className="h-4 w-4" aria-hidden /> {busy ? 'Sending…' : 'Send message'}</button>
      </div>
    </form>
  );
}
