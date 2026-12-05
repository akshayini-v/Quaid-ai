---
title: Youth Fraud Shield
emoji: 🛡️
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# Youth Fraud Shield

> Got a job offer? Forward it first.

Youth Fraud Shield helps students, fresh graduates and first-time job seekers spot fake job and internship offers before they pay money or share personal information.

Paste an offer, upload a screenshot, or enter a website address. You get a **SCAM**, **RISKY** or **SAFE-LOOKING** verdict, the reasons, and one next action. The same engine powers a WhatsApp bot (Twilio Sandbox) and a demo page.

The rule engine works without any internet AI service. Gemini adds a contextual review when a key is configured.

---

## What is in this repository

```
quad ai/
├── backend/            Node.js + Express REST API and detection engine
│   ├── src/
│   │   ├── routes/ controllers/ middleware/ utils/
│   │   ├── services/
│   │   │   ├── ruleEngine.js        rule-based detection
│   │   │   ├── domainService.js     look-alike domains, free email, company checks
│   │   │   ├── geminiService.js     the only module that calls Gemini
│   │   │   ├── ocrService.js        screenshot text (Tesseract, local)
│   │   │   ├── voiceService.js      transcription architecture (Gemini)
│   │   │   ├── analysisService.js   combines the stages into a verdict
│   │   │   ├── quizService.js       quiz rounds and grading
│   │   │   └── whatsappService.js   WhatsApp reply formatting
│   │   └── data/
│   │       ├── jobScamRules.json    24 context-aware rules (categories A to H)
│   │       ├── referenceDomains.json brand and free-email reference lists
│   │       └── quizQuestions.json   fictional quiz offers (add more here)
│   └── tests/          54 automated tests, including a 20-offer dataset
├── frontend/           React + TypeScript + Vite + Tailwind CSS
│   └── src/pages/      Home, Offer Checker, Results, Company, Quiz, Learn, About, WhatsApp demo
└── docs/API.md         API reference
```

---

## Architecture

```
 Website (React)  ──┐                     ┌── Rule engine (rules JSON, context windows, negation)
                    ├──► Express REST API ├── Domain & sender checks (look-alike, free email)
 WhatsApp (Twilio) ─┘                     ├── Gemini review (optional, validated, timeout)
                                          ├── OCR (screenshots) and transcription (voice)
                                          └── Verdict: SCAM / RISKY / SAFE-LOOKING + reasons
```

Verdict rules, in short:

- **SCAM**: a critical rule matched, such as an upfront registration, training or laptop deposit, or a request for an OTP or card PIN.
- **RISKY**: no critical rule, but the combined warning score is 2 or more.
- **SAFE-LOOKING**: no significant red flags were found. It never means guaranteed safe.
- Gemini can only raise SAFE-LOOKING to RISKY, and only when it quotes text that really appears in the offer.

---

## Requirements

- Node.js 20.19 or newer (tested with Node 24)
- npm
- Optional: a Google Gemini API key (`GEMINI_API_KEY`)
- Optional: a Twilio account with the WhatsApp Sandbox enabled

---

## Installation and local development

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env       # Windows PowerShell: Copy-Item .env.example .env
npm run dev                # http://localhost:4000
```

The API starts without any keys. Without `GEMINI_API_KEY` the AI stage shows as *unavailable* and the rule engine runs alone.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev                # http://localhost:5173
```

In development, Vite proxies `/api` to `http://localhost:4000`, so no extra configuration is needed.

### 3. Run the tests

```bash
cd backend
npm test
```

Expected: 54 tests pass. They cover the 20-offer dataset (10 fake, 5 risky, 5 legitimate), the domain checks, the quiz, and the API, including empty input, invalid URLs, unsupported uploads, a failing Gemini call, and a check that keys are never returned.

### 4. Type-check and build the frontend

```bash
cd frontend
npm run build
```

---

## Environment variables

Copy `backend/.env.example` to `backend/.env`. **Never commit `.env`.** Keys live only on the server.

