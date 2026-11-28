import { describe, expect, it } from "vitest";
import { parseIsoDate, timesOfDay, toIsoDate } from "./pickerValues";

describe("parseIsoDate / toIsoDate", () => {
    it("ida y vuelta sin correr el día por el huso horario", () => {
        for (const iso of ["2026-11-28", "2026-01-01", "2024-02-29", "2026-12-31"]) {
            const date = parseIsoDate(iso);
            expect(date?.getDate()).toBe(Number(iso.slice(8)));
            expect(toIsoDate(date!)).toBe(iso);
        }
    });

    it("descarta lo que no es una fecha real", () => {
        expect(parseIsoDate("")).toBeUndefined();
        expect(parseIsoDate(undefined)).toBeUndefined();
        expect(parseIsoDate("28/11/2026")).toBeUndefined();
        expect(parseIsoDate("2026-02-30")).toBeUndefined();
    });
});

describe("timesOfDay", () => {
    it("arma el día en pasos", () => {
        const times = timesOfDay(30);
        expect(times).toHaveLength(48);
        expect(times[0]).toBe("00:00");
        expect(times.at(-1)).toBe("23:30");
    });

    it("suma la hora actual si no cae en el paso, en orden", () => {
        const times = timesOfDay(15, "07:42");
        expect(times).toHaveLength(97);
        expect(times.indexOf("07:42")).toBe(times.indexOf("07:45") - 1);
        expect(timesOfDay(15, "07:45")).toHaveLength(96);
        expect(timesOfDay(15, "7:5")).toHaveLength(96);
    });
});
