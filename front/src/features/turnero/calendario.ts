import { sumarDias } from "./engine/turneroEngine";

export type VistaCalendario = "semana" | "mes";

function diaSemana(fecha: string): number {
    return new Date(`${fecha}T12:00:00Z`).getUTCDay();
}

export function inicioDeSemana(fecha: string): string {
    return sumarDias(fecha, -((diaSemana(fecha) + 6) % 7));
}

export function diasDeSemana(fecha: string): string[] {
    const inicio = inicioDeSemana(fecha);
    return Array.from({ length: 7 }, (_, indice) => sumarDias(inicio, indice));
}

export function primerDiaDelMes(fecha: string): string {
    return `${fecha.slice(0, 7)}-01`;
}

export function ultimoDiaDelMes(fecha: string): string {
    const anio = Number(fecha.slice(0, 4));
    const mes = Number(fecha.slice(5, 7));
    const cantidad = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
    return `${fecha.slice(0, 7)}-${String(cantidad).padStart(2, "0")}`;
}

export function moverMes(fecha: string, direccion: number): string {
    const anio = Number(fecha.slice(0, 4));
    const mes = Number(fecha.slice(5, 7)) - 1 + direccion;
    return new Date(Date.UTC(anio, mes, 1)).toISOString().slice(0, 10);
}

export function diasDeCalendario(fecha: string, vista: VistaCalendario): string[] {
    if (vista === "semana") return diasDeSemana(fecha);

    const inicio = inicioDeSemana(primerDiaDelMes(fecha));
    const fin = sumarDias(inicioDeSemana(ultimoDiaDelMes(fecha)), 6);
    const resultado: string[] = [];
    let actual = inicio;
    while (actual <= fin) {
        resultado.push(actual);
        actual = sumarDias(actual, 1);
    }
    return resultado;
}

export function mismoMes(uno: string, dos: string): boolean {
    return uno.slice(0, 7) === dos.slice(0, 7);
}

export function diaDelMes(fecha: string): number {
    return Number(fecha.slice(8, 10));
}

export function etiquetaDia(fecha: string): string {
    return new Intl.DateTimeFormat("es-AR", { weekday: "short" }).format(
        new Date(`${fecha}T12:00:00Z`)
    );
}

export function etiquetaPeriodo(fecha: string, vista: VistaCalendario): string {
    const referencia = vista === "semana" ? inicioDeSemana(fecha) : primerDiaDelMes(fecha);
    const opciones: Intl.DateTimeFormatOptions =
        vista === "semana"
            ? { day: "2-digit", month: "short", year: "numeric" }
            : { month: "long", year: "numeric" };
    return new Intl.DateTimeFormat("es-AR", opciones).format(new Date(`${referencia}T12:00:00Z`));
}