| Variable | Needed for | Notes |
|---|---|---|
| `PORT` | Backend port | Default `4000`. Render sets this for you. |
| `CORS_ORIGIN` | Browser access | Comma-separated frontend origins, for example `https://your-app.vercel.app` |
| `GEMINI_API_KEY` | AI review and voice | Optional. Never put this in the frontend. |
| `GEMINI_MODEL` | AI model | Default `gemini-2.5-flash` |
| `GEMINI_TIMEOUT_MS` | AI timeout | Default `15000` |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | WhatsApp webhook | Needed for the real Sandbox. The token also validates each request. |
| `PUBLIC_WEBHOOK_URL` | WhatsApp signature check | Full public URL of `/api/whatsapp/webhook`, as Twilio sees it |
| `PUBLIC_WEB_URL` | WhatsApp replies | Optional link added to replies |
| `RATE_LIMIT_PER_MINUTE`, `ANALYSIS_RATE_LIMIT_PER_MINUTE` | Rate limits | Defaults 60 and 20 |

Frontend: `VITE_API_BASE_URL` (see Deployment). Leave it empty in development.

---

## Using Gemini

1. Create a key in Google AI Studio.
2. Set `GEMINI_API_KEY` in `backend/.env` (or in Render's environment settings).
3. Restart the server. `GET /api/health` should show `aiAnalysis: configured`.

If Gemini is slow or fails, the check still completes with the rule engine result, and the *AI contextual analysis* row says why. Nothing is faked.

---

## WhatsApp bot with the Twilio Sandbox

The webhook needs a public HTTPS URL. For local testing, use a tunnel such as ngrok.

1. In the Twilio console, open **Messaging → Try it out → Send a WhatsApp message**. Join the Sandbox by sending the join code from your phone.
2. Start the backend with `TWILIO_AUTH_TOKEN` set, and tunnel port 4000 (for example `ngrok http 4000`).
3. Set `PUBLIC_WEBHOOK_URL=https://<your-tunnel>/api/whatsapp/webhook` in `backend/.env` and restart.
4. In the Sandbox settings, set **"When a message comes in"** to `https://<your-tunnel>/api/whatsapp/webhook` using HTTP POST.
5. Forward an offer to the Sandbox number. You should get a reply with the verdict, up to three reasons, one action, and a ready-to-forward warning.

Without Twilio credentials, the webhook returns `503`, and the demo runs through `/whatsapp` (the local simulator). The simulator is always labelled "DEMO SIMULATION", and it never claims a real message was sent.

Meta WhatsApp Cloud API: the reply formatting (`services/whatsappService.js`) and the analysis are independent of the transport. A Cloud API adapter would only need to parse the incoming message and send the formatted text.

---

## Deployment

### Backend on Render

1. Create a **Web Service** from this repository.
2. Root directory: `backend`
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables from the table above (`GEMINI_API_KEY`, `CORS_ORIGIN`, and the Twilio values if you use them).
6. Health check path: `/api/health`

Note: OCR downloads the English language data the first time it runs. The first screenshot may take longer, and the server needs outbound internet access for that first download.

### Frontend on Vercel

1. Import the repository. Root directory: `frontend`
2. Build command: `npm run build`. Output directory: `dist`. (`vercel.json` already rewrites client routes to `index.html`.)
3. Environment variable: `VITE_API_BASE_URL=https://<your-render-service>.onrender.com` (no trailing `/api`).
4. Set `CORS_ORIGIN` on Render to your Vercel URL.

---

## Hackathon demo script (about 3 minutes)

1. **Landing page.** Say the one-line problem. Use the quick-check preview.
2. **Offer Checker, Demo 1 (registration fee).** Click the demo button. The result appears with **SCAM**, the fee quoted from the message, and the 1930 note. Point out the detection methods and the "Not verified" company line.
3. **Demo 2 (laptop deposit).** Same flow. Mention that the check runs with no AI key.
4. **Demo 3 (legitimate-looking internship).** Show **SAFE-LOOKING** and the disclaimer. Say that the engine does not flag every offer.
5. **Demo 4 (look-alike link).** Show `amaz0n-careers.in` flagged as RISKY. Explain that a warning is not an accusation.
6. **Screenshot.** Upload a screenshot of an offer. Show the extracted text for review.
7. **Company check.** Enter `hr.amazon.jobs@gmail.com`. Show the free-email and brand warnings.
8. **Quiz.** Answer one question and show the explanation.
9. **WhatsApp.** Open `/whatsapp`, send an offer, and say what the Twilio Sandbox would send.

If the internet or Gemini is unavailable, steps 1 to 5 still work, because the rule engine and the three demo offers run offline.

---

## API

See [docs/API.md](docs/API.md) for every endpoint, request shape and response field.

---

## Limitations

- **No company verification.** Company registration and domain age are reported as *Not verified*. The reference lists are small and maintained in the repository. They are warnings to check, not proof.
- **Look-alike checks are simple.** They catch digit substitution, one-letter typos and brand names in unlisted domains. They do not check every possible spelling.
- **Unusual spelling** is not detected by the rules. Gemini may mention wording problems, but only with a quote from the offer.
- **OCR** depends on screenshot quality. Always check the extracted text.
- **Voice** transcription needs Gemini. Voice is in the API but not yet in the web UI. The product does not detect AI-generated or cloned voices.
- **English only.** The rules and quiz are in English.
- **Not a legal service.** The product flags warning signs and points to official reporting routes. It does not give legal advice.

---

## Privacy and security

- API keys and Twilio credentials are read only on the server and never returned in responses.
- Offers and screenshots are processed in memory and not stored. There is no database.
- Uploads are restricted by type and size, and the real file signature is checked.
- Rate limits apply to all routes, with a stricter limit on analysis routes.
- The WhatsApp webhook rejects requests without a valid Twilio signature.
- The product never asks for OTPs, passwords, PINs, Aadhaar or PAN scans.

---

## Fictional data

All companies, people, phone numbers and offers in the samples, the test dataset and the quiz are fictional. The emergency numbers are the official Indian cybercrime helpline **1930** and the portal **https://cybercrime.gov.in/**.

---

## Accounts and login

- **Sign up:** http://localhost:5173/signup. Password rules: at least 8 characters with one letter and one number.
- **Log in:** http://localhost:5173/login. A session lasts 7 days.
- **Protected pages:** the offer checker (`/check`, which is also the dashboard after login), results and company checker. The other pages stay public.
- **Log out:** the Log out button in the header. It ends the session on the server.

How it works:
- Passwords are stored only as bcrypt hashes. Plain-text passwords are never saved.
- The session token is random, sent in an HttpOnly cookie, and only its SHA-256 hash is stored in the database.
- Accounts and sessions are kept in SQLite (`AUTH_DB_PATH`, default `backend/data/app.db`). The database uses Node's built-in `node:sqlite`, so no separate database server is needed.
- Login and registration are limited to 10 attempts per 15 minutes per IP.

Set `COOKIE_SECURE=true` once the site is served over HTTPS.

---

## WhatsApp: step-by-step local test (Twilio Sandbox)

### What you need
- A Twilio account with the WhatsApp Sandbox enabled.
- `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN` from the Twilio console. Put them in `backend/.env`.
- ngrok (https://ngrok.com), installed and signed in with your authtoken.

### Steps
1. **Start the backend** with the Twilio values in `backend/.env`:
   ```powershell
   cd "c:\Users\Akshayini.Akshayini_PC\OneDrive\Desktop\quad ai\backend"
   npm run dev
   ```
2. **Open a public tunnel** to port 4000 in a second terminal:
   ```powershell
   ngrok http 4000
   ```
   Copy the `https://....ngrok-free.app` (or similar) address that ngrok shows.
3. **Set the public webhook address** in `backend/.env` so the signature check uses the same URL Twilio calls:
   ```
   PUBLIC_WEBHOOK_URL=https://<your-ngrok-address>/api/whatsapp/webhook
   ```
   Then restart the backend (stop it and run `npm run dev` again).
4. **Join the Sandbox:** in the Twilio console, open *Messaging → Try it out → Send a WhatsApp message*. From your phone, send the join code shown there to the Sandbox number.
5. **Point Twilio at the webhook:** in the same Sandbox settings, set *"When a message comes in"* to `https://<your-ngrok-address>/api/whatsapp/webhook`, method **POST**. Save.
6. **Send a test offer** from WhatsApp, for example: `Pay a registration fee of Rs 1,999 to confirm your internship seat.` You should get the formatted verdict reply.

Only treat WhatsApp as connected after step 6 works on your phone.

### If the credentials are missing
The webhook returns `503` with a message saying the WhatsApp webhook is not configured. Use DEMO MODE instead: http://localhost:5173/whatsapp (it calls `POST /api/whatsapp/simulate`, which never sends a real WhatsApp message).

---

## Running the tests

```powershell
cd "c:\Users\Akshayini.Akshayini_PC\OneDrive\Desktop\quad ai\backend"
npm test
```

The suite covers the rule engine, domains, quiz, the analysis API (including Gemini failure), the WhatsApp webhook (valid and invalid signatures, missing credentials, empty and unsupported messages), the ML integration, and accounts (registration, login, invalid password, logout, expired sessions, and password hashing).
