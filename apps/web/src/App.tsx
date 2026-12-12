import { SiteFooter } from './components/site-footer';
import { SiteHeader } from './components/site-header';
import { CatalogSection } from './features/catalog/catalog-section';
import { Hero, TrustStrip } from './features/catalog/hero';

export function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <Hero />
        <TrustStrip />
        <CatalogSection />
      </main>
      <SiteFooter />
    </>
  );
}
