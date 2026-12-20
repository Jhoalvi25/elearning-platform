import { useId } from 'react';
import { Field } from './Input';
import { base, ringFor } from './fieldStyles';

// options: [{ value, label }]
export default function Select({ label, error, hint, options, placeholder, className = '', ...props }) {
  const id = useId();
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <select id={id} aria-invalid={Boolean(error)} className={`${base} ${ringFor(error)} pr-8 ${className}`} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
