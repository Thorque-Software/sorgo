/** Cifras de ejemplo de una descarga: bruto menos tara da el neto. */
export const PESOS = { bruto: 44320, tara: 14180, neto: 30140 };

/** Segundos desde que el camión frena en el lector. */
export const FASES_INGRESO = { telefonoAfuera: 0.25, escaneoDesde: 0.75, escaneoHasta: 1.95, barrera: 2.3, telefonoAdentro: 2.6 };

export const FASES_SALIDA = { ticketDesde: 0.5, ticketHasta: 1.3, barrera: 1.8 };

export const FASES_TARA = { neto: 2.8 };

const formato = new Intl.NumberFormat("es-AR");

export function textoKilos(kilos: number): string {
    return `${formato.format(kilos)} kg`;
}

export function formatoPeso(kilos: number): string {
    return formato.format(kilos);
}

/** El visor sube como una balanza real: arranca rápido, oscila un poco y se clava en el valor exacto. */
export function pesoMostrado(objetivo: number, t: number): number {
    const inicio = 0.5;
    const fin = 2.3;
    if (t <= inicio) return 0;
    if (t >= fin) return objetivo;
    const u = (t - inicio) / (fin - inicio);
    const base = objetivo * (1 - Math.pow(1 - u, 3));
    const oscilacion = Math.sin(t * 31) * 220 * (1 - u) * (1 - u);
    return Math.max(0, Math.round((base + oscilacion) / 20) * 20);
}

export function escaneoTerminado(t: number): boolean {
    return t >= FASES_INGRESO.escaneoHasta;
}
