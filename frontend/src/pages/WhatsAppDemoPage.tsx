import { useState, type FormEvent } from 'react';
import { Send, TriangleAlert } from 'lucide-react';
import { api, ApiError } from '../services/api';
import { SAMPLE_SCENARIOS } from '../data/samples';

interface Turn {
  from: 'you' | 'bot';
  text: string;
  label?: string;
}

export default function WhatsAppDemoPage() {
  const [message, setMessage] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [loading, setLoading] = useState(false);

  const send = async (text: string) => {
    const value = text.trim();
    if (!value || loading) return;
    setTurns((t) => [...t, { from: 'you', text: value }]);
    setMessage('');
    setLoading(true);
    try {
      const data = await api.simulateWhatsApp(value);
      setTurns((t) => [...t, { from: 'bot', text: data.reply, label: data.label }]);
    } catch (err) {
      setTurns((t) => [
        ...t,
        { from: 'bot', text: err instanceof ApiError ? err.message : 'Something went wrong. Please try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(message);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="eyebrow">WhatsApp bot</p>
      <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">WhatsApp demo</h1>
      <p role="note" className="mt-4 flex gap-3 rounded-xl border border-risky/40 bg-risky/10 p-4 text-sm text-text">
        <TriangleAlert size={18} className="mt-0.5 shrink-0 text-risky" aria-hidden="true" />
        <span>
          <strong className="text-white">DEMO MODE.</strong> This page runs the same engine as the WhatsApp bot. No real WhatsApp message is sent. A live bot needs a Twilio WhatsApp Sandbox connection (see the README).
        </span>
      </p>

      <div className="surface mt-6 flex min-h-[320px] flex-col p-4 sm:p-6">
        <div className="flex-1 space-y-3" aria-live="polite">
          {turns.length === 0 && (
            <p className="text-sm text-muted">Forward a job offer, or try a sample below.</p>
          )}
          {turns.map((turn, i) => (
            <div key={i} className={`flex ${turn.from === 'you' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${turn.from === 'you' ? 'bg-brand text-white' : 'border border-line bg-ink text-text'}`}>
                {turn.label && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-risky">{turn.label}</p>}
                {turn.text}
              </div>
            </div>
          ))}
          {loading && <p className="text-sm text-muted">Checking the message…</p>}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {SAMPLE_SCENARIOS.map((s) => (
            <button key={s.id} type="button" disabled={loading} onClick={() => send(s.text)} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-text hover:border-brand disabled:opacity-50">
              {s.shortLabel}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="mt-4 flex gap-2">
          <label htmlFor="wa-message" className="sr-only">Message to the bot</label>
          <textarea
            id="wa-message"
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Paste an offer message…"
            className="input min-h-[52px] resize-none text-sm"
          />
          <button type="submit" className="btn-primary px-4" disabled={loading || message.trim().length < 10} aria-label="Send message">
            <Send size={18} aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
