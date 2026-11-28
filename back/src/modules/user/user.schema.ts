import { pgTable, pgEnum, integer, varchar } from "drizzle-orm/pg-core";

// El registro público lo usa la empresa de transporte; las cuentas de
// camionero las crea el transporte desde su panel.
export const userRoleEnum = pgEnum("user_role", ["camionero", "transporte", "silo", "admin"]);

// PK simple `id`: una fila de `users` no tiene dueño, es ella misma la
// entidad dueño. Las tablas que pertenezcan a un usuario deberían usar PK
// compuesta `(id, user)` (ver ARCHITECTURE.md).
export const usersTable = pgTable("users", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    username: varchar("username", { length: 25 }).notNull().unique(),
    password: varchar("password", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    role: userRoleEnum("role").notNull().default("transporte")
});
