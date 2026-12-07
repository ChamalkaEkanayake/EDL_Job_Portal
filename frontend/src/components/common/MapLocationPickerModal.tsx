import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Search,
  Crosshair,
  X,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Navigation,
} from 'lucide-react';

export interface SelectedMapLocation {
  address: string;
  district: string;
  province: string;
  latitude: number;
  longitude: number;
}

interface MapLocationPickerModalProps {
  isOpen: boolean;
  initialLat?: number;
  initialLng?: number;
  initialAddress?: string;
  initialDistrict?: string;
  initialProvince?: string;
  onClose: () => void;
  onConfirm: (location: SelectedMapLocation) => void;
}

interface NominatimAddress {
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  village?: string;
  town?: string;
  city?: string;
  municipality?: string;
  county?: string;
  state_district?: string;
  state?: string;
}

interface NominatimSearchItem {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address?: NominatimAddress;
}

const DEFAULT_SRI_LANKA_CENTER: [number, number] = [6.9271, 79.8612]; // Colombo

const DISTRICT_TO_PROVINCE: Record<string, string> = {
  colombo: 'Western Province',
  gampaha: 'Western Province',
  kalutara: 'Western Province',
  kandy: 'Central Province',
  matale: 'Central Province',
  'nuwara eliya': 'Central Province',
  galle: 'Southern Province',
  matara: 'Southern Province',
  hambantota: 'Southern Province',
  kurunegala: 'North Western Province',
  puttalam: 'North Western Province',
  ratnapura: 'Sabaragamuwa Province',
  kegalle: 'Sabaragamuwa Province',
  anuradhapura: 'North Central Province',
  polonnaruwa: 'North Central Province',
  badulla: 'Uva Province',
  monaragala: 'Uva Province',
  moneragala: 'Uva Province',
  trincomalee: 'Eastern Province',
  batticaloa: 'Eastern Province',
  ampara: 'Eastern Province',
  jaffna: 'Northern Province',
  kilinochchi: 'Northern Province',
  mannar: 'Northern Province',
  vavuniya: 'Northern Province',
  mullaitivu: 'Northern Province',
};

const QUICK_HUBS: Array<{ name: string; lat: number; lng: number }> = [
  { name: 'Colombo', lat: 6.9271, lng: 79.8612 },
  { name: 'Kandy', lat: 7.2906, lng: 80.6337 },
  { name: 'Galle', lat: 6.0535, lng: 80.221 },
  { name: 'Gampaha', lat: 7.0873, lng: 80.0144 },
  { name: 'Kurunegala', lat: 7.4863, lng: 80.3647 },
  { name: 'Anuradhapura', lat: 8.3114, lng: 80.4037 },
  { name: 'Jaffna', lat: 9.6615, lng: 80.0255 },
  { name: 'Ratnapura', lat: 6.6828, lng: 80.3992 },
];

const KNOWN_PROVINCES = [
  'Western Province',
  'Central Province',
  'Southern Province',
  'North Western Province',
  'Sabaragamuwa Province',
  'North Central Province',
  'Uva Province',
  'Eastern Province',
  'Northern Province',
];

function cleanDistrictName(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/\s+district$/i, '').trim();
}

function normalizeProvince(rawState?: string, cleanedDistrict?: string): string {
  if (cleanedDistrict) {
    const mapped = DISTRICT_TO_PROVINCE[cleanedDistrict.toLowerCase()];
    if (mapped) return mapped;
  }
  if (rawState) {
    const lower = rawState.toLowerCase();
    const matched = KNOWN_PROVINCES.find((p) => lower.includes(p.replace(' Province', '').toLowerCase()));
    if (matched) return matched;
  }
  return '';
}

