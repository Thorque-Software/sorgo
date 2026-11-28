import type { SelectHTMLAttributes } from "react";
import { Icon } from "../core/Icon";

/** Native dropdown restyled to match Input. Use for closed sets under ~15 options. */
export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  /** Plain strings, or { value, label } pairs. */
  options?: Array<string | { value: string; label: string }>;
  /** Empty-value first option. */
  placeholder?: string;
  invalid?: boolean;
  size?: "sm" | "md";
}

export function Select({ options = [], placeholder, invalid, size = "md", style, disabled, ...rest }: SelectProps) {
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", ...style }}>
      <select
        {...rest}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        style={{
          appearance: "none", width: "100%",
          height: size === "sm" ? "var(--height-control-sm)" : "var(--height-control)",
          padding: "0 32px 0 10px",
          fontFamily: "var(--font-body)", fontSize: size === "sm" ? "var(--text-control-sm)" : "var(--text-control)",
          color: "var(--text-body)", background: disabled ? "var(--asfalto-100)" : "var(--asfalto-0)",
          border: "1px solid " + (invalid ? "var(--border-error)" : "var(--border-strong)"),
          borderRadius: "var(--radius-sm)", boxShadow: "var(--shadow-inset)",
          transition: "var(--transition-control)", cursor: disabled ? "not-allowed" : "pointer",
        }}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => {
          const value = typeof option === "string" ? option : option.value;
          const label = typeof option === "string" ? option : option.label;
          return <option key={value} value={value}>{label}</option>;
        })}
      </select>
      <Icon name="chevron-down" size={15} color="var(--text-muted)" style={{ position: "absolute", right: 9, pointerEvents: "none" }} />
    </div>
  );
}
