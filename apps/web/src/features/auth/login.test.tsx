import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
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

describe('login flow', () => {
  it('renders an accessible login form and links to it from the header', async () => {
    renderApp(['/']);

    const signInLink = within(screen.getByRole('banner')).getByRole('link', { name: /sign in/i });
    expect(signInLink).toHaveAttribute('href', '/login');
  });

  it('renders labelled credential fields', () => {
    renderApp(['/login']);

    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText(/password/i)).toHaveAttribute('autocomplete', 'current-password');
  });

  it('submits the exact normalized login payload', async () => {
    let captured: unknown;
    server.use(
      http.post('*/api/auth/login', async ({ request }) => {
        captured = await request.json();
        return HttpResponse.json(signedInUser);
      }),
    );

    const user = userEvent.setup();
    renderApp(['/login']);

    await user.type(screen.getByLabelText(/email/i), '  Ada@Example.com  ');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(captured).toBeDefined());
    expect(captured).toEqual({ email: 'ada@example.com', password: 'password123' });
  });

  it('shows the same generic message for rejected credentials', async () => {
    server.use(
      http.post('*/api/auth/login', () => {
        return HttpResponse.json(
          { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
          { status: 401 },
        );
      }),
    );

    const user = userEvent.setup();
    renderApp(['/login']);

    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrong-password');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
  });

  it('shows a rate-limit message when attempts are throttled', async () => {
    server.use(
      http.post('*/api/auth/login', () => {
        return HttpResponse.json(
          {
            error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please try again later.' },
          },
          { status: 429 },
        );
      }),
    );

    const user = userEvent.setup();
    renderApp(['/login']);

    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/too many attempts/i);
  });

  it('reflects the signed-in user in the header after success', async () => {
    server.use(http.post('*/api/auth/login', () => HttpResponse.json(signedInUser)));

    const user = userEvent.setup();
    renderApp(['/login']);

    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByRole('banner')).toHaveTextContent('Ada Lovelace');
  });

  it('returns to the requested page after success', async () => {
    server.use(http.post('*/api/auth/login', () => HttpResponse.json(signedInUser)));

    const user = userEvent.setup();
    renderApp(['/login?next=/products/iphone-15']);

    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: 'iPhone 15', level: 1 })).toBeInTheDocument();
  });

  it('disables submit while pending', async () => {
    server.use(
      http.post('*/api/auth/login', async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return HttpResponse.json(signedInUser);
      }),
    );

    const user = userEvent.setup();
    renderApp(['/login']);

    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByRole('button', { name: /sign in/i })).toBeDisabled();
  });

  it('submits with Enter key', async () => {
    server.use(http.post('*/api/auth/login', () => HttpResponse.json(signedInUser)));

    const user = userEvent.setup();
    renderApp(['/login']);

    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123{Enter}');

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
  });

  it('shows shared schema validation without sending a request', async () => {
    let requests = 0;
    server.use(
      http.post('*/api/auth/login', () => {
        requests += 1;
        return HttpResponse.json(signedInUser);
      }),
    );

    const user = userEvent.setup();
    renderApp(['/login']);

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(requests).toBe(0);
  });
});
