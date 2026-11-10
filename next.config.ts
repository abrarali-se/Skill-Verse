import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseSocket = supabaseUrl.replace(/^http/, "ws");

/**
 * Where the browser may load things from. Anything else, such as a script injected
 * from another site, is blocked. Add a host here when a new service is added
 * (for example the Part 2 video call provider in frame-src and connect-src).
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js and the theme boot script use inline scripts. Development also needs eval for fast refresh.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Uploaded photos (UploadThing) and Google profile pictures.
  "img-src 'self' data: blob: https://*.ufs.sh https://utfs.io https://lh3.googleusercontent.com",
  "font-src 'self' data:",
  // Supabase (API and realtime) and UploadThing uploads.
  `connect-src 'self' ${supabaseUrl} ${supabaseSocket} https://*.ingest.uploadthing.com https://*.uploadthing.com https://*.ufs.sh https://utfs.io${isDev ? " ws: wss:" : ""}`,
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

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
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Camera, microphone and screen sharing are allowed for this site only, for video calls.
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), display-capture=(self), fullscreen=(self), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
