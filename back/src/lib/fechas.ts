// El turnero trabaja con fecha y hora locales en texto ("2026-11-28",
// "15:30"). El servidor puede correr en UTC, así que la conversión se hace
// siempre con la zona de Argentina y no con la del proceso.
const ZONA_ARGENTINA = "America/Argentina/Buenos_Aires";

const FORMATO = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_ARGENTINA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
});

export function enHoraArgentina(instante: Date): { fecha: string; hora: string } {
    const partes = Object.fromEntries(FORMATO.formatToParts(instante).map(({ type, value }) => [type, value]));
    return { fecha: `${partes.year}-${partes.month}-${partes.day}`, hora: `${partes.hour}:${partes.minute}` };
}

export const minutosEntre = (desde: Date, hasta: Date): number => Math.round((hasta.getTime() - desde.getTime()) / 60000);
