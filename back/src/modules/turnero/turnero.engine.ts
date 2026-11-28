import type {
    Asignacion,
    CodigoErrorTurnero,
    ConfiguracionDia,
    ConfiguracionSilo,
    EstadoTurnero,
    GeneradoresTurno,
    GrillaSlot,
    ResumenTurnero,
    ResultadoTurnero,
    Reubicacion,
    Turno,
    ViajeHabilitado
} from "./turnero.types";

const CPE_PATTERN = /^\d{11}$/;
const FECHA_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const HORA_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MINUTOS_POR_DIA = 1440;
const MILISEGUNDOS_POR_DIA = 86_400_000;

type Llegada = { totalMinutos: number; hora: string; dia: number; fecha: string };
type Ubicacion = { fecha: string; inicio: string; fin: string; darsena: number; llegada: Llegada };

function fallar<T>(codigo: CodigoErrorTurnero, mensaje: string): ResultadoTurnero<T> {
    return { ok: false, codigo, mensaje };
}

function aMinutos(hora: string): number | null {
    const coincidencia = HORA_PATTERN.exec(hora);
    if (!coincidencia) return null;
    return Number(coincidencia[1]) * 60 + Number(coincidencia[2]);
}

function aHora(minutos: number): string {
    const delDia = ((minutos % MINUTOS_POR_DIA) + MINUTOS_POR_DIA) % MINUTOS_POR_DIA;
    const horas = Math.floor(delDia / 60);
    const minutosRestantes = delDia % 60;
    return `${String(horas).padStart(2, "0")}:${String(minutosRestantes).padStart(2, "0")}`;
}

function aFecha(fecha: string): Date {
    const [anio, mes, dia] = fecha.split("-").map(Number);
    return new Date(Date.UTC(anio, mes - 1, dia));
}

function deFecha(fecha: Date): string {
    return fecha.toISOString().slice(0, 10);
}

// Minutos absolutos de una fecha/hora local, sólo para restar dos momentos.
const minutosDe = (fecha: { fecha: string; hora: string }) =>
    aFecha(fecha.fecha).getTime() / 60000 + (aMinutos(fecha.hora) ?? 0);

const buscarTurno = (estado: EstadoTurnero, identificador: string) => {
    const limpio = identificador.trim();
    return estado.turnos.find((item) => item.turnoId === limpio || item.qrToken === limpio);
};

function fechaValida(fecha: string): boolean {
    if (!FECHA_PATTERN.test(fecha)) return false;
    return deFecha(aFecha(fecha)) === fecha;
}

export function sumarDias(fecha: string, dias: number): string {
    const resultado = aFecha(fecha);
    resultado.setUTCDate(resultado.getUTCDate() + dias);
    return deFecha(resultado);
}

function diferenciaDias(desde: string, hasta: string): number {
    return Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / MILISEGUNDOS_POR_DIA);
}

function identificador(prefijo: string): () => string {
    let secuencia = 0;
    return () => {
        secuencia += 1;
        const aleatorio =
            typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                ? crypto.randomUUID().slice(0, 8)
                : Math.random().toString(36).slice(2, 10);
        return `${prefijo}-${aleatorio}-${secuencia}`;
    };
}

function validarConfiguracionDia(dia: ConfiguracionDia): string | null {
    if (!dia.habilitado) return null;
    const apertura = aMinutos(dia.apertura);
    const cierre = aMinutos(dia.cierre);
    if (apertura === null || cierre === null || cierre <= apertura) {
        return "El rango horario del día es inválido.";
    }
    if (!Number.isInteger(dia.cupoMaximo) || dia.cupoMaximo <= 0) {
        return "El cupo simultáneo del día es inválido.";
    }
    if (dia.darsenas.length === 0 || dia.darsenas.some((numero) => !Number.isInteger(numero) || numero <= 0)) {
        return "El día no tiene dársenas válidas configuradas.";
    }
    if (new Set(dia.darsenas).size !== dia.darsenas.length) {
        return "Las dársenas configuradas están repetidas.";
    }
    if (dia.cupoMaximo > dia.darsenas.length) {
        return "El cupo simultáneo no puede superar la cantidad de dársenas.";
    }
    return null;
}

function validarConfiguracion(configuracion: ConfiguracionSilo): string | null {
    if (!Number.isInteger(configuracion.duracionMinutos) || configuracion.duracionMinutos <= 0) {
        return "La duración de los bloques horarios es inválida.";
    }
    const fechas = Object.keys(configuracion.dias);
    if (fechas.length === 0) return "El silo no tiene días configurados.";
    for (const fecha of fechas) {
        if (!fechaValida(fecha)) return `La fecha ${fecha} del silo es inválida.`;
        const problema = validarConfiguracionDia(configuracion.dias[fecha]);
        if (problema) return `${fecha}: ${problema}`;
    }
    return null;
}