function formatReadableAddress(addr?: NominatimAddress, displayName?: string): string {
  if (!addr) {
    return displayName ? displayName.split(',').slice(0, 3).join(', ').trim() : '';
  }
  const roadPart = [addr.house_number, addr.road].filter(Boolean).join(' ').trim();
  const locality =
    addr.neighbourhood || addr.suburb || addr.village || addr.town || addr.city || addr.municipality;
  const district = cleanDistrictName(addr.state_district || addr.county);

  const parts = [roadPart, locality, district].filter(
    (part, idx, arr) => Boolean(part) && arr.indexOf(part) === idx
  );
  if (parts.length > 0) return parts.join(', ');
  return displayName ? displayName.split(',').slice(0, 3).join(', ').trim() : '';
}

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'edl-map-pin-icon',
    html: `
      <div style="position:relative;width:32px;height:40px;display:flex;align-items:center;justify-content:center;">
        <svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 0C7.163 0 0 7.163 0 16C0 27.25 16 40 16 40C16 40 32 27.25 32 16C32 7.163 24.837 0 16 0Z" fill="#0284C7"/>
          <circle cx="16" cy="15.5" r="6" fill="white"/>
        </svg>
      </div>
    `,
    iconSize: [32, 40],
    iconAnchor: [16, 40],
  });
}

