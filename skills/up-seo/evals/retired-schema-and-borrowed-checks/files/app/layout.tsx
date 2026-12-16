export const metadata = { title: "Lumen Lamps: handmade lamps", description: "Lumen Lamps makes handmade lamps in small batches." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-AAA111" />
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-BBB222" />
      </head>
      <body>{children}</body>
    </html>
  );
}
