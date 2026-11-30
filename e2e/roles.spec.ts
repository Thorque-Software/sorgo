import { expect, test } from "./fixtures";

test.describe("transporte", () => {
    test.use({ user: "usuario_uno" });

    test("the dashboard summarizes trips and driver files", async ({ page }) => {
        await page.goto("/transporte");
        await expect(page.getByText("Viajes por estado")).toBeVisible();
        await expect(page.getByText("Legajos de camioneros")).toBeVisible();
    });

    test("the drivers list opens a driver's detail", async ({ page }) => {
        await page.goto("/transporte/camioneros");
        await page.getByRole("table").getByRole("link").first().click();
        await expect(page).toHaveURL(/\/transporte\/camioneros\/\d+$/);
    });

    test("the documents page lists the company's uploads", async ({ page }) => {
        await page.goto("/documentos");
        await expect(page.getByText("Cargas", { exact: true })).toBeVisible();
    });
});

test.describe("camionero", () => {
    test.use({ user: "camionero_uno" });

    test("sees their assigned trips", async ({ page }) => {
        await page.goto("/viaje");
        await expect(page.getByRole("heading", { name: "Mis viajes" })).toBeVisible();
    });
});

test.describe("silo", () => {
    test.use({ user: "silo_uno" });

    test("sees the grain page", async ({ page }) => {
        await page.goto("/silo/grano");
        await expect(page.getByRole("heading", { name: "Grano en el silo", level: 1 })).toBeVisible();
    });
});
