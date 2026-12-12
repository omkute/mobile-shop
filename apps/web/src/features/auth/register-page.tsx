import { useState, type FormEvent } from 'react';
import { registerInputSchema, type RegisterInput } from '@volt/contracts';
import { ApiError } from '../../lib/api';
import { useAuth } from './auth-context';

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

export function RegisterPage() {
  const { user, register, registerMutation } = useAuth();
  const [values, setValues] = useState<RegisterInput>({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = registerInputSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'name' || field === 'email' || field === 'password') {
          if (!nextErrors[field]) nextErrors[field] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    try {
      await register(parsed.data);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'EMAIL_TAKEN') {
          setFormError('That email is already taken.');
        } else if (error.code === 'VALIDATION_ERROR') {
          setFormError('Please check your details and try again.');
        } else {
          setFormError(error.message);
        }
      } else {
        setFormError('Registration failed. Please try again.');
      }
    }
  }

  return (
    <section className="auth-page" aria-labelledby="register-heading">
      <h1 id="register-heading">Create your account</h1>

      {user ? (
        <div className="auth-welcome" role="status">
          <h2>Welcome, {user.name}</h2>
          <p>You are signed in as {user.email}.</p>
        </div>
      ) : null}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="register-name">Name</label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            minLength={1}
            maxLength={100}
            required
            value={values.name}
            onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
            disabled={registerMutation.isPending}
            aria-invalid={fieldErrors.name ? true : undefined}
            aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
          />
          {fieldErrors.name ? (
            <p id="register-name-error" className="field__error">
              {fieldErrors.name}
            </p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            value={values.email}
            onChange={(event) =>
              setValues((current) => ({ ...current, email: event.target.value }))
            }
            disabled={registerMutation.isPending}
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
          />
          {fieldErrors.email ? (
            <p id="register-email-error" className="field__error">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            required
            value={values.password}
            onChange={(event) =>
              setValues((current) => ({ ...current, password: event.target.value }))
            }
            disabled={registerMutation.isPending}
            aria-invalid={fieldErrors.password ? true : undefined}
            aria-describedby={fieldErrors.password ? 'register-password-error' : undefined}
          />
          {fieldErrors.password ? (
            <p id="register-password-error" className="field__error">
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        {formError ? (
          <p className="form-error" role="alert">
            {formError}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={registerMutation.isPending}
          aria-busy={registerMutation.isPending}
        >
          Create account
        </button>
      </form>
    </section>
  );
}
