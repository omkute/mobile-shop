import { Route, Routes } from 'react-router';
import { SiteFooter } from './components/site-footer';
import { SiteHeader } from './components/site-header';
import { AccountPage } from './features/auth/account-page';
import { AuthProvider } from './features/auth/auth-provider';
import { LoginPage } from './features/auth/login-page';
import { RegisterPage } from './features/auth/register-page';
import { RequireAuth } from './features/auth/require-auth';
import { CartPage } from './features/cart/cart-page';
import { CartProvider } from './features/cart/cart-provider';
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
    <AuthProvider>
      <CartProvider>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">
          <Routes>
            <Route path="/" element={<CatalogPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/account"
              element={
                <RequireAuth>
                  <AccountPage />
                </RequireAuth>
              }
            />
            <Route
              path="/cart"
              element={
                <RequireAuth>
                  <CartPage />
                </RequireAuth>
              }
            />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <SiteFooter />
      </CartProvider>
    </AuthProvider>
  );
}
