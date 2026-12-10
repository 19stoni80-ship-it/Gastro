/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.NEXT_STANDALONE === '0' ? undefined : 'standalone',
  poweredByHeader: false,
  serverExternalPackages: ['pg', 'nodemailer'],
};
export default nextConfig;
