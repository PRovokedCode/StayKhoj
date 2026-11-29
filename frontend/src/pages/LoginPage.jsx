import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getHomePathForRole, useAuth } from '../auth/AuthContext.jsx';
import FormAlert from '../components/FormAlert.jsx';
import FormField from '../components/FormField.jsx';
import { ERROR_CODES, ROLES } from '../constants/enums.js';
import { validateLogin } from '../utils/validators.js';

function resolvePostLoginPath(role, redirectTarget) {
  const home = getHomePathForRole(role);
  if (!redirectTarget) {
    return home;
  }
  if (redirectTarget.startsWith('/owner') && role !== ROLES.OWNER) {
    return home;
  }
  if (redirectTarget.startsWith('/admin') && role !== ROLES.ADMIN) {
    return home;
  }
  if (
    (redirectTarget.startsWith('/shortlist') ||
      redirectTarget.startsWith('/inquiries/sent')) &&
    role !== ROLES.SEEKER
  ) {
    return home;
  }
  return redirectTarget;
}

export default function LoginPage() {
  const {
    user,
    isAuthenticated,
    isBootstrapping,
    authNotice,
    clearAuthNotice,
    login,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const registeredMessage = location.state?.registeredMessage || '';
  const fromLocation = location.state?.from;
  const redirectTarget = fromLocation?.pathname
    ? `${fromLocation.pathname}${fromLocation.search || ''}`
    : null;

  if (!isBootstrapping && isAuthenticated && user) {
    return (
      <Navigate to={resolvePostLoginPath(user.role, redirectTarget)} replace />
    );
  }

  function focusFirstError(errors) {
    if (errors.email) {
      emailRef.current?.focus();
    } else if (errors.password) {
      passwordRef.current?.focus();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    clearAuthNotice();
    setFormError('');

    const { isValid, errors } = validateLogin({ email, password });
    if (!isValid) {
      setFieldErrors(errors);
      focusFirstError(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const loggedInUser = await login({
        email: email.trim(),
        password,
      });
      setPassword('');
      navigate(resolvePostLoginPath(loggedInUser.role, redirectTarget), {
        replace: true,
      });
    } catch (error) {
      if (error?.fields) {
        setFieldErrors(error.fields);
        focusFirstError(error.fields);
      }

      if (error?.code === ERROR_CODES.INVALID_CREDENTIALS) {
        setFormError('Invalid email or password.');
      } else if (error?.code === ERROR_CODES.RATE_LIMITED) {
        setFormError('Too many login attempts. Wait a moment and try again.');
      } else {
        setFormError(error?.message || 'Unable to log in. Try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="login-heading"
      className="mx-auto max-w-[480px] nb-card p-4 sm:p-6"
    >
      <div className="border-b-[3px] border-ink pb-4 space-y-2">
        <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
          Account
        </span>
        <h1
          id="login-heading"
          className="font-display text-display-lg uppercase text-ink"
        >
          Login
        </h1>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        {registeredMessage ? (
          <FormAlert variant="success">{registeredMessage}</FormAlert>
        ) : null}

        {authNotice ? (
          <FormAlert variant="warning">{authNotice}</FormAlert>
        ) : null}

        {formError ? <FormAlert variant="error">{formError}</FormAlert> : null}

        <FormField id="login-email" label="Email" error={fieldErrors.email}>
          <input
            ref={emailRef}
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            spellCheck={false}
            placeholder="you@example.com…"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? 'login-email-error' : undefined
            }
            className="nb-input"
          />
        </FormField>

        <FormField
          id="login-password"
          label="Password"
          error={fieldErrors.password}
        >
          <input
            ref={passwordRef}
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter password…"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? 'login-password-error' : undefined
            }
            className="nb-input"
          />
        </FormField>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="nb-btn bg-green-dark text-cream"
          >
            {isSubmitting ? 'Logging in…' : 'Login'}
          </button>

          <p className="text-body text-ink-2">
            New to StayKhoj?{' '}
            <Link
              to="/register"
              className="font-bold text-ink underline decoration-2 underline-offset-4"
            >
              Create an account
            </Link>
          </p>
        </div>
      </form>
    </section>
  );
}
