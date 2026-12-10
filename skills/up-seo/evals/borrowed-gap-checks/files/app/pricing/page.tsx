import { chargeMember } from "../../lib/payments";

export default function Pricing() {
  return (
    <main>
      <h1>Reading club membership pricing</h1>
      <p>
        The reading club costs $8 a month or $80 a year and includes one discounted book a month, early access to
        signed copies, and a seat at the monthly meeting in the shop.
      </p>
      <button onClick={() => chargeMember("monthly")}>Join monthly</button>
    </main>
  );
}
