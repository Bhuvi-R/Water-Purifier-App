import { defineConfig, loadEnv } from 'vite';
export default defineConfig(({ mode }) => {
  const target = loadEnv(mode, process.cwd()).VITE_API_URL;
  return { server: { proxy: target ? { '/api': { target, changeOrigin: true } } : {} } };
});
