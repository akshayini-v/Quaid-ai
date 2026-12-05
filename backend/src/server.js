import 'dotenv/config';
import { createApp } from './app.js';

const port = Number(process.env.PORT) || 4000;
const app = createApp();

app.listen(port, () => {
  console.log(`Youth Fraud Shield API listening on http://localhost:${port}`);
  if (!process.env.GEMINI_API_KEY) {
    console.log('AI analysis is not configured (GEMINI_API_KEY missing). The rule engine is active.');
  }
});
