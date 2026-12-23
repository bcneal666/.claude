import Link from 'next/link'

export const metadata = { metadataBase: new URL('https://bookshop.example') }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-TW">
      <head>
        <noscript>
          <link rel="stylesheet" href="/noscript.css" />
        </noscript>
      </head>
      <body>
        <nav>
          <Link href="/">首頁</Link> <Link href="/books">書目</Link> <Link href="/about">關於我們</Link>
        </nav>
        {children}
        <footer>
          <Link href="/contact">聯絡我們</Link> <Link href="/隱私權政策">隱私權政策</Link>
        </footer>
      </body>
    </html>
  )
}
