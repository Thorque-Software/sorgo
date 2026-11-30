import type { Page } from "@playwright/test";
import { expect, SEED_PASSWORD, test } from "./fixtures";

const HOME_BY_USER = [
    { username: "usuario_uno", home: "/transporte" },
    { username: "admin_sorgo", home: "/transporte" },
    { username: "silo_uno", home: "/silo" },
    { username: "camionero_uno", home: "/viaje" }
];

async function submitLogin(page: Page, username: string, password: string) {
    await page.goto("/login");
    await page.getByRole("textbox", { name: "Email o usuario" }).fill(username);
    await page.getByRole("textbox", { name: /^Contraseña/ }).fill(password);
    await page.getByRole("button", { name: "Ingresar" }).click();
}

test("the landing page loads without a session", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#titulo-inicio")).toBeVisible();
});

for (const { username, home } of HOME_BY_USER) {
    test(`${username} logs in and lands on ${home}`, async ({ page }) => {
        await submitLogin(page, username, SEED_PASSWORD);
        await expect(page).toHaveURL(home);
    });
}

test("a wrong password shows an error and keeps the user on the login page", async ({ page }) => {
    await submitLogin(page, "usuario_uno", "not-the-password");
    await expect(page.getByText("No pudiste ingresar")).toBeVisible();
    await expect(page).toHaveURL("/login");
});

test("a private page sends a visitor without a session to the login page", async ({ page }) => {
    await page.goto("/transporte");
    await expect(page).toHaveURL("/login");
});

test.describe("with a camionero session", () => {
    test.use({ user: "camionero_uno" });

    test("the transporte dashboard redirects to the camionero home", async ({ page }) => {
        await page.goto("/transporte");
        await expect(page).toHaveURL("/viaje");
    });

    test("logging out ends the session", async ({ page }) => {
        await page.goto("/viaje");
        await page.getByRole("button", { name: "Cerrar sesión" }).click();
        await page.goto("/viaje");
        await expect(page).toHaveURL("/login");
    });
});

test("a new account can register and starts on the transporte home", async ({ page }) => {
    const username = `e2e_${Date.now()}_${test.info().workerIndex}`;
    await page.goto("/registro");
    await page.getByRole("textbox", { name: "Usuario" }).fill(username);
    await page.getByRole("textbox", { name: "Email" }).fill(`${username}@example.com`);
    await page.getByRole("textbox", { name: /^Contraseña/ }).fill(SEED_PASSWORD);
    await page.getByRole("textbox", { name: /^Repetí la contraseña/ }).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    // El registro público crea cuentas de transporte (back/src/modules/user).
    await expect(page).toHaveURL("/transporte");
});
