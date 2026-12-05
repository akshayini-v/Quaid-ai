import { ShieldAlert, TriangleAlert, ShieldCheck } from 'lucide-react';
import type { Verdict } from '../services/api';

const STYLES: Record<Verdict, { label: string; className: string; Icon: typeof ShieldAlert }> = {
  SCAM: { label: 'SCAM', className: 'bg-scam/15 text-scam border-scam/40', Icon: ShieldAlert },
  RISKY: { label: 'RISKY', className: 'bg-risky/15 text-risky border-risky/40', Icon: TriangleAlert },
  'SAFE-LOOKING': {
    label: 'SAFE-LOOKING',
    className: 'bg-safe/15 text-safe border-safe/40',
    Icon: ShieldCheck,
  },
};

export function verdictStyle(verdict: Verdict) {
  return STYLES[verdict];
}

export default function VerdictBadge({ verdict, size = 'md' }: { verdict: Verdict; size?: 'sm' | 'md' }) {
  const { label, className, Icon } = STYLES[verdict];
  const sizing = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-bold tracking-wide ${sizing} ${className}`}>
      <Icon size={size === 'sm' ? 14 : 16} aria-hidden="true" />
      {label}
    </span>
  );
}
