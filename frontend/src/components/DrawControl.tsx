import { useEffect, useRef, useState, useCallback } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import type { GeoJsonGeometry, GeometryType } from '../api/client';

interface DrawControlProps {
  mode: 'Point' | 'LineString' | null;
  onGeometryComplete: (geo: GeoJsonGeometry) => void;
}

/**
 * Imperative Leaflet drawing control.
 * - "Point" mode: click to drop a single pin.
 * - "LineString" mode: click to add waypoints, double-click to finish.
 */
export function DrawControl({ mode, onGeometryComplete }: DrawControlProps) {
  const map = useMap();
  const pointsRef = useRef<L.LatLng[]>([]);
  const polylineRef = useRef<L.Polyline | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const reset = useCallback(() => {
    if (polylineRef.current) { map.removeLayer(polylineRef.current); polylineRef.current = null; }
    if (markerRef.current) { map.removeLayer(markerRef.current); markerRef.current = null; }
    pointsRef.current = [];
  }, [map]);

  useEffect(() => {
    reset();
    if (!mode) return;

    map.getContainer().style.cursor = 'crosshair';

    const onClick = (e: L.LeafletMouseEvent) => {
      if (mode === 'Point') {
        reset();
        const marker = L.marker(e.latlng).addTo(map);
        markerRef.current = marker;
        onGeometryComplete({
          type: 'Point',
          coordinates: [e.latlng.lng, e.latlng.lat],
        });
      } else if (mode === 'LineString') {
        pointsRef.current.push(e.latlng);
        if (polylineRef.current) {
          polylineRef.current.setLatLngs(pointsRef.current);
        } else {
          polylineRef.current = L.polyline(pointsRef.current, { color: '#2563eb' }).addTo(map);
        }
      }
    };

    const onDblClick = (e: L.LeafletMouseEvent) => {
      if (mode === 'LineString' && pointsRef.current.length >= 2) {
        L.DomEvent.stop(e);
        const coords = pointsRef.current.map((ll) => [ll.lng, ll.lat]);
        onGeometryComplete({ type: 'LineString', coordinates: coords });
      }
    };

    map.on('click', onClick);
    map.on('dblclick', onDblClick);

    return () => {
      map.off('click', onClick);
      map.off('dblclick', onDblClick);
      map.getContainer().style.cursor = '';
    };
  }, [mode, map, reset, onGeometryComplete]);

  return null;
}

// ── Toolbar shown above the map ───────────────────────────────────────────────
interface DrawToolbarProps {
  mode: 'Point' | 'LineString' | null;
  onModeChange: (m: 'Point' | 'LineString' | null) => void;
}

export function DrawToolbar({ mode, onModeChange }: DrawToolbarProps) {
  return (
    <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
      <button
        onClick={() => onModeChange(mode === 'Point' ? null : 'Point')}
        style={{ background: mode === 'Point' ? '#2563eb' : undefined, color: mode === 'Point' ? '#fff' : undefined, padding: '6px 14px', borderRadius: 6, border: '1px solid #ccc', cursor: 'pointer' }}
      >
        📍 Drop pin
      </button>
      <button
        onClick={() => onModeChange(mode === 'LineString' ? null : 'LineString')}
        style={{ background: mode === 'LineString' ? '#2563eb' : undefined, color: mode === 'LineString' ? '#fff' : undefined, padding: '6px 14px', borderRadius: 6, border: '1px solid #ccc', cursor: 'pointer' }}
      >
        📏 Draw route
      </button>
      {mode && <small style={{ lineHeight: '32px', color: '#555' }}>{mode === 'LineString' ? 'Click to add points, double-click to finish.' : 'Click anywhere on the map.'}</small>}
    </div>
  );
}

// Floating draw state hook for use across components
export function useDrawMode() {
  const [mode, setMode] = useState<GeometryType | null>(null);
  const [geometry, setGeometry] = useState<GeoJsonGeometry | null>(null);

  const handleGeometry = useCallback((geo: GeoJsonGeometry) => {
    setGeometry(geo);
    setMode(null); // Exit draw mode after geometry is set
  }, []);

  return { mode, setMode, geometry, setGeometry, handleGeometry };
}
