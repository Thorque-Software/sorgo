export type CheckSeverity = "error" | "warning" | "info";

export type Semaforo = "verde" | "amarillo" | "rojo" | "en_revision";

export type ValidationResponsible =
    | "camionero"
    | "transportista"
    | "productor"
    | "operador"
    | "sistema";

export type ValidationCheck = {
    code: string;
    severity: CheckSeverity;
    message: string;
    field?: string | null;
    documento?: string | null;
    esperado?: string | number | null;
    obtenido?: string | number | null;
    responsable?: ValidationResponsible;
};

export type DocumentValidationResult = {
    semaforo: Semaforo;
    apto: boolean;
    puedeEmitirQr: boolean;
    checks: ValidationCheck[];
    validadoAt: string;
    fechaReferencia: string;
};

export type DriverContext = {
    nombre?: string | null;
    apellido?: string | null;
    dni?: string | null;
    cuit?: string | null;
    licenciaNumero?: string | null;
    licenciaClase?: string | null;
};

export type VehicleContext = {
    dominio?: string | null;
    dominioAcoplado?: string | null;
    tipo?: "rigido" | "articulado" | null;
    chasis?: string | null;
    requiereCedulaAcoplado?: boolean;
};

export type TripContext = {
    plantaCodigo?: string | null;
    numeroTurno?: string | null;
    campania?: string | null;
    especie?: string | null;
    pesoBrutoKg?: number | null;
    pesoTaraKg?: number | null;
    pesoNetoKg?: number | null;
};

export type CarrierContext = {
    nombre?: string | null;
    cuit?: string | null;
};

export type DocumentValidationContext = {
    /** Fecha contra la que se controlan vencimientos. Default: hoy en Argentina. */
    fechaViaje?: string | null;
    driver?: DriverContext;
    vehicle?: VehicleContext;
    trip?: TripContext;
    carrier?: CarrierContext;
};
