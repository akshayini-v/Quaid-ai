# Youth Fraud Shield API

Base path: `/api` (for example `http://localhost:4000/api`).

## Response format

Every endpoint returns JSON.

Success:

```json
{ "success": true, "data": { } }
```

Error:

```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Please paste the offer text." } }
```

Common error codes: `VALIDATION_ERROR`, `BAD_REQUEST`, `NO_FILE`, `UNSUPPORTED_FILE` (415), `FILE_TOO_LARGE` (413), `OCR_NO_TEXT` (422), `OCR_UNAVAILABLE` (503), `AI_NOT_CONFIGURED` (503), `RATE_LIMITED` (429), `NOT_FOUND` (404), `INTERNAL_ERROR` (500). Keys and stack traces are never returned.

## Verdict object (returned by all `/analyze/*` endpoints)

| Field | Type | Notes |
|---|---|---|
| `verdict` | `"SCAM" \| "RISKY" \| "SAFE-LOOKING"` | Shown first in the UI |
| `riskLevel` | `"High" \| "Medium" \| "Low"` | |
| `headline` | string or null | Short summary, for example "Payment requested before recruitment." |
| `explanation` | string | Plain-English reason |
| `redFlags` | array (max 3) | `{ title, severity, source: "rule"\|"domain"\|"ai", ruleId, evidence? }` |
| `recommendedAction` | string | One next step |
| `emergencyNote` | string or null | Only for SCAM: helpline 1930 and cybercrime.gov.in |
| `disclaimer` | string | "Safe-looking means no known red flags were detected…" |
| `detectionMethods` | array | `{ name, status, detail }`. Status shows whether each stage ran |
| `companyInfo` | object | `status: "Not verified"` and domains found in the offer |
| `aiSummary` | string or null | Present only when Gemini analysis was used |
| `inputType` | `"text" \| "image" \| "url" \| "voice"` | |
| `extractedText` | string | Present for screenshot and voice inputs |
| `note` | string | Present for URL checks ("the website was not opened") |
| `analysedAt` | ISO date | |

### Verdict rules

- **SCAM**: at least one critical rule matched (for example an upfront registration, training or laptop deposit, or a request for an OTP, PIN or card details).
- **RISKY**: no critical rule, but the combined warning score is 2 or more (for example a free-email recruiter, a Telegram-only process, a look-alike domain, or a deadline pressure tactic).
- **SAFE-LOOKING**: no significant red flags from the checks that ran. This never means guaranteed safe.
- AI can only raise SAFE-LOOKING to RISKY, and only when it quotes text that really appears in the offer. It can never produce SCAM.

---

## Endpoints

### `GET /api/health`

Reports which services are configured. Never returns keys.

```json
{ "success": true, "data": { "status": "ok", "services": { "ruleEngine": { "status": "ready", "rules": 24 }, "aiAnalysis": { "status": "not_configured" }, "ocr": { "status": "available" }, "voice": { "status": "not_configured" }, "whatsapp": { "status": "simulation_only" } } } }
```

### `POST /api/analyze/text`

```json
{ "text": "Pay a registration fee of Rs 1,999 to confirm your seat.", "useAi": true }
```

- `text`: required, 10 to 10,000 characters.
- `useAi`: optional, default `true`. Ignored if no `GEMINI_API_KEY` is set.

Returns a verdict object.

### `POST /api/analyze/url`

```json
{ "url": "https://amaz0n-careers.in/apply" }
```

- Accepts `http` or `https`, or a bare domain. Rejects credentials in the URL, `localhost`, and addresses without a dot.
- The website is **not** fetched. Only the address is analysed. AI is not run.

### `POST /api/analyze/image`

`multipart/form-data`, field name `image`.

- JPG, JPEG or PNG only. The file's real signature is checked, not just its name or MIME type.
- Maximum 5 MB. The file is held in memory only and is not stored.
- The OCR text is returned as `extractedText` for review.

```bash
curl -F "image=@offer.png;type=image/png" http://localhost:4000/api/analyze/image
```

### `POST /api/analyze/voice`

`multipart/form-data`, field name `audio`. Accepts MP3, WAV, OGG, WEBM or M4A, up to 10 MB.

- Transcribed with Gemini, then analysed by the same engine.
- Returns `503 AI_NOT_CONFIGURED` when `GEMINI_API_KEY` is not set.
- This does **not** detect AI-generated or cloned voices.

### `POST /api/company/check`

```json
{ "companyName": "Stillwater Labs", "websiteUrl": "amaz0n-careers.in", "email": "hr.amazon.jobs@gmail.com" }
```

At least one field is required. Response `data` contains:

- `checks.domainExtracted`, `checks.emailDomain`
- `checks.freeEmailProvider` (true/false)
- `checks.lookalikeDomain` (`{ brand }` or null)
- `checks.domainRegistrationAge`: always `status: "not_verified"`, since no registration source is connected
- `checks.officialWebsiteComparison`: `matches_reference_list` or `not_verified`
- `indicators`: warnings with explanations
- `note`: a domain mismatch is a warning, not proof

### `GET /api/quiz/questions`

Returns five random questions, without answers.

```json
{ "success": true, "data": { "questions": [ { "id": "q03", "offer": "…" } ] } }
```

### `POST /api/quiz/submit`

```json
{ "answers": [ { "questionId": "q03", "answer": "fake" } ] }
```

- `answer` is `"real"` or `"fake"`. Each question can be answered once per request.
- Returns `score`, `total` and, per answer, `correct`, `isFake`, `redFlags` and `explanation`.
- The web quiz sends one answer at a time so feedback is immediate.

### `POST /api/whatsapp/webhook`

Twilio WhatsApp webhook (form-encoded). Requests must carry a valid `X-Twilio-Signature`, checked with `TWILIO_AUTH_TOKEN`. Without that token the endpoint returns `503`.

- Text messages are analysed and replied to as TwiML.
- Image messages (Twilio media) are downloaded, OCR'd and analysed.
- Send `hi` or `help` for instructions.

### `POST /api/whatsapp/simulate`

Local demo of the webhook. Same engine, no WhatsApp message sent.

```json
{ "message": "Pay Rs 999 registration fee to join our internship." }
```

Returns `{ simulated: true, label: "DEMO SIMULATION: no real WhatsApp message was sent.", reply }`.

---

## Rate limits

- All `/api` routes: 60 requests per minute per IP (`RATE_LIMIT_PER_MINUTE`).
- Analysis, OCR, voice and simulator routes: 20 per minute (`ANALYSIS_RATE_LIMIT_PER_MINUTE`).
