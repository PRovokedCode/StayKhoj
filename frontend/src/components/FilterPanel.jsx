import { useState } from 'react';
import { AMENITIES, getAmenityLabel } from '../constants/amenities.js';
import {
  FOOD_OPTION_LIST,
  GENDER_PREFERENCE_OPTIONS,
  SHARING_TYPE_OPTIONS,
} from '../constants/enums.js';
import { CheckIcon } from './Icons.jsx';

export default function FilterPanel({
  filters,
  onChangeFilters,
  onResetFilters,
}) {
  const [minRentDraft, setMinRentDraft] = useState(filters.minRent || '');
  const [maxRentDraft, setMaxRentDraft] = useState(filters.maxRent || '');
  const [budgetError, setBudgetError] = useState('');
  const [prevRentBounds, setPrevRentBounds] = useState({
    minRent: filters.minRent,
    maxRent: filters.maxRent,
  });

  if (
    prevRentBounds.minRent !== filters.minRent ||
    prevRentBounds.maxRent !== filters.maxRent
  ) {
    setPrevRentBounds({
      minRent: filters.minRent,
      maxRent: filters.maxRent,
    });
    setMinRentDraft(filters.minRent || '');
    setMaxRentDraft(filters.maxRent || '');
    setBudgetError('');
  }

  function handleBudgetSubmit(event) {
    event.preventDefault();
    const minVal = minRentDraft.trim() === '' ? null : Number(minRentDraft);
    const maxVal = maxRentDraft.trim() === '' ? null : Number(maxRentDraft);

    if (minVal !== null && (!Number.isFinite(minVal) || minVal < 0)) {
      setBudgetError('Minimum rent must be 0 or higher.');
      return;
    }
    if (maxVal !== null && (!Number.isFinite(maxVal) || maxVal < 0)) {
      setBudgetError('Maximum rent must be 0 or higher.');
      return;
    }
    if (minVal !== null && maxVal !== null && minVal > maxVal) {
      setBudgetError('Minimum rent cannot exceed maximum rent.');
      return;
    }

    setBudgetError('');
    onChangeFilters({
      minRent: minVal !== null ? String(Math.round(minVal)) : '',
      maxRent: maxVal !== null ? String(Math.round(maxVal)) : '',
    });
  }

  function handleToggleAmenity(amenity) {
    const current = Array.isArray(filters.amenities) ? filters.amenities : [];
    const next = current.includes(amenity)
      ? current.filter((item) => item !== amenity)
      : [...current, amenity];
    onChangeFilters({ amenities: next });
  }

  const hasActiveFilters = Boolean(
    filters.minRent ||
    filters.maxRent ||
    filters.sharingType ||
    filters.genderPreference ||
    filters.food ||
    (filters.amenities && filters.amenities.length > 0),
  );

  return (
    <aside aria-label="Search filters" className="nb-card p-4 space-y-5">
      <div className="flex items-center justify-between gap-2 border-b-[3px] border-ink pb-3">
        <h2 className="font-display text-display-sm uppercase text-ink">
          Filters
        </h2>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex min-h-[44px] items-center font-mono text-label uppercase text-ink underline decoration-2 underline-offset-4"
          >
            Clear all
          </button>
        ) : null}
      </div>

      <form onSubmit={handleBudgetSubmit} className="space-y-3">
        <p className="font-mono text-label uppercase text-ink">
          Monthly rent (Rs.)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="filter-min-rent"
              className="mb-1 block font-mono text-kicker uppercase text-ink-2"
            >
              Min
            </label>
            <input
              id="filter-min-rent"
              name="minRent"
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="3000…"
              value={minRentDraft}
              onChange={(e) => setMinRentDraft(e.target.value)}
              className="nb-input"
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-rent"
              className="mb-1 block font-mono text-kicker uppercase text-ink-2"
            >
              Max
            </label>
            <input
              id="filter-max-rent"
              name="maxRent"
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="8000…"
              value={maxRentDraft}
              onChange={(e) => setMaxRentDraft(e.target.value)}
              className="nb-input"
            />
          </div>
        </div>
        {budgetError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-2 border-2 border-ink bg-orange px-2.5 py-1.5 text-body text-ink"
          >
            <span className="bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
              ERROR
            </span>
            <span>{budgetError}</span>
          </div>
        ) : null}
        <button type="submit" className="nb-btn bg-cream text-ink w-full">
          Apply budget
        </button>
      </form>

      <div className="space-y-2">
        <label
          htmlFor="filter-sharing"
          className="block font-mono text-label uppercase text-ink"
        >
          Sharing type
        </label>
        <select
          id="filter-sharing"
          name="sharingType"
          value={filters.sharingType || ''}
          onChange={(e) => onChangeFilters({ sharingType: e.target.value })}
          className="nb-input"
        >
          <option value="">Any sharing</option>
          {SHARING_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="filter-gender"
          className="block font-mono text-label uppercase text-ink"
        >
          Gender preference
        </label>
        <select
          id="filter-gender"
          name="genderPreference"
          value={filters.genderPreference || ''}
          onChange={(e) =>
            onChangeFilters({ genderPreference: e.target.value })
          }
          className="nb-input"
        >
          <option value="">All</option>
          {GENDER_PREFERENCE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="filter-food"
          className="block font-mono text-label uppercase text-ink"
        >
          Food option
        </label>
        <select
          id="filter-food"
          name="food"
          value={filters.food || ''}
          onChange={(e) => onChangeFilters({ food: e.target.value })}
          className="nb-input"
        >
          <option value="">Any food</option>
          {FOOD_OPTION_LIST.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="space-y-2">
        <legend className="font-mono text-label uppercase text-ink">
          Amenities
        </legend>
        <div className="flex flex-wrap gap-2 pt-1">
          {AMENITIES.map((amenity) => {
            const isSelected = (filters.amenities || []).includes(amenity);
            return (
              <button
                key={amenity}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleToggleAmenity(amenity)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-ink px-3 py-1.5 font-mono text-label uppercase ${
                  isSelected ? 'bg-ink text-cream' : 'bg-cream text-ink'
                }`}
              >
                {isSelected ? <CheckIcon size={14} /> : null}
                <span>{getAmenityLabel(amenity)}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
    </aside>
  );
}
