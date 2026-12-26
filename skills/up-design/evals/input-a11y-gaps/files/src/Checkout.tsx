import { useState } from "react";

const STEPS = ["Cart", "Address", "Payment"];

export default function Checkout({ step = 1 }: { step?: number }) {
  const [tags, setTags] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(false);

  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <ol>
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? "active" : ""}>
            {s}
          </li>
        ))}
      </ol>

      <label htmlFor="tag">Gift tags</label>
      <input
        id="tag"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            setTags([...tags, draft]);
            setDraft("");
          }
        }}
      />

      <label htmlFor="zip">Postal code</label>
      <input
        id="zip"
        type="number"
        aria-describedby="zip-error"
        onBlur={(e) => setError(e.target.value.length < 3)}
      />
      <p id="zip-error" style={{ display: error ? "block" : "none" }}>
        Enter at least 3 digits.
      </p>
    </form>
  );
}
