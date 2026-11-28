import { NotFound } from "bradb";
import { Database } from "../../db/client";
import { ValidationError } from "../../lib/http/errors";
import { enHoraArgentina } from "../../lib/fechas";
import type { ChoferService } from "../chofer";
import type { ViajeService } from "../viaje";
import type { DocumentsService, Semaforo } from "../documents";
import { TransporteRepository } from "./transporte.repository";
import { ACOPIOS } from "./transporte.acopios";
import { CrearViajeInput } from "./transporte.validator";

export type TransporteServiceDeps = {
    db: Database;
    repository: TransporteRepository;
    choferes: Pick<ChoferService, "listar">;
    viajes: Pick<ViajeService, "viajesDeTransporte">;
    documentos: Pick<DocumentsService, "ultimoLegajoPorEntidad">;
};

const PROXIMOS_EN_TABLERO = 6;

function contarPor<T extends string>(filas: { clave: T }[]): Partial<Record<T, number>> {
    const cuenta: Partial<Record<T, number>> = {};
    for (const { clave } of filas) cuenta[clave] = (cuenta[clave] ?? 0) + 1;
    return cuenta;
}

const aMapa = <T extends string>(filas: { estado: T; total: number }[]) =>
    Object.fromEntries(filas.map(({ estado, total }) => [estado, total])) as Partial<Record<T, number>>;

export function createTransporteService({ db, repository, choferes, viajes, documentos }: TransporteServiceDeps) {
    // Todo lo que ve el tablero sale de lo que ya está cargado: viajes,
    // turnos y legajos. Nada se calcula con TomTom acá, para que abrir el
    // tablero no gaste cupo.
    const resumen = async (user: number) => {
        const hoy = enHoraArgentina(new Date()).fecha;
        const [padron, porEstado, salidasHoy, turnosHoy, todos] = await Promise.all([
            choferes.listar(user),
            repository.contarViajesPorEstado(user),
            repository.contarSalidasDelDia(user, hoy),
            repository.contarTurnosDelDia(user, hoy),
            viajes.viajesDeTransporte(user)
        ]);
        const legajos = await documentos.ultimoLegajoPorEntidad("driver", padron.map((c) => c.id));
        const semaforos = padron.map((c): { clave: Semaforo | "sin_legajo" } => ({ clave: legajos.get(c.id)?.semaforoEfectivo ?? "sin_legajo" }));

        return {
            fecha: hoy,
            camioneros: { total: padron.length, ...contarPor(padron.map((c) => ({ clave: c.estado }))) },
            viajes: { salidasHoy, ...aMapa(porEstado) },
            turnosHoy: aMapa(turnosHoy),
            legajos: contarPor(semaforos),
            proximos: todos.filter((v) => v.estado === "en_curso" || v.estado === "planificado").slice(0, PROXIMOS_EN_TABLERO)
        };
    };

    const opciones = async (user: number) => {
        const [padron, vehiculos, silos] = await Promise.all([choferes.listar(user), repository.findVehiculos(user), repository.findSilos()]);
        return {
            choferes: padron.map(({ id, nombre, apellido, estado }) => ({ id, nombre, apellido, estado })),
            vehiculos,
            acopios: ACOPIOS,
            silos
        };
    };

    const crearViaje = async (user: number, input: CrearViajeInput) => {
        if (!(await repository.esChoferDeLaEmpresa(user, input.chofer))) throw new NotFound("Ese camionero no es de tu empresa");
        if (!(await repository.esVehiculoDeLaEmpresa(user, input.vehiculo))) throw new NotFound("Ese camión no es de tu empresa");

        const silos = await repository.findSilosPorId(input.destinos);
        if (silos.length !== input.destinos.length) throw new ValidationError("Alguno de los destinos no existe");
        const porId = new Map(silos.map((silo) => [silo.id, silo]));
        const origen = ACOPIOS.find((acopio) => acopio.id === input.origen)!;

        return db.transaction(async (tx) => {
            const viaje = await repository.insertarViaje(
                {
                    user,
                    chofer: input.chofer,
                    vehiculo: input.vehiculo,
                    ctg: input.ctg,
                    grano: input.grano,
                    origenNombre: origen.nombre,
                    origenLat: origen.lat,
                    origenLon: origen.lon,
                    salidaPrevista: input.salidaPrevista
                },
                tx
            );
            await repository.insertarDestinos(
                input.destinos.map((siloId, i) => {
                    const silo = porId.get(siloId)!;
                    return { viaje: viaje.id, orden: i + 1, nombre: silo.nombre, lat: silo.lat, lon: silo.lon, silo: silo.id };
                }),
                tx
            );
            return viaje;
        });
    };

    return { resumen, opciones, crearViaje };
}

export type TransporteService = ReturnType<typeof createTransporteService>;
