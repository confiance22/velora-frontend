import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Inbox, Mail, Search } from 'lucide-react';
import { PortalEmptyState, PortalField, PortalFilterBar, PortalPageHeader, portalInputClass } from '../../components/portal/PortalPrimitives';
import { PortalModal } from '../../components/portal/PortalModal';
import { PortalTable, type PortalColumn } from '../../components/portal/PortalTable';
import { RowActions } from '../../components/portal/RowActions';

interface ContactMessage {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  reference?: string;
  submittedAt?: string;
}

function readMessages(): ContactMessage[] {
  try {
    const raw = localStorage.getItem('velora_contact_messages');
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return (parsed as ContactMessage[]).sort(
      (a, b) => new Date(b.submittedAt ?? 0).getTime() - new Date(a.submittedAt ?? 0).getTime(),
    );
  } catch {
    return [];
  }
}

export function AdminEnquiriesPage() {
  const [messages] = useState<ContactMessage[]>(readMessages);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ContactMessage | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return messages;
    return messages.filter((message) =>
      [message.name, message.email, message.subject, message.message, message.reference]
        .filter(Boolean)
        .some((value) => value?.toLowerCase().includes(term)),
    );
  }, [messages, query]);

  const columns: PortalColumn<ContactMessage>[] = [
    { key: 'reference', header: 'Reference', render: (message) => <span className="font-mono text-xs text-white/55">{message.reference ?? '—'}</span> },
    { key: 'subject', header: 'Subject', sortValue: (message) => message.subject ?? '', render: (message) => <span className="font-semibold text-pearl">{message.subject ?? 'General question'}</span> },
    { key: 'name', header: 'From', sortValue: (message) => message.name ?? '', render: (message) => <span className="text-white/65">{message.name ?? 'Unknown'}</span> },
    { key: 'email', header: 'Email', render: (message) => <span className="text-white/55">{message.email ?? '—'}</span> },
    {
      key: 'received',
      header: 'Received',
      sortValue: (message) => new Date(message.submittedAt ?? 0).getTime(),
      render: (message) => <span className="text-white/55">{message.submittedAt ? new Date(message.submittedAt).toLocaleString() : '—'}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (message) => <RowActions label="Enquiry actions" actions={[{ label: 'Read message', icon: Inbox, onClick: () => setSelected(message) }]} />,
    },
  ];

  return (
    <div className="space-y-7">
      <PortalPageHeader
        eyebrow="Enquiries"
        title="Conversations worth keeping."
        description="Messages sent through the public contact form are stored here on this device."
        actions={
          <Link to="/contact" className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-white/15 px-5 py-2.5 text-xs font-bold text-white/65 transition-colors hover:border-lime/50 hover:text-lime">
            Open contact form <ArrowUpRight size={14} />
          </Link>
        }
      />

      {messages.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-panel shadow-glass">
          <PortalEmptyState
            icon={Inbox}
            title="No enquiries yet"
            message="When a rider sends a message through the contact page, it will appear here with its reference."
            action={<Link to="/contact" className="btn-neon inline-flex">Open contact form</Link>}
          />
        </div>
      ) : (
        <>
          <PortalFilterBar>
            <PortalField label="Search">
              <div className="relative">
                <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" aria-hidden="true" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, email or subject" className={`${portalInputClass} pl-10`} />
              </div>
            </PortalField>
          </PortalFilterBar>
          <PortalTable
            columns={columns}
            rows={filtered}
            rowKey={(message) => `enquiry-${message.reference ?? message.submittedAt ?? Math.random()}`}
            minWidth={860}
            pageSize={10}
            emptyTitle="No matches"
            emptyMessage="Try a different search term."
          />
        </>
      )}

      <PortalModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.subject ?? 'Enquiry'}
        description={selected?.reference ? `Reference ${selected.reference}` : undefined}
        footer={
          selected?.email && (
            <a href={`mailto:${selected.email}`} className="btn-neon inline-flex items-center gap-2">
              <Mail size={15} /> Reply by email
            </a>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-midnight/30 p-4">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-white/40">From</p>
                <p className="mt-1.5 text-sm font-semibold text-pearl">{selected.name ?? 'Unknown'}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-midnight/30 p-4">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-white/40">Received</p>
                <p className="mt-1.5 text-sm font-semibold text-pearl">{selected.submittedAt ? new Date(selected.submittedAt).toLocaleString() : '—'}</p>
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-midnight/30 p-5 text-sm leading-relaxed text-white/70">
              {selected.message ?? 'No message body was saved with this enquiry.'}
            </div>
          </div>
        )}
      </PortalModal>
    </div>
  );
}
