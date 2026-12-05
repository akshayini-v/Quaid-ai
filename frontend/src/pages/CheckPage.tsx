import { useEffect, useRef, useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileImage, Globe, ImagePlus, Link2, Trash2, X, FileText, PlayCircle } from 'lucide-react';
import AnalysisLoader from '../components/AnalysisLoader';
import { api, ApiError } from '../services/api';
import { SAMPLE_SCENARIOS, SAMPLE_URL } from '../data/samples';

type Mode = 'text' | 'image' | 'url';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_TEXT = 10000;

const MODES: { id: Mode; label: string; icon: typeof FileText }[] = [
  { id: 'text', label: 'Paste text', icon: FileText },
  { id: 'image', label: 'Upload screenshot', icon: FileImage },
  { id: 'url', label: 'Enter website link', icon: Globe },
];

/** Client-side checks give quick feedback. The server validates everything again. */
export function validateImageFile(file: File): string | null {
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    return 'Unsupported file type. Please upload a JPG, JPEG or PNG screenshot.';
  }
  if (file.size > MAX_IMAGE_BYTES) return 'That image is larger than 5 MB. Please upload a smaller screenshot.';
  return null;
}

export function validateWebsite(value: string): string | null {
  const raw = value.trim();
  if (!raw) return 'Please enter a website address.';
  if (/\s/.test(raw)) return 'Enter a valid website address, such as https://example.com';
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) throw new Error('bad');
  } catch {
    return 'Enter a valid website address, such as https://example.com';
  }
  return null;
}

