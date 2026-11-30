import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { Spinner } from "./misc";

const SIZES = {
  sm: "sm:max-w-md",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
} as const;

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: keyof typeof SIZES;
  footer?: ReactNode;
  children: ReactNode;
}

export function Modal({ open, onClose, title, description, size = "md", footer, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            className="absolute inset-0 bg-brand-900/50 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.dialog
            open
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className={`relative m-0 flex max-h-[92vh] w-full max-w-none flex-col rounded-t-2xl bg-white p-0 shadow-lift sm:rounded-2xl ${SIZES[size]}`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-mist-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-brand-900">{title}</h2>
                {description && <p className="mt-0.5 text-sm text-mist-500">{description}</p>}
              </div>
              <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-mist-500 hover:bg-mist-100 hover:text-ink" aria-label="Fermer">
                <X className="size-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-mist-200 bg-mist-50 px-6 py-4 sm:rounded-b-2xl">{footer}</div>}
          </motion.dialog>
        </div>
      )}
    </AnimatePresence>
  );
}

interface ConfirmProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  pending?: boolean;
  tone?: "danger" | "primary";
}

/** Confirmation avant une action destructive (suppression, archivage, rejet). */
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = "Confirmer", pending, tone = "danger" }: ConfirmProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={pending}>
            Annuler
          </button>
          <button type="button" className={tone === "danger" ? "btn-danger" : "btn-primary"} onClick={() => onConfirm()} disabled={pending}>
            {pending && <Spinner />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-sm leading-relaxed text-mist-700">{message}</div>
    </Modal>
  );
}
