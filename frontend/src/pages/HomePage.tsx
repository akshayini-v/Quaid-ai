import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Building2, ListChecks, Search, ShieldAlert, Sparkles } from 'lucide-react';
import VerdictBadge from '../components/VerdictBadge';
import { api, ApiError, type AnalysisResult } from '../services/api';
import { SAMPLE_SCENARIOS } from '../data/samples';

const FEATURES = [
  {
    icon: Search,
    title: 'Detect fake offers',
    text: 'Spot payment requests, pressure tactics, unrealistic pay and suspicious wording in offers.',
  },
  {
    icon: Building2,
    title: 'Verify company and domain',
    text: 'Check sender addresses and links for look-alike spellings and free email use. We tell you what could not be verified.',
  },
  {
    icon: ListChecks,
    title: 'Know what to do next',
    text: 'Get one clear next step, and a helpline and reporting route if you have already paid.',
  },
];

const STEPS = [
  { n: 1, title: 'Submit the offer', text: 'Paste the message, upload a screenshot or enter the website address.' },
  { n: 2, title: 'Our detection engine analyses it', text: 'Rules check red flags, the sender and links, and an optional AI review explains the wording.' },
  { n: 3, title: 'Receive a verdict and next action', text: 'You get SCAM, RISKY or SAFE-LOOKING, the reasons, and one step to take.' },
];

const PREVIEW_SAMPLE = SAMPLE_SCENARIOS[0].text;

export default function HomePage() {
  const [previewText, setPreviewText] = useState(PREVIEW_SAMPLE);
  const [preview, setPreview] = useState<AnalysisResult | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const runPreview = async () => {
    setPreviewLoading(true);
    setPreviewError(null);
    try {
      setPreview(await api.analyzeText(previewText.trim()));
    } catch (err) {
      setPreview(null);
      setPreviewError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setPreviewLoading(false);
    }
  };

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 -top-32 h-96 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.18),transparent_60%)]" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-20 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-sm text-muted">
              <Sparkles size={14} className="text-brand" aria-hidden="true" /> Got a job offer? Forward it first.
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight text-white sm:text-5xl">
              Before You Trust That Job Offer, Check It.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Fake internship and job offers are becoming harder to identify. Check suspicious messages, links and offer letters before you pay or share personal information.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/check" className="btn-primary">
                Check an Offer <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/learn" className="btn-secondary">Learn to Spot Scams</Link>
            </div>
          </div>

          {/* Interactive preview */}
          <div className="surface p-5 sm:p-6" aria-label="Interactive preview">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-white">Quick check preview</p>
              <span className="text-xs text-muted">Runs the real checker</span>
            </div>
            <label htmlFor="preview-text" className="sr-only">Offer text to check</label>
            <textarea
              id="preview-text"
              rows={5}
              value={previewText}
              onChange={(e) => setPreviewText(e.target.value)}
              className="input mt-3 resize-none text-sm"
            />
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                className="btn-primary w-full sm:w-auto"
                onClick={runPreview}
                disabled={previewLoading || previewText.trim().length < 10}
              >
                {previewLoading ? 'Checking…' : 'Run quick check'}
              </button>
              <button type="button" className="text-sm text-brand hover:underline" onClick={() => setPreviewText(PREVIEW_SAMPLE)}>
                Load sample offer
              </button>
            </div>
            <div aria-live="polite" className="mt-4">
              {previewError && <p role="alert" className="text-sm text-scam">{previewError}</p>}
              {preview && (
                <div className="rounded-xl border border-line bg-ink p-4">
                  <VerdictBadge verdict={preview.verdict} size="sm" />
                  <p className="mt-3 font-semibold text-white">{preview.headline ?? 'No known red flags detected.'}</p>
                  {preview.redFlags[0] && <p className="mt-1 text-sm text-muted">{preview.redFlags[0].title}</p>}
                  <Link to="/check" className="mt-3 inline-block text-sm text-brand hover:underline">See the full result</Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Feature cards */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6" aria-labelledby="features-heading">
        <h2 id="features-heading" className="sr-only">Features</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article key={title} className="surface p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/15 text-brand">
                <Icon size={22} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 text-muted">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6" aria-labelledby="how-heading">
        <p className="eyebrow">How it works</p>
        <h2 id="how-heading" className="mt-2 text-3xl font-bold text-white">Three steps, one clear answer</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.n} className="surface p-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand text-sm font-bold text-white">{step.n}</span>
              <h3 className="mt-4 text-lg font-semibold text-white">{step.title}</h3>
              <p className="mt-2 text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Why + features */}
      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 lg:grid-cols-2" aria-labelledby="why-heading">
        <div className="surface p-6 sm:p-8">
          <p className="eyebrow">Why students need protection</p>
          <h2 id="why-heading" className="mt-2 text-2xl font-bold text-white">Fake offers target people who are new to hiring</h2>
          <p className="mt-4 text-muted">
            Students and fresh graduates often have no one to ask about a recruitment process. Fraudsters use that gap: they ask for a fee, a deposit or an OTP, and they rush the decision. Pausing to check is the strongest defence.
          </p>
        </div>
        <div className="surface p-6 sm:p-8">
          <p className="eyebrow">Key platform features</p>
          <ul className="mt-4 space-y-3 text-text">
            {[
              'Rule engine that works without any internet AI service',
              'Screenshot reading (OCR) and website-address checks',
              'Company and domain check with honest "Not verified" results',
              'Spot the Fake Offer quiz for placement training',
              'WhatsApp bot design for sharing warnings with friends',
            ].map((item) => (
              <li key={item} className="flex gap-3">
                <BadgeCheck size={18} className="mt-1 shrink-0 text-brand" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Sample result */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6" aria-labelledby="sample-heading">
        <p className="eyebrow">Example result</p>
        <h2 id="sample-heading" className="mt-2 text-3xl font-bold text-white">What a result looks like</h2>
        <div className="surface mt-6 border-2 border-scam/60 p-6 sm:p-8">
          <VerdictBadge verdict="SCAM" />
          <p className="mt-4 text-2xl font-bold text-white">Payment requested before recruitment.</p>
          <p className="mt-4 font-semibold text-white">Red flags</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-text">
            <li>The recruiter requests a ₹1,999 training fee.</li>
            <li>The sender uses a free Gmail address.</li>
            <li>The message pressures the applicant to pay within 24 hours.</li>
          </ol>
          <p className="mt-4 font-semibold text-white">Recommended action</p>
          <p className="mt-1 text-text">Do not pay. Visit the company's official careers website independently.</p>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="surface flex flex-col items-start gap-5 p-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-4">
            <ShieldAlert className="mt-1 shrink-0 text-brand" size={28} aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-white">Got an offer you are not sure about?</h2>
              <p className="mt-1 text-muted">Forward it first. It takes less than a minute.</p>
            </div>
          </div>
          <Link to="/check" className="btn-primary">Check an Offer <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </section>
    </>
  );
}
