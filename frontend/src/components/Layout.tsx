import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, ShieldCheck, X } from 'lucide-react';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/check', label: 'Check an Offer' },
  { to: '/#how-it-works', label: 'How It Works', hash: true },
  { to: '/learn', label: 'Learn' },
  { to: '/about', label: 'About' },
];

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-bold text-white" aria-label="Youth Fraud Shield home">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand/15 text-brand">
        <ShieldCheck size={20} aria-hidden="true" />
      </span>
      <span className="text-base sm:text-lg">Youth Fraud Shield</span>
    </Link>
  );
}

function Navbar() {
  const [open, setOpen] = useState(false);
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'text-white bg-panel-2' : 'text-muted hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-ink/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) =>
            item.hash ? (
              <a key={item.to} href={item.to} className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-white">
                {item.label}
              </a>
            ) : (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                {item.label}
              </NavLink>
            )
          )}
        </nav>
        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-lg border border-line text-text md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" className="border-t border-line bg-ink px-4 py-3 md:hidden" aria-label="Mobile">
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
        </nav>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-panel/40">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-muted">
            Helping students and first-time job seekers check offers before they pay or share personal details.
          </p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Emergency reporting (India)</p>
          <p className="mt-2 text-muted">
            Cybercrime helpline: <a className="font-semibold text-text underline" href="tel:1930">1930</a>
          </p>
          <p className="text-muted">
            Portal:{' '}
            <a className="text-brand underline" href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">
              cybercrime.gov.in
            </a>
          </p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Important</p>
          <p className="mt-2 text-muted">
            Youth Fraud Shield flags warning signs. It does not verify companies, and a safe-looking result does not guarantee an offer is genuine.
          </p>
        </div>
      </div>
      <div className="border-t border-line py-4 text-center text-xs text-muted">
        Youth Fraud Shield · Demo product for a hackathon. Company names in examples are fictional.
      </div>
    </footer>
  );
}

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-brand focus:px-3 focus:py-2">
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
