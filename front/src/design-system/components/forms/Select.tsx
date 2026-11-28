import type { ComponentProps } from "react";
import { Icon } from "../core/Icon";
import { Select as SelectRoot, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import type { ValueChangeEvent } from "./pickerValues";

export type SelectOption = string | { value: string; label: string };

/** Lista desplegable con el aspecto de Input (shadcn + Radix). Para sets cerrados; en el teléfono la lista se abre al ancho del campo. */
export interface SelectProps extends Omit<ComponentProps<typeof SelectTrigger>, "value" | "defaultValue" | "onChange" | "children"> {
  /** Plain strings, or { value, label } pairs. Ningún value puede ser "". */
  options?: SelectOption[];
  /** Texto con value "" vacío; se muestra hasta que se elige algo (no es una opción elegible). */
  placeholder?: string;
  invalid?: boolean;
  size?: "sm" | "md";
  value?: string;
  defaultValue?: string;
  /** Misma forma que el onChange de un <select>: `(e) => set(e.target.value)`. */
  onChange?: (event: ValueChangeEvent) => void;
  /** Icon stem shown inside the field, left of the value. */
  iconStart?: string;
  /** Con name, Radix agrega un <select> oculto para que el valor viaje en el submit del form. */
  name?: string;
  required?: boolean;
}

export function Select({ options = [], placeholder, invalid, size = "md", value, defaultValue, onChange, iconStart, name, required, disabled, ...rest }: SelectProps) {
  return (
    <SelectRoot value={value} defaultValue={defaultValue} onValueChange={(next) => onChange?.({ target: { value: next } })} name={name} required={required} disabled={disabled}>
      <SelectTrigger data-size={size} aria-invalid={invalid || undefined} {...rest}>
        {iconStart ? <Icon name={iconStart} size={16} color="var(--text-subtle)" /> : null}
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => {
          const optionValue = typeof option === "string" ? option : option.value;
          return <SelectItem key={optionValue} value={optionValue}>{typeof option === "string" ? option : option.label}</SelectItem>;
        })}
      </SelectContent>
    </SelectRoot>
  );
}
