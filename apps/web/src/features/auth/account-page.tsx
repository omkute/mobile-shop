import { useAuth } from './auth-context';

export function AccountPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <section className="auth-page" aria-labelledby="account-heading">
      <h1 id="account-heading">Your account</h1>
      <div className="auth-welcome">
        <dl className="account-summary">
          <div>
            <dt>Name</dt>
            <dd>{user.name}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>{user.role === 'ADMIN' ? 'Store admin' : 'Customer'}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
