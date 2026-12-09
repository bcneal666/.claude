export const metadata = { title: "Shop lamps" };
const ld = {
  "@context": "https://schema.org",
  "@type": "Product",
  name: "Gadget lamp",
  image: "https://lumen-lamps.example/lamp.jpg",
  offers: { "@type": "Offer", price: "89", priceCurrency: "USD", availability: "in stock", priceValidUntil: "2024-12-31" },
};
export default function Shop() {
  return (
    <main>
      <h1>Shop lamps</h1>
      <p>Browse the Gadget lamp, our best seller, available now.</p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </main>
  );
}
