export const metadata = {
  title: '台北獨立二手書店：收書與選書服務',
  description: '台北獨立二手書店的台北獨立二手書店：收書與選書服務，提供書況說明、收購方式與門市資訊，歡迎到店翻閱挑選。',
  alternates: { canonical: '/' },
}

export default function Page() {
  return (
    <main>
      <h1>台北獨立二手書店：收書與選書服務</h1>
      <p>我們收購並販售二手書，每一本都附上書況說明。<a href="/books">瀏覽書目</a></p>
      <img src="/shelf.svg" width="600" height="400" />
    </main>
  )
}
