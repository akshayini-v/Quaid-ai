import { ShieldCheck } from 'lucide-react';

/**
 * Hero visual: an offer letter passing through a shield scanner.
 * Pure CSS and SVG. It shows a sample analysis and is not a live result.
 */
export default function ShieldVisual() {
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
      <div className="absolute -inset-8 -z-10 rounded-[2rem] bg-[radial-gradient(closest-side,rgba(40,120,255,0.22),transparent)]" />

      <div className="surface relative overflow-hidden p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
            <span className="h-2 w-2 rounded-full bg-brand-light" /> Offer letter
          </div>
          <span className="rounded-full border border-scam/40 bg-scam/10 px-2.5 py-0.5 text-xs font-bold text-scam">Flagged</span>
        </div>

        <div className="relative mt-4 space-y-3 text-sm">
          <div className="h-2.5 w-2/3 rounded bg-line" />
          <div className="h-2.5 w-full rounded bg-line/80" />
          <div className="rounded-md border border-scam/40 bg-scam/10 px-3 py-2 text-text">
            Pay a <span className="font-semibold text-scam">registration fee of Rs 1,999</span> to confirm your seat.
          </div>
          <div className="h-2.5 w-5/6 rounded bg-line/80" />
          <div className="h-2.5 w-1/2 rounded bg-line" />
          <div className="absolute inset-x-0 top-0 h-10 animate-[scan_3.5s_ease-in-out_infinite] bg-gradient-to-b from-brand/0 via-brand/25 to-brand/0" />
        </div>

        <div className="mt-6 flex items-center gap-4 rounded-xl border border-line bg-ink/60 p-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
            <ShieldCheck size={26} />
          </span>
          <div>
            <p className="text-xs uppercase tracking-wider text-muted">Verdict</p>
            <p className="font-display text-lg font-extrabold text-scam">SCAM</p>
            <p className="text-xs text-muted">Upfront fee requested before recruitment</p>
          </div>
        </div>
      </div>
    </div>
  );
}
