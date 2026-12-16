const isPages = process.env.GITHUB_PAGES === "1";
const basePath = isPages ? "/TerraNova" : "";

const nextConfig = {
  output: isPages ? "export" : undefined,
  basePath: basePath || undefined,
  assetPrefix: isPages ? "/TerraNova/" : undefined,
  trailingSlash: isPages ? true : undefined,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  webpack: (config) => {
    config.resolve.fallback = { fs: false };
    return config;
  }
};
export default nextConfig;