export default function CheckPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('text');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const finish = (result: unknown) => navigate('/results', { state: { result } });

  const fail = (err: unknown) => {
    setLoading(false);
    setError(err instanceof ApiError || err instanceof Error ? err.message : 'Something went wrong. Please try again.');
  };

  const runText = async (value: string) => {
    setError(null);
    setLoading(true);
    try {
      finish(await api.analyzeText(value));
    } catch (err) {
      fail(err);
    }
  };

  const submitText = () => {
    const value = text.trim();
    if (!value) return setError('Please paste the offer text.');
    if (value.length < 10) return setError('The offer text is too short. Paste the full message (at least 10 characters).');
    if (value.length > MAX_TEXT) return setError('The offer text is too long. Please paste the main part (10,000 characters maximum).');
    void runText(value);
  };

  const chooseFile = (candidate: File | undefined) => {
    if (!candidate) return;
    const problem = validateImageFile(candidate);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setFile(candidate);
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files?.[0]);
  };

  const submitImage = async () => {
    if (!file) return setError('Please choose a screenshot first.');
    setError(null);
    setLoading(true);
    try {
      finish(await api.analyzeImage(file));
    } catch (err) {
      fail(err);
    }
  };

  const submitUrl = async () => {
    const problem = validateWebsite(url);
    if (problem) return setError(problem);
    setError(null);
    setLoading(true);
    try {
      finish(await api.analyzeUrl(url.trim()));
    } catch (err) {
      fail(err);
    }
  };

  const clearAll = () => {
    setText('');
    setUrl('');
    setFile(null);
    setPreview(null);
    setError(null);
    if (fileInput.current) fileInput.current.value = '';
  };

  const loadSample = (id: string) => {
    const sample = SAMPLE_SCENARIOS.find((s) => s.id === id);
    if (!sample) return;
    setMode('text');
    setText(sample.text);
    void runText(sample.text);
  };

  const loadSampleUrl = () => {
    setMode('url');
    setUrl(SAMPLE_URL);
    setError(null);
    setLoading(true);
    api
      .analyzeUrl(SAMPLE_URL)
      .then(finish)
      .catch(fail);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="eyebrow">Offer checker</p>
      <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">Check a job or internship offer</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Paste the message, upload a screenshot or enter the website. We look for known red flags and explain why. The offer is never stored.
      </p>

      {/* Demo mode */}
      <section className="surface mt-8 p-5" aria-labelledby="demo-heading">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="demo-heading" className="flex items-center gap-2 font-semibold text-white">
            <PlayCircle size={18} className="text-brand" aria-hidden="true" /> Demo mode
          </h2>
          <p className="text-sm text-muted">Sample offers are fictional. One click runs the full check.</p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_SCENARIOS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={loading}
              onClick={() => loadSample(sample.id)}
              className="rounded-xl border border-line bg-ink px-4 py-3 text-left text-sm transition hover:border-brand disabled:opacity-50"
            >
              <span className="block font-semibold text-white">{sample.shortLabel}</span>
              <span className="mt-0.5 block text-xs text-muted">{sample.kind} example</span>
            </button>
          ))}
          <button
            type="button"
            disabled={loading}
            onClick={loadSampleUrl}
            className="rounded-xl border border-line bg-ink px-4 py-3 text-left text-sm transition hover:border-brand disabled:opacity-50"
          >
            <span className="block font-semibold text-white">Demo 4: Look-alike link</span>
            <span className="mt-0.5 block text-xs text-muted">Website check</span>
          </button>
        </div>
      </section>

      <div className="surface mt-6 p-5 sm:p-7">
        {loading ? (
          <AnalysisLoader />
        ) : (
          <>
            <div role="tablist" aria-label="Input type" className="grid grid-cols-1 gap-2 rounded-xl bg-ink p-1 sm:grid-cols-3">
              {MODES.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={mode === id}
                  aria-controls={`panel-${id}`}
                  id={`tab-${id}`}
                  type="button"
                  onClick={() => {
                    setMode(id);
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                    mode === id ? 'bg-brand text-white' : 'text-muted hover:text-white'
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>

            {mode === 'text' && (
              <div role="tabpanel" id="panel-text" aria-labelledby="tab-text" className="mt-6">
                <label htmlFor="offer-text" className="mb-2 block text-sm font-semibold text-white">
                  Paste the job or internship offer
                </label>
                <textarea
                  id="offer-text"
                  rows={9}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Paste the full message, email or offer letter text here…"
                  className="input min-h-[200px] resize-y leading-relaxed"
                  maxLength={MAX_TEXT + 500}
                />
                <div className="mt-2 flex items-center justify-between text-xs text-muted">
                  <span>{text.length.toLocaleString()} / {MAX_TEXT.toLocaleString()} characters</span>
                </div>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button type="button" className="btn-primary sm:flex-1" onClick={submitText} disabled={!text.trim()}>
                    Analyse offer
                  </button>
                  <button type="button" className="btn-secondary" onClick={clearAll}>
                    <Trash2 size={16} aria-hidden="true" /> Clear input
                  </button>
                </div>
              </div>
            )}

            {mode === 'image' && (
              <div role="tabpanel" id="panel-image" aria-labelledby="tab-image" className="mt-6">
                {!preview ? (
                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={onDrop}
                    className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
                      dragging ? 'border-brand bg-brand/5' : 'border-line hover:border-brand/60'
                    }`}
                  >
                    <ImagePlus size={36} className="text-brand" aria-hidden="true" />
                    <span className="font-semibold text-white">Drag a screenshot here, or click to choose one</span>
                    <span className="text-sm text-muted">JPG, JPEG or PNG · up to 5 MB</span>
                    <input
                      ref={fileInput}
                      type="file"
                      accept="image/jpeg,image/png"
                      className="sr-only"
                      onChange={(e) => chooseFile(e.target.files?.[0])}
                      aria-label="Upload screenshot"
                    />
                  </label>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_200px] sm:items-start">
                    <img src={preview} alt="Preview of the uploaded offer screenshot" className="max-h-80 w-full rounded-xl border border-line object-contain bg-ink" />
                    <div className="space-y-3">
                      <p className="text-sm text-muted">
                        <span className="font-semibold text-white">{file?.name}</span>
                        <br />
                        We read the text with OCR, show it to you, then check it. The image is not stored.
                      </p>
                      <button type="button" className="btn-primary w-full" onClick={submitImage}>
                        Analyse screenshot
                      </button>
                      <button
                        type="button"
                        className="btn-secondary w-full"
                        onClick={() => {
                          setFile(null);
                          setPreview(null);
                          if (fileInput.current) fileInput.current.value = '';
                        }}
                      >
                        <X size={16} aria-hidden="true" /> Remove image
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {mode === 'url' && (
              <div role="tabpanel" id="panel-url" aria-labelledby="tab-url" className="mt-6">
                <label htmlFor="offer-url" className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
                  <Link2 size={16} aria-hidden="true" /> Company or job website address
                </label>
                <input
                  id="offer-url"
                  type="text"
                  inputMode="url"
                  autoComplete="off"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://company-careers.example"
                  className="input"
                />
                <p className="mt-2 text-xs text-muted">We check the address only. We do not open the website.</p>
                <button type="button" className="btn-primary mt-5 w-full" onClick={submitUrl} disabled={!url.trim()}>
                  Analyse website
                </button>
              </div>
            )}

            {error && (
              <div role="alert" className="mt-5 flex items-start gap-3 rounded-xl border border-scam/40 bg-scam/10 p-4 text-sm text-text">
                <span>{error}</span>
              </div>
            )}
          </>
        )}
      </div>

      <p className="mt-6 text-sm text-muted">
        Safe-looking means no known red flags were detected. It does not guarantee that the offer is genuine.
      </p>
    </div>
  );
}
