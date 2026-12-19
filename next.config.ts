import type { NextConfig } from "next";

// Uploaded photos (talent, space listings) are served from Supabase storage.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    localPatterns: [
      {
        pathname: "/images/**",
        search: "?v=3",
      },
      {
        pathname: "/images/**",
        search: "?v=4",
      },
      {
        pathname: "/images/web/**",
        search: "?v=5",
      },
      {
        // Local talent previews; the folder is never committed.
        pathname: "/talent-preview/**",
        search: "",
      },
      {
        pathname: "/images/logo-blanked.png",
        search: "?v=1",
      },
    ],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      ...(supabaseUrl
        ? [new URL("/storage/v1/object/public/**", supabaseUrl)]
        : []),
    ],
  },
};

export default nextConfig;
