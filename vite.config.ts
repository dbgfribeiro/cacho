import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The Cloudflare plugin runs the server next to the app. Tests start their own database instead.
export default defineConfig({ plugins: [react(), ...(process.env.VITEST ? [] : [cloudflare()])] });
