import { describe, expect, it } from "vitest";
import datos from "./pitchDatos.json";
import { ATRASO_MIN, KM_TIERRA, MINUTO_LLEGADA_REAL, MINUTO_TURNO, MINUTO_TURNO_CORRIDO, hora } from "./EtaEjemplo";

describe("viaje de ejemplo", () => {
    it("suma el atraso del pitch al turno de las 16:00", () => {
        expect(ATRASO_MIN).toBe(datos.supuestos.atraso_tierra_mojada_min.valor);
        expect(hora(MINUTO_TURNO)).toBe("16:00");
        expect(hora(MINUTO_LLEGADA_REAL)).toBe("16:50");
        expect(KM_TIERRA).toBe(15);
    });

    it("corre el turno al primer cupo después de la llegada real", () => {
        expect(MINUTO_TURNO_CORRIDO).toBeGreaterThanOrEqual(MINUTO_LLEGADA_REAL);
        expect(hora(MINUTO_TURNO_CORRIDO)).toBe("17:00");
    });

    it("escribe la hora con dos dígitos", () => {
        expect(hora(9 * 60 + 5)).toBe("09:05");
    });
});
