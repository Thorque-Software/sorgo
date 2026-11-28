import type { ComponentProps, ReactNode } from "react";
import { Checkbox as CheckboxBox } from "../ui/checkbox";

/** Misma forma que el onChange de Switch y de un checkbox nativo: `(e) => set(e.target.checked)`. */
export interface CheckedChangeEvent {
  target: { checked: boolean };
}

/** Casilla para marcar algo de una lista o aceptar una condición; para un ajuste de efecto inmediato, Switch. */
export interface CheckboxProps extends Omit<ComponentProps<typeof CheckboxBox>, "checked" | "defaultChecked" | "onCheckedChange" | "onChange"> {
  label?: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (event: CheckedChangeEvent) => void;
  invalid?: boolean;
}

// La etiqueta entera es el blanco táctil: 44px de alto aunque la casilla mida 20, como en Switch.
export function Checkbox({ label, checked, defaultChecked, onChange, invalid, disabled, className, style, ...rest }: CheckboxProps) {
  return (
    <label className={className} style={{ display: "inline-flex", alignItems: "center", gap: 10, minHeight: 44, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.55 : 1, ...style }}>
      <CheckboxBox
        {...rest}
        checked={checked}
        defaultChecked={defaultChecked}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        onCheckedChange={(next) => onChange?.({ target: { checked: next === true } })}
      />
      {label ? <span style={{ fontSize: "var(--text-sm)", color: "var(--text-body)" }}>{label}</span> : null}
    </label>
  );
}
