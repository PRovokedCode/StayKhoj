import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createReview, deleteReview, updateReview } from '../api/reviews.js';
import { useAuth } from '../auth/AuthContext.jsx';
import {
  ALLOW_REVIEW_EDIT,
  RATING_LIMITS,
  TEXT_LIMITS,
} from '../constants/config.js';
import { ERROR_CODES, ROLES } from '../constants/enums.js';
import { validateReview } from '../utils/validators.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import FormAlert from './FormAlert.jsx';
import FormField from './FormField.jsx';
import { StarIcon } from './Icons.jsx';

export default function ReviewForm({
  listingId,
  existingReview = null,
  onReviewSaved,
}) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [rating, setRating] = useState(existingReview?.rating || 5);
  const [comment, setComment] = useState(existingReview?.comment || '');
  const [prevReview, setPrevReview] = useState(existingReview);
  const [isEditing, setIsEditing] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const commentRef = useRef(null);

  if (prevReview !== existingReview) {
    setPrevReview(existingReview);
    if (existingReview) {
      setRating(existingReview.rating);
      setComment(existingReview.comment);
    } else {
      setRating(5);
      setComment('');
      setIsEditing(false);
    }
  }

  if (isAuthenticated && user?.role !== ROLES.SEEKER) {
    return null;
  }

  if (!isAuthenticated) {
    return (
      <div className="border-[3px] border-ink bg-cream-2 p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-body text-ink">
          Log in as a seeker to rate and review this PG.
        </p>
        <button
          type="button"
          onClick={() => navigate('/login', { state: { from: location } })}
          className="nb-btn bg-green-dark text-cream"
        >
          Log in to review
        </button>
      </div>
    );
  }

  const hasExisting = Boolean(existingReview);
  const showForm = !hasExisting || isEditing;

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setFormError('');
    setSuccessMessage('');

    const { isValid, errors } = validateReview({ rating, comment });
    if (!isValid) {
      setFieldErrors(errors);
      if (errors.comment) {
        commentRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      if (hasExisting && ALLOW_REVIEW_EDIT) {
        await updateReview(existingReview._id, {
          rating: Number(rating),
          comment: comment.trim(),
        });
        setIsEditing(false);
        setSuccessMessage('Review updated.');
      } else {
        await createReview({
          listingId,
          rating: Number(rating),
          comment: comment.trim(),
        });
        setSuccessMessage('Review submitted.');
      }
      onReviewSaved?.();
    } catch (error) {
      if (error?.fields) {
        setFieldErrors(error.fields);
      }
      if (error?.code === ERROR_CODES.ALREADY_REVIEWED) {
        setFormError('You have already reviewed this listing.');
      } else {
        setFormError(error?.message || 'Unable to save review. Try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!existingReview || isDeleting) {
      return;
    }

    setFormError('');
    setIsDeleting(true);

    try {
      await deleteReview(existingReview._id);
      setShowDeleteConfirm(false);
      setIsEditing(false);
      setRating(5);
      setComment('');
      setSuccessMessage('Review removed.');
      onReviewSaved?.();
    } catch (error) {
      setShowDeleteConfirm(false);
      setFormError(error?.message || 'Unable to remove review. Try again.');
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {successMessage ? (
        <FormAlert variant="success">{successMessage}</FormAlert>
      ) : null}

      {formError ? <FormAlert variant="error">{formError}</FormAlert> : null}

      {hasExisting && !isEditing ? (
        <div className="border-[3px] border-ink bg-cream-2 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
              Your review
            </span>
            <span className="font-mono text-label uppercase text-ink tabular-nums">
              {existingReview.rating} / {RATING_LIMITS.MAX}
            </span>
          </div>
          <p className="max-w-[70ch] text-body text-ink">
            {existingReview.comment}
          </p>
          <div className="flex flex-wrap gap-2">
            {ALLOW_REVIEW_EDIT ? (
              <button
                type="button"
                onClick={() => {
                  setSuccessMessage('');
                  setFormError('');
                  setIsEditing(true);
                }}
                className="nb-btn bg-cream text-ink"
              >
                Edit review
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="nb-btn bg-orange text-ink"
            >
              Delete review
            </button>
          </div>
        </div>
      ) : null}

      {showForm ? (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="border-[3px] border-ink bg-cream-2 p-4 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-display-sm uppercase text-ink">
              {hasExisting ? 'Edit your review' : 'Write a review'}
            </h3>
            <span className="font-mono text-label uppercase text-ink tabular-nums">
              {rating} / {RATING_LIMITS.MAX}
            </span>
          </div>

          <fieldset className="space-y-2">
            <legend className="font-mono text-label uppercase text-ink">
              Rating
            </legend>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((value) => {
                const isSelected = value <= rating;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={`Rate ${value} out of ${RATING_LIMITS.MAX}`}
                    aria-pressed={rating === value}
                    onClick={() => setRating(value)}
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 border-[3px] border-ink px-3 py-2 font-mono text-label ${
                      isSelected ? 'bg-yellow text-ink' : 'bg-cream text-ink'
                    }`}
                  >
                    <StarIcon filled={isSelected} size={16} />
                    <span>{value}</span>
                  </button>
                );
              })}
            </div>
            {fieldErrors.rating ? (
              <p
                role="alert"
                className="text-body text-ink bg-orange px-2 py-1 border-2 border-ink"
              >
                {fieldErrors.rating}
              </p>
            ) : null}
          </fieldset>

          <FormField
            id="review-comment"
            label="Comment"
            hint={`${comment.trim().length} / ${TEXT_LIMITS.REVIEW_MAX} characters`}
            error={fieldErrors.comment}
          >
            <textarea
              ref={commentRef}
              id="review-comment"
              name="comment"
              rows={3}
              maxLength={TEXT_LIMITS.REVIEW_MAX}
              placeholder="Share details about rooms, food, or locality…"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              aria-invalid={Boolean(fieldErrors.comment)}
              aria-describedby={
                fieldErrors.comment
                  ? 'review-comment-error'
                  : 'review-comment-hint'
              }
              className="nb-input"
            />
          </FormField>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="nb-btn bg-green-dark text-cream"
            >
              {isSubmitting
                ? 'Saving…'
                : hasExisting
                  ? 'Save review'
                  : 'Submit review'}
            </button>

            {hasExisting ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setRating(existingReview.rating);
                  setComment(existingReview.comment);
                  setFieldErrors({});
                  setIsEditing(false);
                }}
                className="nb-btn bg-cream text-ink"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      ) : null}

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete review"
        message="Remove your review from this listing? You can write a new review later."
        confirmLabel="Delete review"
        isPending={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
