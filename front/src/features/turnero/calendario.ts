import { addDays, shiftMonth, weekStart } from "../../design-system";

export type VistaCalendario = "semana" | "mes";

const aFecha = (fecha: string) => new Date(`${fecha}T12:00:00Z`);
const MES_Y_ANIO = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" });
const DIA_Y_MES = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", timeZone: "UTC" });
const DIA_SEMANA_LARGO = new Intl.DateTimeFormat("es-AR", { weekday: "long", timeZone: "UTC" });
const DIA_SEMANA_CORTO = new Intl.DateTimeFormat("es-AR", { weekday: "short", timeZone: "UTC" });

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

export function diasDeSemana(fecha: string): string[] {
    const lunes = weekStart(fecha);
    return Array.from({ length: 7 }, (_, indice) => addDays(lunes, indice));
}

export function moverPeriodo(fecha: string, vista: VistaCalendario, direccion: number): string {
    return vista === "semana" ? addDays(fecha, direccion * 7) : shiftMonth(fecha, direccion);
}

// "Noviembre 2026" para el mes; "23 al 29 de noviembre" o "30 de noviembre al 6 de diciembre" para la semana.
export function etiquetaPeriodo(fecha: string, vista: VistaCalendario): string {
    if (vista === "mes") return mayuscula(MES_Y_ANIO.format(aFecha(fecha)).replace(" de ", " "));
    const [lunes, domingo] = [weekStart(fecha), addDays(weekStart(fecha), 6)];
    const inicio = lunes.slice(0, 7) === domingo.slice(0, 7) ? String(Number(lunes.slice(8))) : DIA_Y_MES.format(aFecha(lunes));
    return `${inicio} al ${DIA_Y_MES.format(aFecha(domingo))}`;
}

// "Sábado 28 de noviembre": así nombra el día alguien de la portería.
export function diaLargo(fecha: string): string {
    return mayuscula(`${DIA_SEMANA_LARGO.format(aFecha(fecha))} ${DIA_Y_MES.format(aFecha(fecha))}`);
}

// "sáb 28/11", para listas y selectores donde no entra la fecha larga.
export function diaCorto(fecha: string): string {
    return `${DIA_SEMANA_CORTO.format(aFecha(fecha)).replace(".", "")} ${fecha.slice(8)}/${fecha.slice(5, 7)}`;
}
