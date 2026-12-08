export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no" />
        <link rel="canonical" href="https://corner-books.example/" />
        <meta name="description" content="Corner Books is an independent bookshop with staff picks and a reading club." />
      </head>
      <body>
        <header>
          <svg width="32" height="32" viewBox="0 0 32 32" role="img">
            <title>Corner Books logo</title>
            <rect width="32" height="32" />
          </svg>
          <nav>
            <a href="/">Home</a> <a href="/picks">Staff picks</a> <a href="/search">Search</a>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
