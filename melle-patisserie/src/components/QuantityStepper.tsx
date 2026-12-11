import { MAX_QTY_PER_LINE } from '../../shared/types';
import { MinusIcon, PlusIcon } from './Icons';

interface Props {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  label: string;
  size?: 'sm' | 'md';
}

export function QuantityStepper({ value, onChange, min = 1, max = MAX_QTY_PER_LINE, label, size = 'md' }: Props) {
  return (
    <div className={`stepper stepper--${size}`} role="group" aria-label={label}>
      <button
        type="button"
        className="stepper__btn"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Decrease quantity of ${label}`}
      >
        <MinusIcon />
      </button>
      <output className="stepper__value" aria-live="polite" aria-label={`Quantity: ${value}`}>
        {value}
      </output>
      <button
        type="button"
        className="stepper__btn"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Increase quantity of ${label}`}
      >
        <PlusIcon />
      </button>
    </div>
  );
}
