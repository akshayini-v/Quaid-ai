import { MessageCircle } from 'lucide-react';

/** Reads the public WhatsApp link from the frontend build. Only the link is shown; no number is invented. */
export function getWhatsAppLink(): string | null {
  const link = (import.meta.env.VITE_WHATSAPP_LINK ?? '').trim();
  return link.startsWith('https://wa.me/') || link.startsWith('https://api.whatsapp.com/') ? link : null;
}

export default function WhatsAppSection() {
  const link = getWhatsAppLink();
  return (
    <section aria-labelledby="whatsapp-heading" className="surface grid items-center gap-8 p-6 sm:p-10 md:grid-cols-[1fr_auto]">
      <div>
        <p className="eyebrow">WhatsApp</p>
        <h2 id="whatsapp-heading" className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
          Check suspicious offers directly on WhatsApp.
        </h2>
        <p className="mt-3 max-w-xl text-muted">
          Forward a job or internship offer to Youth Fraud Shield and receive a risk assessment.
        </p>
        {!link && (
          <p className="mt-3 text-sm text-muted">The WhatsApp chat is not connected yet. You can try the same checks in <a className="text-brand-light underline" href="/whatsapp">DEMO MODE</a>.</p>
        )}
      </div>
      {link ? (
        <a href={link} target="_blank" rel="noreferrer" className="btn-primary whitespace-nowrap">
          <MessageCircle size={18} aria-hidden="true" /> Chat with Youth Fraud Shield
        </a>
      ) : (
        <button type="button" disabled className="btn-secondary whitespace-nowrap" aria-describedby="whatsapp-heading">
          <MessageCircle size={18} aria-hidden="true" /> Chat with Youth Fraud Shield
        </button>
      )}
    </section>
  );
}
