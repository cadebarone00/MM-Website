import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Balata",
    short_name: "Balata",
    start_url: "/",
    id: "/",
    display: "standalone",
    theme_color: "#0c3b2e",
    background_color: "#0c3b2e",
    icons: [
      { src: "/icons/mm-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/mm-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
