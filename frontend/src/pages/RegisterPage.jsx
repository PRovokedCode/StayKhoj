import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { register as registerRequest } from '../api/auth.js';
import { getHomePathForRole, useAuth } from '../auth/AuthContext.jsx';
import FormAlert from '../components/FormAlert.jsx';
import FormField from '../components/FormField.jsx';
import { TEXT_LIMITS } from '../constants/config.js';
import {
  ERROR_CODES,
  PUBLIC_ROLES,
  ROLE_LABELS,
  ROLES,
} from '../constants/enums.js';
import { validateRegister } from '../utils/validators.js';

export default function RegisterPage() {
  const { user, isAuthenticated, isBootstrapping } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(ROLES.SEEKER);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const phoneRef = useRef(null);
  const passwordRef = useRef(null);
  const roleRef = useRef(null);

  if (!isBootstrapping && isAuthenticated && user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  function focusFirstError(errors) {
    if (errors.name) nameRef.current?.focus();
    else if (errors.email) emailRef.current?.focus();
    else if (errors.phone) phoneRef.current?.focus();
    else if (errors.password) passwordRef.current?.focus();
    else if (errors.role) roleRef.current?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setFormError('');

    const { isValid, errors } = validateRegister({
      name,
      email,
      phone,
      password,
      role,
    });
    if (!isValid) {
      setFieldErrors(errors);
      focusFirstError(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await registerRequest({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role,
      });
      setPassword('');
      navigate('/login', {
        replace: true,
        state: {
          registeredMessage: 'Account created. Log in to continue.',
        },
      });
    } catch (error) {
      if (error?.code === ERROR_CODES.EMAIL_EXISTS) {
        setFieldErrors({ email: 'Email already exists.' });
        setFormError('An account with this email already exists.');
        emailRef.current?.focus();
      } else {
        if (error?.fields) {
          setFieldErrors(error.fields);
          focusFirstError(error.fields);
        }
        setFormError(error?.message || 'Unable to create account. Try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="register-heading"
      className="mx-auto max-w-[520px] nb-card p-4 sm:p-6"
    >
      <div className="border-b-[3px] border-ink pb-4 space-y-2">
        <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
          New account
        </span>
        <h1
          id="register-heading"
          className="font-display text-display-lg uppercase text-ink"
        >
          Sign up
        </h1>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        {formError ? <FormAlert variant="error">{formError}</FormAlert> : null}

        <FormField
          id="register-name"
          label="Full name"
          error={fieldErrors.name}
        >
          <input
            ref={nameRef}
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Aarav Mehta…"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={
              fieldErrors.name ? 'register-name-error' : undefined
            }
            className="nb-input"
          />
        </FormField>

        <FormField id="register-email" label="Email" error={fieldErrors.email}>
          <input
            ref={emailRef}
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            spellCheck={false}
            placeholder="you@example.com…"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? 'register-email-error' : undefined
            }
            className="nb-input"
          />
        </FormField>

        <FormField id="register-phone" label="Phone" error={fieldErrors.phone}>
          <input
            ref={phoneRef}
            id="register-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="9876500011…"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={
              fieldErrors.phone ? 'register-phone-error' : undefined
            }
            className="nb-input"
          />
        </FormField>

        <FormField
          id="register-password"
          label="Password"
          hint={`At least ${TEXT_LIMITS.PASSWORD_MIN} characters.`}
          error={fieldErrors.password}
        >
          <input
            ref={passwordRef}
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Create password…"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password
                ? 'register-password-error'
                : 'register-password-hint'
            }
            className="nb-input"
          />
        </FormField>

        <FormField
          id="register-role"
          label="Register as"
          error={fieldErrors.role}
        >
          <select
            ref={roleRef}
            id="register-role"
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            aria-invalid={Boolean(fieldErrors.role)}
            aria-describedby={
              fieldErrors.role ? 'register-role-error' : undefined
            }
            className="nb-input"
          >
            {PUBLIC_ROLES.map((roleValue) => (
              <option key={roleValue} value={roleValue}>
                {ROLE_LABELS[roleValue]}
              </option>
            ))}
          </select>
        </FormField>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="nb-btn bg-green-dark text-cream"
          >
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </button>

          <p className="text-body text-ink-2">
            Already registered?{' '}
            <Link
              to="/login"
              className="font-bold text-ink underline decoration-2 underline-offset-4"
            >
              Login
            </Link>
          </p>
        </div>
      </form>
    </section>
  );
}
