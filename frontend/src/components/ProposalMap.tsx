import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useQuery } from '@tanstack/react-query';
import { proposalsApi } from '../api/client';
import type { Proposal, HeatmapPoint, ListProposalsParams } from '../api/client';

// Fix Leaflet default icon path broken by bundlers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// ── Heatmap layer (uses Leaflet.heat imperatively) ────────────────────────────
function HeatmapLayer({ points }: { points: HeatmapPoint[] }) {
  const map = useMap();
  const layerRef = useRef<any>(null);

  useEffect(() => {
    if (!points.length) return;
    const data = points.map((p) => [p.lat, p.lng, 1.0]);
    if (layerRef.current) map.removeLayer(layerRef.current);
    // leaflet.heat is loaded as a side-effect via import below
    const heat = (L as any).heatLayer(data, { radius: 25, blur: 15, maxZoom: 17 });
    heat.addTo(map);
    layerRef.current = heat;
    return () => { map.removeLayer(heat); };
  }, [map, points]);

  return null;
}

// ── Centroid helper for non-Point geometry ────────────────────────────────────
function geometryCentroid(proposal: Proposal): [number, number] | null {
  const geo = proposal.location;
  if (geo.type === 'Point') {
    const [lng, lat] = geo.coordinates as number[];
    return [lat, lng];
  }
  if (geo.type === 'LineString') {
    const coords = geo.coordinates as number[][];
    const mid = coords[Math.floor(coords.length / 2)];
    return [mid[1], mid[0]];
  }
  if (geo.type === 'Polygon') {
    const ring = (geo.coordinates as number[][][])[0];
    return [ring[0][1], ring[0][0]];
  }
  return null;
}

// ── Main map component ────────────────────────────────────────────────────────
interface ProposalMapProps {
  filters?: ListProposalsParams;
  showHeatmap?: boolean;
  onProposalClick?: (p: Proposal) => void;
}

export function ProposalMap({ filters, showHeatmap = true, onProposalClick }: ProposalMapProps) {
  const { data: proposalsData } = useQuery({
    queryKey: ['proposals', filters],
    queryFn: () => proposalsApi.list({ ...filters, limit: 500 }),
  });

  const { data: heatmapData } = useQuery({
    queryKey: ['heatmap'],
    queryFn: () => proposalsApi.getHeatmap(),
    enabled: showHeatmap,
  });

  const proposals = proposalsData?.data.data ?? [];
  const heatPoints = heatmapData?.data.data ?? [];

  return (
    <MapContainer
      center={[19.4326, -99.1332]}
      zoom={12}
      style={{ height: '100%', width: '100%' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {showHeatmap && heatPoints.length > 0 && <HeatmapLayer points={heatPoints} />}

      <MarkerClusterGroup>
        {proposals.map((p) => {
          const pos = geometryCentroid(p);
          if (!pos) return null;
          return (
            <Marker
              key={p.id}
              position={pos}
              eventHandlers={{ click: () => onProposalClick?.(p) }}
            >
              <Popup>
                <strong>{p.title}</strong><br />
                <span>{p.category}</span><br />
                <small>By {p.creatorDisplayName}</small>
              </Popup>
            </Marker>
          );
        })}
      </MarkerClusterGroup>
    </MapContainer>
  );
}
