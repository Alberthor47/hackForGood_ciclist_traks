import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { proposalsApi } from '../api/client';
import type { ProposalCategory, GeoJsonGeometry } from '../api/client';
import { DrawControl, DrawToolbar, useDrawMode } from './DrawControl';

const CATEGORIES: { value: ProposalCategory; label: string }[] = [
  { value: 'cycling_infrastructure', label: 'Cycling infrastructure' },
  { value: 'safety', label: 'Safety' },
  { value: 'services', label: 'Services' },
  { value: 'connectivity', label: 'Connectivity' },
  { value: 'other', label: 'Other' },
];

interface Props {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function ProposalForm({ onSuccess, onCancel }: Props) {
  const queryClient = useQueryClient();
  const { mode, setMode, geometry, handleGeometry } = useDrawMode() as { mode: 'Point' | 'LineString' | null; setMode: (m: 'Point' | 'LineString' | null) => void; geometry: GeoJsonGeometry | null; handleGeometry: (geo: GeoJsonGeometry) => void };

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProposalCategory>('other');
  const [tags, setTags] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: { title: string; description: string; category: ProposalCategory; location: GeoJsonGeometry; tags: string[] }) =>
      proposalsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      queryClient.invalidateQueries({ queryKey: ['heatmap'] });
      onSuccess?.();
    },
    onError: () => setError('Failed to submit proposal. Please try again.'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!geometry) { setError('Please draw or pin a location on the map first.'); return; }
    if (!title.trim()) { setError('Title is required.'); return; }
    setError(null);
    mutation.mutate({
      title: title.trim(),
      description: description.trim(),
      category,
      location: geometry,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2 style={{ margin: 0 }}>New Proposal</h2>

      <DrawToolbar mode={mode} onModeChange={setMode} />

      <div style={{ height: 300, borderRadius: 8, overflow: 'hidden', border: '1px solid #ddd' }}>
        <MapContainer center={[19.4326, -99.1332]} zoom={12} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <DrawControl mode={mode} onGeometryComplete={handleGeometry} />
        </MapContainer>
      </div>

      {geometry && (
        <p style={{ margin: 0, color: '#166534', fontSize: 14 }}>
          ✓ {geometry.type} geometry set.
        </p>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label>
          Title *
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            required
            style={{ display: 'block', width: '100%', marginTop: 4, padding: '6px 10px', borderRadius: 6, border: '1px solid #ccc' }}
          />
        </label>

        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={5000}
            rows={4}
            style={{ display: 'block', width: '100%', marginTop: 4, padding: '6px 10px', borderRadius: 6, border: '1px solid #ccc' }}
          />
        </label>

        <label>
          Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ProposalCategory)}
            style={{ display: 'block', width: '100%', marginTop: 4, padding: '6px 10px', borderRadius: 6, border: '1px solid #ccc' }}
          >
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>

        <label>
          Tags (comma-separated)
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="e.g. north, insurgentes, safety"
            style={{ display: 'block', width: '100%', marginTop: 4, padding: '6px 10px', borderRadius: 6, border: '1px solid #ccc' }}
          />
        </label>

        {error && <p style={{ color: '#dc2626', margin: 0 }}>{error}</p>}

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="submit"
            disabled={mutation.isPending}
            style={{ padding: '8px 20px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
          >
            {mutation.isPending ? 'Submitting…' : 'Submit Proposal'}
          </button>
          <button type="button" onClick={onCancel} style={{ padding: '8px 20px', borderRadius: 6, border: '1px solid #ccc', cursor: 'pointer' }}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
