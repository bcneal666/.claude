export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-TW">
      <body>
        <main>{children}</main>
        <footer>
          <a href="/pricing">方案</a> <a href="/blog/price-guide">部落格</a> <a href="/tutorial">教學</a>
        </footer>
      </body>
    </html>
  );
}
