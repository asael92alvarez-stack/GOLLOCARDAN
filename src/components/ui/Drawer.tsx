import { useEffect } from 'react';
import { X } from 'lucide-react';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  widthClass?: string;
}

export function Drawer({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  widthClass = 'sm:w-[510px] md:w-[560px]',
}: DrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end items-end sm:items-stretch bg-zinc-950/75 backdrop-blur-sm print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`drawer-enter relative z-10 w-full ${widthClass} bg-[#f5f4f0] rounded-t-3xl sm:rounded-none sm:border-l border-zinc-800/80 flex flex-col max-h-[92dvh] sm:max-h-full sm:h-full shadow-[0_24px_80px_rgba(0,0,0,0.45)] overflow-hidden`}
      >
        <div className="hazard-stripe h-[3px] w-full shrink-0" />
        <div className="flex items-start justify-between px-6 py-4 border-b border-white/10 bg-gradient-to-r from-[#0c0e12] via-[#131720] to-[#0c0e12] text-white shrink-0">
          <div className="min-w-0 pr-2">
            <h2 className="text-base font-bold tracking-tight text-white truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[11px] font-mono text-amber-400/85 mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 border border-white/5 hover:border-white/15 transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 bg-[#f5f4f0]">{children}</div>
      </div>
    </div>
  );
}
