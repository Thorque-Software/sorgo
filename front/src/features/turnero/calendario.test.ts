import { describe, expect, it } from "vitest";
import { diaCorto, diaLargo, diasDeSemana, etiquetaPeriodo, moverPeriodo } from "./calendario";

describe("calendario del turnero", () => {
    it("nombra el mes y la semana como se dicen", () => {
        expect(etiquetaPeriodo("2026-11-28", "mes")).toBe("Noviembre 2026");
        expect(etiquetaPeriodo("2026-11-28", "semana")).toBe("23 al 29 de noviembre");
        expect(etiquetaPeriodo("2026-12-01", "semana")).toBe("30 de noviembre al 6 de diciembre");
    });

    it("arma la semana de lunes a domingo y se mueve por semana o por mes", () => {
        expect(diasDeSemana("2026-11-28")[0]).toBe("2026-11-23");
        expect(diasDeSemana("2026-11-28")[6]).toBe("2026-11-29");
        expect(moverPeriodo("2026-11-28", "semana", 1)).toBe("2026-12-05");
        expect(moverPeriodo("2026-11-28", "mes", -1)).toBe("2026-10-28");
    });

    it("escribe el día largo y el corto", () => {
        expect(diaLargo("2026-11-28")).toBe("Sábado 28 de noviembre");
        expect(diaCorto("2026-11-28")).toBe("sáb 28/11");
    });
});
