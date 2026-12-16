import { withRef } from "../lib/links";
export default function Home() {
  return (
    <main>
      <h1>Lumen Lamps: handmade lamps</h1>
      <p>Lumen Lamps is a small studio that hand-turns oak and brass table lamps in batches of 40.</p>
      <a href={withRef("/shop?sort=new", "home")}>Shop new lamps</a>
    </main>
  );
}
