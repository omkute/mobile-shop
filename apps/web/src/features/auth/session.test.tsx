import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, delay, http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@volt/contracts';
import { renderApp } from '../../test/render-app';
import { server } from '../../test/server';

const signedInUser = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  role: 'CUSTOMER',
} satisfies AuthUser;

function sessionResponse() {
  return HttpResponse.json(signedInUser);
}

describe('session persistence', () => {
  it('restores the signed-in user after a refresh', async () => {
    server.use(http.get('*/api/auth/me', sessionResponse));

    const first = renderApp(['/']);
    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
    first.unmount();

    renderApp(['/']);
    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
  });

  it('does not redirect a protected page while the session is loading', async () => {
    server.use(
      http.get('*/api/auth/me', async () => {
        await delay(50);
        return sessionResponse();
      }),
    );

    renderApp(['/account']);

    expect(screen.queryByRole('heading', { name: /sign in/i })).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: /your account/i })).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors from the account page to sign in', async () => {
    server.use(
      http.get('*/api/auth/me', () =>
        HttpResponse.json(
          { error: { code: 'UNAUTHENTICATED', message: 'Authentication required' } },
          { status: 401 },
        ),
      ),
    );

    renderApp(['/account']);

    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('returns to the account page after signing in from a protected redirect', async () => {
    server.use(
      http.get('*/api/auth/me', () =>
        HttpResponse.json(
          { error: { code: 'UNAUTHENTICATED', message: 'Authentication required' } },
          { status: 401 },
        ),
      ),
      http.post('*/api/auth/login', sessionResponse),
    );

    const user = userEvent.setup();
    renderApp(['/account']);

    await screen.findByRole('heading', { name: /sign in/i });
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: /your account/i })).toBeInTheDocument();
    expect(screen.getByText('ada@example.com')).toBeInTheDocument();
  });

  it('logs out and returns the header to the signed-out state', async () => {
    let logoutRequests = 0;
    server.use(
      http.get('*/api/auth/me', sessionResponse),
      http.post('*/api/auth/logout', () => {
        logoutRequests += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/']);

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /log out/i }));

    await waitFor(() => expect(screen.getByRole('banner')).not.toHaveTextContent('Ada Lovelace'));
    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument();
    expect(logoutRequests).toBe(1);
  });
});
