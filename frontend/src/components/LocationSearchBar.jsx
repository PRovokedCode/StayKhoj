import { useState } from 'react';
import { geocodePlace } from '../api/geocode.js';
import { DEFAULT_RADIUS_KM, RADIUS_OPTIONS_KM } from '../constants/config.js';
import ErrorState from './ErrorState.jsx';
import { PinIcon, SearchIcon } from './Icons.jsx';

export default function LocationSearchBar({
  initialQuery = '',
  initialRadius = DEFAULT_RADIUS_KM,
  onLocationResolved,
  onBrowseAll = null,
  showClearLocation = false,
}) {
  const [query, setQuery] = useState(initialQuery);
  const [radius, setRadius] = useState(
    Number(initialRadius) || DEFAULT_RADIUS_KM,
  );
  const [prevInitialQuery, setPrevInitialQuery] = useState(initialQuery);
  const [prevInitialRadius, setPrevInitialRadius] = useState(initialRadius);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [alternateMatches, setAlternateMatches] = useState([]);
  const [searchIssue, setSearchIssue] = useState(null);

  if (prevInitialQuery !== initialQuery) {
    setPrevInitialQuery(initialQuery);
    setQuery(initialQuery);
  }

  if (prevInitialRadius !== initialRadius) {
    setPrevInitialRadius(initialRadius);
    const parsed = Number(initialRadius);
    if (RADIUS_OPTIONS_KM.includes(parsed)) {
      setRadius(parsed);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isGeocoding || isLocating) {
      return;
    }

    const trimmed = query.trim();
    setSearchIssue(null);
    setAlternateMatches([]);

    if (!trimmed) {
      if (onBrowseAll) {
        onBrowseAll(radius);
      } else {
        setSearchIssue({
          kicker: 'ENTER A PLACE',
          title: 'Type a location or use current location',
          message:
            'Enter a workplace, college, or area name to search nearby PGs.',
        });
      }
      return;
    }

    setIsGeocoding(true);
    try {
      const matches = await geocodePlace(trimmed);
      if (!matches || matches.length === 0) {
        setSearchIssue({
          kicker: "COULDN'T FIND THAT PLACE",
          title: 'No matching location found',
          message:
            'Check the spelling, try a broader Jaipur area, or use your current location.',
        });
        return;
      }

      if (matches.length > 1) {
        setAlternateMatches(matches);
      }

      const primary = matches[0];
      onLocationResolved({
        label: primary.label,
        lat: primary.lat,
        lng: primary.lng,
        radius,
      });
    } catch (error) {
      setSearchIssue({
        kicker: 'GEOCODE ERROR',
        title: 'Location lookup failed',
        message:
          error?.message ||
          'Unable to look up that place right now. Try again.',
      });
    } finally {
      setIsGeocoding(false);
    }
  }

  function handleUseCurrentLocation() {
    if (isGeocoding || isLocating) {
      return;
    }

    setSearchIssue(null);
    setAlternateMatches([]);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setSearchIssue({
        kicker: 'LOCATION UNAVAILABLE',
        title: 'Geolocation not supported',
        message:
          'Your browser cannot read your location. Type a workplace, college, or area instead.',
      });
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const { latitude, longitude } = position.coords;
        onLocationResolved({
          label: 'Current location',
          lat: latitude,
          lng: longitude,
          radius,
        });
      },
      (geoError) => {
        setIsLocating(false);
        if (geoError.code === 1) {
          setSearchIssue({
            kicker: 'LOCATION BLOCKED',
            title: 'Location permission denied',
            message:
              'Allow location access in your browser, or type a place name instead.',
          });
        } else {
          setSearchIssue({
            kicker: 'LOCATION ERROR',
            title: 'Could not determine your location',
            message: 'Try again or enter a workplace, college, or area name.',
          });
        }
      },
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="nb-card p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto_auto] gap-3 items-end">
          <div>
            <label
              htmlFor="location-search-input"
              className="mb-1.5 block font-mono text-label uppercase text-ink"
            >
              Workplace, college, or area
            </label>
            <input
              id="location-search-input"
              name="q"
              type="search"
              autoComplete="off"
              placeholder="Enter workplace / college / area…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="nb-input"
            />
          </div>

          <div>
            <label
              htmlFor="location-radius-select"
              className="mb-1.5 block font-mono text-label uppercase text-ink"
            >
              Radius
            </label>
            <select
              id="location-radius-select"
              name="radius"
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="nb-input"
            >
              {RADIUS_OPTIONS_KM.map((km) => (
                <option key={km} value={km}>
                  {km} km
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isGeocoding || isLocating}
            className="nb-btn bg-green-dark text-cream gap-2"
          >
            <SearchIcon size={16} />
            <span>{isGeocoding ? 'Searching…' : 'Search'}</span>
          </button>

          <button
            type="button"
            disabled={isGeocoding || isLocating}
            onClick={handleUseCurrentLocation}
            className="nb-btn bg-cream text-ink gap-2"
          >
            <PinIcon size={16} />
            <span>{isLocating ? 'Locating…' : 'Use my current location'}</span>
          </button>
        </div>

        {showClearLocation && onBrowseAll ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink pt-3">
            <span className="font-mono text-label uppercase text-ink-2">
              Showing nearby PGs within {radius} km
            </span>
            <button
              type="button"
              onClick={() => onBrowseAll(radius)}
              className="inline-flex min-h-[44px] items-center font-mono text-label uppercase text-ink underline decoration-2 underline-offset-4"
            >
              Browse all active PGs
            </button>
          </div>
        ) : null}
      </form>

      {alternateMatches.length > 1 ? (
        <div className="border-[3px] border-ink bg-cream p-3 shadow-sm space-y-2">
          <p className="font-mono text-kicker uppercase text-ink-2">
            Other matching places
          </p>
          <div className="flex flex-wrap gap-2">
            {alternateMatches.map((match) => (
              <button
                key={`${match.lat}-${match.lng}`}
                type="button"
                onClick={() => {
                  setQuery(match.label);
                  onLocationResolved({
                    label: match.label,
                    lat: match.lat,
                    lng: match.lng,
                    radius,
                  });
                }}
                className="rounded-pill border-2 border-ink bg-cream px-3 py-1 font-mono text-label uppercase text-ink min-h-[44px]"
              >
                {match.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {searchIssue ? (
        <ErrorState
          kicker={searchIssue.kicker}
          title={searchIssue.title}
          message={searchIssue.message}
        />
      ) : null}
    </div>
  );
}
