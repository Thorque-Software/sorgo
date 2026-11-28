import * as THREE from "three";
import type { ClaveEstacion } from "./disposicion";
import { CAMINO_CAMPO_X, PLAYA, PORTICO_X } from "./guion";
import type { Pose } from "./recorrido";
import type { VistaCamara, VistaGuion } from "./tipos";

/** Pose del paragolpes del camión de adelante y dónde está en su visita. */
export type LiderCamara = {
    frente: Pose;
    paso: VistaCamara;
    /** Estación que dejó atrás; la cámara se queda ahí hasta que el camión se acerca a la siguiente. */
    anterior: VistaCamara | null;
    enEstacion: boolean;
    /** Segundos dentro de la estación actual. */
    t: number;
    distanciaParada: number;
    tiempoVisita: number;
};

/** "ingresoManual" abre el ingreso para que entren la persona que revisa y la pizarra con los papeles. */
export type ClaveToma = VistaGuion | "ingresoAmplia" | "seguimiento" | "ingresoManual";

export type Director = {
    actualizar: (dt: number, lider: LiderCamara | null, camara: THREE.PerspectiveCamera) => void;
    irA: (vista: ClaveToma) => void;
    /** El próximo cuadro salta a la toma sin viajar: va en el pico de un fundido. */
    cortar: () => void;
    /** Metros entre la cámara y donde la pondría la toma (null: la que elegiría el director). */
    distanciaA: (vista: ClaveToma | null, lider: LiderCamara | null) => number;
    /** Punto que mira la cámara, para centrar la sombra y la niebla en lo que se ve. */
    objetivo: () => THREE.Vector3;
    reanudar: () => void;
    orbitar: (dx: number, dy: number) => void;
    /** Deja la cámara fija en un punto, en modo manual: sirve para revisar de cerca uniones y bordes. */
    colocar: (desde: THREE.Vector3Like, hacia: THREE.Vector3Like) => void;
    zoom: (factor: number) => void;
    guiado: () => boolean;
    toma: () => string;
};

const TRANSICION = 1.2;

function enMarco(pose: Pose, adelante: number, alto: number, lateral: number, salida: THREE.Vector3): THREE.Vector3 {
    const c = Math.cos(pose.rumbo);
    const s = Math.sin(pose.rumbo);
    return salida.set(pose.x + c * adelante - s * lateral, alto, pose.z + s * adelante + c * lateral);
}

