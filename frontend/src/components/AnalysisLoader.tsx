import { Loader2 } from 'lucide-react';

/**
 * Shows what the server is checking while a request is in flight.
 * It does not show per-step progress or mark steps complete early: the server returns one result,
 * so every step is only shown as done when the response arrives.
 */
export const ANALYSIS_STAGES = [
  'Checking suspicious keywords',
  'Analysing payment requests',
  'Checking company information',
  'Reviewing domain signals',
  'Generating verdict',
];

export default function AnalysisLoader() {
  return (
    <div className="surface p-6 sm:p-8" role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        <Loader2 className="animate-spin text-brand" size={22} aria-hidden="true" />
        <p className="text-lg font-semibold text-white">Checking the offer…</p>
      </div>
      <p className="mt-2 text-sm text-muted">The server runs these checks together:</p>
      <ul className="mt-4 space-y-2">
        {ANALYSIS_STAGES.map((stage) => (
          <li key={stage} className="flex items-center gap-3 text-sm text-text">
            <span className="h-2 w-2 rounded-full bg-brand/70" aria-hidden="true" />
            {stage}
          </li>
        ))}
      </ul>
    </div>
  );
}
