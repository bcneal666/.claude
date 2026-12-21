import Link from 'next/link'

export const metadata = {
  metadataBase: new URL('https://corner-books.example'),
  title: 'Corner Books | Independent bookshop',
  description: 'Rare and second-hand books, with a monthly membership for regulars.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <Link href="/">Home</Link> <Link href="/pricing">Pricing</Link> <Link href="/contact">Contact</Link>
        </nav>
        {children}
      </body>
    </html>
  )
}
