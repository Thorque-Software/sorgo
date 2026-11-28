/**
 * Forma de evento que reciben los onChange de Select, DatePicker y TimePicker: la misma que la de un
 * <select> o un <input> nativo, así reemplazan a uno sin tocar el handler (`(e) => set(e.target.value)`).
 */
export interface ValueChangeEvent {
  target: { value: string };
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

// Con partes locales y no con new Date("yyyy-mm-dd"): ese lo lee en UTC y en Argentina (UTC-3) cae el día anterior.
export function parseIsoDate(value: string | undefined): Date | undefined {
  const match = value ? ISO_DATE.exec(value) : null;
  if (!match) return undefined;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 ? date : undefined;
}

export function toIsoDate(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

// El valor actual entra aunque no caiga en el paso: si no, una hora ya cargada (07:42) se vería vacía.
export function timesOfDay(stepMinutes: number, current?: string): string[] {
  const pad = (part: number) => String(part).padStart(2, "0");
  const times: string[] = [];
  for (let minutes = 0; minutes < 24 * 60; minutes += stepMinutes) times.push(`${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`);
  if (current && HH_MM.test(current) && !times.includes(current)) times.push(current);
  return times.sort();
}
