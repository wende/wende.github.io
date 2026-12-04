/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base address of the wendebot Worker, e.g. https://wendebot.example.workers.dev */
  readonly VITE_WENDEBOT_URL?: string;
}
