import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // Links in client emails use /portal/...; the portal's pages live at the root.
  redirects() {
    return [
      { source: "/portal/invoices/:id", destination: "/invoices/:id", permanent: false },
      { source: "/portal/invoices", destination: "/invoices", permanent: false },
      { source: "/portal/trust", destination: "/trust", permanent: false },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
