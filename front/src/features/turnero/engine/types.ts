export type Grano = "Sorgo" | "Soja" | "Maiz" | "Trigo";

export type EstadoTurno = "ASIGNADO" | "INGRESADO";

export type ViajeHabilitado = {
    cpe: string;
    chofer: string;
    patente: string;
    grano: Grano;
    siloId: string;
    ocrHabilitado: boolean;
    fechaCPE: string;
    horaSalidaCPE: string;
    etaMinutos: number;
};

export type ConfiguracionDia = {
    habilitado: boolean;
    apertura: string;
    cierre: string;
    cupoMaximo: number;
    darsenas: number[];
};

export type ConfiguracionSilo = {
    siloId: string;
    nombre: string;
    duracionMinutos: number;
    darsenasPorGrano?: Partial<Record<Grano, number[]>>;
    dias: Record<string, ConfiguracionDia>;
};

export type MovimientoTurno = {
    motivo: string;
    slotAnterior: string;
    slotNuevo: string;
    etaAnterior: number;
    etaNuevo: number;
    registradoEn: string;
};

export type Turno = {
    turnoId: string;
    cpe: string;
    chofer: string;
    patente: string;
    grano: Grano;
    siloId: string;
    fecha: string;
    fechaSalidaCPE: string;
    horaSalidaCPE: string;
    slotInicio: string;
    slotFin: string;
    darsena: number;
    qrToken: string;
    estado: EstadoTurno;
    etaMinutos: number;
    horaLlegadaEstimada: string;
    diaLlegada: number;
    reprogramaciones: number;
    historial: MovimientoTurno[];
};

export type EstadoTurnero = {
    configuracion: ConfiguracionSilo;
    turnos: Turno[];
};

export type CodigoErrorTurnero =
    | "OCR_NO_HABILITADO"
    | "CPE_INVALIDO"
    | "CPE_DUPLICADO"
    | "DATOS_VIAJE_INVALIDOS"
    | "SIN_HUECOS"
    | "TURNO_NO_ENCONTRADO"
    | "TURNO_YA_INGRESADO"
    | "CONFIGURACION_INVALIDA"
    | "DIA_CON_TURNOS";

export type ResultadoTurnero<T> =
    | { ok: true; valor: T }
    | { ok: false; codigo: CodigoErrorTurnero; mensaje: string };

export type GeneradoresTurno = {
    generarTurnoId?: () => string;
    generarQrToken?: () => string;
    registradoEn?: () => string;
};

export type Asignacion = { estado: EstadoTurnero; turno: Turno };

export type GrillaSlot = {
    fecha: string;
    inicio: string;
    fin: string;
    cupoMaximo: number;
    ocupados: number;
    libres: number;
    turnos: Turno[];
};

export type ResumenTurnero = {
    totalSlots: number;
    cuposTotales: number;
    cuposOcupados: number;
    cuposLibres: number;
    turnosAsignados: number;
    turnosIngresados: number;
    reprogramaciones: number;
};
