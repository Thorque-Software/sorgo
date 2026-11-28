import { eq } from "drizzle-orm";
import { usersTable } from "../src/db/schema";
import type { Database } from "../src/db/client";
import { hashPassword } from "../src/lib/auth/password";
import type { User, UserService } from "../src/modules/user";
import type { SeedMode } from "./types";

// Usuarios de prueba fijos: son la puerta de entrada para loguearse a mano
// en desarrollo, para la demo y para los tests. username/password tienen que
// ser previsibles.
export const PASSWORD_SEED = "seed12345";

export type SeedUser = {
    username: string;
    email: string;
    role: User["role"];
};

export const SEED_USERS: SeedUser[] = [
    {
        username: "usuario_uno",
        email: "usuario_uno@example.com",
        role: "transporte"
    },
    {
        username: "usuario_dos",
        email: "usuario_dos@example.com",
        role: "transporte"
    },
    {
        username: "silo_uno",
        email: "silo_uno@example.com",
        role: "silo"
    },
    {
        username: "admin_sorgo",
        email: "admin_sorgo@example.com",
        role: "admin"
    },
    {
        username: "camionero_uno",
        email: "camionero_uno@example.com",
        role: "camionero"
    },
    {
        username: "camionero_dos",
        email: "camionero_dos@example.com",
        role: "camionero"
    },
    {
        username: "camionero_tres",
        email: "camionero_tres@example.com",
        role: "camionero"
    }
];

export type SeedUsers = Record<string, User>;

// `register` hashea la password y valida username/email; después se corrige
// el rol porque el alta pública siempre crea cuentas de transporte. En modo
// append reutiliza el usuario existente y le deja la password de demo para
// que las credenciales del seed sigan funcionando.
export async function seedUsers(
    db: Database,
    userService: UserService,
    mode: SeedMode = "reset"
): Promise<SeedUsers> {
    const users: SeedUsers = {};
    const demoPassword =
        mode === "append" ? await hashPassword(PASSWORD_SEED) : null;

    for (const definition of SEED_USERS) {
        const [existing] = await db
            .select({
                id: usersTable.id,
                username: usersTable.username,
                email: usersTable.email,
                role: usersTable.role
            })
            .from(usersTable)
            .where(eq(usersTable.username, definition.username))
            .limit(1);

        if (existing) {
            if (demoPassword) {
                await db
                    .update(usersTable)
                    .set({ role: definition.role, password: demoPassword })
                    .where(eq(usersTable.id, existing.id));
            }
            users[definition.username] = {
                ...existing,
                role: definition.role
            };
            continue;
        }

        const registered = await userService.register({
            username: definition.username,
            email: definition.email,
            password: PASSWORD_SEED
        });

        const [updated] = await db
            .update(usersTable)
            .set({ role: definition.role })
            .where(eq(usersTable.id, registered.id))
            .returning({
                id: usersTable.id,
                username: usersTable.username,
                email: usersTable.email,
                role: usersTable.role
            });

        users[definition.username] = updated ?? {
            ...registered,
            role: definition.role
        };
    }

    return users;
}
