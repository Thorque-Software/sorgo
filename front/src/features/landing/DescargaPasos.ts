import type { PasoDescarga } from "../turnero/silo3DEscena";

export const PASOS_VISITA = ["Llegada", "Portería", "Calado", "Balanza", "Descarga", "Tara"];

export const INDICE_VISITA: Record<PasoDescarga, number> = {
    arrive: 0,
    scan: 1,
    calado: 2,
    bruto: 3,
    wait: 3,
    gate: 4,
    enter: 4,
    unload: 4,
    tara: 5,
    leave: 5
};

export const LEYENDAS: Record<PasoDescarga, string> = {
    arrive: "Llegás a la planta dentro de la franja horaria de tu turno.",
    scan: "En portería, el lector toma el QR del parabrisas y lo cruza con tu turno.",
    calado: "El calador baja a la caja y saca una muestra para medir humedad y calidad.",
    bruto: "Subís a la balanza con la carga. Ese número es el peso bruto.",
    wait: "Con la muestra y el peso registrados, esperás a que se libere la nave de descarga.",
    gate: "Se levanta la barrera y entrás a la nave.",
    enter: "Se levanta la barrera y entrás a la nave.",
    unload: "La caja se inclina 45 grados y el grano cae a la tolva. La cinta lo sube al silo.",
    tara: "Volvés a la balanza vacío. El bruto menos la tara da los kilos que descargaste.",
    leave: "Salís de la planta con la descarga registrada."
};

export const LEYENDA_INICIO = "Seguí un camión desde la portería hasta la tara.";
export const LEYENDA_ESPERA = "Entra el próximo camión.";
// En el celular sólo se ve el nombre del paso actual: sin 3D no hay paso actual, así que la leyenda los nombra a todos.
export const LEYENDA_SIN_3D = `Este navegador no pudo abrir la animación 3D. El camión pasa por ${new Intl.ListFormat("es", { type: "conjunction" }).format(PASOS_VISITA.map((paso) => paso.toLowerCase()))}.`;
