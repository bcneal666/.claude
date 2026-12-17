import Script from "next/script";

export const metadata = {
  title: "Lumen Lamps: handmade lamps for reading and desks",
  description: "Lumen Lamps builds handmade brass and glass lamps in small batches, with free repairs for five years and a thirty day return window.",
  alternates: {
    canonical: "https://lumen-lamps.example/",
    languages: {
      en: "/",
      de: "/de",
      "x-default": "https://lumen-lamps.example/",
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-LUMEN12345" strategy="afterInteractive" />
        <Script id="gtag-init" strategy="afterInteractive">{`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-LUMEN12345');
        `}</Script>
      </head>
      <body>{children}</body>
    </html>
  );
}
