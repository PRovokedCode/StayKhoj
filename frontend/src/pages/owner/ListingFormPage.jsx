import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { geocodePlace } from '../../api/geocode.js';
import {
  createListing,
  getListingById,
  updateListing,
} from '../../api/listings.js';
import ErrorState from '../../components/ErrorState.jsx';
import FormAlert from '../../components/FormAlert.jsx';
import FormField from '../../components/FormField.jsx';
import Loader from '../../components/Loader.jsx';
import LocationPicker from '../../components/LocationPicker.jsx';
import PhotoUploader from '../../components/PhotoUploader.jsx';
import { AMENITIES, getAmenityLabel } from '../../constants/amenities.js';
import { TEXT_LIMITS } from '../../constants/config.js';
import {
  ERROR_CODES,
  FOOD_OPTION_LIST,
  FOOD_OPTIONS,
  GENDER_PREFERENCE_OPTIONS,
  GENDER_PREFERENCES,
  SHARING_TYPE_OPTIONS,
  SHARING_TYPES,
} from '../../constants/enums.js';
import { isValidCoords, toLeaflet } from '../../utils/geo.js';
import { validateListing } from '../../utils/validators.js';

const INITIAL_FORM = {
  title: '',
  description: '',
  rent: '',
  deposit: '',
  sharingType: SHARING_TYPES.DOUBLE,
  genderPreference: GENDER_PREFERENCES.ANY,
  food: FOOD_OPTIONS.WITH_MEALS,
  amenities: [],
  address: '',
  lat: null,
  lng: null,
};

