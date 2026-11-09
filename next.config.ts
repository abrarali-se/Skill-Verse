import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.56.1"],
  poweredByHeader: false,
  experimental: {
    // Pages you just visited open from memory for a short while instead of asking the server again.
    staleTimes: { dynamic: 60, static: 300 },
  },
  async redirects() {
    return [
      { source: "/skill-swap", destination: "/dashboard", permanent: false },
      { source: "/skill-swap/offers", destination: "/skills", permanent: false },
      { source: "/profile/complete", destination: "/account/profile", permanent: false },
      { source: "/protected", destination: "/dashboard", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
