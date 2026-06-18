import { useState } from 'react';
import { ProposalMap } from '../components/ProposalMap';
import { ProposalForm } from '../components/ProposalForm';
import type { Proposal, ProposalCategory } from '../api/client';

const CATEGORIES: ProposalCategory[] = ['cycling_infrastructure', 'safety', 'services', 'connectivity', 'other'];

export function MapPage() {
  const [showForm, setShowForm] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<ProposalCategory | undefined>();
  const [showHeatmap, setShowHeatmap] = useState(true);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Top bar */}
      <header style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '10px 20px', background: '#1e3a5f', color: '#fff' }}>
        <h1 style={{ margin: 0, fontSize: 18 }}>🚲 Mapa Ciclista CDMX</h1>
        <div style={{ flex: 1 }} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
          <input type="checkbox" checked={showHeatmap} onChange={(e) => setShowHeatmap(e.target.checked)} />
          Heatmap
        </label>
        <select
          value={categoryFilter ?? ''}
          onChange={(e) => setCategoryFilter((e.target.value as ProposalCategory) || undefined)}
          style={{ padding: '4px 8px', borderRadius: 6 }}
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
        </select>
        <button
          onClick={() => setShowForm(true)}
          style={{ padding: '6px 14px', background: '#22c55e', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
        >
          + New Proposal
        </button>
        <a href="/admin" style={{ color: '#93c5fd', fontSize: 13 }}>Admin</a>
      </header>

      {/* Map */}
      <div style={{ flex: 1, position: 'relative' }}>
        <ProposalMap
          filters={{ category: categoryFilter }}
          showHeatmap={showHeatmap}
          onProposalClick={setSelectedProposal}
        />

        {/* Proposal detail sidebar */}
        {selectedProposal && (
          <div style={{ position: 'absolute', top: 16, right: 16, width: 320, background: '#fff', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,.15)', padding: 16, zIndex: 1000 }}>
            <button onClick={() => setSelectedProposal(null)} style={{ float: 'right', background: 'none', border: 'none', fontSize: 18, cursor: 'pointer' }}>×</button>
            <h3 style={{ margin: '0 0 8px' }}>{selectedProposal.title}</h3>
            <span style={{ fontSize: 12, background: '#dbeafe', padding: '2px 8px', borderRadius: 999 }}>{selectedProposal.category.replace(/_/g, ' ')}</span>
            <p style={{ margin: '12px 0', fontSize: 14 }}>{selectedProposal.description}</p>
            <p style={{ margin: 0, fontSize: 12, color: '#6b7280' }}>By {selectedProposal.creatorDisplayName} · {new Date(selectedProposal.createdAt).toLocaleDateString()}</p>
            {selectedProposal.tags.length > 0 && (
              <p style={{ margin: '8px 0 0', fontSize: 12, color: '#6b7280' }}>Tags: {selectedProposal.tags.join(', ')}</p>
            )}
          </div>
        )}

        {/* New proposal form overlay */}
        {showForm && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: '90%', maxWidth: 700, maxHeight: '90vh', overflowY: 'auto' }}>
              <ProposalForm
                onSuccess={() => setShowForm(false)}
                onCancel={() => setShowForm(false)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
