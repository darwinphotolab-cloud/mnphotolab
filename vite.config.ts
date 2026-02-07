import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, (process as any).cwd(), '');
  return {
    plugins: [react()],
    define: {
      // Permet de passer la clé API du serveur de build à l'application
      'process.env.API_KEY': JSON.stringify(env.API_KEY)
    }
  };
});