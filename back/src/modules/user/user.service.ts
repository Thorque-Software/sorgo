import { hashPassword, verifyPassword } from "../../lib/auth/password";
import { Unauthorized } from "bradb";
import { UserRepository } from "./user.repository";
import { UserUpdate, User, CreateUserInput } from "./user.validator";
import { ValidationError } from "../../lib/http/errors";

// Hash de relleno con el mismo costo que `register`: un email inexistente tarda lo mismo que una contraseña mal puesta.
const DUMMY_HASH = hashPassword("sorgo-dummy-password");

export type UserServiceDeps = {
    repository: UserRepository;
};

export function createUserService({ repository }: UserServiceDeps) {
    const register = async (body: CreateUserInput): Promise<User> => {
        if (await repository.existsByUsername(body.username)) {
            throw new ValidationError("Ya existe un usuario con este username");
        }
        if (await repository.existsByEmail(body.email)) {
            throw new ValidationError("Ya existe una cuenta con este email");
        }

        const password = await hashPassword(body.password);

        return repository.insert({ ...body, password });
    };

    // `changed` en `false` cuando no hay nada que actualizar (bradb tira si
    // `data` viene vacío): el controller decide con eso qué mensaje
    // devolver, sin tener que conocer la regla en sí.
    const update = async (id: number, data: UserUpdate): Promise<{ user: User; changed: boolean }> => {
        if (Object.keys(data).length === 0) {
            return { user: await repository.findOne({ id }), changed: false };
        }

        return { user: await repository.update({ id }, data), changed: true };
    };

    const authenticate = async (identifier: string, password: string): Promise<User> => {
        const credentials = await repository.findCredentials(identifier);
        const match = await verifyPassword(password, credentials?.passwordHash ?? (await DUMMY_HASH));

        if (!credentials || !match) throw new Unauthorized("Email/usuario o contraseña incorrectos");

        return credentials.user;
    };

    return {
        findOne: repository.findOne,
        register,
        update,
        authenticate
    };
}

export type UserService = ReturnType<typeof createUserService>;
