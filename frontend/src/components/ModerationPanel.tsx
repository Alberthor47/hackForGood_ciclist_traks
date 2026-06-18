import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { proposalsApi } from '../api/client';
import type { Proposal } from '../api/client';

function ModerationRow({ proposal, onAction }: { proposal: Proposal; onAction: (id: string, action: 'hide' | 'restore' | 'reject', reason: string) => void }) {
  const [reason, setReason] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [pendingAction, setPendingAction] = useState<'hide' | 'restore' | 'reject' | null>(null);

  const submit = () => {
    if (!pendingAction) return;
    if (!reason.trim()) { alert('Reason is required.'); return; }
    onAction(proposal.id, pendingAction, reason.trim());
    setReason('');
    setPendingAction(null);
    setExpanded(false);
  };

  return (
    <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 12, marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <strong>{proposal.title}</strong>
          <span style={{ marginLeft: 8, fontSize: 12, background: proposal.status === 'published' ? '#dcfce7' : '#fee2e2', padding: '2px 8px', borderRadius: 999, color: proposal.status === 'published' ? '#166534' : '#991b1b' }}>
            {proposal.status}
          </span>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#555' }}>{proposal.category} · By {proposal.creatorDisplayName}</p>
        </div>
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          {proposal.status !== 'hidden' && (
            <button onClick={() => { setPendingAction('hide'); setExpanded(true); }} style={{ padding: '4px 10px', fontSize: 13, borderRadius: 6, border: '1px solid #d1d5db', cursor: 'pointer' }}>Hide</button>
          )}
          {proposal.status !== 'published' && (
            <button onClick={() => { setPendingAction('restore'); setExpanded(true); }} style={{ padding: '4px 10px', fontSize: 13, borderRadius: 6, border: '1px solid #d1d5db', cursor: 'pointer' }}>Restore</button>
          )}
          {proposal.status !== 'rejected' && (
            <button onClick={() => { setPendingAction('reject'); setExpanded(true); }} style={{ padding: '4px 10px', fontSize: 13, borderRadius: 6, border: '1px solid #d1d5db', background: '#fef2f2', cursor: 'pointer' }}>Reject</button>
          )}
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for this action…"
            maxLength={500}
            style={{ flex: 1, padding: '6px 10px', borderRadius: 6, border: '1px solid #ccc' }}
          />
          <button onClick={submit} style={{ padding: '6px 14px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>Confirm</button>
          <button onClick={() => { setExpanded(false); setPendingAction(null); setReason(''); }} style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid #ccc', cursor: 'pointer' }}>Cancel</button>
        </div>
      )}
    </div>
  );
}

export function ModerationPanel() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [_status, _setStatus] = useState<string>('');

  const { data, isLoading } = useQuery({
    queryKey: ['proposals-admin', page, status],
    queryFn: () => proposalsApi.list({ page, limit: 20 }),
  });

  const moderateMutation = useMutation({
    mutationFn: ({ id, action, reason }: { id: string; action: 'hide' | 'restore' | 'reject'; reason: string }) =>
      proposalsApi.moderate(id, action, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals-admin'] });
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
    },
  });

  const proposals: Proposal[] = data?.data.data ?? [];
  const meta = data?.data.meta;

  return (
    <div style={{ padding: 24 }}>
      <h2>Moderation Panel</h2>

      {isLoading && <p>Loading…</p>}

      {proposals.map((p) => (
        <ModerationRow
          key={p.id}
          proposal={p}
          onAction={(id, action, reason) => moderateMutation.mutate({ id, action, reason })}
        />
      ))}

      {meta && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 16 }}>
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid #ccc', cursor: 'pointer' }}>← Prev</button>
          <span>Page {meta.page} · {meta.total} total</span>
          <button disabled={meta.page * meta.limit >= meta.total} onClick={() => setPage((p) => p + 1)} style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid #ccc', cursor: 'pointer' }}>Next →</button>
        </div>
      )}
    </div>
  );
}
