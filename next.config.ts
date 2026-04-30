import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "lcektpyvzoclzgvimaqn.supabase.co" }],
  },
};

export default nextConfig;
