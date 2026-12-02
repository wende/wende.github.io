import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { agentface } from './agentface.js';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    const isDev = mode === 'development';
    return {
      build: {
        minify: isDev ? false : 'esbuild',
        sourcemap: isDev ? 'inline' : false,
      },
      server: {
        port: 0,
        host: '0.0.0.0',
      },
      plugins: [
        agentface(),
        react({
          jsxRuntime: 'automatic',
          babel: {
            plugins: [
              ['@locator/babel-jsx/dist/index.js', {}],
            ],
          },
        }),
      ],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.TURNSTILE_SITE_KEY': JSON.stringify(env.TURNSTILE_SITE_KEY || (isDev ? '1x00000000000000000000AA' : ''))
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
