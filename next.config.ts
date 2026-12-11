import type { NextConfig } from "next";
const config: NextConfig = {
  productionBrowserSourceMaps: false,
  experimental: { authInterrupts: true },
};
export default config;
