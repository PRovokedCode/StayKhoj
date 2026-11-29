import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { isValidCoords } from '../utils/geo.js';
import {
  DEFAULT_MAP_CENTER,
  ensureLeafletIcons,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
} from '../utils/leafletSetup.js';

export default function LocationPicker({
  lat = null,
  lng = null,
  onChange,
  disabled = false,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const disabledRef = useRef(disabled);
  const lastMarkerPosRef = useRef(null);

  onChangeRef.current = onChange;
  disabledRef.current = disabled;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    ensureLeafletIcons();

    const hasInitial = isValidCoords(Number(lat), Number(lng)) && lat !== '' && lng !== '';
    const initialCenter = hasInitial ? [Number(lat), Number(lng)] : DEFAULT_MAP_CENTER;

    const map = L.map(container, {
      center: initialCenter,
      zoom: hasInitial ? 15 : 12,
      scrollWheelZoom: true,
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
    });

    L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    map.on('click', (event) => {
      if (disabledRef.current) {
        return;
      }
      const nextLat = Number(event.latlng.lat.toFixed(6));
      const nextLng = Number(event.latlng.lng.toFixed(6));
      if (isValidCoords(nextLat, nextLng)) {
        lastMarkerPosRef.current = { lat: nextLat, lng: nextLng };
        onChangeRef.current?.({ lat: nextLat, lng: nextLng });
      }
    });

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
      markerRef.current = null;
      mapRef.current = null;
      lastMarkerPosRef.current = null;
      map.stop();
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    const numLat = Number(lat);
    const numLng = Number(lng);
    const hasCoords = lat !== '' && lat !== null && lng !== '' && lng !== null && isValidCoords(numLat, numLng);

    if (!hasCoords) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
        lastMarkerPosRef.current = null;
      }
      return;
    }

    if (!markerRef.current) {
      const marker = L.marker([numLat, numLng], { draggable: !disabled }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        const nextLat = Number(pos.lat.toFixed(6));
        const nextLng = Number(pos.lng.toFixed(6));
        lastMarkerPosRef.current = { lat: nextLat, lng: nextLng };
        onChangeRef.current?.({ lat: nextLat, lng: nextLng });
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([numLat, numLng]);
      if (disabled) {
        markerRef.current.dragging?.disable();
      } else {
        markerRef.current.dragging?.enable();
      }
    }

    const prev = lastMarkerPosRef.current;
    const changedExternally =
      !prev ||
      Math.abs(prev.lat - numLat) > 0.00001 ||
      Math.abs(prev.lng - numLng) > 0.00001;

    if (changedExternally) {
      map.setView([numLat, numLng], Math.max(map.getZoom(), 15), { animate: false });
      lastMarkerPosRef.current = { lat: numLat, lng: numLng };
    }
  }, [lat, lng, disabled]);

  const numLat = Number(lat);
  const numLng = Number(lng);
  const hasCoords = lat !== '' && lat !== null && lng !== '' && lng !== null && isValidCoords(numLat, numLng);

  return (
    <div className="space-y-2">
      <div className="sk-map-container h-[280px] sm:h-[320px] w-full overflow-hidden">
        <div
          ref={containerRef}
          aria-label="Pick property location on map"
          className="h-full w-full"
        />
      </div>

      <p className="font-mono text-kicker uppercase text-ink-2 tabular-nums">
        {hasCoords
          ? `Selected pin: ${numLat.toFixed(5)}, ${numLng.toFixed(5)} (click map or drag pin to adjust)`
          : 'Click on the map or use "Find on map" above to drop the PG pin.'}
      </p>
    </div>
  );
}
