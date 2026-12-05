import { useState, type FormEvent } from 'react';
import { AlertTriangle, Info, Search } from 'lucide-react';
import { api, ApiError, type CompanyReport } from '../services/api';

export default function CompanyPage() {
  const [companyName, setCompanyName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [email, setEmail] = useState('');
  const [report, setReport] = useState<CompanyReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!companyName.trim() && !websiteUrl.trim() && !email.trim()) {
      setError('Enter a company name, a website or an email address to check.');
      return;
    }
    setLoading(true);
    try {
      setReport(
        await api.checkCompany({
          companyName: companyName.trim() || undefined,
          websiteUrl: websiteUrl.trim() || undefined,
          email: email.trim() || undefined,
        })
      );
    } catch (err) {
      setReport(null);
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const c = report?.checks;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="eyebrow">Company and domain</p>
      <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Check the company and its website</h1>
      <p className="mt-3 max-w-2xl text-muted">
        We compare spelling and domains with a small reference list. A warning means "check this yourself". It is not proof that a company is fraudulent, and a professional-looking website is not proof that it is genuine.
      </p>

      <form onSubmit={submit} className="surface mt-8 space-y-5 p-5 sm:p-7" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="company-name" className="mb-2 block text-sm font-semibold text-white">Company name</label>
            <input id="company-name" className="input" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Stillwater Labs Pvt Ltd" />
          </div>
          <div>
            <label htmlFor="company-website" className="mb-2 block text-sm font-semibold text-white">Website address</label>
            <input id="company-website" className="input" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="e.g. company-careers.example" />
          </div>
        </div>
        <div>
          <label htmlFor="company-email" className="mb-2 block text-sm font-semibold text-white">Recruiter email address</label>
          <input id="company-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. hr@company.example" />
        </div>
        <button type="submit" className="btn-primary w-full sm:w-auto" disabled={loading}>
          <Search size={18} aria-hidden="true" /> {loading ? 'Checking…' : 'Check company'}
        </button>
        {error && <p role="alert" className="text-sm text-scam">{error}</p>}
      </form>

      {report && c && (
        <section className="mt-8 space-y-5" aria-labelledby="report-heading">
          <h2 id="report-heading" className="text-xl font-bold text-white">Results</h2>

          {c.lookalikeDomain && (
            <div role="alert" className="flex gap-3 rounded-xl border border-risky/50 bg-risky/10 p-4 text-sm text-text">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-risky" aria-hidden="true" />
              <p>
                This domain looks similar to {c.lookalikeDomain.brand}'s name but is not in our reference list of official domains. Check it through the company's official website before you trust it.
              </p>
            </div>
          )}

          {report.indicators.length > 0 && (
            <ul className="space-y-3">
              {report.indicators.map((i) => (
                <li key={i.id + i.title} className="surface p-4">
                  <p className="font-semibold text-white">{i.title}</p>
                  <p className="mt-1 text-sm text-muted">{i.detail}</p>
                </li>
              ))}
            </ul>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="surface p-5">
              <p className="text-sm text-muted">Domain checked</p>
              <p className="mt-1 font-mono text-white">{c.domainExtracted ?? 'None provided'}</p>
            </div>
            <div className="surface p-5">
              <p className="text-sm text-muted">Free email provider</p>
              <p className="mt-1 text-white">
                {c.freeEmailProvider === null ? 'Not checked (no email entered)' : c.freeEmailProvider ? 'Yes. Companies usually use their own domain.' : 'No'}
              </p>
            </div>
            <div className="surface p-5">
              <p className="text-sm text-muted">Domain registration age</p>
              <p className="mt-1 font-semibold text-risky">Not verified</p>
              <p className="mt-1 text-sm text-muted">{c.domainRegistrationAge.detail}</p>
            </div>
            <div className="surface p-5">
              <p className="text-sm text-muted">Official website comparison</p>
              <p className="mt-1 font-semibold text-risky">{c.officialWebsiteComparison.status === 'matches_reference_list' ? 'Matches reference list' : 'Not verified'}</p>
              <p className="mt-1 text-sm text-muted">{c.officialWebsiteComparison.detail}</p>
            </div>
          </div>

          <p className="flex gap-2 rounded-xl border border-line bg-panel/60 p-4 text-sm text-muted">
            <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> {report.note}
          </p>
        </section>
      )}
    </div>
  );
}
