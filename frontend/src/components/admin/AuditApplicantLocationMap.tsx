import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin } from 'lucide-react';
import { createPinIcon } from '../common/MapLocationPickerModal';

export interface ApplicantLocationPreviewData {
  hasLocation: boolean;
  applicantName?: string | null;
  applicantEmail?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  district?: string | null;
  province?: string | null;
}

interface AuditApplicantLocationMapProps {
  location: ApplicantLocationPreviewData;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const AuditApplicantLocationMap: React.FC<AuditApplicantLocationMapProps> = ({
  location,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const lat = location.latitude;
  const lng = location.longitude;

  useEffect(() => {
    if (typeof lat !== 'number' || typeof lng !== 'number' || !mapContainerRef.current) {
      return;
    }

    const map = L.map(mapContainerRef.current, {
      center: [lat, lng],
      zoom: 14,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      draggable: false,
      icon: createPinIcon(),
    }).addTo(map);

    if (location.applicantName || location.address || location.district) {
      const lines = [
        location.applicantName ? `<strong>${escapeHtml(location.applicantName)}</strong>` : '',
        location.address ? escapeHtml(location.address) : '',
        [location.district, location.province].filter(Boolean).map((v) => escapeHtml(String(v))).join(', '),
      ].filter(Boolean);
      marker.bindPopup(lines.join('<br/>'));
    }

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(timer);
      map.remove();
    };
  }, [lat, lng, location.applicantName, location.address, location.district, location.province]);

  if (!location.hasLocation || typeof lat !== 'number' || typeof lng !== 'number') {
    return null;
  }

  const googleMapsUrl = `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
  const regionLabel = [location.district, location.province].filter(Boolean).join(' • ');

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden space-y-2.5 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0 mt-0.5">
            <MapPin className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900">
              Applicant Registered Location
            </p>
            {(location.address || regionLabel) && (
              <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                {location.address ? `${location.address}` : ''}
                {location.address && regionLabel ? ' • ' : ''}
                {regionLabel}
              </p>
            )}
          </div>
        </div>

        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-sky-50 hover:border-sky-200 text-[11px] font-semibold text-sky-700 transition shrink-0"
        >
          <span>Open Maps</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      <div
        ref={mapContainerRef}
        className="w-full h-44 rounded-xl border border-slate-200 overflow-hidden bg-slate-100 z-0"
      />

      <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
        <span>
          Coordinates: {lat.toFixed(5)}, {lng.toFixed(5)}
        </span>
        {location.applicantEmail && <span>{location.applicantEmail}</span>}
      </div>
    </div>
  );
};
