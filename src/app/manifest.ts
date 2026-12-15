import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Murika Live",
    short_name: "Murika Live",
    description:
      "Watch live performances, creative streams, premieres, and replays from Rwanda's creative community on Murika Live.",
    start_url: "/en",
    scope: "/",
    display: "standalone",
    background_color: "#090910",
    theme_color: "#090910",
    orientation: "portrait-primary",
    categories: ["entertainment", "video", "music"],
    icons: [
      { src: "/icons/murika-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/murika-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/murika-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/murika-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
