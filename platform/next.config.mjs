/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.NEXT_STANDALONE === '0' ? undefined : 'standalone',
  poweredByHeader: false,
  serverExternalPackages: ['pg', 'nodemailer', 'sharp'],
  // Fotos vom Handy sind oft mehrere MB groß.
  experimental: { serverActions: { bodySizeLimit: '16mb' } },
};
export default nextConfig;
