import { AlertTriangle } from 'lucide-react';
import { Button } from '../ui/Button';
import { PortalModal } from './PortalModal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  itemName?: string;
  confirmLabel?: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  itemName,
  confirmLabel = 'Confirm',
  loading = false,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <PortalModal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button variant="danger" onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="flex gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-red-500/10 text-red-400">
          <AlertTriangle size={20} aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm leading-relaxed text-white/60">
            {message}
            {itemName && <> <span className="font-semibold text-pearl">&ldquo;{itemName}&rdquo;</span>.</>}
          </p>
          <p className="mt-3 text-xs text-white/40">This action cannot be undone.</p>
        </div>
      </div>
    </PortalModal>
  );
}
