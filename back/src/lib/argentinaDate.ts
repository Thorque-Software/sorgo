// Los vencimientos se comparan contra la fecha de Argentina, no la del
// servidor (que en producción corre en UTC).
export const argentinaTimeZone = "America/Argentina/Buenos_Aires";

/** Fecha de hoy en Argentina, `YYYY-MM-DD`. */
export function todayInArgentina(now = new Date()): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: argentinaTimeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(now);
}
