import { describe, expect, it } from "vitest";
import {
    asignarTurno,
    confirmarIngreso,
    crearEstadoTurnero,
    grillaDelDia,
    guardarConfiguracionDia,
    reprogramarPorClima,
    reubicarAlLlegar
} from "../src/modules/turnero/turnero.engine";
import type { ConfiguracionDia, ConfiguracionSilo, GeneradoresTurno, ViajeHabilitado } from "../src/modules/turnero/turnero.types";

const DIA_BASE: ConfiguracionDia = {
    habilitado: true,
    apertura: "08:00",
    cierre: "10:00",
    cupoMaximo: 2,
    darsenas: [1, 2]
};

function diasConfig(): Record<string, ConfiguracionDia> {
    return {
        "2026-11-28": { ...DIA_BASE },
        "2026-11-29": { ...DIA_BASE, habilitado: false, cupoMaximo: 1, darsenas: [1] },
        "2026-11-30": { ...DIA_BASE }
    };
}

function configuracion(cambios: Partial<ConfiguracionSilo> = {}): ConfiguracionSilo {
    return {
        siloId: "silo-norte",
        nombre: "Silo Rosario Norte",
        duracionMinutos: 30,
        darsenasPorGrano: { Sorgo: [1, 2] },
        dias: diasConfig(),
        ...cambios
    };
}

function viaje(cambios: Partial<ViajeHabilitado> = {}): ViajeHabilitado {
    return {
        cpe: "01234567890",
        chofer: "Ana Pereyra",
        patente: "AB 123 CD",
        grano: "Sorgo",
        siloId: "silo-norte",
        fechaCPE: "2026-11-28",
        horaSalidaCPE: "07:15",
        etaMinutos: 45,
        ...cambios
    };
}

function generadores(): GeneradoresTurno {
    let turno = 0;
    let qr = 0;
    return {
        generarTurnoId: () => `TURNO-${++turno}`,
        generarQrToken: () => `QR-${++qr}`,
        registradoEn: () => "2026-11-28T09:00:00.000Z"
    };
}

