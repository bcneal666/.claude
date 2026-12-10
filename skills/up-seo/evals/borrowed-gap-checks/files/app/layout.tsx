export const metadata = {
  metadataBase: new URL("https://corner-books.example"),
  title: "Corner Books",
  description: "Corner Books is an independent bookshop with staff picks and a reading club.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <nav>
            <a href="/">Home</a> <a href="/glossary/first-edition">Glossary</a>
          </nav>
        </header>
        {children}
        <footer>
          <a href="/pricing">Membership pricing</a>
        </footer>
      </body>
    </html>
  );
}
