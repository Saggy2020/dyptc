'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatINR } from '@/lib/utils';
import type { WorkerWithDistance } from '@/lib/services/workers-service';

interface WorkerMapProps {
  workers: WorkerWithDistance[];
  userLocation?: { lat: number; lng: number } | null;
}

export function WorkerMap({ workers, userLocation }: WorkerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (!mapRef.current) {
      const center: [number, number] = userLocation
        ? [userLocation.lat, userLocation.lng]
        : workers[0]
        ? [workers[0].latitude, workers[0].longitude]
        : [18.5204, 73.8567];

      mapRef.current = L.map(containerRef.current, {
        center,
        zoom: userLocation ? 11 : 6,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;

    // Clear existing non-tile layers
    map.eachLayer((layer) => {
      if (!(layer instanceof L.TileLayer)) {
        map.removeLayer(layer);
      }
    });

    if (userLocation) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 9,
        color: '#0F2A4A',
        fillColor: '#3B82F6',
        fillOpacity: 0.9,
        weight: 3,
      })
        .bindPopup('<strong>Your Current Location</strong>')
        .addTo(map);
    }

    // Group nearby markers by rounded lat/lng (~1km clusters) to prevent overlap
    const clusters = new Map<string, WorkerWithDistance[]>();
    for (const w of workers) {
      const key = `${w.latitude.toFixed(2)},${w.longitude.toFixed(2)}`;
      const existing = clusters.get(key) ?? [];
      existing.push(w);
      clusters.set(key, existing);
    }

    const bounds: [number, number][] = [];

    clusters.forEach((group) => {
      const first = group[0];
      if (!first) return;
      bounds.push([first.latitude, first.longitude]);

      const count = group.length;
      const icon = L.divIcon({
        className: 'kaamsetu-map-pin',
        html: `<div style="background:#BA3D08;color:#fff;border:2px solid #0F2A4A;border-radius:9999px;min-width:30px;height:30px;padding:0 6px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;box-shadow:0 3px 8px rgba(0,0,0,0.25);">${
          count > 1 ? count : '★'
        }</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const esc = (raw: string) =>
        raw
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');

      const listHtml = group
        .slice(0, 4)
        .map(
          (w) =>
            `<div style="margin-bottom:6px;border-bottom:1px solid #eee;padding-bottom:4px;">
              <strong>${esc(w.full_name)}</strong> (${esc(w.occupation_en)})<br/>
              <span style="font-size:11px;color:#475569;">${esc(w.area)}, ${esc(w.city)} • Bharosa ${w.bharosa_score}/100 • ${esc(formatINR(w.expected_wage_min))}/day</span><br/>
              <a href="/worker/${encodeURIComponent(w.worker_id)}" style="color:#BA3D08;font-weight:700;font-size:11px;">Open Digital Card →</a>
            </div>`
        )
        .join('');

      const extraHtml =
        group.length > 4
          ? `<div style="font-size:11px;color:#64748b;">+${group.length - 4} more worker(s) in this area</div>`
          : '';

      L.marker([first.latitude, first.longitude], { icon })
        .bindPopup(`<div style="min-width:210px;">${listHtml}${extraHtml}</div>`)
        .addTo(map);
    });

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
    } else if (bounds.length === 1 && bounds[0]) {
      map.setView(bounds[0], 12);
    }
  }, [workers, userLocation]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className="h-[460px] w-full overflow-hidden rounded-2xl border shadow-card"
        aria-label="Map of workers by area"
      />
      <p className="text-xs text-muted-foreground">
        OpenStreetMap interactive pin clusters (no paid API keys required). Tap any saffron badge to
        view workers in that area.
      </p>
    </div>
  );
}
