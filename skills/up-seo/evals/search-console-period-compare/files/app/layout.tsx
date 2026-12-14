export const metadata = { title: "Corner Books", description: "An independent bookshop." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
        <footer>
          <a href="/guides/rare-book-care">Rare book care</a> <a href="/guides/first-edition-guide">First editions</a>
        </footer>
      </body>
    </html>
  );
}
