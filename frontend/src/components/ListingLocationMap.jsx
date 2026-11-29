import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { toLeaflet } from '../utils/geo.js';
import {
  DEFAULT_MAP_CENTER,
  ensureLeafletIcons,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
} from '../utils/leafletSetup.js';

export default function ListingLocationMap({ coordinates, title, address }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  const leafletCoords = toLeaflet(coordinates);
  const lat = leafletCoords ? leafletCoords[0] : null;
  const lng = leafletCoords ? leafletCoords[1] : null;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || lat === null || lng === null) {
      return undefined;
    }

    ensureLeafletIcons();

    const center = [lat, lng];
    const map = L.map(container, {
      center,
      zoom: 15,
      scrollWheelZoom: false,
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
    });

    L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    const icon = L.divIcon({
      className: '',
      html: '<div class="sk-marker-pin"></div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14],
    });

    const marker = L.marker(center, {
      icon,
      title: title || 'PG location',
    }).addTo(map);

    if (title || address) {
      const popupEl = document.createElement('div');
      popupEl.className = 'space-y-1';
      if (title) {
        const t = document.createElement('p');
        t.className = 'font-body text-body-strong text-ink';
        t.textContent = title;
        popupEl.appendChild(t);
      }
      if (address) {
        const a = document.createElement('p');
        a.className = 'text-body text-ink-2';
        a.textContent = address;
        popupEl.appendChild(a);
      }
      marker.bindPopup(popupEl);
    }

    mapRef.current = map;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (mapRef.current && container.isConnected) {
              mapRef.current.invalidateSize();
            }
          })
        : null;
    resizeObserver?.observe(container);

    return () => {
      resizeObserver?.disconnect();
      mapRef.current = null;
      map.stop();
      map.remove();
    };
  }, [lat, lng, title, address]);

  if (lat === null || lng === null) {
    return (
      <div className="border-[3px] border-ink bg-cream-2 p-4 font-mono text-label uppercase text-ink-2">
        Coordinates unavailable ({DEFAULT_MAP_CENTER[0]},{' '}
        {DEFAULT_MAP_CENTER[1]})
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label="Listing location map"
      className="sk-map-container min-h-[300px] h-[320px] w-full border-[3px] border-ink bg-cream-2 shadow-md"
    />
  );
}