export const MapLocationPickerModal: React.FC<MapLocationPickerModalProps> = ({
  isOpen,
  initialLat,
  initialLng,
  initialAddress = '',
  initialDistrict = '',
  initialProvince = 'Western Province',
  onClose,
  onConfirm,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const startLat = typeof initialLat === 'number' ? initialLat : DEFAULT_SRI_LANKA_CENTER[0];
  const startLng = typeof initialLng === 'number' ? initialLng : DEFAULT_SRI_LANKA_CENTER[1];

  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: startLat,
    lng: startLng,
  });
  const [address, setAddress] = useState(initialAddress);
  const [district, setDistrict] = useState(initialDistrict);
  const [province, setProvince] = useState(initialProvince);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<NominatimSearchItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const reverseGeocode = async (lat: number, lng: number) => {
    setIsResolving(true);
    setLookupError('');
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}&addressdetails=1&accept-language=en`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        display_name?: string;
        address?: NominatimAddress;
      };

      const rawDistrict = cleanDistrictName(
        data.address?.state_district || data.address?.county || data.address?.city
      );
      const resolvedProvince = normalizeProvince(data.address?.state, rawDistrict);
      const resolvedAddress = formatReadableAddress(data.address, data.display_name);

      if (resolvedAddress) setAddress(resolvedAddress);
      if (rawDistrict) setDistrict(rawDistrict);
      if (resolvedProvince) setProvince(resolvedProvince);
    } catch {
      setLookupError(
        'Pin coordinates updated! Address lookup was unavailable — you can edit Address/District below before applying.'
      );
    } finally {
      setIsResolving(false);
    }
  };

  // Initialize Leaflet map when modal opens
  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return;

    const lat = typeof initialLat === 'number' ? initialLat : DEFAULT_SRI_LANKA_CENTER[0];
    const lng = typeof initialLng === 'number' ? initialLng : DEFAULT_SRI_LANKA_CENTER[1];

    const map = L.map(mapContainerRef.current, {
      center: [lat, lng],
      zoom: typeof initialLat === 'number' ? 14 : 8,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      draggable: true,
      icon: createPinIcon(),
    }).addTo(map);

    const handlePointUpdate = (newLat: number, newLng: number) => {
      const roundedLat = Number(newLat.toFixed(6));
      const roundedLng = Number(newLng.toFixed(6));
      setCoords({ lat: roundedLat, lng: roundedLng });
      void reverseGeocode(roundedLat, roundedLng);
    };

    map.on('click', (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      handlePointUpdate(e.latlng.lat, e.latlng.lng);
    });

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      handlePointUpdate(pos.lat, pos.lng);
    });

    mapInstanceRef.current = map;
    markerRef.current = marker;

    // Ensure tiles compute dimensions properly inside freshly mounted modal
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, [isOpen, initialLat, initialLng]);

  if (!isOpen) return null;

  const movePinTo = (lat: number, lng: number, zoom = 14, skipReverse = false) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    setCoords({ lat: roundedLat, lng: roundedLng });
    if (markerRef.current) {
      markerRef.current.setLatLng([roundedLat, roundedLng]);
    }
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([roundedLat, roundedLng], zoom, { duration: 0.6 });
    }
    if (!skipReverse) {
      void reverseGeocode(roundedLat, roundedLng);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setIsSearching(true);
    setLookupError('');
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=lk&addressdetails=1&limit=5&accept-language=en&q=${encodeURIComponent(
        q
      )}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const items = (await res.json()) as NominatimSearchItem[];
      setSearchResults(items);
      if (items.length === 0) {
        setLookupError('No Sri Lankan locations matched that search. Try a nearby town name.');
      }
    } catch {
      setLookupError('Location search failed. You can still click directly on the map to drop a pin.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = (item: NominatimSearchItem) => {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    const rawDistrict = cleanDistrictName(
      item.address?.state_district || item.address?.county || item.address?.city
    );
    const resolvedProvince = normalizeProvince(item.address?.state, rawDistrict);
    const resolvedAddress = formatReadableAddress(item.address, item.display_name);

    if (resolvedAddress) setAddress(resolvedAddress);
    if (rawDistrict) setDistrict(rawDistrict);
    if (resolvedProvince) setProvince(resolvedProvince);
    setSearchResults([]);
    movePinTo(lat, lng, 15, true);
  };

  const handleUseCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setLookupError('GPS geolocation is not supported in this browser.');
      return;
    }
    setIsLocating(true);
    setLookupError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        movePinTo(pos.coords.latitude, pos.coords.longitude, 15);
      },
      () => {
        setIsLocating(false);
        setLookupError('Unable to access current GPS location. Allow location permission or click on the map.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Select Location on Map
              </h2>
              <p className="text-[11px] text-slate-500">
                Search a Sri Lankan town, use GPS, or click & drag the pin to auto-fill your address.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search + GPS + Quick Cities Bar */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/60 space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <form onSubmit={(e) => void handleSearch(e)} className="relative flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search town, road or city (e.g. Maharagama, Peradeniya)..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
              >
                {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span>Search</span>
              </button>
            </form>

            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={isLocating}
              className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            >
              {isLocating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Crosshair className="w-3.5 h-3.5" />
              )}
              <span>Use GPS Location</span>
            </button>
          </div>

          {/* Search Dropdown Results */}
          {searchResults.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-md divide-y divide-slate-100 max-h-40 overflow-y-auto">
              {searchResults.map((item) => (
                <button
                  key={item.place_id}
                  type="button"
                  onClick={() => handleSelectSearchResult(item)}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-sky-50 text-slate-700 flex items-start gap-2 transition cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{item.display_name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Quick Jump Cities */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Quick Jump:
            </span>
            {QUICK_HUBS.map((hub) => (
              <button
                key={hub.name}
                type="button"
                onClick={() => movePinTo(hub.lat, hub.lng, 13)}
                className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-sky-300 hover:text-sky-700 text-[11px] font-medium text-slate-600 transition cursor-pointer"
              >
                {hub.name}
              </button>
            ))}
          </div>
        </div>

        {/* Map Canvas + Preview */}
        <div className="p-4 space-y-3 overflow-y-auto flex-1">
          <div className="relative rounded-xl overflow-hidden border border-slate-200 isolate">
            <div ref={mapContainerRef} className="w-full h-64 sm:h-72 z-0" />
            {isResolving && (
              <div className="absolute top-3 right-3 z-20 px-2.5 py-1.5 rounded-lg bg-white/95 border border-slate-200 shadow-sm text-[11px] font-semibold text-sky-700 flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Looking up address...</span>
              </div>
            )}
          </div>

          {lookupError && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{lookupError}</span>
            </div>
          )}

          {/* Selected Details Preview (Editable before confirming) */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Detected Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Click on the map or refine street/house no."
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                District
              </label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Colombo"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Province
              </label>
              <select
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 cursor-pointer"
              >
                {KNOWN_PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
            <Navigation className="w-3.5 h-3.5 text-sky-600" />
            <span>
              Pin: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-600 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() =>
                onConfirm({
                  address: address.trim(),
                  district: district.trim(),
                  province,
                  latitude: coords.lat,
                  longitude: coords.lng,
                })
              }
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Apply Selected Location</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
