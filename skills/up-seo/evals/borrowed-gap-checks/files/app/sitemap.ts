const base = "https://corner-books.example";

export default function sitemap() {
  return [
    { url: `${base}/`, lastModified: "2026-11-02" },
    { url: `${base}/pricing`, lastModified: "2026-10-18" },
    { url: `${base}/glossary/first-edition`, lastModified: "2026-09-30" },
    { url: `${base}/glossary/dust-jacket`, lastModified: "2026-09-30" },
    { url: `${base}/drafts/spring-list`, lastModified: "2026-11-20" },
  ];
}
