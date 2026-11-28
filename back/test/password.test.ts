import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../src/lib/auth/password";

describe("password", () => {
    it("verifica la contraseña correcta y rechaza otra", async () => {
        const stored = await hashPassword("seed12345");

        expect(stored.startsWith("scrypt$")).toBe(true);
        expect(stored.length).toBeLessThanOrEqual(255);
        expect(await verifyPassword("seed12345", stored)).toBe(true);
        expect(await verifyPassword("seed12346", stored)).toBe(false);
    });

    it("dos hashes de la misma contraseña usan sal distinta", async () => {
        expect(await hashPassword("x")).not.toEqual(await hashPassword("x"));
    });

    it("rechaza un hash que no es scrypt", async () => {
        expect(await verifyPassword("x", "$2b$10$abcdefghijklmnopqrstuv")).toBe(false);
    });
});
