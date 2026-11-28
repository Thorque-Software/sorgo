import { Select, type SelectProps } from "./Select";
import { timesOfDay } from "./pickerValues";

/** Hora hh:mm como Select de horas del día; reemplaza a `<Input type="time">` con el mismo value y onChange. */
export interface TimePickerProps extends Omit<SelectProps, "options"> {
  /** Minutos entre opciones. 15 para horarios de playa; 5 o 1 cuando importa el minuto exacto. */
  step?: number;
}

export function TimePicker({ step = 15, value, placeholder = "hh:mm", iconStart = "clock", ...rest }: TimePickerProps) {
  return <Select {...rest} value={value} options={timesOfDay(step, value)} placeholder={placeholder} iconStart={iconStart} />;
}
