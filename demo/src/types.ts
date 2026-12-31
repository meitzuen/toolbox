import type { ReactNode } from 'react';
import type { Tool } from './registry';

export interface ShellProps {
  tool: Tool | null;
  body: ReactNode;
  recent: string[];
  open: (id: string) => void;
  home: () => void;
  search: () => void;
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
