import { randomUUID } from "node:crypto";
import { NotFound } from "bradb";
import { Database, Tx } from "../../db/client";
import { ApiError } from "../../lib/http/errors";
import { enHoraArgentina } from "../../lib/fechas";
import { asignarTurno, confirmarIngreso, guardarConfiguracionDia, reprogramarPorClima, reubicarAlLlegar } from "./turnero.engine";
import type {
    CodigoErrorTurnero,
    ConfiguracionDia,
    EstadoTurnero,
    GeneradoresTurno,
    ResultadoTurnero,
    Turno,
    ViajeHabilitado
} from "./turnero.types";
import { TurneroRepository } from "./turnero.repository";

export type TurneroServiceDeps = {
    db: Database;
    repository: TurneroRepository;
};

// El token del QR es la credencial para entrar al silo: un UUID entero, no
// los 8 caracteres que el motor genera por defecto para la demo.
const GENERADORES: GeneradoresTurno = { generarQrToken: () => randomUUID() };

const STATUS_POR_CODIGO: Partial<Record<CodigoErrorTurnero, number>> = {
    TURNO_NO_ENCONTRADO: 404,
    SIN_HUECOS: 409,
    TURNO_YA_INGRESADO: 409,
    CPE_DUPLICADO: 409,
    DIA_CON_TURNOS: 409
};

function exigir<T>(resultado: ResultadoTurnero<T>): T {
    if (!resultado.ok) throw new ApiError(STATUS_POR_CODIGO[resultado.codigo] ?? 400, resultado.mensaje, resultado.codigo);
    return resultado.valor;
}

// Lo mínimo que el turnero necesita de una parada de viaje para darle turno.
export type ParadaConSilo = {
    viajeDestino: number;
    silo: number;
    viaje: Omit<ViajeHabilitado, "siloId">;
    // Llegada estimada en hora de Argentina, para saber si ya no llega al turno.
    llegada: { fecha: string; hora: string };
};

// Menos que esto es ruido del tránsito: no vale mover el turno y cambiarle el QR al camionero.
const DEMORA_QUE_REPROGRAMA_MINUTOS = 15;

