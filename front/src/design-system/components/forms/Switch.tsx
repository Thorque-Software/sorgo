import type { ChangeEventHandler, HTMLAttributes, ReactNode } from "react";
import "../core/controls.css";

/** Interruptor de efecto inmediato (sin botón de guardar). */
export interface SwitchProps extends Omit<HTMLAttributes<HTMLLabelElement>, "onChange"> {
  label?: ReactNode;
  checked?: boolean;
  disabled?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement>;
}

// La etiqueta entera es el blanco táctil: 44px de alto aunque la pista mida 19.
export function Switch({ label, checked, disabled, onChange, style, ...rest }: SwitchProps) {
  return (
    <label {...rest} style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 10, minHeight: 44, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.55 : 1, ...style }}>
      <input type="checkbox" role="switch" checked={!!checked} disabled={disabled} onChange={onChange} style={{ position: "absolute", opacity: 0, width: 0, height: 0 }} />
      <span data-slot="ds-switch-track" style={{ position: "relative", width: 34, height: 19, borderRadius: "var(--radius-pill)", background: checked ? "var(--ruta-600)" : "var(--asfalto-500)", transition: "background-color var(--dur-fast) var(--ease-standard)", flex: "0 0 auto" }}>
        <span style={{ position: "absolute", top: 2, left: checked ? 17 : 2, width: 15, height: 15, borderRadius: "var(--radius-pill)", background: "var(--asfalto-0)", boxShadow: "var(--shadow-sm)", transition: "left var(--dur-fast) var(--ease-standard)" }} />
      </span>
      {label ? <span style={{ fontSize: "var(--text-sm)", color: "var(--text-body)" }}>{label}</span> : null}
    </label>
  );
}
