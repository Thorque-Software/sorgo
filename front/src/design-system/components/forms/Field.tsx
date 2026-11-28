import React from 'react';

/** Label + control + hint/error wrapper. Every form control in Sorgo sits inside a Field. */
export interface FieldProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: React.ReactNode;
  /** Helper text below the control; hidden while `error` is set. */
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  htmlFor?: string;
  children?: React.ReactNode;
}

export function Field({ label, hint, error, required, htmlFor, children, style, ...rest }: FieldProps) {
  return (
    <div {...rest} style={{display:'flex',flexDirection:'column',gap:6,minWidth:0,...style}}>
      {label ? (
        <label htmlFor={htmlFor} style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:'var(--asfalto-700)',letterSpacing:'0.01em'}}>
          {label}{required ? <span style={{color:'var(--text-error)',marginLeft:3}}>*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? <span style={{fontSize:'var(--text-xs)',color:'var(--text-error)'}}>{error}</span>
        : hint ? <span style={{fontSize:'var(--text-xs)',color:'var(--text-subtle)'}}>{hint}</span> : null}
    </div>
  );
}
