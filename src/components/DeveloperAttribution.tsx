import React, { useState } from 'react';
import { Check, Copy, Mail, Phone, X } from 'lucide-react';

const DEV_NAME = 'Dev Harwani';
const DEV_PHONE = '+91 95293 96423';
const DEV_PHONE_HREF = 'tel:+919529396423';
const DEV_EMAIL = 'devharwani7a@gmail.com';
const DEV_EMAIL_HREF = 'mailto:devharwani7a@gmail.com';

export function DeveloperAttribution({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<'phone' | 'email' | null>(null);

  const handleCopy = async (value: string, field: 'phone' | 'email') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(field);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      // Clipboard API may be restricted in some sandbox contexts
    }
  };

  return (
    <>
      <footer
        className={`no-print border-t border-[#E2E6EC] bg-white ${
          compact ? 'px-4 py-2' : 'px-6 py-2.5'
        } flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]`}
      >
        <span>ArthaReport · Local-First Rule-Based Project Report Generator</span>
        <span>
          Developed by{' '}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="font-semibold text-[#1B4332] underline decoration-[#1B4332]/40 underline-offset-2 hover:text-[#111B2B]"
          >
            {DEV_NAME}
          </button>
        </span>
      </footer>

      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dev-contact-title"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-md border border-[#C9D1DC] bg-white p-5 text-[#111B2B] shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E6EC] pb-3">
              <div>
                <h2 id="dev-contact-title" className="text-sm font-semibold text-[#111B2B]">
                  {DEV_NAME}
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">Developer Contact Details</p>
              </div>
              <button
                type="button"
                aria-label="Close contact dialog"
                onClick={() => setOpen(false)}
                className="rounded p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#111B2B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 rounded border border-[#E2E6EC] bg-[#F8FAFC] px-3 py-2.5">
                <a href={DEV_PHONE_HREF} className="flex items-center gap-2 font-mono font-medium text-[#111B2B] hover:text-[#1B4332] hover:underline">
                  <Phone className="h-3.5 w-3.5 text-[#1B4332]" />
                  <span>{DEV_PHONE}</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy(DEV_PHONE, 'phone')}
                  aria-label="Copy phone number"
                  className="rounded p-1 text-[#475569] hover:bg-white hover:text-[#111B2B]"
                >
                  {copied === 'phone' ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 rounded border border-[#E2E6EC] bg-[#F8FAFC] px-3 py-2.5">
                <a href={DEV_EMAIL_HREF} className="flex min-w-0 items-center gap-2 font-medium text-[#111B2B] hover:text-[#1B4332] hover:underline">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" />
                  <span className="truncate">{DEV_EMAIL}</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy(DEV_EMAIL, 'email')}
                  aria-label="Copy email address"
                  className="shrink-0 rounded p-1 text-[#475569] hover:bg-white hover:text-[#111B2B]"
                >
                  {copied === 'email' ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
