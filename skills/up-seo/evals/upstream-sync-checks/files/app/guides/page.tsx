const crumbs = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://corner-books.example/" },
    { "@type": "ListItem", position: 2, name: "Guides" },
  ],
};

export const metadata = {
  title: "Book care guides | Corner Books",
  description: "Practical guides from Corner Books on caring for, storing and repairing the books you own at home.",
  alternates: { canonical: "https://corner-books.example/guides" },
};

export default function Guides() {
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs).replace(/</g, "\\u003c") }} />
      <h1>Book care guides</h1>
      <p>Our guides explain how to keep paper books dry, flat and free of mould, with step-by-step advice from the shop's own repair bench.</p>
      <p>Return to the <a href="/">home page</a> for staff picks and the reading club.</p>
    </main>
  );
}
