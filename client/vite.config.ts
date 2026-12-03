import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Where /api requests get forwarded. Locally: the server on your machine.
// In Docker Compose, API_URL is set to http://server:4000.
const apiUrl = process.env.API_URL ?? 'http://localhost:4000';

// Security headers for the built app (vite preview), which is what Docker
// Compose, the E2E tests and the ZAP scan all run against.
// Not applied to the dev server: React Fast Refresh injects an inline script
// that this Content-Security-Policy would block.
const securityHeaders = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': apiUrl },
  },
  preview: {
    port: 5173,
    host: true,
    proxy: { '/api': apiUrl },
    headers: securityHeaders,
  },
});