export default function ListingFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const titleRef = useRef(null);
  const rentRef = useRef(null);
  const depositRef = useRef(null);
  const sharingRef = useRef(null);
  const genderRef = useRef(null);
  const foodRef = useRef(null);
  const addressRef = useRef(null);
  const descriptionRef = useRef(null);

  const routeKey = id || 'new';
  const [prevRouteKey, setPrevRouteKey] = useState(routeKey);

  const [form, setForm] = useState(INITIAL_FORM);
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);

  const [isLoadingInitial, setIsLoadingInitial] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodeStatus, setGeocodeStatus] = useState('');
  const [geocodeMatches, setGeocodeMatches] = useState([]);

  if (prevRouteKey !== routeKey) {
    setPrevRouteKey(routeKey);
    if (!isEdit) {
      setForm(INITIAL_FORM);
      setExistingImages([]);
      setNewFiles([]);
      setFieldErrors({});
      setFormError('');
      setUploadError('');
      setLoadError(null);
      setIsLoadingInitial(false);
    } else {
      setIsLoadingInitial(true);
      setLoadError(null);
    }
  }

  useEffect(() => {
    if (!isEdit) {
      return undefined;
    }

    let cancelled = false;

    async function loadExisting() {
      setIsLoadingInitial(true);
      setLoadError(null);

      try {
        const { data } = await getListingById(id);
        if (cancelled) {
          return;
        }
        const coords = toLeaflet(data?.location?.coordinates);
        setForm({
          title: data?.title || '',
          description: data?.description || '',
          rent: data?.rent != null ? String(data.rent) : '',
          deposit: data?.deposit != null ? String(data.deposit) : '',
          sharingType: data?.sharingType || SHARING_TYPES.DOUBLE,
          genderPreference: data?.genderPreference || GENDER_PREFERENCES.ANY,
          food: data?.food || FOOD_OPTIONS.WITH_MEALS,
          amenities: Array.isArray(data?.amenities) ? data.amenities : [],
          address: data?.address || '',
          lat: coords ? coords[0] : null,
          lng: coords ? coords[1] : null,
        });
        setExistingImages(Array.isArray(data?.images) ? data.images : []);
        setNewFiles([]);
        setFieldErrors({});
        setFormError('');
        setUploadError('');
      } catch (error) {
        if (!cancelled) {
          setLoadError(error);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingInitial(false);
        }
      }
    }

    loadExisting();

    return () => {
      cancelled = true;
    };
  }, [id, isEdit, retryCounter]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (formError) {
      setFormError('');
    }
  }

  function toggleAmenity(amenityKey) {
    setForm((prev) => {
      const exists = prev.amenities.includes(amenityKey);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((item) => item !== amenityKey)
          : [...prev.amenities, amenityKey],
      };
    });
  }

  async function handleGeocodeAddress() {
    const query = form.address.trim();
    if (query.length < 2) {
      setGeocodeMatches([]);
      setGeocodeStatus('Enter an area, landmark, or street address to search.');
      addressRef.current?.focus();
      return;
    }

    setIsGeocoding(true);
    setGeocodeStatus('');
    setGeocodeMatches([]);

    try {
      const matches = await geocodePlace(query);
      if (!matches || matches.length === 0) {
        setGeocodeStatus(
          'No matching address found. Click directly on the map below to set the PG pin.',
        );
        return;
      }

      const top = matches[0];
      if (isValidCoords(top.lat, top.lng)) {
        setForm((prev) => ({
          ...prev,
          lat: top.lat,
          lng: top.lng,
        }));
        setFieldErrors((prev) => {
          if (!prev.location) {
            return prev;
          }
          const next = { ...prev };
          delete next.location;
          return next;
        });
      }

      if (matches.length > 1) {
        setGeocodeMatches(matches.slice(0, 4));
        setGeocodeStatus(
          `Pinned "${top.label}". Pick another match below if needed, or drag the pin.`,
        );
      } else {
        setGeocodeStatus(
          `Pinned "${top.label}". Drag the pin on the map if needed.`,
        );
      }
    } catch {
      setGeocodeStatus(
        'Address lookup is temporarily unavailable. Click on the map below to drop the pin.',
      );
    } finally {
      setIsGeocoding(false);
    }
  }

  function handleSelectMatch(match) {
    if (!isValidCoords(match.lat, match.lng)) {
      return;
    }
    setForm((prev) => ({
      ...prev,
      lat: match.lat,
      lng: match.lng,
    }));
    setFieldErrors((prev) => {
      if (!prev.location) {
        return prev;
      }
      const next = { ...prev };
      delete next.location;
      return next;
    });
    setGeocodeStatus(`Pinned "${match.label}".`);
  }

  function focusFirstInvalid(errors) {
    const refMap = {
      title: titleRef,
      rent: rentRef,
      deposit: depositRef,
      sharingType: sharingRef,
      genderPreference: genderRef,
      food: foodRef,
      address: addressRef,
      description: descriptionRef,
    };

    const firstKey = Object.keys(errors)[0];
    if (firstKey && refMap[firstKey]?.current) {
      refMap[firstKey].current.focus();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const { isValid, errors } = validateListing(form);
    if (!isValid) {
      setFieldErrors(errors);
      setFormError('Please fix the highlighted fields before submitting.');
      focusFirstInvalid(errors);
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);
    setFieldErrors({});
    setFormError('');
    setUploadError('');

    const payload = new FormData();
    payload.append('title', form.title.trim());
    payload.append('description', form.description.trim());
    payload.append('rent', String(Number(form.rent)));
    payload.append(
      'deposit',
      form.deposit.trim() === '' ? '0' : String(Number(form.deposit)),
    );
    payload.append('sharingType', form.sharingType);
    payload.append('genderPreference', form.genderPreference);
    payload.append('food', form.food);
    payload.append('address', form.address.trim());
    payload.append('lat', String(form.lat));
    payload.append('lng', String(form.lng));

    form.amenities.forEach((amenity) => {
      payload.append('amenities', amenity);
    });

    if (isEdit) {
      existingImages.forEach((url) => {
        payload.append('keepImages', url);
      });
    }

    newFiles.forEach((file) => {
      payload.append('images', file);
    });

    function handleProgress(progressEvent) {
      if (
        progressEvent &&
        typeof progressEvent.loaded === 'number' &&
        typeof progressEvent.total === 'number' &&
        progressEvent.total > 0
      ) {
        const pct = Math.round(
          (progressEvent.loaded / progressEvent.total) * 100,
        );
        setUploadProgress(Math.min(100, Math.max(0, pct)));
      }
    }

    try {
      if (isEdit) {
        await updateListing(id, payload, handleProgress);
        navigate('/owner/listings', {
          replace: true,
          state: {
            notice:
              'Listing updated and sent back for admin verification (status: pending).',
          },
        });
      } else {
        await createListing(payload, handleProgress);
        navigate('/owner/listings', {
          replace: true,
          state: {
            notice:
              'Listing submitted for approval! Status is now pending admin review.',
          },
        });
      }
    } catch (error) {
      if (error.fields && typeof error.fields === 'object') {
        setFieldErrors(error.fields);
        focusFirstInvalid(error.fields);
      }
      if (error.code === ERROR_CODES.UPLOAD_INVALID || error.fields?.images) {
        setUploadError(
          error.fields?.images ||
            error.message ||
            'Photo upload failed. Check your files and try again.',
        );
      }
      setFormError(
        error.message || 'Could not save this listing. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoadingInitial) {
    return <Loader count={3} label="Loading listing details…" />;
  }

  if (isEdit && loadError) {
    return (
      <div className="space-y-4">
        <ErrorState
          kicker="LISTING ERROR"
          title="Unable to load listing for editing"
          message={
            loadError.message || 'Listing could not be found or accessed.'
          }
          onRetry={() => setRetryCounter((n) => n + 1)}
        />
        <Link to="/owner/listings" className="nb-btn bg-cream text-ink">
          Back to My listings
        </Link>
      </div>
    );
  }

  return (
    <section aria-labelledby="listing-form-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
            {isEdit ? 'Edit property' : 'New property'}
          </span>
          <h1
            id="listing-form-heading"
            className="font-display text-display-lg uppercase text-ink"
          >
            {isEdit ? 'Edit listing' : 'Add listing'}
          </h1>
        </div>

        <Link to="/owner/listings" className="nb-btn bg-cream text-ink">
          Back to My listings
        </Link>
      </div>

      {isEdit ? (
        <div
          role="note"
          className="border-[3px] border-ink bg-yellow p-3.5 text-ink space-y-1 shadow-sm"
        >
          <span className="inline-block bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
            REVIEW NOTICE
          </span>
          <p className="text-body text-ink">
            Saving changes may send this listing back for admin review.
          </p>
        </div>
      ) : null}

      <FormAlert message={formError} />

      <form noValidate onSubmit={handleSubmit} className="space-y-6">
        <FormField
          id="listing-title"
          label="Listing title"
          error={fieldErrors.title}
          hint={`Descriptive name for your PG (${TEXT_LIMITS.TITLE_MIN}–${TEXT_LIMITS.TITLE_MAX} characters).`}
        >
          <input
            ref={titleRef}
            id="listing-title"
            name="title"
            type="text"
            autoComplete="off"
            value={form.title}
            onChange={(event) => updateField('title', event.target.value)}
            maxLength={TEXT_LIMITS.TITLE_MAX}
            placeholder="e.g., Green Nest Ladies PG near Metro"
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={
              fieldErrors.title ? 'listing-title-error' : 'listing-title-hint'
            }
            className="nb-input"
          />
        </FormField>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <FormField
            id="listing-rent"
            label="Monthly rent (INR)"
            error={fieldErrors.rent}
          >
            <input
              ref={rentRef}
              id="listing-rent"
              name="rent"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={form.rent}
              onChange={(event) => updateField('rent', event.target.value)}
              placeholder="e.g., 8500"
              aria-invalid={Boolean(fieldErrors.rent)}
              aria-describedby={
                fieldErrors.rent ? 'listing-rent-error' : undefined
              }
              className="nb-input tabular-nums"
            />
          </FormField>

          <FormField
            id="listing-deposit"
            label="Security deposit (INR)"
            error={fieldErrors.deposit}
            hint="Optional. Leave blank if no deposit is required."
          >
            <input
              ref={depositRef}
              id="listing-deposit"
              name="deposit"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={form.deposit}
              onChange={(event) => updateField('deposit', event.target.value)}
              placeholder="e.g., 10000"
              aria-invalid={Boolean(fieldErrors.deposit)}
              aria-describedby={
                fieldErrors.deposit
                  ? 'listing-deposit-error'
                  : 'listing-deposit-hint'
              }
              className="nb-input tabular-nums"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <FormField
            id="listing-sharing"
            label="Sharing type"
            error={fieldErrors.sharingType}
          >
            <select
              ref={sharingRef}
              id="listing-sharing"
              name="sharingType"
              value={form.sharingType}
              onChange={(event) =>
                updateField('sharingType', event.target.value)
              }
              aria-invalid={Boolean(fieldErrors.sharingType)}
              aria-describedby={
                fieldErrors.sharingType ? 'listing-sharing-error' : undefined
              }
              className="nb-input"
            >
              {SHARING_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id="listing-gender"
            label="Gender preference"
            error={fieldErrors.genderPreference}
          >
            <select
              ref={genderRef}
              id="listing-gender"
              name="genderPreference"
              value={form.genderPreference}
              onChange={(event) =>
                updateField('genderPreference', event.target.value)
              }
              aria-invalid={Boolean(fieldErrors.genderPreference)}
              aria-describedby={
                fieldErrors.genderPreference
                  ? 'listing-gender-error'
                  : undefined
              }
              className="nb-input"
            >
              {GENDER_PREFERENCE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="listing-food" label="Food" error={fieldErrors.food}>
            <select
              ref={foodRef}
              id="listing-food"
              name="food"
              value={form.food}
              onChange={(event) => updateField('food', event.target.value)}
              aria-invalid={Boolean(fieldErrors.food)}
              aria-describedby={
                fieldErrors.food ? 'listing-food-error' : undefined
              }
              className="nb-input"
            >
              {FOOD_OPTION_LIST.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField
          id="listing-description"
          label="Description"
          error={fieldErrors.description}
          hint={`${form.description.length} / ${TEXT_LIMITS.DESCRIPTION_MAX} characters`}
        >
          <textarea
            ref={descriptionRef}
            id="listing-description"
            name="description"
            rows={4}
            maxLength={TEXT_LIMITS.DESCRIPTION_MAX}
            value={form.description}
            onChange={(event) => updateField('description', event.target.value)}
            placeholder="Share room details, timings, house rules, and nearby landmarks…"
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={
              fieldErrors.description
                ? 'listing-description-error'
                : 'listing-description-hint'
            }
            className="nb-input min-h-[120px] resize-y"
          />
        </FormField>

        <fieldset className="space-y-3">
          <legend className="font-mono text-label uppercase text-ink">
            Amenities
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {AMENITIES.map((amenity) => {
              const checked = form.amenities.includes(amenity);
              return (
                <label
                  key={amenity}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 border-2 border-ink px-3.5 py-1.5 font-mono text-label uppercase transition-colors duration-100 ${
                    checked
                      ? 'bg-yellow text-ink shadow-sm'
                      : 'bg-cream text-ink'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleAmenity(amenity)}
                    className="h-4 w-4 accent-ink"
                  />
                  <span>{getAmenityLabel(amenity)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <FormField
          id="listing-address"
          label="Address"
          error={fieldErrors.address}
          hint='Type your locality or street address and click "Find on map" to place the pin.'
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={addressRef}
              id="listing-address"
              name="address"
              type="text"
              autoComplete="street-address"
              value={form.address}
              onChange={(event) => updateField('address', event.target.value)}
              placeholder="e.g., 14th Main, Koramangala 4th Block, Bengaluru"
              aria-invalid={Boolean(fieldErrors.address)}
              aria-describedby={
                fieldErrors.address
                  ? 'listing-address-error'
                  : 'listing-address-hint'
              }
              className="nb-input flex-1"
            />
            <button
              type="button"
              disabled={isGeocoding || isSubmitting}
              onClick={handleGeocodeAddress}
              className="nb-btn bg-yellow text-ink shrink-0"
            >
              {isGeocoding ? 'Finding…' : 'Find on map'}
            </button>
          </div>
        </FormField>

        {geocodeStatus ? (
          <div
            role="status"
            aria-live="polite"
            className="border-2 border-ink bg-cream-2 p-3 space-y-2"
          >
            <p className="text-body text-ink">{geocodeStatus}</p>
            {geocodeMatches.length > 1 ? (
              <div className="flex flex-wrap gap-2">
                {geocodeMatches.map((match) => (
                  <button
                    key={`${match.label}-${match.lat}-${match.lng}`}
                    type="button"
                    onClick={() => handleSelectMatch(match)}
                    className="min-h-[44px] border-2 border-ink bg-cream px-3 py-1 font-mono text-kicker uppercase text-ink"
                  >
                    {match.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <fieldset
          className={`space-y-2 ${fieldErrors.location ? 'border-l-[3px] border-l-orange pl-3' : ''}`.trim()}
        >
          <legend className="font-mono text-label uppercase text-ink">
            Map pin location
          </legend>
          <LocationPicker
            lat={form.lat}
            lng={form.lng}
            disabled={isSubmitting}
            onChange={({ lat: nextLat, lng: nextLng }) => {
              setForm((prev) => ({ ...prev, lat: nextLat, lng: nextLng }));
              if (fieldErrors.location) {
                setFieldErrors((prev) => {
                  const next = { ...prev };
                  delete next.location;
                  return next;
                });
              }
            }}
          />
          {fieldErrors.location ? (
            <div
              id="listing-location-error"
              role="alert"
              className="flex flex-wrap items-center gap-2 border-2 border-ink bg-orange px-3 py-2 text-body text-ink"
            >
              <span className="bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
                ERROR
              </span>
              <span>{fieldErrors.location}</span>
            </div>
          ) : null}
        </fieldset>

        <PhotoUploader
          existingImages={existingImages}
          newFiles={newFiles}
          onChangeExisting={(nextExisting) => {
            setExistingImages(nextExisting);
            setUploadError('');
          }}
          onChangeNewFiles={(nextFiles) => {
            setNewFiles(nextFiles);
            setUploadError('');
          }}
          isUploading={isSubmitting && newFiles.length > 0}
          uploadProgress={uploadProgress}
          uploadError={uploadError}
          disabled={isSubmitting}
        />

        <div className="flex flex-wrap items-center gap-3 border-t-[3px] border-ink pt-5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="nb-btn bg-green-dark text-cream"
          >
            {isSubmitting ? 'Submitting…' : 'Submit for approval'}
          </button>

          <Link to="/owner/listings" className="nb-btn bg-cream text-ink">
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}
