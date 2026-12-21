export const metadata = { title: 'Contact Corner Books' }

export default function Contact() {
  return (
    <main>
      <h1>Contact Corner Books</h1>
      <p>Ask about a title, a valuation or an event booking and we reply within two working days.</p>
      <form action="http://corner-books.example/api/contact" method="post">
        <label>Email <input name="email" type="email" /></label>
        <label>Message <textarea name="message" /></label>
        <button type="submit">Send</button>
      </form>
    </main>
  )
}