function construirSlots(fecha: string, dia: ConfiguracionDia, duracionMinutos: number): GrillaSlot[] {
    if (!dia.habilitado) return [];
    const apertura = aMinutos(dia.apertura) ?? 0;
    const cierre = aMinutos(dia.cierre) ?? 0;
    const resultado: GrillaSlot[] = [];

    for (let inicio = apertura; inicio + duracionMinutos <= cierre; inicio += duracionMinutos) {
        resultado.push({
            fecha,
            inicio: aHora(inicio),
            fin: aHora(inicio + duracionMinutos),
            cupoMaximo: dia.cupoMaximo,
            ocupados: 0,
            libres: dia.cupoMaximo,
            turnos: []
        });
    }
    return resultado;
}

function darsenasPara(configuracion: ConfiguracionSilo, dia: ConfiguracionDia, grano: ViajeHabilitado["grano"]): number[] {
    const propias = configuracion.darsenasPorGrano?.[grano] ?? dia.darsenas;
    const compatibles = propias.filter((numero) => dia.darsenas.indexOf(numero) !== -1);
    return compatibles.length > 0 ? compatibles : dia.darsenas;
}

function calcularLlegada(viaje: ViajeHabilitado): Llegada | null {
    const salida = aMinutos(viaje.horaSalidaCPE);
    if (salida === null || !fechaValida(viaje.fechaCPE)) return null;
    const totalMinutos = salida + viaje.etaMinutos;
    const dia = Math.floor(totalMinutos / MINUTOS_POR_DIA);
    return {
        totalMinutos,
        hora: aHora(totalMinutos),
        dia,
        fecha: sumarDias(viaje.fechaCPE, dia)
    };
}

function validarViaje(viaje: ViajeHabilitado, siloId: string): ResultadoTurnero<true> {
    // El legajo del camionero no bloquea el turno: se revisa en portería y el
    // QR tiene que existir aunque el OCR todavía no esté aprobado.
    if (!CPE_PATTERN.test(viaje.cpe)) {
        return fallar("CPE_INVALIDO", "La Carta de Porte Electrónica debe tener un CTG de 11 dígitos.");
    }
    if (viaje.siloId !== siloId) {
        return fallar("DATOS_VIAJE_INVALIDOS", "La CPE no corresponde al silo de destino configurado.");
    }
    if (!fechaValida(viaje.fechaCPE) || aMinutos(viaje.horaSalidaCPE) === null) {
        return fallar("DATOS_VIAJE_INVALIDOS", "La fecha o la hora de salida de la CPE son inválidas.");
    }
    if (!viaje.chofer.trim() || !viaje.patente.trim()) {
        return fallar("DATOS_VIAJE_INVALIDOS", "Faltan el chofer o la patente del vehículo.");
    }
    if (!Number.isFinite(viaje.etaMinutos) || viaje.etaMinutos < 0) {
        return fallar("DATOS_VIAJE_INVALIDOS", "El ETA informado por Rutas/Clima es inválido.");
    }
    return { ok: true, valor: true };
}

export function turnosDelDia(estado: EstadoTurnero, fecha: string): Turno[] {
    return estado.turnos.filter((turno) => turno.fecha === fecha);
}

function ubicarPrimerHueco(estado: EstadoTurnero, viaje: ViajeHabilitado): ResultadoTurnero<Ubicacion> {
    const problemaConfiguracion = validarConfiguracion(estado.configuracion);
    if (problemaConfiguracion) {
        return fallar("CONFIGURACION_INVALIDA", problemaConfiguracion);
    }
    const viajeValido = validarViaje(viaje, estado.configuracion.siloId);
    if (!viajeValido.ok) return viajeValido;

    const llegada = calcularLlegada(viaje);
    if (!llegada) {
        return fallar("DATOS_VIAJE_INVALIDOS", "No se pudo calcular la hora de llegada estimada.");
    }

    const minutoLlegada = ((llegada.totalMinutos % MINUTOS_POR_DIA) + MINUTOS_POR_DIA) % MINUTOS_POR_DIA;
    const fechas = Object.keys(estado.configuracion.dias).filter((fecha) => fecha >= llegada.fecha).sort();

    for (const fecha of fechas) {
        const dia = estado.configuracion.dias[fecha];
        if (!dia.habilitado) continue;

        for (const slot of construirSlots(fecha, dia, estado.configuracion.duracionMinutos)) {
            if (fecha === llegada.fecha && (aMinutos(slot.inicio) ?? 0) < minutoLlegada) continue;

            const turnosDelSlot = estado.turnos.filter(
                (turno) => turno.fecha === fecha && turno.slotInicio === slot.inicio
            );
            if (turnosDelSlot.length >= dia.cupoMaximo) continue;

            const usadas = new Set(turnosDelSlot.map((turno) => turno.darsena));
            const darsena = darsenasPara(estado.configuracion, dia, viaje.grano).find((numero) => !usadas.has(numero));
            if (darsena === undefined) continue;

            return { ok: true, valor: { fecha, inicio: slot.inicio, fin: slot.fin, darsena, llegada } };
        }
    }

    return fallar(
        "SIN_HUECOS",
        `No hay cupos libres desde el ${llegada.fecha} a las ${llegada.hora} para la CPE ${viaje.cpe}.`
    );
}

