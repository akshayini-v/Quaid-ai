/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origin of the deployed backend, for example https://fraud-shield-api.onrender.com. Leave empty in development. */
  readonly VITE_API_BASE_URL?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
