const nextConfig = {
  experimental: { esmExternals: "loose" },
  webpack: (config) => {
    config.resolve.fallback = { fs: false };
    return config;
  }
};
export default nextConfig;
