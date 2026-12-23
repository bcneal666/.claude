export default function sitemap() {
  return ['', '/books', '/books/page/2', '/隱私權政策', '/about', '/contact'].map((p) => ({ url: 'https://bookshop.example' + p }))
}
