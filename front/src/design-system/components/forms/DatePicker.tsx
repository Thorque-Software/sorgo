import { useId, useState, type ComponentProps } from "react";
import { es } from "react-day-picker/locale";
import { formatDate } from "../../../lib/format";
import { Icon } from "../core/Icon";
import { Calendar } from "../ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { parseIsoDate, toIsoDate, type ValueChangeEvent } from "./pickerValues";

/** Fecha con calendario en un popover (es-AR, semana desde el lunes). Reemplaza a `<Input type="date">`: mismo value yyyy-mm-dd y mismo onChange. */
export interface DatePickerProps extends Omit<ComponentProps<"button">, "value" | "defaultValue" | "onChange"> {
  /** ISO yyyy-mm-dd, o "" sin fecha. Controlado: el valor lo guarda quien lo usa. */
  value?: string;
  onChange?: (event: ValueChangeEvent) => void;
  placeholder?: string;
  invalid?: boolean;
  size?: "sm" | "md";
  iconStart?: string;
}

export function DatePicker({ value, onChange, placeholder = "dd/mm/aaaa", invalid, size = "md", iconStart = "calendar", ...rest }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const valueId = useId();
  const selected = parseIsoDate(value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" data-slot="date-picker-trigger" data-size={size} data-empty={selected ? undefined : ""} aria-invalid={invalid || undefined} aria-describedby={valueId} {...rest}>
          <Icon name={iconStart} size={16} color="var(--text-subtle)" />
          {/* Con la etiqueta del Field como nombre, el lector de pantalla leería sólo "Fecha"; aria-describedby le suma el valor. T12:00 para que formatDate, que parsea con new Date, no cruce de día por el huso horario. */}
          <span id={valueId} data-slot="date-picker-value">{selected ? formatDate(`${toIsoDate(selected)}T12:00:00`) : placeholder}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent aria-label="Calendario">
        <Calendar
          mode="single"
          required
          locale={es}
          selected={selected}
          defaultMonth={selected}
          autoFocus
          onSelect={(date) => {
            onChange?.({ target: { value: toIsoDate(date) } });
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
