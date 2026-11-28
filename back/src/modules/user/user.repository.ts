import { eq, or, sql } from "drizzle-orm";
import { ServiceBuilder } from "bradb";
import { Database, Tx } from "../../db/client";
import { usersTable } from "./user.schema";
import { userFilterMap } from "./user.filter";
import { userValidator, UserInsert, UserUpdate, User } from "./user.validator";

export type UserRepositoryDeps = {
    db: Database;
};

export function createUserRepository({ db }: UserRepositoryDeps) {
    const builder = new ServiceBuilder(db, usersTable, userFilterMap);

    // Columnas de `usersTable` sin `password`: se reutiliza en todos los
    // caminos de lectura para que sea imposible traer el hash por accidente,
    // ni siquiera si se agrega un campo nuevo a mano.
    const selectWithoutPassword = () =>
        db
            .select({
                id: usersTable.id,
                username: usersTable.username,
                email: usersTable.email,
                role: usersTable.role
            })
            .from(usersTable)
            .$dynamic();

    const findOne = builder.findOne(selectWithoutPassword);
    const persistInsert = builder.create();
    const persistUpdate = builder.update();

    // El parse saca el `password` de las filas que devuelven insert/update,
    // así el hash nunca sale de este archivo. `tx` permite crear la cuenta
    // dentro de la transacción que crea su entidad (ej. un camionero).
    const insert = async (data: UserInsert, tx?: Tx): Promise<User> =>
        userValidator.select.parse(await persistInsert(data, tx));

    const update = async (pk: { id: number }, data: UserUpdate): Promise<User> =>
        userValidator.select.parse(await persistUpdate(pk, data));

    const existsByUsername = async (username: string): Promise<boolean> => {
        const rows = await db
            .select({ id: usersTable.id })
            .from(usersTable)
            .where(eq(usersTable.username, username))
            .limit(1);

        return rows.length > 0;
    };

    const existsByEmail = async (email: string): Promise<boolean> => {
        const rows = await db
            .select({ id: usersTable.id })
            .from(usersTable)
            .where(eq(usersTable.email, email))
            .limit(1);

        return rows.length > 0;
    };

    // Devuelve undefined si no existe: el login no debe distinguir "usuario
    // inexistente" de "contraseña incorrecta". Acepta email o username para
    // que el usuario no tenga que recordar con cuál se registró.
    const findCredentials = async (identifier: string): Promise<{ user: User; passwordHash: string } | undefined> => {
        const value = identifier.trim().toLowerCase();
        const [row] = await db
            .select()
            .from(usersTable)
            .where(
                or(
                    eq(usersTable.email, value),
                    sql`lower(${usersTable.username}) = ${value}`
                )
            )
            .limit(1);

        return row && { user: userValidator.select.parse(row), passwordHash: row.password };
    };

    return {
        findOne,
        insert,
        update,
        existsByUsername,
        existsByEmail,
        findCredentials
    };
}

export type UserRepository = ReturnType<typeof createUserRepository>;
