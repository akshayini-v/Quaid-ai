import { Phone, ExternalLink, ShieldAlert } from 'lucide-react';

const AWARENESS = [
  {
    title: 'How fake internships work',
    points: [
      'A message says you were selected, often without any interview or application.',
      'The "company" asks you to pay a fee to confirm your seat, buy a kit or pay for training.',
      'Payments are made by UPI, bank transfer or gift card. Once paid, the contact often disappears.',
    ],
  },
  {
    title: 'How fake job offers work',
    points: [
      'Offers promise high pay for very little work, such as liking videos or rating hotels.',
      'Contact happens only on Telegram or WhatsApp, or from a free Gmail or Yahoo address.',
      'Pressure is used to make you act within hours.',
    ],
  },
  {
    title: 'How to recognise recruitment fees',
    points: [
      'Genuine employers do not charge candidates to apply, interview, register, train or receive a laptop.',
      'Watch for words like "registration fee", "training fee", "security deposit", "laptop deposit" and "processing fee".',
      'A promise that the fee will be refunded after you join does not make it safe.',
    ],
  },
  {
    title: 'Never share OTPs or bank details with recruiters',
    points: [
      'An OTP, UPI PIN, ATM PIN, CVV or net banking password is never needed to start a job.',
      'Do not send Aadhaar, PAN or passport copies in an early chat. Onboarding is done through the company\'s official process.',
    ],
  },
  {
    title: 'How to verify a company through its official website',
    points: [
      'Type the company\'s web address yourself, or find it through a search. Do not use a link from the message.',
      'Check the careers page for the same role, and find the recruiter on the company\'s own site or staff list.',
      'Call the company\'s phone number from its official website, not the number in the message.',
    ],
  },
  {
    title: 'What to do after sending money',
    points: [
      'Stop all further payments, even if you are told a small "last" payment will unlock the job.',
      'Save every screenshot, transaction ID, phone number and chat.',
      'Call the cybercrime helpline 1930 as soon as possible, and report at cybercrime.gov.in.',
      'Tell your bank immediately. Banks can sometimes stop or flag a payment if you act quickly.',
    ],
  },
];

export default function LearnPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Emergency reporting: separate from awareness */}
      <section aria-labelledby="emergency-heading" className="rounded-2xl border-2 border-scam/50 bg-scam/10 p-6 sm:p-8">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-scam">
          <ShieldAlert size={16} aria-hidden="true" /> Emergency reporting
        </p>
        <h1 id="emergency-heading" className="mt-2 text-2xl font-bold text-white sm:text-3xl">Already paid or shared details?</h1>
        <p className="mt-3 text-text">Act now. Reporting quickly gives the best chance of stopping a payment.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <a href="tel:1930" className="flex items-center justify-between rounded-xl border border-line bg-ink p-4 hover:border-scam">
            <span>
              <span className="block text-sm text-muted">Cybercrime helpline (India)</span>
              <span className="text-2xl font-bold text-white">1930</span>
            </span>
            <Phone className="text-scam" aria-hidden="true" />
          </a>
          <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-line bg-ink p-4 hover:border-scam">
            <span>
              <span className="block text-sm text-muted">Official reporting portal</span>
              <span className="font-semibold text-white">cybercrime.gov.in</span>
            </span>
            <ExternalLink className="text-scam" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* General awareness */}
      <section className="mt-12" aria-labelledby="awareness-heading">
        <p className="eyebrow">General awareness</p>
        <h2 id="awareness-heading" className="mt-2 text-3xl font-bold text-white">Learn to spot fake offers</h2>
        <p className="mt-3 text-muted">This is general guidance, not legal advice. When in doubt, pause and verify.</p>
        <div className="mt-8 space-y-5">
          {AWARENESS.map((section) => (
            <article key={section.title} className="surface p-6">
              <h3 className="text-lg font-semibold text-white">{section.title}</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-text">
                {section.points.map((point) => <li key={point}>{point}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
