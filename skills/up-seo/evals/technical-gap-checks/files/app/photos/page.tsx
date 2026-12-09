export const metadata = { title: "Lamp photos" };
export default function Photos() {
  return (
    <main>
      <h1>Lamp photos</h1>
      <picture>
        <source srcSet="/lamp.avif" type="image/avif" />
      </picture>
    </main>
  );
}
