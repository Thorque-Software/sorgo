import * as THREE from "three";
import { lienzo, texturaDeLienzo } from "./recursos";
import type { Recursos } from "./recursos";

const CAPACIDAD = 640;
const POLVO = 36;
const GRAVEDAD = 9.8;

export type EntradaGranos = {
    dt: number;
    /** Labio de la compuerta en coordenadas de mundo; null si nadie descarga. */
    origen: THREE.Vector3 | null;
    lateral: THREE.Vector3;
    atras: THREE.Vector3;
    caudal: number;
    color: number;
};

export type Granos = {
    actualizar: (entrada: EntradaGranos) => void;
    usarPolvo: (activo: boolean) => void;
};

/** Chorro de grano con gravedad, montón sobre la reja que crece y se escurre, y algo de polvo. Todo preasignado. */
export function crearGranos(escena: THREE.Scene, recursos: Recursos, fosa: THREE.Vector3, conPolvo: boolean): Granos {
    const material = recursos.material(new THREE.MeshStandardMaterial({ color: 0xa85a2c, roughness: 1 }));
    const chorro = new THREE.InstancedMesh(recursos.geometria(new THREE.BoxGeometry(0.16, 0.16, 0.16)), material, CAPACIDAD);
    chorro.count = 0;
    chorro.frustumCulled = false;
    escena.add(chorro);
    const posicion = new Float32Array(CAPACIDAD * 3);
    const velocidad = new Float32Array(CAPACIDAD * 3);
    let vivos = 0;
    let pendiente = 0;

    const monton = new THREE.Mesh(recursos.geometria(new THREE.ConeGeometry(2.1, 1, 18).translate(0, 0.5, 0)), material);
    monton.position.copy(fosa);
    monton.receiveShadow = true;
    monton.visible = false;
    escena.add(monton);
    let alturaMonton = 0;

    const { canvas, ctx } = lienzo(64, 64);
    const degradado = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    degradado.addColorStop(0, "rgba(214,190,140,0.9)");
    degradado.addColorStop(1, "rgba(214,190,140,0)");
    ctx.fillStyle = degradado;
    ctx.fillRect(0, 0, 64, 64);
    const posicionesPolvo = new Float32Array(POLVO * 3);
    const vidaPolvo = new Float32Array(POLVO);
    for (let i = 0; i < POLVO; i += 1) vidaPolvo[i] = Math.random();
    const geometriaPolvo = recursos.geometria(new THREE.BufferGeometry());
    geometriaPolvo.setAttribute("position", new THREE.BufferAttribute(posicionesPolvo, 3));
    const materialPolvo = recursos.material(
        new THREE.PointsMaterial({ map: texturaDeLienzo(recursos, canvas), size: 2.6, transparent: true, opacity: 0, depthWrite: false })
    );
    const polvo = new THREE.Points(geometriaPolvo, materialPolvo);
    polvo.frustumCulled = false;
    polvo.visible = false;
    escena.add(polvo);
    let intensidadPolvo = 0;
    let polvoActivo = conPolvo;

    const auxiliar = new THREE.Object3D();

    return {
        usarPolvo(activo) {
            polvoActivo = activo;
            if (!activo) polvo.visible = false;
        },
        actualizar({ dt, origen, lateral, atras, caudal, color }) {
            if (caudal > 0) material.color.setHex(color);
            if (origen && caudal > 0) {
                pendiente += caudal * 420 * dt;
                while (pendiente >= 1 && vivos < CAPACIDAD) {
                    pendiente -= 1;
                    const base = vivos * 3;
                    const ancho = (Math.random() - 0.5) * 2.3;
                    posicion[base] = origen.x + lateral.x * ancho + atras.x * Math.random() * 0.2;
                    posicion[base + 1] = origen.y + Math.random() * 0.25;
                    posicion[base + 2] = origen.z + lateral.z * ancho + atras.z * Math.random() * 0.2;
                    const empuje = 0.8 + Math.random() * 1.1;
                    velocidad[base] = atras.x * empuje + (Math.random() - 0.5) * 0.3;
                    velocidad[base + 1] = -0.4 - Math.random() * 0.6;
                    velocidad[base + 2] = atras.z * empuje + (Math.random() - 0.5) * 0.3;
                    vivos += 1;
                }
            } else {
                pendiente = 0;
            }
            const piso = fosa.y + alturaMonton * 0.6;
            // De atrás para adelante: el último ocupa el hueco del que cae y ya se movió en esta vuelta.
            for (let i = vivos - 1; i >= 0; i -= 1) {
                const base = i * 3;
                velocidad[base + 1] -= GRAVEDAD * dt;
                posicion[base] += velocidad[base] * dt;
                posicion[base + 1] += velocidad[base + 1] * dt;
                posicion[base + 2] += velocidad[base + 2] * dt;
                if (posicion[base + 1] <= piso) {
                    vivos -= 1;
                    const ultimo = vivos * 3;
                    posicion.copyWithin(base, ultimo, ultimo + 3);
                    velocidad.copyWithin(base, ultimo, ultimo + 3);
                    alturaMonton = Math.min(1.3, alturaMonton + 0.0016);
                }
            }
            for (let i = 0; i < vivos; i += 1) {
                const base = i * 3;
                auxiliar.position.set(posicion[base], posicion[base + 1], posicion[base + 2]);
                auxiliar.rotation.set(posicion[base] * 7, posicion[base + 1] * 5, 0);
                auxiliar.updateMatrix();
                chorro.setMatrixAt(i, auxiliar.matrix);
            }
            chorro.count = vivos;
            chorro.instanceMatrix.needsUpdate = true;

            alturaMonton = Math.max(0, alturaMonton - dt * 0.07);
            monton.visible = alturaMonton > 0.02;
            monton.scale.set(0.45 + alturaMonton * 0.5, alturaMonton, 0.45 + alturaMonton * 0.5);

            intensidadPolvo += ((caudal > 0 ? 1 : 0) - intensidadPolvo) * Math.min(1, dt * 1.5);
            polvo.visible = polvoActivo && intensidadPolvo > 0.02;
            if (!polvo.visible) return;
            materialPolvo.opacity = 0.32 * intensidadPolvo;
            for (let i = 0; i < POLVO; i += 1) {
                vidaPolvo[i] += dt * 0.35;
                if (vidaPolvo[i] > 1) vidaPolvo[i] -= 1;
                const vida = vidaPolvo[i];
                const angulo = i * 2.39996;
                const radio = 0.6 + vida * 3.2;
                posicionesPolvo[i * 3] = fosa.x + Math.cos(angulo) * radio;
                posicionesPolvo[i * 3 + 1] = fosa.y + 0.3 + vida * 3.5;
                posicionesPolvo[i * 3 + 2] = fosa.z + Math.sin(angulo) * radio;
            }
            geometriaPolvo.getAttribute("position").needsUpdate = true;
        }
    };
}
