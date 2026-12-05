import { Link } from 'react-router-dom';
import { ArrowRight, Building2, FileWarning, ListChecks, Search, ShieldCheck, Phone, Globe } from 'lucide-react';
import ShieldVisual from '../components/ShieldVisual';
import WhatsAppSection from '../components/WhatsAppSection';

const FEATURES = [
  {
    icon: Search,
    title: 'Detect fake offers',
    text: 'Spot upfront fees, pressure tactics, unrealistic pay and suspicious wording in internship and job messages.',
  },
  {
    icon: Building2,
    title: 'Check the company and domain',
    text: 'Compare sender addresses and links for look-alike spellings and free email use. Results say clearly what could not be verified.',
  },
  {
    icon: ListChecks,
    title: 'Know what to do next',
    text: 'Get one clear next step, plus the helpline and reporting route if you have already paid or shared details.',
  },
];

const STEPS = [
  { n: '01', title: 'Submit the offer', text: 'Paste the message, upload a screenshot, or enter the website address.' },
  { n: '02', title: 'We analyse it', text: 'Rules check red flags, the sender and links. An optional AI review explains the wording.' },
  { n: '03', title: 'Get a verdict', text: 'You receive SCAM, RISKY or SAFE-LOOKING, the reasons, and one recommended action.' },
];

const AWARENESS = [
  {
    icon: FileWarning,
    title: 'How fake internship scams work',
    points: ['A message says you were selected, often without an interview.', 'You are asked to pay a fee to confirm your seat or receive a laptop.', 'Once paid, the contact often disappears.'],
  },
  {
    icon: ShieldCheck,
    title: 'Common warning signs',
    points: ['Registration, training or deposit fees before you start.', 'Guaranteed high pay for simple or part-time work.', 'Only Telegram or WhatsApp, or a free email address.'],
  },
  {
    icon: Globe,
    title: 'Safe job-search habits',
    points: ['Apply through the company’s official careers page you find yourself.', 'Never share an OTP, bank PIN or card details with a recruiter.', 'Ask for an official offer letter from the company domain.'],
  },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-hero relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-28 lg:pt-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/70 px-3.5 py-1.5 text-sm text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-light" /> Got a job offer? Forward it first.
            </p>
            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.1] text-white sm:text-5xl lg:text-[3.4rem]">
              Before You Accept That Job Offer, <span className="text-gradient">Check It.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              Fake internships and job offers are becoming increasingly sophisticated. Verify suspicious opportunities before you share documents, pay fees or accept an offer.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/check" className="btn-primary">
                Check an Offer <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a href="#how-it-works" className="btn-secondary">How It Works</a>
            </div>
            <p className="mt-6 text-sm text-muted">Offers are analysed and not stored. Safe-looking never guarantees an offer is genuine.</p>
          </div>
          <ShieldVisual />
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6" aria-labelledby="how-heading">
        <div className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 id="how-heading" className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">Three steps to a clear answer</h2>
        </div>
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.n} className="surface p-7">
              <span className="font-display text-sm font-bold text-brand-light">{step.n}</span>
              <h3 className="mt-4 text-xl font-semibold text-white">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6" aria-labelledby="features-heading">
        <h2 id="features-heading" className="sr-only">Features</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article key={title} className="surface p-7">
              <span className="grid h-11 w-11 place-items-center rounded-xl border border-brand/25 bg-brand/10 text-brand-light">
                <Icon size={21} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* WhatsApp */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <WhatsAppSection />
      </section>

      {/* Trust and awareness */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6" aria-labelledby="awareness-heading">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="eyebrow">Awareness</p>
            <h2 id="awareness-heading" className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">Know the warning signs</h2>
          </div>
          <Link to="/learn" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-light hover:underline">
            Open the Awareness Centre <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {AWARENESS.map(({ icon: Icon, title, points }) => (
            <article key={title} className="surface p-7">
              <Icon size={22} className="text-brand-light" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted">
                {points.map((p) => <li key={p} className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brand-light" />{p}</li>)}
              </ul>
            </article>
          ))}
        </div>

        <div className="mt-6 grid gap-5 rounded-2xl border border-scam/30 bg-scam/5 p-6 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:p-8">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-scam/15 text-scam"><Phone size={20} aria-hidden="true" /></span>
          <div>
            <p className="font-semibold text-white">Already paid or shared your details?</p>
            <p className="text-sm text-muted">Call the Indian cybercrime helpline now, then report the incident online.</p>
          </div>
          <div className="flex flex-col gap-2 text-sm sm:items-end">
            <a href="tel:1930" className="font-display text-xl font-extrabold text-white hover:underline">1930</a>
            <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer" className="font-semibold text-brand-light hover:underline">cybercrime.gov.in</a>
          </div>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="surface relative overflow-hidden p-8 sm:p-12">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-brand/15 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">Got an offer you are not sure about?</h2>
              <p className="mt-2 text-muted">Forward it first. Create an account and check it in under a minute.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link to="/signup" className="btn-primary">Get Protected</Link>
              <Link to="/check" className="btn-secondary">Check an Offer</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
