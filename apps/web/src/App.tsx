import { Route, Routes } from 'react-router';
import { SiteFooter } from './components/site-footer';
import { SiteHeader } from './components/site-header';
import { CatalogSection } from './features/catalog/catalog-section';
import { Hero, TrustStrip } from './features/catalog/hero';
import { ProductDetailPage } from './features/catalog/product-detail-page';
import { NotFoundPage } from './features/catalog/not-found-page';

function CatalogPage() {
  return (
    <>
      <Hero />
      <TrustStrip />
      <CatalogSection />
    </>
  );
}

export function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/products/:slug" element={<ProductDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <SiteFooter />
    </>
  );
}
