import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="panel" role="status">
      <h2>Page not found</h2>
      <p>The page you are looking for does not exist.</p>
      <Link className="button button--primary" to="/">
        Back to catalog
      </Link>
    </section>
  );
}
