import { test as base } from "@playwright/test";
import { API_URL, WEB_URL } from "./urls";

// Todos los usuarios del seed comparten contraseña (back/seeders/users.seeder.ts).
export const SEED_PASSWORD = "seed12345";

type Options = { user: string | undefined };
type Fixtures = { blockExternalRequests: void };
type WorkerFixtures = { sessionFor: (username: string) => Promise<string> };

function roleFromToken(token: string): string {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).role;
}

export const test = base.extend<Fixtures & Options, WorkerFixtures>({
    user: [undefined, { option: true }],

    // Un ingreso por usuario y por worker: el hash de contraseñas (scrypt,
    // N=2^17) tarda ~0.5 s y con un login por test satura el pool del back.
    sessionFor: [
        async ({ playwright }, use) => {
            const api = await playwright.request.newContext({ baseURL: API_URL });
            const sessions = new Map<string, Promise<string>>();
            const login = async (username: string) => {
                const response = await api.post("/user/login", { data: { email: username, password: SEED_PASSWORD } });
                const { token } = await response.json();
                return JSON.stringify({ username, token, role: roleFromToken(token) });
            };
            await use((username) => {
                if (!sessions.has(username)) sessions.set(username, login(username));
                return sessions.get(username)!;
            });
            await api.dispose();
        },
        { scope: "worker" }
    ],

    // Con `test.use({ user })` la página arranca con la sesión que guarda
    // AuthContext, pedida por la API: el formulario de ingreso se prueba una
    // sola vez, en auth.spec.ts. Es estado inicial, así que cerrar sesión
    // dentro del test la borra de verdad.
    storageState: async ({ user, sessionFor }, use) => {
        if (!user) return use(undefined);

        const session = await sessionFor(user);
        await use({ cookies: [], origins: [{ origin: WEB_URL, localStorage: [{ name: "loggedUser", value: session }] }] });
    },

    // Tiles del mapa, fuentes, OSRM: nada fuera de la app entra en una corrida,
    // así los tests no dependen de la red ni de su latencia.
    blockExternalRequests: [
        async ({ context }, use) => {
            await context.route((url) => url.hostname !== "localhost", (route) => route.abort());
            await use();
        },
        { auto: true }
    ]
});

export { expect } from "@playwright/test";