function crearGeneradores(opciones?: GeneradoresTurno) {
    return {
        generarTurnoId: opciones?.generarTurnoId ?? identificador("TURNO"),
        generarQrToken: opciones?.generarQrToken ?? identificador("QR"),
        registradoEn: opciones?.registradoEn ?? (() => new Date().toISOString())
    };
}

export function crearEstadoTurnero(configuracion: ConfiguracionSilo, turnos: Turno[] = []): EstadoTurnero {
    return { configuracion, turnos };
}

export function asignarTurno(
    estado: EstadoTurnero,
    viaje: ViajeHabilitado,
    opciones?: GeneradoresTurno
): ResultadoTurnero<Asignacion> {
    if (estado.turnos.some((turno) => turno.cpe === viaje.cpe)) {
        return fallar("CPE_DUPLICADO", `La CPE ${viaje.cpe} ya tiene un turno asignado.`);
    }

    const ubicacion = ubicarPrimerHueco(estado, viaje);
    if (!ubicacion.ok) return ubicacion;

    const generadores = crearGeneradores(opciones);
    const turno: Turno = {
        turnoId: generadores.generarTurnoId(),
        cpe: viaje.cpe,
        chofer: viaje.chofer,
        patente: viaje.patente,
        grano: viaje.grano,
        siloId: viaje.siloId,
        fecha: ubicacion.valor.fecha,
        fechaSalidaCPE: viaje.fechaCPE,
        horaSalidaCPE: viaje.horaSalidaCPE,
        slotInicio: ubicacion.valor.inicio,
        slotFin: ubicacion.valor.fin,
        darsena: ubicacion.valor.darsena,
        qrToken: generadores.generarQrToken(),
        estado: "ASIGNADO",
        etaMinutos: viaje.etaMinutos,
        horaLlegadaEstimada: ubicacion.valor.llegada.hora,
        diaLlegada: diferenciaDias(viaje.fechaCPE, ubicacion.valor.fecha),
        reprogramaciones: 0,
        historial: []
    };

    return {
        ok: true,
        valor: { estado: { ...estado, turnos: [...estado.turnos, turno] }, turno }
    };
}

