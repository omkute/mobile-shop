import { useState, type FormEvent } from 'react';
import type { RegisterInput } from '@volt/contracts';
import { ApiError } from './api';
import { useAuth } from './auth-context';

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

function validate(values: RegisterInput): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  if (name.length === 0) errors.name = 'Name is required.';
  else if (name.length > 100) errors.name = 'Name must be at most 100 characters.';

  const email = values.email.trim();
  if (email.length === 0) errors.email = 'Email is required.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
  else if (email.length > 254) errors.email = 'Email must be at most 254 characters.';

  if (values.password.length < 10) errors.password = 'Password must be at least 10 characters.';
  else if (values.password.length > 128)
    errors.password = 'Password must be at most 128 characters.';

  return errors;
}

export function RegisterPage() {
  const { user, register } = useAuth();
  const [values, setValues] = useState<RegisterInput>({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validate(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      await register(values);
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
    } finally {
      setIsSubmitting(false);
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
            disabled={isSubmitting}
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
            disabled={isSubmitting}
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
            disabled={isSubmitting}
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

        <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
          Create account
        </button>
      </form>
    </section>
  );
}
