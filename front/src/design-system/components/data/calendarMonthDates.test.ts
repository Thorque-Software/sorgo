import { describe, expect, it } from "vitest";
import { addDays, monthWeeks, shiftMonth, weekStart } from "./calendarMonthDates";

describe("calendarMonthDates", () => {
    it("arma las semanas del mes de lunes a domingo", () => {
        const semanas = monthWeeks("2026-11-15");
        expect(semanas[0][0]).toBe("2026-10-26");
        expect(semanas.at(-1)?.[6]).toBe("2026-12-06");
        expect(semanas).toHaveLength(6);
        expect(semanas.every((semana) => semana.length === 7)).toBe(true);
    });

    it("cruza meses y años al sumar días", () => {
        expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
        expect(weekStart("2026-11-29")).toBe("2026-11-23");
    });

    it("recorta el día al cambiar a un mes más corto", () => {
        expect(shiftMonth("2026-01-31", 1)).toBe("2026-02-28");
        expect(shiftMonth("2026-03-15", -3)).toBe("2025-12-15");
    });
});
