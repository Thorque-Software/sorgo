import type { HTMLAttributes } from "react";

/** Grupo de botones excluyentes para un set chico y fijo de opciones (2-4), visibles de entrada. */
export interface SegmentedControlProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Plain strings, or { value, label } pairs. */
  options: Array<string | { value: string; label: string }>;
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  size?: "sm" | "md";
}

export function SegmentedControl({ options = [], value, onChange, disabled, size = "md", style, ...rest }: SegmentedControlProps) {
  const height = size === "sm" ? "var(--height-control-sm)" : "var(--height-control)";
  return (
    <div role="radiogroup" {...rest} style={{ display: "inline-flex", width: "100%", border: "1px solid var(--border-strong)", borderRadius: "var(--radius-sm)", overflow: "hidden", ...style }}>
      {options.map((option, index) => {
        const optionValue = typeof option === "string" ? option : option.value;
        const label = typeof option === "string" ? option : option.label;
        const on = optionValue === value;
        return (
          <button
            key={optionValue}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(optionValue)}
            style={{
              flex: 1, height, padding: "0 14px", border: "none",
              borderLeft: index > 0 ? "1px solid " + (on ? "var(--ruta-600)" : "var(--border-strong)") : "none",
              background: on ? "var(--ruta-600)" : "var(--asfalto-0)",
              color: on ? "var(--asfalto-0)" : "var(--text-body)",
              fontFamily: "var(--font-body)", fontSize: size === "sm" ? "var(--text-xs)" : "var(--text-sm)",
              fontWeight: on ? "var(--weight-semibold)" : "var(--weight-medium)",
              cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1,
              transition: "var(--transition-control)",
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