export function reprogramarPorClima(
    estado: EstadoTurnero,
    identificadorTurno: string,
    minutosExtra = 60,
    opciones?: GeneradoresTurno
): ResultadoTurnero<Asignacion> {
    if (!Number.isFinite(minutosExtra) || minutosExtra <= 0) {
        return fallar("DATOS_VIAJE_INVALIDOS", "La demora por lluvia debe ser mayor a cero minutos.");
    }

    const turno = buscarTurno(estado, identificadorTurno);
    if (!turno) {
        return fallar("TURNO_NO_ENCONTRADO", "No existe un turno con ese identificador.");
    }
    if (turno.estado === "INGRESADO") {
        return fallar("TURNO_YA_INGRESADO", "El camión ya ingresó: su turno no se puede reprogramar.");
    }

    const estadoSinTurno: EstadoTurnero = {
        ...estado,
        turnos: estado.turnos.filter((item) => item.turnoId !== turno.turnoId)
    };
    const viajeActualizado: ViajeHabilitado = {
        cpe: turno.cpe,
        chofer: turno.chofer,
        patente: turno.patente,
        grano: turno.grano,
        siloId: turno.siloId,
        fechaCPE: turno.fechaSalidaCPE,
        horaSalidaCPE: turno.horaSalidaCPE,
        etaMinutos: turno.etaMinutos + minutosExtra
    };
    const ubicacion = ubicarPrimerHueco(estadoSinTurno, viajeActualizado);
    if (!ubicacion.ok) return ubicacion;

    const generadores = crearGeneradores(opciones);
    const actualizado: Turno = {
        ...turno,
        fecha: ubicacion.valor.fecha,
        diaLlegada: diferenciaDias(turno.fechaSalidaCPE, ubicacion.valor.fecha),
        slotInicio: ubicacion.valor.inicio,
        slotFin: ubicacion.valor.fin,
        darsena: ubicacion.valor.darsena,
        qrToken: generadores.generarQrToken(),
        etaMinutos: viajeActualizado.etaMinutos,
        horaLlegadaEstimada: ubicacion.valor.llegada.hora,
        reprogramaciones: turno.reprogramaciones + 1,
        historial: [
            ...turno.historial,
            {
                motivo: "Atraso por lluvia en camino rural",
                slotAnterior: `${turno.fecha} ${turno.slotInicio} - ${turno.slotFin}`,
                slotNuevo: `${ubicacion.valor.fecha} ${ubicacion.valor.inicio} - ${ubicacion.valor.fin}`,
                etaAnterior: turno.etaMinutos,
                etaNuevo: viajeActualizado.etaMinutos,
                registradoEn: generadores.registradoEn()
            }
        ]
    };

    return {
        ok: true,
        valor: {
            estado: { ...estadoSinTurno, turnos: [...estadoSinTurno.turnos, actualizado] },
            turno: actualizado
        }
    };
}

// El camión ya está en la puerta: se le busca el primer hueco libre desde la
// llegada real (no desde el ETA de la CPE) y se informa cómo llegó respecto
// de lo estimado. Si no hay hueco, entra con el turno que ya tenía.
export function reubicarAlLlegar(
    estado: EstadoTurnero,
    codigo: string,
    llegada: { fecha: string; hora: string },
    opciones?: GeneradoresTurno
): ResultadoTurnero<Reubicacion> {
    const turno = buscarTurno(estado, codigo);
    if (!turno) {
        return fallar("TURNO_NO_ENCONTRADO", "No existe un turno con ese código QR.");
    }

    const anterior = { fecha: turno.fecha, slotInicio: turno.slotInicio, slotFin: turno.slotFin, darsena: turno.darsena };
    const estimada = { fecha: sumarDias(turno.fechaSalidaCPE, turno.diaLlegada), hora: turno.horaLlegadaEstimada };

    const sinTurno: EstadoTurnero = { ...estado, turnos: estado.turnos.filter((item) => item.turnoId !== turno.turnoId) };
    const ubicacion = ubicarPrimerHueco(sinTurno, {
        cpe: turno.cpe,
        chofer: turno.chofer,
        patente: turno.patente,
        grano: turno.grano,
        siloId: turno.siloId,
        fechaCPE: llegada.fecha,
        horaSalidaCPE: llegada.hora,
        etaMinutos: 0
    });

    const hueco = ubicacion.ok
        ? { fecha: ubicacion.valor.fecha, slotInicio: ubicacion.valor.inicio, slotFin: ubicacion.valor.fin, darsena: ubicacion.valor.darsena }
        : anterior;
    const reubicado =
        hueco.fecha !== anterior.fecha || hueco.slotInicio !== anterior.slotInicio || hueco.darsena !== anterior.darsena;

    const generadores = crearGeneradores(opciones);
    const actualizado: Turno = {
        ...turno,
        ...hueco,
        historial: reubicado
            ? [
                  ...turno.historial,
                  {
                      motivo: "Reubicado al ingresar en portería",
                      slotAnterior: `${anterior.fecha} ${anterior.slotInicio} - ${anterior.slotFin}`,
                      slotNuevo: `${hueco.fecha} ${hueco.slotInicio} - ${hueco.slotFin}`,
                      etaAnterior: turno.etaMinutos,
                      etaNuevo: turno.etaMinutos,
                      registradoEn: generadores.registradoEn()
                  }
              ]
            : turno.historial
    };

    return {
        ok: true,
        valor: {
            estado: { ...sinTurno, turnos: [...sinTurno.turnos, actualizado] },
            turno: actualizado,
            anterior,
            comparacion: { estimada, minutos: minutosDe(llegada) - minutosDe(estimada) },
            reubicado,
            aviso: ubicacion.ok ? null : ubicacion.mensaje
        }
    };
}

