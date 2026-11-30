import { useEffect, useRef, type ReactNode } from "react";

/** Нативный модальный диалог удерживает фокус и возвращает его инициатору. */
export function Modal({
  label,
  onClose,
  children,
  className,
}: Readonly<{
  label: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}>) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      trigger?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      onCancel={onClose}
    >
      {children}
    </dialog>
  );
}
