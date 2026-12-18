import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/** Pop-up for the ID card and the setup checklist. The native dialog handles focus and the Esc key. */
export default function ProfileDialog({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="w-[calc(100%-2rem)] max-w-[520px] rounded-[16px] border border-[var(--border)] bg-white p-0 shadow-2xl backdrop:bg-slate-900/40"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5 print:hidden">
        <h3 className="text-[15px] font-bold text-slate-900">{label}</h3>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}
