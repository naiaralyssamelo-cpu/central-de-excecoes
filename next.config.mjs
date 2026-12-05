/** @type {import('next').NextConfig} */
const nextConfig = {
  // A aba "Como funciona" virou "Consultas rápidas" (04/12): o link antigo continua funcionando.
  async redirects() {
    return [{ source: "/como-funciona", destination: "/consultas-rapidas", permanent: true }];
  },
};

export default nextConfig;
