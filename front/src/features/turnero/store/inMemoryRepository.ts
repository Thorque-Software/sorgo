import { asignarTurno, crearEstadoTurnero, sumarDias } from "../engine/turneroEngine";
import type {
    ConfiguracionDia,
    ConfiguracionSilo,
    EstadoTurnero,
    GeneradoresTurno,
    ViajeHabilitado
} from "../engine/types";

export type TurneroRepositorio = {
    cargar: () => EstadoTurnero;
    guardar: (estado: EstadoTurnero) => void;
};

function fechaLocal(): string {
    const ahora = new Date();
    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, "0");
    const dia = String(ahora.getDate()).padStart(2, "0");
    return `${anio}-${mes}-${dia}`;
}

export const FECHA_INICIO = fechaLocal();

function esDomingo(fecha: string): boolean {
    return new Date(`${fecha}T12:00:00Z`).getUTCDay() === 0;
}

function configurarDias(cantidad: number): Record<string, ConfiguracionDia> {
    const dias: Record<string, ConfiguracionDia> = {};
    for (let indice = 0; indice < cantidad; indice += 1) {
        const fecha = sumarDias(FECHA_INICIO, indice);
        dias[fecha] = {
            habilitado: indice !== 1 && !esDomingo(fecha),
            apertura: "08:00",
            cierre: "18:00",
            cupoMaximo: 2,
            darsenas: [1, 2]
        };
    }
    return dias;
}

export const CONFIGURACION_SILO: ConfiguracionSilo = {
    siloId: "silo-puerto-san-martin",
    nombre: "Terminal Puerto San Martín · Dársenas Sorgo",
    duracionMinutos: 30,
    darsenasPorGrano: { Sorgo: [1, 2] },
    dias: configurarDias(14)
};

export const VIAJE_DEMO: ViajeHabilitado = {
    cpe: "10987654321",
    chofer: "Juan Pérez",
    patente: "AB 123 CD",
    grano: "Sorgo",
    siloId: CONFIGURACION_SILO.siloId,
    ocrHabilitado: true,
    fechaCPE: FECHA_INICIO,
    horaSalidaCPE: "15:00",
    etaMinutos: 75
};

const VIAJES_SEED: ViajeHabilitado[] = [
    {
        cpe: "00000000001",
        chofer: "María Gómez",
        patente: "AC 421 KM",
        grano: "Sorgo",
        siloId: CONFIGURACION_SILO.siloId,
        ocrHabilitado: true,
        fechaCPE: FECHA_INICIO,
        horaSalidaCPE: "06:45",
        etaMinutos: 60
    },
    {
        cpe: "00000000002",
        chofer: "Diego Ramírez",
        patente: "AE 902 KL",
        grano: "Sorgo",
        siloId: CONFIGURACION_SILO.siloId,
        ocrHabilitado: true,
        fechaCPE: FECHA_INICIO,
        horaSalidaCPE: "07:10",
        etaMinutos: 55
    },
    {
        cpe: "00000000003",
        chofer: "Lucía Torres",
        patente: "AF 337 MD",
        grano: "Sorgo",
        siloId: CONFIGURACION_SILO.siloId,
        ocrHabilitado: true,
        fechaCPE: FECHA_INICIO,
        horaSalidaCPE: "07:00",
        etaMinutos: 90
    },
    {
        cpe: "00000000004",
        chofer: "Nicolás Vega",
        patente: "AG 118 OP",
        grano: "Sorgo",
        siloId: CONFIGURACION_SILO.siloId,
        ocrHabilitado: true,
        fechaCPE: sumarDias(FECHA_INICIO, 1),
        horaSalidaCPE: "07:00",
        etaMinutos: 60
    },
    {
        cpe: "00000000005",
        chofer: "Camila Duarte",
        patente: "AH 640 RS",
        grano: "Sorgo",
        siloId: CONFIGURACION_SILO.siloId,
        ocrHabilitado: true,
        fechaCPE: sumarDias(FECHA_INICIO, 2),
        horaSalidaCPE: "13:00",
        etaMinutos: 90
    }
];

function generadoresSeed(): GeneradoresTurno {
    let turno = 0;
    let qr = 0;
    return {
        generarTurnoId: () => `TURNO-SEED-${++turno}`,
        generarQrToken: () => `QR-SEED-${++qr}`,
        registradoEn: () => new Date().toISOString()
    };
}

export function crearEstadoInicial(): EstadoTurnero {
    const generadores = generadoresSeed();
    return VIAJES_SEED.reduce((estado, viaje) => {
        const resultado = asignarTurno(estado, viaje, generadores);
        return resultado.ok ? resultado.valor.estado : estado;
    }, crearEstadoTurnero(CONFIGURACION_SILO));
}

export function crearRepositorioEnMemoria(estadoInicial: EstadoTurnero): TurneroRepositorio {
    let estado = estadoInicial;
    return {
        cargar: () => estado,
        guardar: (siguiente) => {
            estado = siguiente;
        }
    };
}