describe("turneroEngine", () => {
    it("rechaza viajes con CPE inválida o de otro silo", () => {
        const estado = crearEstadoTurnero(configuracion());
        const cpeMala = asignarTurno(estado, viaje({ cpe: "123" }), generadores());
        const otroSilo = asignarTurno(estado, viaje({ siloId: "otro-silo" }), generadores());

        expect(cpeMala.ok).toBe(false);
        if (!cpeMala.ok) expect(cpeMala.codigo).toBe("CPE_INVALIDO");
        expect(otroSilo.ok).toBe(false);
        if (!otroSilo.ok) expect(otroSilo.codigo).toBe("DATOS_VIAJE_INVALIDOS");
        expect(estado.turnos).toHaveLength(0);
    });

    it("ubica el primer bloque disponible igual o posterior a la llegada estimada", () => {
        const resultado = asignarTurno(crearEstadoTurnero(configuracion()), viaje(), generadores());

        expect(resultado.ok).toBe(true);
        if (!resultado.ok) return;
        expect(resultado.valor.turno.fecha).toBe("2026-11-28");
        expect(resultado.valor.turno.slotInicio).toBe("08:00");
        expect(resultado.valor.turno.slotFin).toBe("08:30");
        expect(resultado.valor.turno.darsena).toBe(1);
        expect(resultado.valor.turno.horaLlegadaEstimada).toBe("08:00");
        expect(resultado.valor.turno.qrToken).toBe("QR-1");
    });

    it("salta un bloque lleno y respeta la relación 1 CPE = 1 turno", () => {
        let estado = crearEstadoTurnero(configuracion());
        for (const cpe of ["01234567890", "11234567890"]) {
            const resultado = asignarTurno(estado, viaje({ cpe }), generadores());
            expect(resultado.ok).toBe(true);
            if (resultado.ok) estado = resultado.valor.estado;
        }

        const tercero = asignarTurno(estado, viaje({ cpe: "21234567890" }), generadores());
        expect(tercero.ok).toBe(true);
        if (tercero.ok) expect(tercero.valor.turno.slotInicio).toBe("08:30");

        const duplicado = asignarTurno(estado, viaje({ cpe: "01234567890" }), generadores());
        expect(duplicado.ok).toBe(false);
        if (!duplicado.ok) expect(duplicado.codigo).toBe("CPE_DUPLICADO");
    });

    it("salta los días deshabilitados y asigna el primer bloque del siguiente día hábil", () => {
        const resultado = asignarTurno(
            crearEstadoTurnero(configuracion()),
            viaje({ horaSalidaCPE: "23:30", etaMinutos: 90 }),
            generadores()
        );

        expect(resultado.ok).toBe(true);
        if (!resultado.ok) return;
        expect(resultado.valor.turno.fecha).toBe("2026-11-30");
        expect(resultado.valor.turno.slotInicio).toBe("08:00");
        expect(resultado.valor.turno.diaLlegada).toBe(2);
    });

    it("reprograma por clima: libera el cupo anterior y renueva el QR", () => {
        const ids = generadores();
        const primero = asignarTurno(crearEstadoTurnero(configuracion()), viaje(), ids);
        expect(primero.ok).toBe(true);
        if (!primero.ok) return;

        const reprogramado = reprogramarPorClima(primero.valor.estado, primero.valor.turno.turnoId, 60, ids);
        expect(reprogramado.ok).toBe(true);
        if (!reprogramado.ok) return;

        const turno = reprogramado.valor.turno;
        expect(turno.turnoId).toBe(primero.valor.turno.turnoId);
        expect(turno.qrToken).not.toBe(primero.valor.turno.qrToken);
        expect(turno.slotInicio).toBe("09:00");
        expect(turno.horaLlegadaEstimada).toBe("09:00");
        expect(turno.reprogramaciones).toBe(1);
        expect(grillaDelDia(reprogramado.valor.estado, "2026-11-28")[0].ocupados).toBe(0);
        expect(grillaDelDia(reprogramado.valor.estado, "2026-11-28")[2].ocupados).toBe(1);
    });

    it("reprograma al siguiente día hábil cuando la demora supera el cierre", () => {
        const dias = diasConfig();
        dias["2026-11-28"] = { ...dias["2026-11-28"], cierre: "09:00" };
        const ids = generadores();
        const primero = asignarTurno(crearEstadoTurnero(configuracion({ dias })), viaje(), ids);
        expect(primero.ok).toBe(true);
        if (!primero.ok) return;
        expect(primero.valor.turno.fecha).toBe("2026-11-28");

        const reprogramado = reprogramarPorClima(primero.valor.estado, primero.valor.turno.turnoId, 60, ids);
        expect(reprogramado.ok).toBe(true);
        if (!reprogramado.ok) return;
        expect(reprogramado.valor.turno.fecha).toBe("2026-11-30");
        expect(reprogramado.valor.turno.slotInicio).toBe("08:00");
        expect(grillaDelDia(reprogramado.valor.estado, "2026-11-28")[0].ocupados).toBe(0);
        expect(grillaDelDia(reprogramado.valor.estado, "2026-11-30")[0].ocupados).toBe(1);
    });

    it("confirma el ingreso por QR y bloquea un segundo escaneo", () => {
        const asignado = asignarTurno(crearEstadoTurnero(configuracion()), viaje(), generadores());
        expect(asignado.ok).toBe(true);
        if (!asignado.ok) return;

        const ingreso = confirmarIngreso(asignado.valor.estado, asignado.valor.turno.qrToken);
        expect(ingreso.ok).toBe(true);
        if (!ingreso.ok) return;
        expect(ingreso.valor.turno.estado).toBe("INGRESADO");

        const repetido = confirmarIngreso(ingreso.valor.estado, asignado.valor.turno.qrToken);
        expect(repetido.ok).toBe(false);
        if (!repetido.ok) expect(repetido.codigo).toBe("TURNO_YA_INGRESADO");

        const reprogramarIngresado = reprogramarPorClima(ingreso.valor.estado, asignado.valor.turno.turnoId);
        expect(reprogramarIngresado.ok).toBe(false);
    });

    it("avisa cuando la llegada supera el cierre de todos los días configurados", () => {
        const dias = diasConfig();
        dias["2026-11-30"] = { ...dias["2026-11-30"], habilitado: false };
        const resultado = asignarTurno(
            crearEstadoTurnero(configuracion({ dias })),
            viaje({ etaMinutos: 180 }),
            generadores()
        );

        expect(resultado.ok).toBe(false);
        if (!resultado.ok) expect(resultado.codigo).toBe("SIN_HUECOS");
    });

    it("valida la configuración de un día sin romper los turnos ya asignados", () => {
        const asignado = asignarTurno(crearEstadoTurnero(configuracion()), viaje(), generadores());
        expect(asignado.ok).toBe(true);
        if (!asignado.ok) return;

        const cerrar = guardarConfiguracionDia(asignado.valor.estado, "2026-11-28", { habilitado: false });
        expect(cerrar.ok).toBe(false);
        if (!cerrar.ok) expect(cerrar.codigo).toBe("DIA_CON_TURNOS");

        const fueraDeHorario = guardarConfiguracionDia(asignado.valor.estado, "2026-11-28", {
            apertura: "09:00"
        });
        expect(fueraDeHorario.ok).toBe(false);
        if (!fueraDeHorario.ok) expect(fueraDeHorario.codigo).toBe("CONFIGURACION_INVALIDA");

        const reducirCupo = guardarConfiguracionDia(asignado.valor.estado, "2026-11-28", { cupoMaximo: 1 });
        expect(reducirCupo.ok).toBe(true);
        if (reducirCupo.ok) expect(reducirCupo.valor.configuracion.dias["2026-11-28"].cupoMaximo).toBe(1);
    });

    it("reubica al llegar: primer hueco desde la llegada real y diferencia con lo estimado", () => {
        const ids = generadores();
        const asignado = asignarTurno(crearEstadoTurnero(configuracion()), viaje({ horaSalidaCPE: "07:15", etaMinutos: 105 }), ids);
        expect(asignado.ok).toBe(true);
        if (!asignado.ok) return;
        expect(asignado.valor.turno.slotInicio).toBe("09:00");

        const llegada = reubicarAlLlegar(
            asignado.valor.estado,
            asignado.valor.turno.qrToken,
            { fecha: "2026-11-28", hora: "08:00" },
            ids
        );
        expect(llegada.ok).toBe(true);
        if (!llegada.ok) return;

        expect(llegada.valor.turno.slotInicio).toBe("08:00");
        expect(llegada.valor.anterior.slotInicio).toBe("09:00");
        expect(llegada.valor.reubicado).toBe(true);
        expect(llegada.valor.aviso).toBeNull();
        expect(llegada.valor.comparacion.minutos).toBe(-60);
        expect(llegada.valor.turno.estado).toBe("ASIGNADO");
        expect(llegada.valor.turno.historial).toHaveLength(1);
    });

    it("si no hay hueco desde la llegada, entra con el turno que tenía y avisa", () => {
        const dias = { "2026-11-28": { ...DIA_BASE } };
        const ids = generadores();
        const asignado = asignarTurno(
            crearEstadoTurnero(configuracion({ dias }), []),
            viaje({ horaSalidaCPE: "07:15", etaMinutos: 105 }),
            ids
        );
        expect(asignado.ok).toBe(true);
        if (!asignado.ok) return;

        const llegada = reubicarAlLlegar(
            asignado.valor.estado,
            asignado.valor.turno.qrToken,
            { fecha: "2026-11-28", hora: "12:00" },
            ids
        );
        expect(llegada.ok).toBe(true);
        if (!llegada.ok) return;

        expect(llegada.valor.turno.slotInicio).toBe("09:00");
        expect(llegada.valor.reubicado).toBe(false);
        expect(llegada.valor.aviso).toContain("No hay cupos libres");
        expect(llegada.valor.comparacion.minutos).toBe(180);
    });
});
