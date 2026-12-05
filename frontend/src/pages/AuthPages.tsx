import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../services/api';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DASHBOARD = '/check';

/** Client-side rules mirror the server. The server still checks everything. */
export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return 'Enter your email address.';
  if (!EMAIL_RE.test(v)) return 'Enter a valid email address.';
  return null;
}

export function validatePasswordForSignup(value: string): string | null {
  if (!value) return 'Create a password.';
  if (value.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) return 'Use at least one letter and one number.';
  return null;
}

/** Shared layout: brand panel on large screens, form card on every screen. */
function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[calc(100vh-8rem)] max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_440px] lg:gap-16 lg:py-16">
      <aside className="hidden lg:block" aria-hidden="true">
        <span className="grid h-12 w-12 place-items-center rounded-xl border border-brand/30 bg-brand/10 text-brand">
          <ShieldCheck size={24} />
        </span>
        <p className="mt-6 font-display text-3xl font-extrabold leading-tight text-white">
          Verify before you<br />commit to an offer.
        </p>
        <ul className="mt-8 space-y-4 text-muted">
          {['Check offers you receive by text, email or screenshot', 'Get a clear SCAM, RISKY or SAFE-LOOKING verdict', 'Your password is stored only as a secure hash'].map((t) => (
            <li key={t} className="flex gap-3">
              <Check size={18} className="mt-0.5 shrink-0 text-brand-light" /> {t}
            </li>
          ))}
        </ul>
      </aside>

      <div className="mx-auto w-full max-w-md">
        <h1 className="font-display text-3xl font-extrabold text-white">{title}</h1>
        <p className="mt-2 text-muted">{subtitle}</p>
        <div className="mt-8">{children}</div>
        <p className="mt-6 text-center text-sm text-muted">{footer}</p>
      </div>
    </div>
  );
}

