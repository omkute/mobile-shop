export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="hero__copy">
        <p className="eyebrow">Smartphones, chosen well</p>
        <h1 id="hero-heading">
          The right phone.
          <br />
          Not just the newest.
        </h1>
        <p className="hero__lede">
          A small, opinionated lineup of phones we would buy ourselves. Real stock counts,
          transparent prices, and none of the hype-cycle theatre.
        </p>
        <div className="hero__actions">
          <a className="button button--primary" href="#shop">
            Browse the lineup
          </a>
          <a className="text-link" href="#why-volt">
            Why we’re different
          </a>
        </div>
        <ul className="hero__proof" aria-label="Our promises">
          <li>Genuine devices</li>
          <li>Transparent stock</li>
          <li>1-year warranty</li>
        </ul>
      </div>

      <div className="hero__visual" aria-hidden="true">
        <div className="hero__blob" />
        <div className="phone-mock">
          <div className="phone-mock__screen">
            <span className="phone-mock__status">9:41</span>
            <p className="phone-mock__title">Find your next phone</p>
            <div className="phone-mock__tile">
              <span className="phone-mock__dot" />
              <span>iPhone 15</span>
              <span className="phone-mock__tag">In stock</span>
            </div>
            <div className="phone-mock__tile">
              <span className="phone-mock__dot phone-mock__dot--violet" />
              <span>Galaxy S24</span>
              <span className="phone-mock__tag">In stock</span>
            </div>
            <div className="phone-mock__tile">
              <span className="phone-mock__dot phone-mock__dot--mint" />
              <span>Pixel 8a</span>
              <span className="phone-mock__tag phone-mock__tag--muted">Sold out</span>
            </div>
          </div>
        </div>
        <span className="hero__chip hero__chip--one">No fake urgency</span>
        <span className="hero__chip hero__chip--two">Stock you can trust</span>
      </div>
    </section>
  );
}

export function TrustStrip() {
  return (
    <section id="why-volt" className="trust-strip" aria-label="Why shop at Volt">
      <div className="trust-strip__item">
        <strong>Curated, not crowded</strong>
        <span>We stock fewer phones, and stand behind every one.</span>
      </div>
      <div className="trust-strip__item">
        <strong>Honest availability</strong>
        <span>If it says in stock, it is. Stock updates after every order.</span>
      </div>
      <div className="trust-strip__item">
        <strong>Support that answers</strong>
        <span>A real person replies within one working day.</span>
      </div>
    </section>
  );
}
