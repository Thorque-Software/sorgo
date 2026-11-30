import { defineConfig, devices } from "@playwright/test";
import { API_URL, WEB_URL } from "./e2e/urls";

// Puertos propios (no los 3000/5173 del dev) y una base aparte (<DB_NAME>_e2e):
// la suite corre al lado del entorno local y de los tests de vitest sin pisarlos.
const API_PORT = new URL(API_URL).port;
const WEB_PORT = new URL(WEB_URL).port;

export default defineConfig({
    testDir: "e2e",
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    // Sin reintentos: un test que falla a veces es un bug, no algo que se tapa.
    retries: 0,
    reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
    use: {
        baseURL: WEB_URL,
        trace: "retain-on-failure",
        locale: "es-AR",
        timezoneId: "America/Argentina/Buenos_Aires",
        // El sw.js del front pide las fuentes por su cuenta, fuera del bloqueo
        // de red de e2e/fixtures.ts.
        serviceWorkers: "block"
    },
    projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
    webServer: [
        {
            // El reset va en el mismo comando que el server: los webServer
            // arrancan antes que cualquier globalSetup.
            command: "bash scripts/reset-test-db.sh && bun src/index.ts",
            cwd: "back",
            url: `${API_URL}/viajes`,
            env: {
                TEST_DB_NAME: "app_e2e",
                DB_NAME: "app_e2e",
                PORT: API_PORT,
                HOST: API_URL,
                CORS_ORIGIN: WEB_URL,
                OCR_MODE: "mock"
            },
            timeout: 120_000
        },
        {
            // Build de producción + preview: sin HMR ni transformaciones bajo
            // demanda que cambien los tiempos entre corridas.
            command: `bunx vite build && bunx vite preview --port ${WEB_PORT} --strictPort`,
            cwd: "front",
            url: WEB_URL,
            env: { VITE_API_URL: API_URL },
            timeout: 120_000
        }
    ]
});
