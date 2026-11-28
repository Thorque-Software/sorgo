// Fechas como texto yyyy-mm-dd y cuentas en UTC al mediodía: así un cambio de horario o el huso del navegador no corre un día.
const aFecha = (fecha: string) => new Date(`${fecha}T12:00:00Z`);
const aTexto = (fecha: Date) => fecha.toISOString().slice(0, 10);

export function addDays(fecha: string, dias: number): string {
    const resultado = aFecha(fecha);
    resultado.setUTCDate(resultado.getUTCDate() + dias);
    return aTexto(resultado);
}

export function sameMonth(una: string, otra: string): boolean {
    return una.slice(0, 7) === otra.slice(0, 7);
}

export function firstOfMonth(fecha: string): string {
    return `${fecha.slice(0, 7)}-01`;
}

export function weekStart(fecha: string): string {
    return addDays(fecha, -((aFecha(fecha).getUTCDay() + 6) % 7));
}

// El 31 de enero más un mes da el 28 o 29 de febrero, no el 3 de marzo.
export function shiftMonth(fecha: string, meses: number): string {
    const origen = aFecha(fecha);
    const destino = new Date(Date.UTC(origen.getUTCFullYear(), origen.getUTCMonth() + meses, 1, 12));
    const ultimo = new Date(Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth() + 1, 0, 12)).getUTCDate();
    destino.setUTCDate(Math.min(origen.getUTCDate(), ultimo));
    return aTexto(destino);
}

export function monthWeeks(mes: string): string[][] {
    const ultimoDia = addDays(firstOfMonth(shiftMonth(firstOfMonth(mes), 1)), -1);
    const semanas: string[][] = [];
    for (let lunes = weekStart(firstOfMonth(mes)); lunes <= ultimoDia; lunes = addDays(lunes, 7)) {
        semanas.push(Array.from({ length: 7 }, (_, indice) => addDays(lunes, indice)));
    }
    return semanas;
}
