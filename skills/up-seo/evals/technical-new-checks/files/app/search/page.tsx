export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return (
    <main>
      <h1>Search the catalogue</h1>
      <form method="get" action="/search">
        <input name="q" defaultValue={q} aria-label="Search books" />
        <button type="submit">Search</button>
      </form>
      {q ? <p>Results for {q}: no books found yet.</p> : null}
    </main>
  );
}
