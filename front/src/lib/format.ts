// Formato único de fecha/hora del proyecto (dd/mm/yyyy HH:mm, hora local):
// si otra pantalla muestra una fecha, reusa esto en vez de repetir Intl.
export function formatDateTime(iso: string): string {
    return new Intl.DateTimeFormat("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }).format(new Date(iso));
}

// Fecha sola (dd/mm/yyyy), para los casos en que la hora no aporta (un posteo
// de la semana pasada). Comparte el mismo formato que formatDateTime.
export function formatDate(iso: string): string {
    return new Intl.DateTimeFormat("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    }).format(new Date(iso));
}

// Hora sola (HH:mm), para llegadas y turnos del día: el camionero lee la
// hora, la fecha ya la sabe.
export function formatHora(iso: string): string {
    return new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
}

const DIA_MS = 24 * 60 * 60 * 1000;
const inicioDelDia = (fecha: Date) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime();
const DIA_DE_SEMANA = new Intl.DateTimeFormat("es-AR", { weekday: "short" });
const DIA_Y_MES = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit" });

// "hoy 12:36", "mañana 07:00", "ayer 15:30" o "lun 30/11 10:00", en
// minúscula porque va en medio de una frase ("Salís mañana 07:00"): el
// camionero planea por días, no por fechas.
export function formatDiaYHora(iso: string, ahora: Date = new Date()): string {
    const fecha = new Date(iso);
    const dias = Math.round((inicioDelDia(fecha) - inicioDelDia(ahora)) / DIA_MS);
    const nombres: Record<number, string> = { [-1]: "ayer", 0: "hoy", 1: "mañana" };
    const dia = nombres[dias] ?? `${DIA_DE_SEMANA.format(fecha).replace(".", "")} ${DIA_Y_MES.format(fecha).replace("-", "/")}`;
    return `${dia} ${formatHora(iso)}`;
}

// Franja de un turno del silo ("hoy 17:00–17:30"). El turnero guarda fecha y
// horas sueltas en hora local; se arman como instante local para reusar el
// mismo formato de día que el resto de la app.
export function formatFranjaTurno({ fecha, slotInicio, slotFin }: { fecha: string; slotInicio: string; slotFin: string }): string {
    return `${formatDiaYHora(`${fecha}T${slotInicio}:00`)}–${slotFin}`;
}

// Carga de un camión en kilos: "15.000 kg".
export function formatKg(kg: number): string {
    return `${Math.round(kg).toLocaleString("es-AR")} kg`;
}

// Stock de un silo en toneladas: miles de kilos se leen mejor así ("2.615 t").
export function formatToneladas(kg: number): string {
    return `${Math.round(kg / 1000).toLocaleString("es-AR")} t`;
}

// Distancias de ruta en km enteros: el decimal no le sirve a nadie en un viaje de 70 km.
export function formatKm(metros: number): string {
    return `${Math.round(metros / 1000).toLocaleString("es-AR")} km`;
}

// Duraciones de viaje: "45 min", "1 h 05 min".
export function formatDuracion(segundos: number): string {
    const minutosTotales = Math.round(segundos / 60);
    const horas = Math.floor(minutosTotales / 60);
    const minutos = minutosTotales % 60;
    if (horas === 0) return `${minutos} min`;
    return `${horas} h ${String(minutos).padStart(2, "0")} min`;
}

const RELATIVE = new Intl.RelativeTimeFormat("es-AR", { numeric: "auto" });

// "Hace cuánto" de un instante pasado, en castellano rioplatense ("hace 5
// minutos", "ayer"). Pasada una semana la distancia pierde precisión útil, así
// que cae a la fecha exacta en vez de seguir contando "hace 23 días".
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
    const seconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
    const absSeconds = Math.abs(seconds);

    if (absSeconds < 60) return seconds > 0 ? "en un momento" : "hace un momento";

    const minutes = Math.round(seconds / 60);
    if (Math.abs(minutes) < 60) return RELATIVE.format(minutes, "minute");

    const hours = Math.round(minutes / 60);
    if (Math.abs(hours) < 24) return RELATIVE.format(hours, "hour");

    const days = Math.round(hours / 24);
    if (Math.abs(days) < 7) return RELATIVE.format(days, "day");

    return formatDate(iso);
}

// Cifras es-AR con separador de miles: 1.842, 12.500. Los contadores del feed
// (me gusta) la usan para no repetir toLocaleString en cada pantalla.
export function formatCount(value: number): string {
    return value.toLocaleString("es-AR");
}
