'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { CoordinatorReport } from '@/lib/types';

// Leaflet's default marker icons reference image files by relative URL,
// which breaks under bundlers. Rebuild them from CDN URLs instead.
const userIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const hospitalIcon = new L.DivIcon({
  className: '',
  html: `<div style="background:#FF3B4E;width:14px;height:14px;border-radius:50%;border:2px solid #0A0E14;box-shadow:0 0 0 2px #FF3B4E33"></div>`,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

const RISK_COLOR: Record<string, string> = {
  low: '#34D399',
  moderate: '#FFB020',
  high: '#FF6B35',
  severe: '#FF3B4E',
};

/**
 * Leaflet measures its container's pixel size once, when the map is first
 * created. In a CSS Grid/flex layout, the container can report a stale or
 * too-small size at that exact moment — the map then renders tiles for
 * that wrong size and never re-measures on its own. This forces a
 * re-measure right after mount and on every window resize.
 */
function MapResizeHandler() {
  const map = useMap();

  useEffect(() => {
    const invalidate = () => map.invalidateSize();

    invalidate();
    const t = setTimeout(invalidate, 250);

    window.addEventListener('resize', invalidate);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', invalidate);
    };
  }, [map]);

  return null;
}

export function MapView({ report }: { report: CoordinatorReport | null }) {
  const center: [number, number] = report ? [report.location.lat, report.location.lng] : [19.076, 72.8777];
  const hospitals = (report?.agentResults.hospital?.results ?? []) as Array<{
    id: string; name: string; lat: number; lng: number; distanceKm: number; address: string;
  }>;
  const riskColor = report ? RISK_COLOR[report.riskLevel] ?? '#29D3C6' : '#29D3C6';

  return (
    <div className="h-full w-full overflow-hidden rounded-2xl border border-line">
      <MapContainer center={center} zoom={13} scrollWheelZoom className="h-full w-full" style={{ background: '#121826' }}>
        <MapResizeHandler />
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Circle
          center={center}
          radius={report?.riskLevel === 'severe' || report?.riskLevel === 'high' ? 2500 : 1200}
          pathOptions={{ color: riskColor, fillColor: riskColor, fillOpacity: 0.08, weight: 1 }}
        />

        <Marker position={center} icon={userIcon}>
          <Popup>{report?.location.label || 'Your location'}</Popup>
        </Marker>

        {hospitals.map((h) => (
          <Marker key={h.id} position={[h.lat, h.lng]} icon={hospitalIcon}>
            <Popup>
              <div className="font-semibold">{h.name}</div>
              <div className="text-xs">{h.address}</div>
              <div className="text-xs">{h.distanceKm} km away</div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}