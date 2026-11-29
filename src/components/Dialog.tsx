import { useEffect, useRef, type ReactNode } from 'react';

/** Native modal <dialog>: focus trap, Esc and top layer for free. */
export function Dialog({
  onClose,
  className = '',
  label,
  children,
}: {
  onClose: () => void;
  className?: string;
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`sheet ${className}`}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // Click on the backdrop closes.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-body">{children}</div>
    </dialog>
  );
}

export function Toast({ message }: { message: string | null }) {
  return (
    <div className={message ? 'toast is-shown' : 'toast'} role="status" aria-live="polite">
      {message}
    </div>
  );
}
