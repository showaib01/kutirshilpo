import type { NextConfig } from "next";
const config: NextConfig = {
  productionBrowserSourceMaps: false,
  experimental: { authInterrupts: true, optimizePackageImports: ["lucide-react"] },
  async headers() {
    return [{ source: "/:path*\\.(svg|png|jpg|jpeg|webp|ico|woff2)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
};
export default config;
