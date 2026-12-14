const base = "https://corner-books.example";

export default function sitemap() {
  return [
    "/",
    "/guides/rare-book-care",
    "/guides/first-edition-guide",
    "/compare/hardcover-vs-paperback",
    "/compare/new-vs-used",
    "/compare/signed-vs-unsigned",
  ].map((p) => ({ url: `${base}${p}`, lastModified: "2026-11-02" }));
}
