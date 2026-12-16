import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  outputFileTracingIncludes: {
    "/": ["./generated/index.html"],
    "/api/runs": ["./migrations/**"],
    "/api/scores": ["./migrations/**"],
    "/api/scores/[id]": ["./migrations/**"],
  },
};

export default nextConfig;
