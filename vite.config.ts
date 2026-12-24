import { defineConfig } from 'vite';

export default defineConfig({
  appType: 'mpa',
  // Vite's own list, plus the database, which would otherwise be a public file while developing
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '*.db', '*.db-*'] } },
  build: { rolldownOptions: { input: ['index.html', 'table.html', 'bar.html'] } },
});
