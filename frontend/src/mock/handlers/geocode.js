// MOCK
import { simulateNetwork } from '../helpers.js';

const MOCK_JAIPUR_PLACES = [
  {
    label: 'Sitapura Industrial Area, Jaipur, Rajasthan',
    lat: 26.7733,
    lng: 75.8433,
  },
  {
    label: 'Ramchandrapura, Sitapura, Jaipur, Rajasthan',
    lat: 26.774,
    lng: 75.867,
  },
  { label: 'Jagatpura, Jaipur, Rajasthan', lat: 26.8266, lng: 75.8571 },
  { label: 'Malviya Nagar, Jaipur, Rajasthan', lat: 26.8537, lng: 75.8123 },
  { label: 'Durgapura, Jaipur, Rajasthan', lat: 26.859, lng: 75.794 },
  { label: 'Mansarovar, Jaipur, Rajasthan', lat: 26.8449, lng: 75.7645 },
  { label: 'Vaishali Nagar, Jaipur, Rajasthan', lat: 26.9124, lng: 75.7273 },
  { label: 'Jaipur, Rajasthan, India', lat: 26.9124, lng: 75.7873 },
];

export async function mockGeocodePlace(query) {
  await simulateNetwork();

  const normalized =
    typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (!normalized) {
    return [];
  }

  return MOCK_JAIPUR_PLACES.filter((place) =>
    place.label.toLowerCase().includes(normalized),
  );
}
