import * as THREE from "three";
import { BORDE_ASFALTO } from "./guion";
import type { Boca } from "./guion";
import type { Lote, Recursos } from "./recursos";

/**
 * Capas del piso de abajo hacia arriba. Cada una dibuja corrida hacia la cámara con polygonOffset además de su altura:
 * a 500 m el buffer de profundidad no separa centímetros y las capas apiladas parpadean al mover la cámara.
 */
export const CAPAS_SUELO = ["suelo", "banquina", "asfalto", "calle", "delantal", "pintura"] as const;
export type CapaSuelo = (typeof CAPAS_SUELO)[number];

export const ALTURA_SUELO: Record<CapaSuelo, number> = {
    suelo: 0.02,
    banquina: 0.04,
    asfalto: 0.07,
    calle: 0.065,
    delantal: 0.075,
    pintura: 0.08
};

export function nivelDe(capa: CapaSuelo): number {
    return CAPAS_SUELO.indexOf(capa);
}

export function materialDeCapa(nivel: number, parametros: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        metalness: 0,
        polygonOffset: nivel > 0,
        polygonOffsetFactor: -nivel,
        polygonOffsetUnits: -2 * nivel,
        ...parametros
    });
}

export function materialesSuelo(recursos: Recursos): Record<CapaSuelo, THREE.Material> {
    const materiales = {} as Record<CapaSuelo, THREE.Material>;
    CAPAS_SUELO.forEach((capa, nivel) => {
        materiales[capa] = recursos.material(materialDeCapa(nivel, capa === "pintura" ? { roughness: 0.7 } : {}));
    });
    return materiales;
}

/** Rectángulo horizontal: dos triángulos, sin caras laterales que se crucen con la capa vecina. */
export function plano(lote: Lote, x0: number, x1: number, z0: number, z1: number, y: number, color: number, material: string): void {
    lote.pieza(new THREE.PlaneGeometry(x1 - x0, z1 - z0), (x0 + x1) / 2, y, (z0 + z1) / 2, color, { rx: -Math.PI / 2, material });
}

/** La boca es una sola forma con las esquinas redondeadas: tapa banquina y pasto sin apilar losas sobre el asfalto. */
export function dibujarBoca(lote: Lote, boca: Boca, y: number): void {
    const oeste = boca.x - boca.ancho / 2;
    const este = boca.x + boca.ancho / 2;
    const radioOeste = Math.min(boca.radioOeste, boca.hasta - BORDE_ASFALTO);
    const radioEste = Math.min(boca.radioEste, boca.hasta - BORDE_ASFALTO);
    const forma = new THREE.Shape();
    forma.moveTo(oeste - radioOeste, BORDE_ASFALTO);
    forma.absarc(oeste - radioOeste, BORDE_ASFALTO + radioOeste, radioOeste, -Math.PI / 2, 0, false);
    forma.lineTo(oeste, boca.hasta);
    forma.lineTo(este, boca.hasta);
    forma.lineTo(este, BORDE_ASFALTO + radioEste);
    forma.absarc(este + radioEste, BORDE_ASFALTO + radioEste, radioEste, Math.PI, Math.PI * 1.5, false);
    forma.lineTo(oeste - radioOeste, BORDE_ASFALTO);
    lote.pieza(new THREE.ShapeGeometry(forma, 8), 0, y, 0, boca.color, { rx: -Math.PI / 2, material: boca.material });
}
