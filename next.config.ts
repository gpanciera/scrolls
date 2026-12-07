import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static site: data is pulled from OCHRE at build time.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