export function createTurneroService({ db, repository }: TurneroServiceDeps) {
    const siloDeCuenta = async (cuenta: number) => {
        const silo = await repository.findSiloDeCuenta(cuenta);
        if (!silo) throw new NotFound("Tu cuenta no tiene un silo asignado");
        return silo;
    };

    // Toda operación sobre un silo carga su estado con el silo bloqueado,
    // corre el motor y guarda sólo lo que cambió.
    const operarSobreSilo = <T>(siloId: number, operar: (estado: EstadoTurnero, tx: Tx) => Promise<T>) =>
        db.transaction(async (tx) => {
            const silo = await repository.bloquearSilo(siloId, tx);
            if (!silo) throw new NotFound("No existe ese silo");
            return operar(await repository.cargarEstado(silo, tx), tx);
        });

    const estadoDeCuenta = async (cuenta: number) => repository.cargarEstado(await siloDeCuenta(cuenta));

    // Lo que la portería ve del grano: cuánto hay, cuánto entra y qué viene
    // en camino con cada camión. Las paradas sin kilos cargados no suman.
    const stockDeCuenta = async (cuenta: number) => {
        const silo = await siloDeCuenta(cuenta);
        const entrantes = await repository.cargaEntrante(silo.id);
        return {
            nombre: silo.nombre,
            capacidadKg: silo.capacidadKg,
            stockKg: silo.stockKg,
            entranteKg: entrantes.reduce((total, camion) => total + (camion.kg ?? 0), 0),
            camiones: entrantes
        };
    };

    const configurarDia = async (cuenta: number, fecha: string, cambios: Partial<ConfiguracionDia>) => {
        const silo = await siloDeCuenta(cuenta);
        return operarSobreSilo(silo.id, async (estado, tx) => {
            const nuevo = exigir(guardarConfiguracionDia(estado, fecha, cambios));
            await repository.guardarDia(silo.id, fecha, nuevo.configuracion.dias[fecha], tx);
            return nuevo;
        });
    };

    const asignarManual = async (cuenta: number, viaje: Omit<ViajeHabilitado, "siloId">) => {
        const silo = await siloDeCuenta(cuenta);
        return operarSobreSilo(silo.id, async (estado, tx) => {
            const { estado: nuevo, turno } = exigir(asignarTurno(estado, { ...viaje, siloId: silo.codigo }, GENERADORES));
            await repository.insertarTurno(turno, silo.id, null, tx);
            return { estado: nuevo, turno };
        });
    };

    const reprogramar = async (cuenta: number, turnoId: string, minutos: number) => {
        const silo = await siloDeCuenta(cuenta);
        return operarSobreSilo(silo.id, async (estado, tx) => {
            const { estado: nuevo, turno } = exigir(reprogramarPorClima(estado, turnoId, minutos, GENERADORES));
            await repository.actualizarTurno(turno, tx);
            return { estado: nuevo, turno };
        });
    };

    const validarIngreso = async (cuenta: number, codigo: string) => {
        const silo = await siloDeCuenta(cuenta);
        const llegada = enHoraArgentina(new Date());

        return operarSobreSilo(silo.id, async (estado, tx) => {
            const reubicacion = reubicarAlLlegar(estado, codigo, llegada);
            if (!reubicacion.ok && reubicacion.codigo === "TURNO_NO_ENCONTRADO") {
                const otroSilo = await repository.findTurnoEnOtroSilo(silo.id, codigo);
                if (otroSilo) {
                    throw new ApiError(
                        409,
                        `Ese pase es de ${otroSilo.silo}. Se valida en la portería de ese silo.`,
                        "TURNO_DE_OTRO_SILO"
                    );
                }
            }

            const reubicado = exigir(reubicacion);
            const { estado: nuevo, turno } = exigir(confirmarIngreso(reubicado.estado, codigo));
            await repository.actualizarTurno(turno, tx);

            const parada = await repository.findViajeDestinoDeTurno(turno.turnoId, tx);
            if (parada) await repository.marcarLlegadaDeParada(parada, new Date(), tx);
            const viaje = await repository.datosDeViaje(parada, tx);

            return {
                estado: nuevo,
                turno,
                anterior: reubicado.anterior,
                comparacion: reubicado.comparacion,
                reubicado: reubicado.reubicado,
                aviso: reubicado.aviso,
                llegada,
                viaje
            };
        });
    };

    const llegaTarde = (turno: Turno, llegada: ParadaConSilo["llegada"], etaMinutos: number) =>
        etaMinutos - turno.etaMinutos >= DEMORA_QUE_REPROGRAMA_MINUTOS &&
        `${llegada.fecha} ${llegada.hora}` > `${turno.fecha} ${turno.slotFin}`;

    // Se llama cada vez que el camionero mira su viaje en curso: si la parada
    // no tiene turno se le asigna con la llegada real, y si la llegada ya no
    // entra en su franja (tránsito, lluvia) se lo corre al próximo cupo libre.
    // Si no hay cupo, el viaje sigue igual y la pantalla avisa.
    const asegurarTurno = async (parada: ParadaConSilo): Promise<{ turno: Turno | null; aviso: string | null }> =>
        operarSobreSilo(parada.silo, async (estado, tx) => {
            const actual = (await repository.turnosDeParadas([parada.viajeDestino]))[0]?.turno;

            if (!actual) {
                const resultado = asignarTurno(estado, { ...parada.viaje, siloId: estado.configuracion.siloId }, GENERADORES);
                if (!resultado.ok) return { turno: null, aviso: resultado.mensaje };
                await repository.insertarTurno(resultado.valor.turno, parada.silo, parada.viajeDestino, tx);
                return { turno: resultado.valor.turno, aviso: null };
            }

            if (actual.estado === "INGRESADO" || !llegaTarde(actual, parada.llegada, parada.viaje.etaMinutos)) {
                return { turno: actual, aviso: null };
            }

            const resultado = reprogramarPorClima(estado, actual.turnoId, parada.viaje.etaMinutos - actual.etaMinutos, GENERADORES);
            if (!resultado.ok) return { turno: actual, aviso: `No llegás a tu turno y ${resultado.mensaje.toLowerCase()}` };
            await repository.actualizarTurno(resultado.valor.turno, tx);
            return { turno: resultado.valor.turno, aviso: null };
        });

    return {
        estadoDeCuenta,
        stockDeCuenta,
        registrarDescarga: repository.sumarAlStock,
        configurarDia,
        asignarManual,
        reprogramar,
        validarIngreso,
        asegurarTurno,
        turnosDeParadas: repository.turnosDeParadas
    };
}

export type TurneroService = ReturnType<typeof createTurneroService>;
