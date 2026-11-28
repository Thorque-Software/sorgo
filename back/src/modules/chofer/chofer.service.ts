import { Duplicated, NotFound } from "bradb";
import { Database } from "../../db/client";
import { enHoraArgentina } from "../../lib/fechas";
import type { UserService } from "../user";
import type { ViajeService } from "../viaje";
import type { DocumentsService } from "../documents";
import type { ChoferRepository, ConteoDeViajes } from "./chofer.repository";
import type { CrearChoferInput } from "./chofer.validator";
import { CampoDeFicha, cruzarConFicha, licenciaLeida, valorLeido } from "./chofer.legajo";

// El estado no se guarda: es lo que los viajes del camionero dicen de él.
export type EstadoChofer = "en_viaje" | "disponible" | "sin_viajes";

const SIN_VIAJES: ConteoDeViajes = { total: 0, enCurso: 0, planificados: 0 };

// Con un viaje en curso no puede salir con otro; con viajes pero sin ninguno
// abierto está libre para que le asignen el próximo.
const estadoOperativo = ({ total, enCurso }: ConteoDeViajes): EstadoChofer => {
    if (enCurso > 0) return "en_viaje";
    return total > 0 ? "disponible" : "sin_viajes";
};

const sinChofer = ({ chofer: _chofer, ...conteo }: ConteoDeViajes & { chofer: number }): ConteoDeViajes => conteo;

// El login es por email; el username es un identificador técnico que la base
// exige único. Se arma con el prefijo del email y el final del DNI para no
// pedirlo en el alta y que dos altas distintas no choquen.
const usernameDe = (email: string, dni: string) => `${email.split("@")[0].slice(0, 18)}.${dni.slice(-4)}`;

export type ChoferServiceDeps = {
    db: Database;
    repository: ChoferRepository;
    usuarios: Pick<UserService, "crearCuenta">;
    viaje: Pick<ViajeService, "viajesDeTransporte">;
    documentos: Pick<DocumentsService, "ultimoLegajoPorEntidad" | "getOne" | "validate">;
};

export function createChoferService({ db, repository, usuarios, viaje, documentos }: ChoferServiceDeps) {
    const listar = async (user: number) => {
        const [choferes, conteos] = await Promise.all([
            repository.findChoferesDeTransporte(user),
            repository.contarViajes(user)
        ]);
        const porChofer = new Map(conteos.map(({ chofer, ...conteo }) => [chofer, conteo]));
        const legajos = await documentos.ultimoLegajoPorEntidad("driver", choferes.map((c) => c.id));

        return choferes.map((chofer) => {
            const conteo = porChofer.get(chofer.id) ?? SIN_VIAJES;
            return { ...chofer, estado: estadoOperativo(conteo), conteo, legajo: legajos.get(chofer.id)?.semaforoEfectivo ?? "sin_legajo" };
        });
    };

    const buscarChofer = async (user: number, id: number) => {
        const chofer = await repository.findChoferDeTransporte(user, id);
        if (!chofer) throw new NotFound("No encontramos ese camionero en tu empresa");
        return chofer;
    };

    const ultimoLegajo = async (id: number) => (await documentos.ultimoLegajoPorEntidad("driver", [id])).get(id) ?? null;

    // El legajo que manda es el último que se subió. Mientras el OCR sigue
    // leyendo no hay documentos todavía: el cruce queda vacío y el front
    // muestra "leyendo".
    const legajo = async (user: number, id: number) => {
        const chofer = await buscarChofer(user, id);
        const ultimo = await ultimoLegajo(id);
        if (!ultimo) return { legajo: null, cruce: [], licencia: null };

        const detalle = await documentos.getOne(ultimo.id);
        const leidos = detalle.documentos.map(({ tipo, datos }) => ({ tipo, datos }));
        return {
            legajo: detalle,
            cruce: cruzarConFicha(chofer, leidos),
            licencia: licenciaLeida(leidos, enHoraArgentina(new Date()).fecha)
        };
    };

    // Valida el legajo contra la ficha de la empresa: la validación de
    // documentos compara DNI, nombre y licencia con estos datos y arma el
    // semáforo que después mira el turnero.
    const validarLegajo = async (user: number, id: number) => {
        const chofer = await buscarChofer(user, id);
        const ultimo = await ultimoLegajo(id);
        if (!ultimo) throw new NotFound("Todavía no cargaste el legajo de este camionero");

        await documentos.validate(ultimo.id, {
            fechaViaje: enHoraArgentina(new Date()).fecha,
            driver: { nombre: chofer.nombre, apellido: chofer.apellido, dni: chofer.dni, cuit: chofer.cuit }
        });
        return legajo(user, id);
    };

    // Sólo se toman los campos que el transporte eligió: el OCR puede leer
    // mal, y la ficha la confirma una persona.
    const aplicarDelLegajo = async (user: number, id: number, campos: CampoDeFicha[]) => {
        await buscarChofer(user, id);
        const ultimo = await ultimoLegajo(id);
        if (!ultimo) throw new NotFound("Todavía no cargaste el legajo de este camionero");

        const { documentos: leidos } = await documentos.getOne(ultimo.id);
        const cambios = Object.fromEntries(
            campos.flatMap((campo) => {
                const valor = valorLeido(leidos, campo);
                return valor ? [[campo, campo === "dni" || campo === "cuit" ? valor.replace(/\D/g, "") : valor]] : [];
            })
        );
        if (Object.keys(cambios).length > 0) await repository.actualizarDatos(user, id, cambios);
        return legajo(user, id);
    };

    const detalle = async (user: number, id: number) => {
        const chofer = await buscarChofer(user, id);

        const [viajes, conteos] = await Promise.all([
            viaje.viajesDeTransporte(user, id),
            repository.contarViajes(user, id)
        ]);
        const [conteo] = conteos;

        return { ...chofer, estado: estadoOperativo(conteo ?? SIN_VIAJES), conteo: conteo ? sinChofer(conteo) : SIN_VIAJES, viajes };
    };

    // La cuenta y el chofer se crean juntos: si el chofer no entra, no queda
    // un usuario suelto que después no puede iniciar sesión en ningún lado.
    const crear = async (user: number, body: CrearChoferInput) => {
        const { email, password, ...datos } = body;
        if (await repository.existsDni(user, datos.dni)) {
            throw new Duplicated(`Ya tenés un camionero con DNI ${datos.dni}`);
        }

        return db.transaction(async (tx) => {
            const cuenta = await usuarios.crearCuenta(
                { username: usernameDe(email, datos.dni), email, password, role: "camionero" },
                tx
            );
            const { id, nombre, apellido, dni, cuit } = await repository.insert({ ...datos, user, cuenta: cuenta.id }, tx);

            return { id, nombre, apellido, dni, cuit, email, username: cuenta.username, estado: "sin_viajes" as const, conteo: SIN_VIAJES, legajo: "sin_legajo" as const };
        });
    };

    return { listar, detalle, crear, legajo, validarLegajo, aplicarDelLegajo };
}

export type ChoferService = ReturnType<typeof createChoferService>;
export type ChoferListado = Awaited<ReturnType<ChoferService["listar"]>>[number];
