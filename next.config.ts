import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    optimizePackageImports: ["@base-ui/react", "@supabase/supabase-js"],
  },
};

export default nextConfig;
