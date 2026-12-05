export type Verdict = 'SCAM' | 'RISKY' | 'SAFE-LOOKING';

export interface RedFlag {
  title: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  source: 'rule' | 'domain' | 'ai' | 'ml';
  ruleId: string;
  evidence?: string;
}

export interface DetectionMethod {
  name: string;
  status: 'used' | 'unavailable' | 'skipped' | 'not_applicable' | 'not_verified';
  detail: string;
}

export interface DomainInfo {
  host: string;
  source: 'email' | 'link';
  freeEmail: boolean;
  classification: string;
  brand: string | null;
}

export interface AnalysisResult {
  verdict: Verdict;
  riskLevel: 'High' | 'Medium' | 'Low';
  headline: string | null;
  explanation: string;
  redFlags: RedFlag[];
  recommendedAction: string;
  emergencyNote: string | null;
  disclaimer: string;
  detectionMethods: DetectionMethod[];
  companyInfo: { status: string; detail: string; domains: DomainInfo[] };
  aiSummary: string | null;
  inputType: 'text' | 'image' | 'url' | 'voice';
  extractedText?: string;
  note?: string;
  analysedAt: string;
}

export interface CompanyReport {
  checks: {
    domainExtracted: string | null;
    emailDomain: string | null;
    freeEmailProvider: boolean | null;
    lookalikeDomain: { brand?: string } | null;
    domainRegistrationAge: { status: string; detail: string };
    officialWebsiteComparison: { status: string; detail: string };
  };
  indicators: { id: string; severity: string; title: string; detail: string }[];
  note: string;
}

export interface QuizQuestion {
  id: string;
  offer: string;
}

export interface QuizAnswerResult {
  questionId: string;
  yourAnswer: 'real' | 'fake';
  correct: boolean;
  isFake: boolean;
  redFlags: string[];
  explanation: string;
}

export interface WhatsAppSimulation {
  simulated: true;
  label: string;
  reply: string;
}

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(message: string, code = 'ERROR', status = 0) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

const API_BASE = `${import.meta.env.VITE_API_BASE_URL ?? ''}/api`;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    // credentials: 'include' sends the HttpOnly session cookie on every request.
    response = await fetch(`${API_BASE}${path}`, { credentials: 'include', ...init });
  } catch {
    throw new ApiError(
      'We could not reach the Youth Fraud Shield server. Check your connection, or try again later.',
      'NETWORK'
    );
  }

  const json = await response.json().catch(() => null);
  if (!response.ok || !json?.success) {
    throw new ApiError(
      json?.error?.message ?? `The request failed (status ${response.status}).`,
      json?.error?.code ?? 'HTTP_ERROR',
      response.status
    );
  }
  return json.data as T;
}

function postJson<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export interface AuthUser {
  email: string;
  fullName?: string | null;
}

export const api = {
  me: () => request<{ user: AuthUser }>('/auth/me'),

  login: (email: string, password: string, rememberMe: boolean) =>
    postJson<{ user: AuthUser }>('/auth/login', { email, password, rememberMe }),

  register: (input: { fullName: string; email: string; password: string; acceptTerms: true }) =>
    postJson<{ user: AuthUser }>('/auth/register', input),

  logout: () => postJson<{ loggedOut: true }>('/auth/logout', {}),

  analyzeText: (text: string) => postJson<AnalysisResult>('/analyze/text', { text }),

  analyzeUrl: (url: string) => postJson<AnalysisResult>('/analyze/url', { url }),

  analyzeImage: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return request<AnalysisResult>('/analyze/image', { method: 'POST', body: form });
  },

  checkCompany: (input: { companyName?: string; websiteUrl?: string; email?: string }) =>
    postJson<CompanyReport>('/company/check', input),

  getQuizRound: () => request<{ questions: QuizQuestion[] }>('/quiz/questions'),

  submitQuizAnswer: (questionId: string, answer: 'real' | 'fake') =>
    postJson<{ score: number; total: number; results: QuizAnswerResult[] }>('/quiz/submit', {
      answers: [{ questionId, answer }],
    }),

  simulateWhatsApp: (message: string) => postJson<WhatsAppSimulation>('/whatsapp/simulate', { message }),
};
