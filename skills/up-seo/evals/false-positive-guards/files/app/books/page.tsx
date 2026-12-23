export const metadata = {
  title: '二手書目一覽與本週新到書籍',
  description: '台北獨立二手書店的二手書目一覽與本週新到書籍，提供書況說明、收購方式與門市資訊，歡迎到店翻閱挑選。',
  alternates: { canonical: '/books' },
}

export default function Page() {
  return (
    <main>
      <h1>二手書目一覽與本週新到書籍</h1>
      <p>本週新到文學、歷史與設計類書籍。<a href="/books/page/2">下一頁</a></p>
    </main>
  )
}
