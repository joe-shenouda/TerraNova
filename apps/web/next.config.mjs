const isDesktop = process.env.DESKTOP_EXPORT === "1";
const isPages = process.env.GITHUB_PAGES === "1" && !isDesktop;
const basePath = isPages ? "/TerraNova" : "";

const nextConfig = {
  output: isPages || isDesktop ? "export" : undefined,
  basePath: basePath || undefined,
  assetPrefix: isPages ? "/TerraNova/" : undefined,
  trailingSlash: isPages || isDesktop ? true : undefined,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  webpack: (config) => {
    config.resolve.fallback = { fs: false };
    return config;
  }
};
export default nextConfig;
