import { useEffect, useRef, useState } from 'react';
import { updateMe } from '../api/users.js';
import { useAuth } from '../auth/AuthContext.jsx';
import FormAlert from '../components/FormAlert.jsx';
import FormField from '../components/FormField.jsx';
import { ROLE_LABELS } from '../constants/enums.js';
import { validateProfile } from '../utils/validators.js';

export default function ProfilePage() {
  const { user, updateUserProfile } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [prevUser, setPrevUser] = useState(user);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const nameRef = useRef(null);
  const phoneRef = useRef(null);

  if (prevUser !== user) {
    setPrevUser(user);
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
    }
  }

  const isDirty = Boolean(
    user && (name !== (user.name || '') || phone !== (user.phone || '')),
  );

  useEffect(() => {
    if (!isDirty) {
      return undefined;
    }
    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  function focusFirstError(errors) {
    if (errors.name) nameRef.current?.focus();
    else if (errors.phone) phoneRef.current?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) {
      return;
    }

    setFormError('');
    setSuccessMessage('');

    const { isValid, errors } = validateProfile({ name, phone });
    if (!isValid) {
      setFieldErrors(errors);
      focusFirstError(errors);
      return;
    }

    setFieldErrors({});
    setIsSaving(true);

    try {
      const { data } = await updateMe({
        name: name.trim(),
        phone: phone.trim(),
      });
      updateUserProfile(data);
      setSuccessMessage('Profile updated.');
    } catch (error) {
      if (error?.fields) {
        setFieldErrors(error.fields);
        focusFirstError(error.fields);
      }
      setFormError(error?.message || 'Unable to update profile. Try again.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="profile-heading"
      className="mx-auto max-w-[560px] nb-card p-4 sm:p-6"
    >
      <div className="border-b-[3px] border-ink pb-4 space-y-2">
        <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
          Account details
        </span>
        <h1
          id="profile-heading"
          className="font-display text-display-lg uppercase text-ink"
        >
          Profile
        </h1>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        {successMessage ? (
          <FormAlert variant="success">{successMessage}</FormAlert>
        ) : null}

        {formError ? <FormAlert variant="error">{formError}</FormAlert> : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-[3px] border-ink bg-cream-2 p-4">
          <div className="min-w-0">
            <p className="font-mono text-label uppercase text-ink-2">Email</p>
            <p className="mt-1 text-body text-ink break-words">{user?.email}</p>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-label uppercase text-ink-2">Role</p>
            <p className="mt-1 text-body text-ink">
              {ROLE_LABELS[user?.role] || user?.role}
            </p>
          </div>
        </div>

        <FormField id="profile-name" label="Full name" error={fieldErrors.name}>
          <input
            ref={nameRef}
            id="profile-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Your full name…"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={
              fieldErrors.name ? 'profile-name-error' : undefined
            }
            className="nb-input"
          />
        </FormField>

        <FormField id="profile-phone" label="Phone" error={fieldErrors.phone}>
          <input
            ref={phoneRef}
            id="profile-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="9876500011…"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={
              fieldErrors.phone ? 'profile-phone-error' : undefined
            }
            className="nb-input"
          />
        </FormField>

        <div className="pt-1">
          <button
            type="submit"
            disabled={isSaving}
            className="nb-btn bg-green-dark text-cream"
          >
            {isSaving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </section>
  );
}
