/** @type {import('next').NextConfig} */
const nextConfig = {
  
  typescript: {
    ignoreBuildErrors: false, // Catch TypeScript errors during build
  },
  eslint: {
    ignoreDuringBuilds: false, // Catch ESLint errors during build
  },
};

export default nextConfig;