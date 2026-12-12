export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <a className="brand" href="/" aria-label="Volt home">
          <span className="brand__mark" aria-hidden="true">
            V
          </span>
          <span className="brand__name">Volt</span>
        </a>
        <nav className="site-nav" aria-label="Main">
          <a href="#shop">Shop</a>
          <a href="#why-volt">Why Volt</a>
        </nav>
        <p className="site-header__note">Crafted in India</p>
      </div>
    </header>
  );
}
