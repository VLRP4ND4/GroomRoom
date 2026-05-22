import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  errorClassName?: string;
}

export function Input({ label, error, errorClassName = '', className = '', ...props }: InputProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <input className={`input ${error ? 'input-error' : ''} ${className}`} {...props} />
      <small className={`error-text ${errorClassName}`}>{error || ''}</small>
    </label>
  );
}
