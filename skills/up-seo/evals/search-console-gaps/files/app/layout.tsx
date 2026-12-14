export const metadata = { title: "Corner Books", description: "An independent bookshop." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
        <footer>
          <a href="/guides/first-edition-guide">Guides</a>
        </footer>
      </body>
    </html>
  );
}
