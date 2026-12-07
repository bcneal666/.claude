import "../styles/badge.css";

export function Badge({ label, ghost }: { label: string; ghost?: boolean }) {
  return <span className={ghost ? "badge badge--ghost" : "badge"}>{label}</span>;
}
