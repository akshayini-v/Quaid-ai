import { createWorker } from 'tesseract.js';

/**
 * OCR for screenshots using Tesseract (runs locally, no key needed).
 * One worker is created lazily and reused. The image buffer is not stored.
 */
let workerPromise = null;

async function getWorker() {
  if (!workerPromise) {
    // errorHandler stops Tesseract from throwing on the process. Failures reject the promise below instead,
    // so one failed language download cannot crash the server.
    workerPromise = createWorker('eng', 1, {
      errorHandler: (error) => console.error('[ocr]', String(error?.message ?? error).slice(0, 200)),
    }).catch((error) => {
      workerPromise = null;
      throw error;
    });
  }
  return workerPromise;
}

/**
 * @param {Buffer} buffer JPEG or PNG bytes
 * @returns {Promise<string>} extracted text, with line breaks kept for review
 */
export async function extractTextFromImage(buffer) {
  const worker = await getWorker();
  const { data } = await worker.recognize(buffer);
  return String(data?.text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');
}

export async function shutdownOcr() {
  if (!workerPromise) return;
  const worker = await workerPromise.catch(() => null);
  workerPromise = null;
  if (worker) await worker.terminate();
}
