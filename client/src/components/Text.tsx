import type { ReactNode } from 'react';

export function Text({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  return <p className={muted ? 'text text-muted' : 'text'}>{children}</p>;
}
