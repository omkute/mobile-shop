import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@volt/contracts';
import { renderApp } from '../../test/render-app';
import { server } from '../../test/server';

const registeredUser = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  role: 'CUSTOMER',
} satisfies AuthUser;

describe('registration flow', () => {
  it('renders an accessible registration form', () => {
    renderApp(['/register']);

    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/name/i)).toHaveAttribute('autocomplete', 'name');
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText(/password/i)).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByLabelText(/password/i)).toHaveAttribute('minLength', '10');
  });

  it('submits the exact registration payload', async () => {
    let captured: unknown;
    server.use(
      http.post('*/api/auth/register', async ({ request }) => {
        captured = await request.json();
        return HttpResponse.json(registeredUser, { status: 201 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/register']);

    await user.type(screen.getByLabelText(/name/i), '  Ada Lovelace  ');
    await user.type(screen.getByLabelText(/email/i), 'Ada@Example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(captured).toBeDefined());
    expect(captured).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'password123',
    });
  });

  it('shows an EMAIL_TAKEN error in an alert', async () => {
    server.use(
      http.post('*/api/auth/register', () => {
        return HttpResponse.json(
          { error: { code: 'EMAIL_TAKEN', message: 'Email is already taken' } },
          { status: 409 },
        );
      }),
    );

    const user = userEvent.setup();
    renderApp(['/register']);

    await user.type(screen.getByLabelText(/name/i), 'Ada');
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/already/i);
  });

  it('shows a friendly error when the network request fails', async () => {
    server.use(http.post('*/api/auth/register', () => HttpResponse.error()));

    const user = userEvent.setup();
    renderApp(['/register']);

    await user.type(screen.getByLabelText(/name/i), 'Ada');
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Registration failed. Please try again.',
    );
  });

  it('shows a validation error in an alert', async () => {
    server.use(
      http.post('*/api/auth/register', () => {
        return HttpResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Request validation failed' } },
          { status: 400 },
        );
      }),
    );

    const user = userEvent.setup();
    renderApp(['/register']);

    await user.type(screen.getByLabelText(/name/i), 'Ada');
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/check/i);
  });

  it('disables submit while pending', async () => {
    server.use(
      http.post('*/api/auth/register', async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return HttpResponse.json(registeredUser, { status: 201 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/register']);

    await user.type(screen.getByLabelText(/name/i), 'Ada');
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('button', { name: /create account/i })).toBeDisabled();
  });

  it('reflects the signed-in user in the header after success', async () => {
    server.use(
      http.post('*/api/auth/register', () => {
        return HttpResponse.json(registeredUser, { status: 201 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/register']);

    await user.type(screen.getByLabelText(/name/i), 'Ada Lovelace');
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
    const header = screen.getByRole('banner');
    expect(header).toHaveTextContent('Ada Lovelace');
  });

  it('submits with Enter key', async () => {
    server.use(
      http.post('*/api/auth/register', () => {
        return HttpResponse.json(registeredUser, { status: 201 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/register']);

    await user.type(screen.getByLabelText(/name/i), 'Ada');
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.keyboard('{Enter}');

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
  });

  it('shows inline validation without sending a request', async () => {
    let requests = 0;
    server.use(
      http.post('*/api/auth/register', () => {
        requests += 1;
        return HttpResponse.json(registeredUser, { status: 201 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/register']);

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Name is required.')).toBeInTheDocument();
    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 10 characters.')).toBeInTheDocument();
    expect(screen.getByLabelText(/name/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/name/i)).toHaveAttribute(
      'aria-describedby',
      'register-name-error',
    );
    expect(requests).toBe(0);
  });

  it('does not store the token in localStorage', async () => {
    server.use(
      http.post('*/api/auth/register', () => {
        return HttpResponse.json(registeredUser, { status: 201 });
      }),
    );

    const user = userEvent.setup();
    renderApp(['/register']);

    await user.type(screen.getByLabelText(/name/i), 'Ada');
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await screen.findByText('Ada Lovelace');
    expect(window.localStorage.length).toBe(0);
  });
});
