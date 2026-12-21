import "../styles/tokens.css";

export function Logo({ theme }: { theme: string }) {
  const fill = theme === "#2563eb" ? "dark" : "light";
  return (
    <span data-fill={fill} style={{ color: "#2563eb" }}>
      Acme
    </span>
  );
}
