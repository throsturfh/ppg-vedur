import { useRef, type ReactNode } from 'react';

/** Close only when the pointer both pressed and released on the dimmed backdrop. */
export function ModalBackdrop({
  className = 'modal',
  onClose,
  children,
}: {
  className?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const pressedOnBackdrop = useRef(false);
  return (
    <div
      className={className}
      role="presentation"
      onPointerDown={(event) => {
        pressedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onPointerCancel={() => {
        pressedOnBackdrop.current = false;
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressedOnBackdrop.current) onClose();
        pressedOnBackdrop.current = false;
      }}
    >
      {children}
    </div>
  );
}
