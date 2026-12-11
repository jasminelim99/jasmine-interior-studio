import type { SelectedOptions } from '../../shared/types';

export function OptionsText({ options }: { options: SelectedOptions }) {
  const parts = Object.values(options);
  if (!parts.length) return null;
  return <p className="line-options">{parts.join(' · ')}</p>;
}
