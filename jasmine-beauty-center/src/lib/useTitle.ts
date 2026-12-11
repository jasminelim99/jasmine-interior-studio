import { useEffect } from 'react';

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | Jasmine Beauty Center` : 'Jasmine Beauty Center';
  }, [title]);
}
