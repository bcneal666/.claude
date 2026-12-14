import "./glass.css";

export function Hero() {
  return (
    <section className="hero">
      <video className="hero-bg" src="/loop.mp4" autoPlay loop />
      <nav className="nav">
        <a href="/">Home</a>
      </nav>
      <h1 className="hero-title">Plans that fit your team</h1>
      <p className="eyebrow">Since 2015</p>
      <div className="plan featured">
        <span className="badge">Most popular</span>
        <h2>Team</h2>
      </div>
    </section>
  );
}
