export type Velocidad = 0.5 | 1 | 2;

export const VELOCIDADES: readonly Velocidad[] = [0.5, 1, 2];

/** "avance": el camión viaja hasta el lugar del paso; "salto": aparece ahí de una; "reinicio": la escena vuelve a cero antes. */
export type Llegada = "avance" | "salto" | "reinicio";

export type TiemposPaso = { minimoS: number; maximoS: number };

export type EstadoReproductor = {
    indice: number;
    reproduciendo: boolean;
    velocidad: Velocidad;
    /** Segundos de historia dentro del paso: corren más rápido a velocidad 2. */
    transcurridoS: number;
    llegada: Llegada;
    /** Sube en cada cambio de paso: volver al mismo paso tiene que mandarle el cuadro a la escena otra vez. */
    version: number;
    terminado: boolean;
    /** En pausa la escena no dibuja: tras un salto en pausa corre un momento para mostrar el cuadro nuevo. */
    cuadroPendiente: boolean;
};

export type AccionReproductor =
    | { tipo: "reproducir" }
    | { tipo: "pausar" }
    | { tipo: "siguiente" }
    | { tipo: "anterior" }
    | { tipo: "ir"; indice: number }
    | { tipo: "velocidad"; velocidad: Velocidad }
    | { tipo: "reiniciar" }
    | { tipo: "tic"; segundos: number; escenaLista: boolean };

export function estadoInicial(indice: number, reproduciendo: boolean): EstadoReproductor {
    return { indice, reproduciendo, velocidad: 1, transcurridoS: 0, llegada: "salto", version: 0, terminado: false, cuadroPendiente: !reproduciendo };
}

export function siguienteVelocidad(actual: Velocidad): Velocidad {
    return VELOCIDADES[(VELOCIDADES.indexOf(actual) + 1) % VELOCIDADES.length];
}

function irA(estado: EstadoReproductor, indice: number, llegada: Llegada): EstadoReproductor {
    return { ...estado, indice, llegada, transcurridoS: 0, version: estado.version + 1, terminado: false, cuadroPendiente: !estado.reproduciendo };
}

function avanzarReloj(
    estado: EstadoReproductor,
    pasos: readonly TiemposPaso[],
    segundos: number,
    escenaLista: boolean
): EstadoReproductor {
    if (!estado.reproduciendo) return estado;
    const transcurridoS = estado.transcurridoS + segundos * estado.velocidad;
    const { minimoS, maximoS } = pasos[estado.indice];
    const cumplido = transcurridoS >= maximoS || (escenaLista && transcurridoS >= minimoS);
    if (!cumplido) return { ...estado, transcurridoS };
    if (estado.indice === pasos.length - 1) return { ...estado, transcurridoS: maximoS, reproduciendo: false, terminado: true };
    return irA(estado, estado.indice + 1, "avance");
}

/** Recibe los tiempos de cada paso para poder probarse sin el guion real. */
export function crearReductor(pasos: readonly TiemposPaso[]) {
    const ultimo = pasos.length - 1;
    const acotar = (indice: number) => Math.max(0, Math.min(ultimo, indice));

    return function reducir(estado: EstadoReproductor, accion: AccionReproductor): EstadoReproductor {
        switch (accion.tipo) {
            case "reproducir":
                // Al final, Reproducir vuelve a contar la historia desde el principio.
                if (estado.terminado) return { ...irA(estado, 0, "reinicio"), reproduciendo: true, cuadroPendiente: false };
                return { ...estado, reproduciendo: true, cuadroPendiente: false };
            case "pausar":
                return { ...estado, reproduciendo: false, cuadroPendiente: false };
            case "siguiente":
                if (estado.indice === ultimo) return estado;
                // En pausa no hay viaje que mirar: el camión aparece en el lugar del paso.
                return irA(estado, estado.indice + 1, estado.reproduciendo ? "avance" : "salto");
            case "anterior":
                return irA(estado, acotar(estado.indice - 1), "salto");
            case "ir":
                return irA(estado, acotar(accion.indice), "salto");
            case "velocidad":
                return { ...estado, velocidad: accion.velocidad };
            case "reiniciar":
                return { ...irA(estado, 0, "reinicio"), reproduciendo: false, cuadroPendiente: true };
            case "tic":
                return avanzarReloj(estado, pasos, accion.segundos, accion.escenaLista);
        }
    };
}
