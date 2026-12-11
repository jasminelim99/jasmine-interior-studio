import { createContext, useContext, type ReactNode } from 'react';
import type { SiteInfo } from '../../shared/types';
import { api } from './api';
import { useAsync } from './useAsync';

const SiteContext = createContext<SiteInfo | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const { data } = useAsync(() => api<SiteInfo>('/api/site'), []);
  return <SiteContext.Provider value={data ?? null}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
