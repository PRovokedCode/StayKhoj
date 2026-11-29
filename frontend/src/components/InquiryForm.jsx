import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { sendInquiry } from '../api/inquiries.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { TEXT_LIMITS } from '../constants/config.js';
import { ERROR_CODES, ROLES } from '../constants/enums.js';
import { validateInquiry } from '../utils/validators.js';
import FormAlert from './FormAlert.jsx';
import FormField from './FormField.jsx';

export default function InquiryForm({ listingId }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const textareaRef = useRef(null);

  if (isAuthenticated && user?.role !== ROLES.SEEKER) {
    return null;
  }

  function handleOpenClick() {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setSuccessMessage('');
    setFormError('');
    setFieldError('');
    setIsOpen((prev) => !prev);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setFormError('');
    setSuccessMessage('');

    const { isValid, errors } = validateInquiry({ message });
    if (!isValid) {
      setFieldError(errors.message || 'Enter a message.');
      textareaRef.current?.focus();
      return;
    }

    setFieldError('');
    setIsSubmitting(true);

    try {
      await sendInquiry({
        listingId,
        message: message.trim(),
      });
      setMessage('');
      setIsOpen(false);
      setSuccessMessage('Inquiry sent to the PG owner.');
    } catch (error) {
      if (error?.fields?.message) {
        setFieldError(error.fields.message);
        textareaRef.current?.focus();
      }
      if (error?.code === ERROR_CODES.RATE_LIMITED || error?.status === 429) {
        setFormError(
          'Too many inquiries sent. Wait a minute and try again later.',
        );
      } else {
        setFormError(error?.message || 'Unable to send inquiry. Try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleOpenClick}
        aria-expanded={isOpen}
        className="nb-btn bg-green-dark text-cream w-full"
      >
        {isOpen ? 'Close inquiry form' : 'Send inquiry'}
      </button>

      {successMessage ? (
        <FormAlert variant="success">
          <span>{successMessage} </span>
          <Link
            to="/inquiries/sent"
            className="font-bold underline decoration-2 underline-offset-4"
          >
            View My Inquiries
          </Link>
        </FormAlert>
      ) : null}

      {isOpen ? (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="border-[3px] border-ink bg-cream p-4 space-y-4"
        >
          {formError ? (
            <FormAlert variant="error">{formError}</FormAlert>
          ) : null}

          <FormField
            id="inquiry-message"
            label="Message to owner"
            hint={`${message.trim().length} / ${TEXT_LIMITS.INQUIRY_MAX} characters`}
            error={fieldError}
          >
            <textarea
              ref={textareaRef}
              id="inquiry-message"
              name="message"
              rows={3}
              maxLength={TEXT_LIMITS.INQUIRY_MAX}
              placeholder="Ask about room availability, move-in date, or timings…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={
                fieldError ? 'inquiry-message-error' : 'inquiry-message-hint'
              }
              className="nb-input"
            />
          </FormField>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="nb-btn bg-green-dark text-cream flex-1"
            >
              {isSubmitting ? 'Sending…' : 'Send inquiry'}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsOpen(false)}
              className="nb-btn bg-cream text-ink"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
