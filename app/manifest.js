export default function manifest() {
  return {
    name: "Junior Genius — Classes 1–10",
    short_name: "Junior Genius",
    description: "Learning workspace for Classes 1–10",
    start_url: "/",
    display: "standalone",
    background_color: "#fffaf5",
    theme_color: "#6545ab",
    icons: [{ src: "/junior-genius.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
