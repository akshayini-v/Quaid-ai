import { Link } from 'react-router-dom';
import { Mail, Phone } from 'lucide-react';

function Page({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">{title}</h1>
      <div className="mt-8 space-y-6 text-text leading-relaxed">{children}</div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <Page eyebrow="Privacy" title="Privacy Policy">
      <p className="text-muted">This summary describes what the current prototype does with your information.</p>
      <h2 className="font-display text-xl font-bold text-white">What we store</h2>
      <ul className="list-disc space-y-2 pl-5 text-muted">
        <li>Your name and email address, if you create an account.</li>
        <li>A secure hash of your password. We never store the password itself.</li>
        <li>A session record so you stay logged in. It expires after 12 hours, or 7 days with "Remember me".</li>
      </ul>
      <h2 className="font-display text-xl font-bold text-white">What we do not store</h2>
      <ul className="list-disc space-y-2 pl-5 text-muted">
        <li>Offers, messages, links and screenshots are analysed and not kept after the check.</li>
      </ul>
      <h2 className="font-display text-xl font-bold text-white">Never share with us</h2>
      <p className="text-muted">Do not send OTPs, passwords, bank PINs, card details, Aadhaar or PAN scans. We will never ask for them.</p>
      <p className="text-muted">This page is a prototype summary, not legal advice. It should be reviewed before any public launch.</p>
    </Page>
  );
}

export function TermsPage() {
  return (
    <Page eyebrow="Terms" title="Terms of Use">
      <ul className="list-disc space-y-3 pl-5 text-muted">
        <li>Youth Fraud Shield flags warning signs in job and internship offers. It does not verify companies, and a SAFE-LOOKING result does not guarantee an offer is genuine.</li>
        <li>Use the results as one input to your own checks. Verify opportunities through official company channels before you pay or share documents.</li>
        <li>Do not use the service to submit sensitive credentials or other people's private information.</li>
        <li>The service is a hackathon prototype and may change or be unavailable at any time.</li>
      </ul>
      <p className="text-muted">If you have already paid money, call the cybercrime helpline <a className="font-semibold text-text underline" href="tel:1930">1930</a> or report at <a className="font-semibold text-text underline" href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">cybercrime.gov.in</a>.</p>
    </Page>
  );
}

export function ContactPage() {
  const email = (import.meta.env.VITE_CONTACT_EMAIL ?? '').trim();
  return (
    <Page eyebrow="Contact" title="Contact us">
      <div className="surface flex items-start gap-4 p-6">
        <Mail className="mt-1 shrink-0 text-brand-light" size={20} aria-hidden="true" />
        <div>
          <p className="font-semibold text-white">Project contact</p>
          {email ? (
            <a href={`mailto:${email}`} className="text-brand-light underline">{email}</a>
          ) : (
            <p className="text-muted">A project contact email has not been published yet.</p>
          )}
        </div>
      </div>
      <div className="surface flex items-start gap-4 p-6">
        <Phone className="mt-1 shrink-0 text-scam" size={20} aria-hidden="true" />
        <div>
          <p className="font-semibold text-white">Already lost money or shared details?</p>
          <p className="text-muted">Call the cybercrime helpline <a className="font-semibold text-text underline" href="tel:1930">1930</a> right away.</p>
        </div>
      </div>
      <p className="text-sm text-muted">Back to <Link to="/check" className="text-brand-light underline">Offer Checker</Link>.</p>
    </Page>
  );
}