function PasswordInput({
  id, value, onChange, autoComplete, placeholder, invalid, describedBy,
}: {
  id: string; value: string; onChange: (v: string) => void; autoComplete: string; placeholder: string; invalid: boolean; describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        placeholder={placeholder}
        className="input pr-12"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted transition hover:bg-panel-2 hover:text-white"
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p id={id} className="mt-2 text-sm text-scam">{message}</p>;
}

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? DASHBOARD;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to={DASHBOARD} replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const next = { email: validateEmail(email) ?? undefined, password: password ? undefined : 'Enter your password.' };
    setErrors(next);
    if (next.email || next.password) return;
    setSubmitting(true);
    try {
      await login(email.trim(), password, rememberMe);
      navigate(from, { replace: true });
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to check offers and review your results."
      footer={<>New to Youth Fraud Shield? <Link to="/signup" className="font-semibold text-brand-light hover:underline">Create an account</Link></>}
    >
      <form onSubmit={submit} noValidate className="surface space-y-5 p-6 sm:p-8">
        <div>
          <label htmlFor="login-email" className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
            <Mail size={16} aria-hidden="true" /> Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            className="input"
            placeholder="you@example.com"
          />
          <FieldError id="login-email-error" message={errors.email} />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="login-password" className="flex items-center gap-2 text-sm font-semibold text-white">
              <Lock size={16} aria-hidden="true" /> Password
            </label>
            <Link to="/forgot-password" className="text-sm font-medium text-brand-light hover:underline">Forgot password?</Link>
          </div>
          <PasswordInput
            id="login-password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            placeholder="Your password"
            invalid={Boolean(errors.password)}
            describedBy={errors.password ? 'login-password-error' : undefined}
          />
          <FieldError id="login-password-error" message={errors.password} />
        </div>

        <label className="flex cursor-pointer items-center gap-3 text-sm text-text">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 accent-[#2878ff]"
          />
          Remember me on this device
        </label>

        {formError && (
          <div role="alert" className="rounded-xl border border-scam/40 bg-scam/10 p-3 text-sm text-text">{formError}</div>
        )}

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthShell>
  );
}

export function SignupPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to={DASHBOARD} replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const next: Record<string, string | undefined> = {
      fullName: fullName.trim().length < 2 ? 'Enter your full name.' : undefined,
      email: validateEmail(email) ?? undefined,
      password: validatePasswordForSignup(password) ?? undefined,
      confirm: confirm !== password ? 'The passwords do not match.' : undefined,
      terms: terms ? undefined : 'Please accept the terms to create an account.',
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setSubmitting(true);
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), password, acceptTerms: true });
      navigate(DASHBOARD, { replace: true });
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Save your checks and get protected before your next application."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-brand-light hover:underline">Log in</Link></>}
    >
      <form onSubmit={submit} noValidate className="surface space-y-5 p-6 sm:p-8">
        <div>
          <label htmlFor="signup-name" className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
            <User size={16} aria-hidden="true" /> Full name
          </label>
          <input id="signup-name" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} aria-invalid={Boolean(errors.fullName)} className="input" placeholder="Your full name" />
          <FieldError id="signup-name-error" message={errors.fullName} />
        </div>

        <div>
          <label htmlFor="signup-email" className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
            <Mail size={16} aria-hidden="true" /> Email address
          </label>
          <input id="signup-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(errors.email)} className="input" placeholder="you@example.com" />
          <FieldError id="signup-email-error" message={errors.email} />
        </div>

        <div>
          <label htmlFor="signup-password" className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
            <Lock size={16} aria-hidden="true" /> Password
          </label>
          <PasswordInput
            id="signup-password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            invalid={Boolean(errors.password)}
            describedBy="signup-password-hint"
          />
          <p id="signup-password-hint" className="mt-2 text-xs text-muted">8 characters or more, with one letter and one number.</p>
          <FieldError id="signup-password-error" message={errors.password} />
        </div>

        <div>
          <label htmlFor="signup-confirm" className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
            <Lock size={16} aria-hidden="true" /> Confirm password
          </label>
          <PasswordInput id="signup-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Type your password again" invalid={Boolean(errors.confirm)} />
          <FieldError id="signup-confirm-error" message={errors.confirm} />
        </div>

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm text-text">
            <input
              type="checkbox"
              checked={terms}
              onChange={(e) => setTerms(e.target.checked)}
              aria-invalid={Boolean(errors.terms)}
              aria-describedby={errors.terms ? 'signup-terms-error' : undefined}
              className="mt-1 h-4 w-4 accent-[#2878ff]"
            />
            <span>I agree to the <Link to="/terms" className="font-semibold text-brand-light hover:underline">Terms</Link> and <Link to="/privacy" className="font-semibold text-brand-light hover:underline">Privacy Policy</Link>.</span>
          </label>
          <FieldError id="signup-terms-error" message={errors.terms} />
        </div>

        {formError && (
          <div role="alert" className="rounded-xl border border-scam/40 bg-scam/10 p-3 text-sm text-text">{formError}</div>
        )}

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
          {submitting ? 'Creating your account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}

/**
 * The app has no email service yet, so password reset cannot be done here.
 * This page says so plainly instead of accepting a request it cannot act on.
 */
export function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Password reset by email is not set up in this version."
      footer={<Link to="/login" className="inline-flex items-center gap-2 font-semibold text-brand-light hover:underline"><ArrowLeft size={14} aria-hidden="true" /> Back to login</Link>}
    >
      <div className="surface space-y-4 p-6 sm:p-8">
        <p className="text-text">
          Reset emails need an email service, which this prototype does not have yet. Your password is stored only as a secure hash, so it cannot be shown to anyone, including us.
        </p>
        <p className="text-muted">
          For now, you can create a new account with another email address, or ask the project team to help with your existing account.
        </p>
        <Link to="/signup" className="btn-secondary w-full">Create a new account</Link>
      </div>
    </AuthShell>
  );
}
