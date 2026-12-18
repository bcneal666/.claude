export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en_US">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href="https://corner-books.example/" />
        <title>Corner Books: independent bookshop with staff picks</title>
        <meta name="description" content="Corner Books is an independent bookshop with staff picks, a reading club and a small café, open daily in the old town." />
      </head>
      <body>
        <nav>
          <a href="/">Home</a> <a href="/guides">Guides</a>
        </nav>
        {children}
      </body>
    </html>
  );
}
