import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        // Generated derivatives use content hashes in their file names, so
        // they can be cached aggressively. Only files under /generated are
        // matched; source assets are never copied to public/.
        source: "/generated/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};

export default nextConfig;
