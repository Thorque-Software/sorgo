import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { createPkSchema } from 'bradb';
import { usersTable } from './user.schema';
import { z } from 'zod';

// `select` excluye siempre `password`: estructuralmente imposible devolver el
// hash en una respuesta, sin depender de que cada controller se acuerde de omitirlo.
const select = createSelectSchema(usersTable).omit({ password: true });
// Minúsculas en el borde: el email es la credencial del login y el índice único distingue mayúsculas.
const email = z.string().email().toLowerCase();
const insert = createInsertSchema(usersTable, { email });
const update = z.object({ email }).partial();
const pk = createPkSchema(usersTable);

export type UserInsert = z.infer<typeof insert>;
export type UserUpdate = z.infer<typeof update>;
export type User = z.infer<typeof select>;
export type TokenUser = Pick<User, 'id' | 'role'>;
export type UserRole = User['role'];

export const userValidator = {
    select,
    insert,
    update,
    pk
};

// El campo se llama `email` por compatibilidad con el contrato existente,
// pero acepta email o username: el repositorio resuelve cuál es.
export const loginUserValidator = z.object({
    email: z.string().trim().toLowerCase(),
    password: z.string(),
});

export const createUserValidator = insert.pick({
    username: true,
    password: true,
    email: true,
});
export type CreateUserInput = z.infer<typeof createUserValidator>;
