export const metadata = {
  title: "Staff picks: five novels we are recommending this season",
  description: "Five novels the Corner Books staff recommend this season, with a short note on why each one stays with us.",
  alternates: { canonical: "https://corner-books.example/picks" },
};

export default function Picks() {
  return (
    <main>
      <h1>Staff picks this season</h1>
      <p>
        Each pick below is a book one of us finished and pressed into a customer's hands. We buy the
        copies we sell from publishers and wholesalers, and the links go to online listings in case a
        title is out of stock in the shop. Short notes follow each title explaining who we think will
        enjoy it and what it is like to read, so you can choose without a review site.
      </p>
      <ul>
        <li><a href="https://amzn.to/3corner1">The Salt Road</a>: a slow, beautiful novel about a family of salt traders.</li>
        <li><a href="https://www.bookshop-partner.example/?ref=cornerbooks&tag=cb-21">Night Ferry</a>: a tense crossing, one night, six strangers.</li>
        <li><a href="https://amzn.to/3corner3">The Quiet Orchard</a>: a gardener's diary that turns into a mystery.</li>
      </ul>
    </main>
  );
}
