import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { ServiceBuilder } from "bradb";
import { Database, Tx } from "../../db/client";
import { usersTable } from "../user/user.schema";
import { viajesTable } from "../viaje/viaje.schema";
import { choferesTable } from "./chofer.schema";
import { choferFilterMap } from "./chofer.filter";
import { ChoferInsert } from "./chofer.validator";

export type ChoferRepositoryDeps = {
    db: Database;
};

export type ConteoDeViajes = {
    total: number;
    enCurso: number;
    planificados: number;
};

// El chofer no guarda su email: vive en la cuenta que usa para entrar, así
// que toda lectura del panel lo trae del join.
const conCuenta = (db: Database) =>
    db
        .select({
            id: choferesTable.id,
            nombre: choferesTable.nombre,
            apellido: choferesTable.apellido,
            dni: choferesTable.dni,
            cuit: choferesTable.cuit,
            email: usersTable.email,
            username: usersTable.username
        })
        .from(choferesTable)
        .innerJoin(usersTable, eq(choferesTable.cuenta, usersTable.id))
        .$dynamic();

export function createChoferRepository({ db }: ChoferRepositoryDeps) {
    const builder = new ServiceBuilder(db, choferesTable, choferFilterMap);

    const findChoferesDeTransporte = (user: number) =>
        conCuenta(db)
            .where(and(eq(choferesTable.user, user), isNull(choferesTable.deletedAt)))
            .orderBy(asc(choferesTable.apellido), asc(choferesTable.nombre));

    const findChoferDeTransporte = async (user: number, id: number) => {
        const [fila] = await conCuenta(db)
            .where(and(eq(choferesTable.id, id), eq(choferesTable.user, user), isNull(choferesTable.deletedAt)))
            .limit(1);

        return fila;
    };

    const existsDni = async (user: number, dni: string) => {
        const filas = await db
            .select({ id: choferesTable.id })
            .from(choferesTable)
            .where(and(eq(choferesTable.user, user), eq(choferesTable.dni, dni), isNull(choferesTable.deletedAt)))
            .limit(1);

        return filas.length > 0;
    };

    // Un solo agregado por empresa: el estado operativo de cada camionero
    // sale de sus viajes, no de una columna que haya que mantener al día.
    // Con `chofer` se trae el conteo de uno solo (detalle).
    const contarViajes = (user: number, chofer?: number) =>
        db
            .select({
                chofer: viajesTable.chofer,
                total: sql<number>`count(*)`.mapWith(Number),
                enCurso: sql<number>`count(*) filter (where ${viajesTable.estado} = 'en_curso')`.mapWith(Number),
                planificados: sql<number>`count(*) filter (where ${viajesTable.estado} = 'planificado')`.mapWith(Number)
            })
            .from(viajesTable)
            .where(and(eq(viajesTable.user, user), isNull(viajesTable.deletedAt), chofer ? eq(viajesTable.chofer, chofer) : undefined))
            .groupBy(viajesTable.chofer);

    const insert = (data: ChoferInsert & { user: number; cuenta: number }, tx?: Tx) => builder.create()(data, tx);

    const actualizarDatos = (user: number, id: number, cambios: Partial<Pick<typeof choferesTable.$inferInsert, "nombre" | "apellido" | "dni" | "cuit">>) =>
        db.update(choferesTable).set(cambios).where(and(eq(choferesTable.id, id), eq(choferesTable.user, user)));

    return {
        findChoferesDeTransporte,
        findChoferDeTransporte,
        existsDni,
        contarViajes,
        insert,
        actualizarDatos
    };
}

export type ChoferRepository = ReturnType<typeof createChoferRepository>;
export type ChoferConCuenta = NonNullable<Awaited<ReturnType<ChoferRepository["findChoferDeTransporte"]>>>;
