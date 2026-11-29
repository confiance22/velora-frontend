import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bike as BikeIcon, ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { ConfirmDialog } from '../../components/portal/ConfirmDialog';
import { PortalField, PortalFilterBar, PortalPageHeader, PortalStatusPill, portalInputClass } from '../../components/portal/PortalPrimitives';
import { PortalModal } from '../../components/portal/PortalModal';
import { PortalTable, type PortalColumn } from '../../components/portal/PortalTable';
import { RowActions } from '../../components/portal/RowActions';
import { useBikes, useDeleteBike, useSaveBike } from '../../hooks/useApi';
import { errorMessage } from '../../lib/api';
import { useAppStore } from '../../store/useAppStore';
import type { Bike, BikeType } from '../../types';

const emptyBike: Partial<Bike> = {
  name: '',
  type: 'CITY',
  description: '',
  pricePerHour: 10,
  pricePerDay: 50,
  status: 'AVAILABLE',
  colorOptions: ['#0284C7', '#0F172A', '#FFFFFF'],
  specs: {},
};

export function AdminFleetPage() {
  const { data: bikes = [], isLoading } = useBikes();
  const saveBike = useSaveBike();
  const deleteBike = useDeleteBike();
  const toast = useAppStore((state) => state.toast);
  const [searchParams, setSearchParams] = useSearchParams();
  const [editing, setEditing] = useState<Partial<Bike> | null>(null);
  const [deleting, setDeleting] = useState<Bike | null>(null);
  const [query, setQuery] = useState('');
  const [type, setType] = useState('ALL');
  const [status, setStatus] = useState('ALL');

  useEffect(() => {
    if (searchParams.get('new') !== '1') return;
    setEditing({ ...emptyBike, colorOptions: [...(emptyBike.colorOptions ?? [])] });
    const next = new URLSearchParams(searchParams);
    next.delete('new');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return bikes
      .filter((bike) => type === 'ALL' || bike.type === type)
      .filter((bike) => status === 'ALL' || bike.status === status)
      .filter((bike) => !term || `${bike.name} ${bike.description}`.toLowerCase().includes(term));
  }, [bikes, query, status, type]);

  const submitBike = async () => {
    if (!editing?.name?.trim()) {
      toast('A bike name is required.', 'error');
      return;
    }
    if (Number(editing.pricePerHour ?? 0) < 0 || Number(editing.pricePerDay ?? 0) < 0) {
      toast('Prices cannot be negative.', 'error');
      return;
    }
    try {
      await saveBike.mutateAsync(editing);
      toast(editing.id ? 'Bike updated.' : 'Bike added to the fleet.', 'success');
      setEditing(null);
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  };

  const removeBike = async () => {
    if (!deleting) return;
    try {
      await deleteBike.mutateAsync(deleting.id);
      toast('Bike removed from the fleet.', 'success');
      setDeleting(null);
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  };

  const columns: PortalColumn<Bike>[] = [
    {
      key: 'bike',
      header: 'Bike',
      sortValue: (bike) => bike.name,
      render: (bike) => (
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime/10 text-lime"><BikeIcon size={17} aria-hidden="true" /></span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-pearl">{bike.name}</p>
            <p className="truncate text-xs text-white/40">{bike.description}</p>
          </div>
        </div>
      ),
    },
    { key: 'type', header: 'Type', sortValue: (bike) => bike.type, render: (bike) => <span className="text-white/60">{bike.type}</span> },
    { key: 'hourly', header: 'Hourly', sortValue: (bike) => bike.pricePerHour, render: (bike) => <span className="font-semibold text-pearl">${bike.pricePerHour}</span> },
    { key: 'daily', header: 'Daily', sortValue: (bike) => bike.pricePerDay, render: (bike) => <span className="font-semibold text-pearl">${bike.pricePerDay}</span> },
    { key: 'status', header: 'Status', sortValue: (bike) => bike.status, render: (bike) => <PortalStatusPill status={bike.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (bike) => (
        <RowActions
          label={`Actions for ${bike.name}`}
          actions={[
            { label: 'Edit bike', icon: Pencil, onClick: () => setEditing({ ...bike, colorOptions: [...bike.colorOptions] }) },
            { label: 'View public page', icon: ExternalLink, onClick: () => window.open(`/bikes/${bike.id}`, '_blank', 'noopener,noreferrer') },
            { label: 'Delete bike', icon: Trash2, tone: 'danger', divider: true, onClick: () => setDeleting(bike) },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-7">
      <PortalPageHeader
        eyebrow="Fleet"
        title="Your machines, your rules."
        description="Keep pricing, descriptions and availability accurate across the whole site."
        actions={<Button onClick={() => setEditing({ ...emptyBike, colorOptions: [...(emptyBike.colorOptions ?? [])] })}><Plus size={16} /> Add bike</Button>}
      />

      <PortalFilterBar>
        <PortalField label="Search">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or description" className={`${portalInputClass} pl-10`} />
          </div>
        </PortalField>
        <PortalField label="Type" className="sm:max-w-48">
          <select value={type} onChange={(event) => setType(event.target.value)} className={portalInputClass}>
            <option value="ALL">All types</option>
            <option value="CITY">City</option>
            <option value="MOUNTAIN">Mountain</option>
            <option value="ELECTRIC">Electric</option>
          </select>
        </PortalField>
        <PortalField label="Status" className="sm:max-w-48">
          <select value={status} onChange={(event) => setStatus(event.target.value)} className={portalInputClass}>
            <option value="ALL">All statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="MAINTENANCE">Maintenance</option>
          </select>
        </PortalField>
      </PortalFilterBar>

      <PortalTable
        columns={columns}
        rows={filtered}
        rowKey={(bike) => `fleet-${bike.id}`}
        loading={isLoading}
        minWidth={820}
        pageSize={10}
        emptyTitle="No bikes match"
        emptyMessage="Adjust the filters or add a new bike to the fleet."
      />

      <PortalModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit bike' : 'Add a bike'}
        description="These details appear on the public fleet and booking pages."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button loading={saveBike.isPending} onClick={() => void submitBike()}>{editing?.id ? 'Save changes' : 'Add bike'}</Button>
          </>
        }
      >
        {editing && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input id="bike-name" label="Name" value={editing.name ?? ''} onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
            </div>
            <Select id="bike-type" label="Type" value={editing.type ?? 'CITY'} onChange={(event) => setEditing({ ...editing, type: event.target.value as BikeType })}>
              <option value="CITY">City</option>
              <option value="MOUNTAIN">Mountain</option>
              <option value="ELECTRIC">Electric</option>
            </Select>
            <Select id="bike-status" label="Status" value={editing.status ?? 'AVAILABLE'} onChange={(event) => setEditing({ ...editing, status: event.target.value as Bike['status'] })}>
              <option value="AVAILABLE">Available</option>
              <option value="MAINTENANCE">Maintenance</option>
            </Select>
            <div className="sm:col-span-2">
              <Textarea id="bike-description" label="Description" value={editing.description ?? ''} onChange={(event) => setEditing({ ...editing, description: event.target.value })} />
            </div>
            <Input id="bike-hourly" label="Price / hour" type="number" min="0" value={editing.pricePerHour ?? 0} onChange={(event) => setEditing({ ...editing, pricePerHour: Number(event.target.value) })} />
            <Input id="bike-daily" label="Price / day" type="number" min="0" value={editing.pricePerDay ?? 0} onChange={(event) => setEditing({ ...editing, pricePerDay: Number(event.target.value) })} />
            <div className="sm:col-span-2">
              <Input
                id="bike-colors"
                label="Color options (comma-separated hex)"
                value={(editing.colorOptions ?? []).join(', ')}
                onChange={(event) => setEditing({ ...editing, colorOptions: event.target.value.split(',').map((color) => color.trim()).filter(Boolean) })}
              />
            </div>
            <p className="sm:col-span-2 text-xs text-white/40">
              Preview the public page after saving: <Link to={`/bikes/${editing.id ?? 1}`} className="font-semibold text-lime hover:underline">bike details</Link>
            </p>
          </div>
        )}
      </PortalModal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this bike?"
        message="The bike will be removed from the catalog and can no longer be booked."
        itemName={deleting?.name}
        confirmLabel="Delete bike"
        loading={deleteBike.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => void removeBike()}
      />
    </div>
  );
}
