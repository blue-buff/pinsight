import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  onClick: () => void;
  ariaLabel: string;
  className?: string;
};

export function IconButton({ children, onClick, ariaLabel, className = "" }: Props) {
  return (
    <button
      onClick={onClick}
      aria-label={ariaLabel}
      className={`glass h-10 w-10 rounded-full flex items-center justify-center text-white/85 hover:text-white transition-all duration-200 hover:scale-105 active:scale-95 ${className}`}
    >
      {children}
    </button>
  );
}
