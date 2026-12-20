import React from 'react';

export function Field({
  label,
  hint,
  required,
  children,
  className = '',
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="flex items-center gap-1.5 text-xs font-medium text-[#334155]">
        {label}
        {required && <span className="text-[#B91C1C]" aria-hidden="true">*</span>}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-[#64748B]">{hint}</span>}
    </label>
  );
}

export const inputCls =
  'w-full rounded border border-[#C9D1DC] bg-white px-2.5 py-1.5 text-sm text-[#111B2B] placeholder:text-[#94A3B8] transition-colors focus:border-[#1B4332] focus:outline-none focus:ring-1 focus:ring-[#1B4332]';

export const numInputCls =
  'w-full rounded border border-[#C9D1DC] bg-white px-2.5 py-1.5 text-right font-mono text-sm tabular-nums text-[#111B2B] transition-colors focus:border-[#1B4332] focus:outline-none focus:ring-1 focus:ring-[#1B4332]';

export const compactNumCls =
  'w-full rounded border border-[#D4DCE6] bg-[#FFFBEB] px-2 py-1 text-right font-mono text-xs tabular-nums text-[#111B2B] focus:border-[#1B4332] focus:bg-white focus:outline-none';

export const btnPrimary =
  'inline-flex items-center justify-center gap-1.5 rounded bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143326] disabled:opacity-50 whitespace-nowrap shrink-0';

export const btnSecondary =
  'inline-flex items-center justify-center gap-1.5 rounded border border-[#C9D1DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#111B2B] transition-colors hover:bg-[#F1F5F9] disabled:opacity-50 whitespace-nowrap shrink-0';

export const btnDanger =
  'inline-flex items-center justify-center gap-1.5 rounded border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2] disabled:opacity-50 whitespace-nowrap shrink-0';

export function Panel({
  title,
  description,
  actions,
  children,
  className = '',
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-md border border-[#E2E6EC] bg-white ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6EC] px-5 py-3.5">
          <div>
            {title && <h3 className="text-sm font-semibold text-[#111B2B]">{title}</h3>}
            {description && <p className="mt-0.5 text-xs text-[#64748B]">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm Delete',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-md border border-[#C9D1DC] bg-white p-6">
        <h3 id="confirm-dialog-title" className="text-base font-semibold text-[#111B2B]">
          {title}
        </h3>
        <p className="mt-2 text-sm text-[#475569]">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-2">
          <button type="button" onClick={onCancel} className={btnSecondary}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center justify-center rounded bg-[#B91C1C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#991B1B]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function InlineNotice({
  kind,
  title,
  children,
}: {
  kind: 'ok' | 'warn' | 'error' | 'info';
  title: string;
  children?: React.ReactNode;
}) {
  const styles =
    kind === 'ok'
      ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]'
      : kind === 'warn'
        ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#78350F]'
        : kind === 'error'
          ? 'border-[#FECACA] bg-[#FEF2F2] text-[#7F1D1D]'
          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#1E293B]';
  return (
    <div className={`rounded border px-4 py-3 text-xs ${styles}`}>
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-1 leading-relaxed">{children}</div>}
    </div>
  );
}

export function parseNum(val: string): number {
  const cleaned = val.replace(/,/g, '').trim();
  if (!cleaned) return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}