export function confirmarIngreso(estado: EstadoTurnero, codigo: string): ResultadoTurnero<Asignacion> {
    const turno = buscarTurno(estado, codigo);
    if (!turno) {
        return fallar("TURNO_NO_ENCONTRADO", "No existe un turno con ese código QR.");
    }
    if (turno.estado === "INGRESADO") {
        return fallar("TURNO_YA_INGRESADO", "Este pase ya fue usado en portería.");
    }

    const actualizado: Turno = { ...turno, estado: "INGRESADO" };
    return {
        ok: true,
        valor: {
            estado: {
                ...estado,
                turnos: estado.turnos.map((item) => (item.turnoId === turno.turnoId ? actualizado : item))
            },
            turno: actualizado
        }
    };
}

export function guardarConfiguracionDia(
    estado: EstadoTurnero,
    fecha: string,
    cambios: Partial<ConfiguracionDia>
): ResultadoTurnero<EstadoTurnero> {
    if (!fechaValida(fecha)) {
        return fallar("CONFIGURACION_INVALIDA", "La fecha seleccionada es inválida.");
    }

    const actual = estado.configuracion.dias[fecha] ?? {
        habilitado: false,
        apertura: "08:00",
        cierre: "18:00",
        cupoMaximo: 2,
        darsenas: [1, 2]
    };
    const dia: ConfiguracionDia = { ...actual, ...cambios };
    const problema = validarConfiguracionDia(dia);
    if (problema) return fallar("CONFIGURACION_INVALIDA", problema);

    const turnos = turnosDelDia(estado, fecha);
    if (!dia.habilitado && turnos.length > 0) {
        return fallar(
            "DIA_CON_TURNOS",
            `No se puede cerrar el ${fecha}: tiene ${turnos.length} turnos asignados. Reprogramalos primero.`
        );
    }

    const apertura = aMinutos(dia.apertura) ?? 0;
    const cierre = aMinutos(dia.cierre) ?? 0;
    const porBloque = new Map<string, number>();
    for (const turno of turnos) {
        const inicio = aMinutos(turno.slotInicio);
        const fin = aMinutos(turno.slotFin);
        if (inicio === null || fin === null || inicio < apertura || fin > cierre) {
            return fallar(
                "CONFIGURACION_INVALIDA",
                `El turno de ${turno.patente} queda fuera del nuevo horario del ${fecha}.`
            );
        }
        if (!dia.darsenas.includes(turno.darsena)) {
            return fallar(
                "CONFIGURACION_INVALIDA",
                `El turno de ${turno.patente} usa la dársena ${turno.darsena}, que no está disponible.`
            );
        }
        const cantidad = (porBloque.get(turno.slotInicio) ?? 0) + 1;
        if (cantidad > dia.cupoMaximo) {
            return fallar("CONFIGURACION_INVALIDA", `El nuevo cupo no alcanza para los turnos del ${fecha}.`);
        }
        porBloque.set(turno.slotInicio, cantidad);
    }

    return {
        ok: true,
        valor: {
            ...estado,
            configuracion: {
                ...estado.configuracion,
                dias: { ...estado.configuracion.dias, [fecha]: dia }
            }
        }
    };
}

export function grillaDelDia(estado: EstadoTurnero, fecha: string): GrillaSlot[] {
    const dia = estado.configuracion.dias[fecha];
    if (
        !dia ||
        !dia.habilitado ||
        validarConfiguracionDia(dia) ||
        !Number.isInteger(estado.configuracion.duracionMinutos)
    ) {
        return [];
    }

    return construirSlots(fecha, dia, estado.configuracion.duracionMinutos).map((slot) => {
        const turnos = turnosDelDia(estado, fecha)
            .filter((turno) => turno.slotInicio === slot.inicio)
            .sort((uno, dos) => uno.darsena - dos.darsena);
        return {
            ...slot,
            ocupados: turnos.length,
            libres: Math.max(0, slot.cupoMaximo - turnos.length),
            turnos
        };
    });
}

export function resumenDelDia(estado: EstadoTurnero, fecha: string): ResumenTurnero {
    const grilla = grillaDelDia(estado, fecha);
    const turnos = turnosDelDia(estado, fecha);
    return {
        totalSlots: grilla.length,
        cuposTotales: grilla.reduce((total, slot) => total + slot.cupoMaximo, 0),
        cuposOcupados: turnos.length,
        cuposLibres: grilla.reduce((total, slot) => total + slot.libres, 0),
        turnosAsignados: turnos.filter((turno) => turno.estado === "ASIGNADO").length,
        turnosIngresados: turnos.filter((turno) => turno.estado === "INGRESADO").length,
        reprogramaciones: turnos.reduce((total, turno) => total + turno.reprogramaciones, 0)
    };
}