export function crearDirector(poseDe: (clave: ClaveEstacion) => Pose, tiempoSubida: number, tiempoBajada: number): Director {
    let modo: "guiado" | "fija" | "manual" = "guiado";
    let fija: ClaveToma = "general";
    let cortarAlActualizar = false;
    // El seguimiento gira con el camión pero suavizado: en las curvas de 90° la cámara no da un latigazo.
    let rumboSeguido: number | null = null;
    const frenteSeguido: Pose = { x: 0, z: 0, rumbo: 0 };
    let toma: ClaveToma = "general";
    let tiempoToma = 0;
    let mezcla = 1;
    const desdePosicion = new THREE.Vector3();
    const desdeObjetivo = new THREE.Vector3();
    const posicion = new THREE.Vector3(180, 80, 150);
    const objetivo = new THREE.Vector3(0, 8, -60);
    const nuevaPosicion = new THREE.Vector3();
    const nuevoObjetivo = new THREE.Vector3();
    const esferica = new THREE.Spherical();
    const auxiliar = new THREE.Vector3();
    let inicializado = false;

    function calcular(clave: ClaveToma, lider: LiderCamara | null, t: number): void {
        const deriva = Math.sin(t * 0.21);
        switch (clave) {
            case "general":
                nuevaPosicion.set(150 + Math.sin(t * 0.045) * 16, 56 + Math.sin(t * 0.06) * 3, 105);
                nuevoObjetivo.set(6, 6, -80);
                return;
            case "ruta":
                if (lider && lider.paso === "ruta") {
                    const f = lider.frente;
                    enMarco(f, 15, 2.3, -7.5 - deriva * 0.6, nuevaPosicion);
                    enMarco(f, -7, 2.1, 0, nuevoObjetivo);
                } else {
                    nuevaPosicion.set(165, 4.2, 15);
                    nuevoObjetivo.set(108, 2.5, -14);
                }
                return;
            case "seguimiento":
                if (lider) {
                    enMarco(lider.frente, -24, 9, -10, nuevaPosicion);
                    enMarco(lider.frente, 4, 1.8, 0, nuevoObjetivo);
                    return;
                }
                calcular("general", lider, t);
                return;
            case "ingresoAmplia":
                enMarco(poseDe("ingreso"), -27 + deriva, 6, -10, nuevaPosicion);
                enMarco(poseDe("ingreso"), -4, 2.6, 0, nuevoObjetivo);
                return;
            case "ingreso":
                // Adelante de la cabina, del lado del chofer: el cabezal gira hacia acá y la pantalla se lee de frente.
                enMarco(poseDe("ingreso"), 2.9 - Math.min(t, 4) * 0.08, 4.5, -3.7 - Math.min(t, 4) * 0.03, nuevaPosicion);
                enMarco(poseDe("ingreso"), -1.0, 2.45, -1.7, nuevoObjetivo);
                return;
            case "ingresoManual":
                enMarco(poseDe("ingreso"), 2.2 + deriva * 0.3, 3.9, -8.6, nuevaPosicion);
                enMarco(poseDe("ingreso"), -2.4, 1.7, -2.0, nuevoObjetivo);
                return;
            case "aerea":
                nuevaPosicion.set(600 + Math.sin(t * 0.04) * 6, 86, 150);
                nuevoObjetivo.set(292, 4, -136);
                return;
            case "campo":
                nuevaPosicion.set(CAMINO_CAMPO_X + 24 + deriva, 8.5, -58);
                nuevoObjetivo.set(CAMINO_CAMPO_X + 1, 2.2, -84);
                return;
            case "tierra":
                nuevaPosicion.set(CAMINO_CAMPO_X + 42 + deriva * 2, 22, 6);
                nuevoObjetivo.set(CAMINO_CAMPO_X - 2, 0, -42);
                return;
            case "anillo":
                nuevaPosicion.set(PORTICO_X + 36 + deriva, 8.5, -19);
                nuevoObjetivo.set(PORTICO_X - 12, 4.4, -1.5);
                return;
            case "playa":
                nuevaPosicion.set(PLAYA.entrada + 22 + deriva * 2, 20, 8);
                nuevoObjetivo.set(PLAYA.entrada - 88, 0, PLAYA.carril - 1);
                return;
            case "seguir":
                if (lider) {
                    enMarco(frenteSeguido, -33, 11, -9, nuevaPosicion);
                    enMarco(frenteSeguido, 12, 1.5, 0, nuevoObjetivo);
                    return;
                }
                calcular("aerea", lider, t);
                return;
            case "calado":
                enMarco(poseDe("calado"), 7 + deriva * 1.5, 12.5, -13.5, nuevaPosicion);
                enMarco(poseDe("calado"), -9, 3.5, 1.5, nuevoObjetivo);
                return;
            case "balanza":
            case "tara":
                enMarco(poseDe(clave), 0 + deriva, 4.5, -20.5, nuevaPosicion);
                enMarco(poseDe(clave), -1.5, 3.2, -3, nuevoObjetivo);
                return;
            case "volcadora": {
                // Sube hacia la galería mientras cae el grano y baja a tiempo para ver la plataforma volver a cero.
                const grua =
                    lider && lider.paso === "volcadora" && lider.enEstacion
                        ? THREE.MathUtils.smoothstep(lider.t, tiempoSubida + 3, tiempoSubida + 5.5) * (1 - THREE.MathUtils.smoothstep(lider.t, tiempoBajada, tiempoBajada + 2))
                        : 0;
                enMarco(poseDe("volcadora"), -10 + deriva, 3.4 + grua * 8, -30 + grua * 3, nuevaPosicion);
                enMarco(poseDe("volcadora"), -10, 5.6 + grua * 7, 3 + grua * 12, nuevoObjetivo);
                return;
            }
            case "silos":
                // Desde el oeste de la nave: la visual a la batería pasa por al lado del techo de la volcadora, no a través.
                nuevaPosicion.set(-66 + deriva * 2, 15, -56);
                nuevoObjetivo.set(-26, 15, -103);
                return;
            case "salida":
                enMarco(poseDe("salida"), 24 + deriva, 10, -18, nuevaPosicion);
                enMarco(poseDe("salida"), -3, 2, 0, nuevoObjetivo);
                return;
        }
    }

    function elegir(lider: LiderCamara | null): ClaveToma {
        if (!lider) return "general";
        if (lider.paso === "ruta") {
            if (lider.distanciaParada < 55) return "ingresoAmplia";
            return lider.tiempoVisita < 6 ? "general" : "ruta";
        }
        if (lider.enEstacion) return lider.paso;
        if (lider.paso === "salida" && lider.distanciaParada < 0) return "general";
        if (lider.distanciaParada <= 55) return lider.paso;
        return lider.anterior ?? "seguimiento";
    }

    function cambiar(clave: ClaveToma): void {
        if (clave === toma) return;
        toma = clave;
        tiempoToma = 0;
        mezcla = 0;
        desdePosicion.copy(posicion);
        desdeObjetivo.copy(objetivo);
    }

    function pasarAManual(): void {
        modo = "manual";
        mezcla = 1;
    }

    // Salir del modo manual mezcla desde donde quedó la cámara aunque la toma elegida sea la misma de antes.
    function retomar(): void {
        desdePosicion.copy(posicion);
        desdeObjetivo.copy(objetivo);
        mezcla = 0;
    }

    function seguirRumbo(lider: LiderCamara | null, dt: number): void {
        if (!lider) return;
        const objetivoRumbo = lider.frente.rumbo;
        if (rumboSeguido === null || cortarAlActualizar) rumboSeguido = objetivoRumbo;
        let diferencia = objetivoRumbo - rumboSeguido;
        while (diferencia > Math.PI) diferencia -= Math.PI * 2;
        while (diferencia < -Math.PI) diferencia += Math.PI * 2;
        rumboSeguido += diferencia * Math.min(1, dt * 1.6);
        frenteSeguido.x = lider.frente.x;
        frenteSeguido.z = lider.frente.z;
        frenteSeguido.rumbo = rumboSeguido;
    }

    return {
        actualizar(dt, lider, camara) {
            tiempoToma += dt;
            seguirRumbo(lider, dt);
            if (modo !== "manual") {
                cambiar(modo === "fija" ? fija : elegir(lider));
                calcular(toma, lider, tiempoToma);
                if (!inicializado || cortarAlActualizar) {
                    inicializado = true;
                    cortarAlActualizar = false;
                    mezcla = 1;
                }
                mezcla = Math.min(1, mezcla + dt / TRANSICION);
                const suave = THREE.MathUtils.smoothstep(mezcla, 0, 1);
                posicion.copy(desdePosicion).lerp(nuevaPosicion, suave);
                objetivo.copy(desdeObjetivo).lerp(nuevoObjetivo, suave);
            }
            posicion.y = Math.max(1.2, posicion.y);
            camara.position.copy(posicion);
            camara.lookAt(objetivo);
        },
        irA(vista) {
            modo = "fija";
            fija = vista;
            retomar();
        },
        cortar() {
            cortarAlActualizar = true;
        },
        distanciaA(vista, lider) {
            calcular(vista ?? elegir(lider), lider, 0);
            return nuevaPosicion.distanceTo(posicion);
        },
        objetivo() {
            return objetivo;
        },
        reanudar() {
            modo = "guiado";
            retomar();
        },
        colocar(desde, hacia) {
            pasarAManual();
            posicion.copy(desde);
            objetivo.copy(hacia);
        },
        orbitar(dx, dy) {
            pasarAManual();
            esferica.setFromVector3(auxiliar.subVectors(posicion, objetivo));
            esferica.theta -= dx * 0.006;
            esferica.phi = Math.min(1.48, Math.max(0.12, esferica.phi - dy * 0.006));
            posicion.copy(objetivo).add(auxiliar.setFromSpherical(esferica));
        },
        zoom(factor) {
            pasarAManual();
            esferica.setFromVector3(auxiliar.subVectors(posicion, objetivo));
            esferica.radius = Math.min(420, Math.max(4, esferica.radius * factor));
            posicion.copy(objetivo).add(auxiliar.setFromSpherical(esferica));
        },
        guiado() {
            return modo === "guiado";
        },
        toma() {
            return modo === "manual" ? "manual" : toma;
        }
    };
}
