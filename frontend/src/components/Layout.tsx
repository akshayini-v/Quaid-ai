import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/check', label: 'Offer Checker' },
  { to: '/company', label: 'Company Checker' },
  { to: '/#how-it-works', label: 'How It Works', hash: true },
  { to: '/learn', label: 'Awareness' },
];

export function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5 text-white" aria-label="Youth Fraud Shield home">
      <span className="grid h-9 w-9 place-items-center rounded-lg border border-brand/30 bg-brand/10 text-brand transition group-hover:border-brand/60">
        <ShieldCheck size={19} aria-hidden="true" />
      </span>
      <span className="font-display text-[0.82rem] font-extrabold tracking-[0.08em] sm:text-sm">YOUTH FRAUD SHIELD</span>
    </Link>
  );
}

/** Login / logout and the "Get Protected" call to action. Always reflects the server-confirmed session. */
function AccountActions({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link to="/login" onClick={onNavigate} className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-white">
          Login
        </Link>
        <Link to="/signup" onClick={onNavigate} className="inline-flex items-center rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600">
          Get Protected
        </Link>
      </div>
    );
  }

  const onLogout = async () => {
    setBusy(true);
    try {
      await logout();
    } finally {
      setBusy(false);
      onNavigate?.();
      navigate('/');
    }
  };

  return (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-[160px] truncate text-sm text-muted xl:inline" title={user.email}>
        {user.fullName ?? user.email}
      </span>
      <button
        type="button"
        onClick={onLogout}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-medium text-text transition hover:border-brand hover:text-white disabled:opacity-50"
      >
        <LogOut size={14} aria-hidden="true" /> {busy ? 'Logging out…' : 'Log out'}
      </button>
    </div>
  );
}

function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the mobile menu after navigating.
  useEffect(() => setOpen(false), [location.pathname, location.hash]);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `relative rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'text-white after:absolute after:inset-x-3 after:-bottom-px after:h-px after:bg-brand' : 'text-muted hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((item) =>
            item.hash ? (
              <a key={item.to} href={item.to} className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-white">
                {item.label}
              </a>
            ) : (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                {item.label}
              </NavLink>
            )
          )}
        </nav>

        <div className="hidden lg:block">
          <AccountActions />
        </div>

        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-lg border border-line text-text lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" className="border-t border-line bg-ink px-4 pb-6 pt-3 lg:hidden" aria-label="Mobile">
          <ul className="flex flex-col gap-1">
            {NAV.map((item) => (
              <li key={item.to}>
                {item.hash ? (
                  <a href={item.to} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 text-base text-text hover:bg-panel">
                    {item.label}
                  </a>
                ) : (
                  <NavLink to={item.to} end={item.end} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 text-base text-text hover:bg-panel">
                    {item.label}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-line pt-4">
            <AccountActions onNavigate={() => setOpen(false)} />
          </div>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const columns = [
    {
      title: 'Product',
      links: [
        { to: '/about', label: 'About Youth Fraud Shield' },
        { to: '/check', label: 'Offer Checker' },
        { to: '/learn', label: 'Awareness Centre' },
      ],
    },
    {
      title: 'Legal and support',
      links: [
        { to: '/privacy', label: 'Privacy Policy' },
        { to: '/terms', label: 'Terms' },
        { to: '/contact', label: 'Contact' },
      ],
    },
  ];

  return (
    <footer className="mt-24 border-t border-line bg-panel/50">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Helping students and first-time job seekers check internship and job offers before they pay or share personal details.
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-sm font-semibold text-white">{col.title}</p>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm text-muted transition hover:text-white">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Youth Fraud Shield is a hackathon prototype. It flags warning signs and does not verify companies.</p>
          <p>
            Cybercrime helpline <a href="tel:1930" className="font-semibold text-text hover:underline">1930</a> ·{' '}
            <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer" className="font-semibold text-text hover:underline">cybercrime.gov.in</a>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-brand focus:px-3 focus:py-2">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
