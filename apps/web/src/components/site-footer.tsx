export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div>
          <p className="site-footer__brand">Volt</p>
          <p className="site-footer__copy">
            Smartphones, chosen well. Built as a craft apprenticeship project.
          </p>
        </div>
        <p className="site-footer__meta">© {new Date().getFullYear()} Volt. All prices in INR.</p>
      </div>
    </footer>
  );
}
