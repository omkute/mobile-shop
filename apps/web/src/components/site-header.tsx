import { Link } from 'react-router';
import { useAuth } from '../features/auth/auth-context';

export function SiteHeader() {
  const { user, logout, isLoggingOut } = useAuth();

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
          {user ? (
            <>
              <Link to="/account">Account</Link>
              <span className="site-header__account" aria-label="Signed in account">
                {user.name}
              </span>
              <button
                type="button"
                className="site-header__logout"
                onClick={() => void logout()}
                disabled={isLoggingOut}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </nav>
        <p className="site-header__note">Crafted in India</p>
      </div>
    </header>
  );
}
