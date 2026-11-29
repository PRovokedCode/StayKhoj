import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { formatCurrency, formatDistance } from '../utils/format.js';
import { isValidCoords, toLeaflet } from '../utils/geo.js';
import {
  DEFAULT_MAP_CENTER,
  ensureLeafletIcons,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
} from '../utils/leafletSetup.js';

function createResultMarkerIcon(isSelected) {
  return L.divIcon({
    className: '',
    html: `<div class="sk-marker-pin${isSelected ? ' sk-marker-pin--selected' : ''}"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function createSearchPointIcon() {
  return L.divIcon({
    className: '',
    html: '<div class="sk-marker-search"><span class="sk-marker-search__dot"></span></div>',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function createPopupElement(listing, onOpenListingRef) {
  const wrapper = document.createElement('div');
  wrapper.className = 'space-y-1.5 min-w-[180px]';

  const title = document.createElement('p');
  title.className = 'font-body text-body-strong text-ink';
  title.textContent = listing.title;
  wrapper.appendChild(title);

  const rent = document.createElement('p');
  rent.className = 'font-display text-display-sm text-ink tabular-nums';
  rent.textContent = `${formatCurrency(listing.rent)} / mo`;
  wrapper.appendChild(rent);

  if (typeof listing.distanceKm === 'number') {
    const dist = document.createElement('p');
    dist.className = 'font-mono text-kicker uppercase text-ink-2 tabular-nums';
    dist.textContent = formatDistance(listing.distanceKm);
    wrapper.appendChild(dist);
  }

  const link = document.createElement('a');
  link.href = `/listings/${listing._id}`;
  link.className =
    'inline-block pt-1 font-mono text-label uppercase text-ink underline decoration-2 underline-offset-4';
  link.textContent = 'View';
  link.addEventListener('click', (event) => {
    if (onOpenListingRef.current) {
      event.preventDefault();
      onOpenListingRef.current(listing._id);
    }
  });
  wrapper.appendChild(link);

  return wrapper;
}

function applyViewport(map, container, points) {
  if (
    !container ||
    container.clientWidth === 0 ||
    container.clientHeight === 0
  ) {
    return false;
  }

  if (points.length === 1) {
    map.setView(points[0], 14, { animate: false });
  } else if (points.length > 1) {
    map.fitBounds(L.latLngBounds(points), {
      padding: [36, 36],
      maxZoom: 15,
      animate: false,
    });
  } else {
    map.setView(DEFAULT_MAP_CENTER, 12, { animate: false });
  }
  return true;
}

export default function MapView({
  listings = [],
  searchCenter = null,
  radiusKm = null,
  selectedListingId = null,
  onSelectListing = null,
  onMapPick = null,
  onOpenListing = null,
  isVisible = true,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const markersByIdRef = useRef(new Map());
  const boundsPointsRef = useRef([]);
  const pendingViewportRef = useRef(false);

  const onSelectListingRef = useRef(onSelectListing);
  const onMapPickRef = useRef(onMapPick);
  const onOpenListingRef = useRef(onOpenListing);
  const selectedIdRef = useRef(selectedListingId);

  useEffect(() => {
    onSelectListingRef.current = onSelectListing;
    onMapPickRef.current = onMapPick;
    onOpenListingRef.current = onOpenListing;
    selectedIdRef.current = selectedListingId;
  });

  useEffect(() => {
    const container = containerRef.current;
    const markersById = markersByIdRef.current;
    if (!container) {
      return undefined;
    }

    ensureLeafletIcons();

    const map = L.map(container, {
      center: DEFAULT_MAP_CENTER,
      zoom: 12,
      scrollWheelZoom: true,
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
    });

    L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    map.on('click', (event) => {
      const { lat, lng } = event.latlng;
      if (isValidCoords(lat, lng)) {
        onMapPickRef.current?.(lat, lng);
      }
    });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (mapRef.current && container.isConnected) {
              mapRef.current.invalidateSize({ animate: false });
              if (
                pendingViewportRef.current &&
                applyViewport(
                  mapRef.current,
                  container,
                  boundsPointsRef.current,
                )
              ) {
                pendingViewportRef.current = false;
              }
            }
          })
        : null;

    resizeObserver?.observe(container);

    return () => {
      resizeObserver?.disconnect();
      markersById.clear();
      mapRef.current = null;
      markersLayerRef.current = null;
      map.stop();
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) {
      return;
    }

    layer.clearLayers();
    markersByIdRef.current.clear();

    const boundsPoints = [];

    if (searchCenter && isValidCoords(searchCenter.lat, searchCenter.lng)) {
      const centerCoords = [searchCenter.lat, searchCenter.lng];
      boundsPoints.push(centerCoords);

      if (typeof radiusKm === 'number' && radiusKm > 0) {
        L.circle(centerCoords, {
          radius: radiusKm * 1000,
          color: '#0F0F0F',
          weight: 2,
          dashArray: '6 6',
          fillOpacity: 0,
          interactive: false,
        }).addTo(layer);
      }

      const searchMarker = L.marker(centerCoords, {
        icon: createSearchPointIcon(),
        title: 'Search location',
        zIndexOffset: 500,
      }).addTo(layer);

      searchMarker.bindPopup('Search center');
    }

    for (const listing of listings) {
      const leafletCoords = toLeaflet(listing.location?.coordinates);
      if (!leafletCoords) {
        continue;
      }

      boundsPoints.push(leafletCoords);
      const isSelected = listing._id === selectedIdRef.current;

      const marker = L.marker(leafletCoords, {
        icon: createResultMarkerIcon(isSelected),
        title: listing.title,
        zIndexOffset: isSelected ? 400 : 0,
      }).addTo(layer);

      marker.bindPopup(() => createPopupElement(listing, onOpenListingRef));

      marker.on('mouseover', () => {
        onSelectListingRef.current?.(listing._id);
      });
      marker.on('mouseout', () => {
        onSelectListingRef.current?.(null);
      });
      marker.on('click', () => {
        onSelectListingRef.current?.(listing._id);
      });

      markersByIdRef.current.set(listing._id, marker);
    }

    boundsPointsRef.current = boundsPoints;
    pendingViewportRef.current = !applyViewport(
      map,
      containerRef.current,
      boundsPoints,
    );
  }, [listings, searchCenter, radiusKm]);

  useEffect(() => {
    for (const [listingId, marker] of markersByIdRef.current.entries()) {
      const isSelected = listingId === selectedListingId;
      marker.setIcon(createResultMarkerIcon(isSelected));
      marker.setZIndexOffset(isSelected ? 400 : 0);
    }
  }, [selectedListingId]);

  useEffect(() => {
    if (!isVisible || !mapRef.current) {
      return;
    }
    const rafId = requestAnimationFrame(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize({ animate: false });
        if (
          applyViewport(
            mapRef.current,
            containerRef.current,
            boundsPointsRef.current,
          )
        ) {
          pendingViewportRef.current = false;
        }
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [isVisible]);

  return (
    <aside aria-label="Interactive PG map" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-kicker uppercase text-ink-2">
          Click map to set search point
        </p>
        <span className="font-mono text-kicker uppercase text-ink tabular-nums">
          {listings.length} {listings.length === 1 ? 'pin' : 'pins'}
        </span>
      </div>

      <div
        ref={containerRef}
        className="sk-map-container min-h-[320px] h-[380px] lg:h-[calc(100vh-8rem)] lg:min-h-[500px] lg:max-h-[680px] w-full border-[3px] border-ink bg-cream-2 shadow-md"
      />
    </aside>
  );
}
