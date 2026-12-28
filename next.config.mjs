/** @type {import('next').NextConfig} */
const nextConfig = {
  // standalone: o Docker roda só com o servidor gerado (server.js);
  // fora do Docker, npm run dev/build/start seguem iguais.
  output: 'standalone',
};
export default nextConfig;
