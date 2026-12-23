export const metadata = {
  title: '關於這間二手書店的故事與選書',
  description: '台北獨立二手書店的關於這間二手書店的故事與選書，提供書況說明、收購方式與門市資訊，歡迎到店翻閱挑選。',
  alternates: { canonical: '/about' },
}

export default function Page() {
  return (
    <main>
      <h1>關於這間二手書店的故事與選書</h1>
      <p>店主自二零一零年起經營本店。<a href="/books">看看書目</a></p>
    </main>
  )
}
