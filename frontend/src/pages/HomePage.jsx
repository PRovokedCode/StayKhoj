import { useNavigate } from 'react-router-dom';
import LocationSearchBar from '../components/LocationSearchBar.jsx';

export default function HomePage() {
  const navigate = useNavigate();

  function handleLocationResolved({ label, lat, lng, radius }) {
    const params = new URLSearchParams({
      q: label,
      lat: String(lat),
      lng: String(lng),
      radius: String(radius),
      sort: 'distance',
      page: '1',
    });
    navigate(`/search?${params.toString()}`);
  }

  function handleBrowseAll(radius) {
    const params = new URLSearchParams({
      radius: String(radius),
      sort: 'rent_asc',
      page: '1',
    });
    navigate(`/search?${params.toString()}`);
  }

  return (
    <section
      aria-labelledby="home-heading"
      className="mx-auto max-w-[1060px] space-y-5"
    >
      <div className="nb-card-featured p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="space-y-3">
          <span className="inline-block bg-ink px-2 py-1 font-mono text-kicker uppercase text-cream">
            StayKhoj PG Search
          </span>
          <h1
            id="home-heading"
            className="font-display text-display-lg uppercase text-ink"
          >
            Find a PG near your work or college
          </h1>
          <p className="max-w-[65ch] text-body-lg text-ink-2">
            Search verified paying guest accommodations by area or current
            location, with distance and rent shown upfront.
          </p>
        </div>

        <img
          src="/logo-primary.png"
          alt="StayKhoj — Find PGs & Stays"
          width="147"
          height="112"
          fetchPriority="high"
          className="h-24 sm:h-28 w-auto shrink-0 self-start md:self-center"
        />
      </div>

      <LocationSearchBar
        onLocationResolved={handleLocationResolved}
        onBrowseAll={handleBrowseAll}
      />
    </section>
  );
}
