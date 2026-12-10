import "./stats.css";

export function Stats({ rows }: { rows: { name: string; total: number }[] }) {
  return (
    <section>
      <svg className="spinner" width="24" height="24" viewBox="0 0 24 24">
        <g>
          <circle cx="12" cy="12" r="9" />
        </g>
      </svg>
      <table>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <td>{r.name}</td>
              <td className="amount">{r.total.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
