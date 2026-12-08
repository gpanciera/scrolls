import type { NextConfig } from "next";
import { BASE_PATH } from "./lib/site";

const nextConfig: NextConfig = {
  // Fully static site: data is pulled from OCHRE at build time.
  output: "export",
  // Served from a subfolder: https://caea-test.lib.uchicago.edu/scrolls/
  basePath: BASE_PATH,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
