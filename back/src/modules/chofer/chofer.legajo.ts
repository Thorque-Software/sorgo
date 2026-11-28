// Cruce entre la ficha del camionero y lo que leyó el OCR de su legajo.
// Funciones puras: se pueden razonar y probar sin base ni OCR.

export type CampoDeFicha = "nombre" | "apellido" | "dni" | "cuit";
export type Ficha = Record<CampoDeFicha, string>;
export type DocumentoLeido = { tipo: string; datos: Record<string, unknown> };

// De qué documento y campo del OCR sale cada dato de la ficha (nombres del
// schema de Wade, ver documents.validation.ts).
const FUENTES: Record<CampoDeFicha, { tipo: string; clave: string; etiqueta: string }> = {
    nombre: { tipo: "dni", clave: "nombre", etiqueta: "Nombre" },
    apellido: { tipo: "dni", clave: "apellido", etiqueta: "Apellido" },
    dni: { tipo: "dni", clave: "numero_dni", etiqueta: "DNI" },
    cuit: { tipo: "cpe", clave: "cuit_chofer", etiqueta: "CUIT" }
};

export const CAMPOS_DE_FICHA = Object.keys(FUENTES) as CampoDeFicha[];

// Mayúsculas, sin tildes ni puntos: "Pérez" y "PEREZ" son el mismo apellido,
// "30.123.456" y "30123456" el mismo DNI.
const normalizar = (valor: string) =>
    valor
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");

const textoDe = (valor: unknown) => (typeof valor === "string" || typeof valor === "number" ? String(valor).trim() : null);

export function valorLeido(documentos: DocumentoLeido[], campo: CampoDeFicha): string | null {
    const { tipo, clave } = FUENTES[campo];
    const documento = documentos.find((d) => d.tipo === tipo && textoDe(d.datos[clave]));
    return documento ? textoDe(documento.datos[clave]) : null;
}

export function cruzarConFicha(ficha: Ficha, documentos: DocumentoLeido[]) {
    return CAMPOS_DE_FICHA.map((campo) => {
        const leido = valorLeido(documentos, campo);
        return {
            campo,
            etiqueta: FUENTES[campo].etiqueta,
            ficha: ficha[campo],
            leido,
            // null: el legajo no trae ese dato, no se puede decir si coincide.
            coincide: leido === null ? null : normalizar(leido) === normalizar(ficha[campo])
        };
    });
}

export function licenciaLeida(documentos: DocumentoLeido[], hoy: string) {
    const licencia = documentos.find((d) => d.tipo === "licencia");
    if (!licencia) return null;
    const vencimiento = textoDe(licencia.datos.fecha_vencimiento);
    return {
        numero: textoDe(licencia.datos.numero_licencia),
        clase: textoDe(licencia.datos.clase),
        vencimiento,
        vencida: vencimiento !== null && vencimiento < hoy
    };
}
