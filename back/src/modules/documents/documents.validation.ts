import {
    nameKey,
    normalizeCuit,
    normalizeDni,
    normalizeDominio,
    type DocumentType,
    type OcrDocument,
    type OcrResult
} from "../../lib/ocr";
import type {
    DocumentValidationContext,
    DocumentValidationResult,
    ValidationCheck,
    CheckSeverity
} from "./documents.types";

const minConfidence = 0.8;
const cuitWeights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

const requiredDocuments: DocumentType[] = [
    "dni",
    "licencia",
    "cedula_verde",
    "seguro",
    "vtv",
    "cpe"
];

const criticalFields: Partial<Record<DocumentType, string[]>> = {
    dni: ["numero_dni", "apellido", "nombre", "fecha_vencimiento"],
    licencia: [
        "numero_licencia",
        "apellido",
        "nombre",
        "clase",
        "fecha_vencimiento"
    ],
    cedula_verde: ["dominio", "chasis", "titular", "documento_titular"],
    seguro: ["dominio", "polizas", "fecha_vencimiento", "chasis"],
    vtv: ["dominio", "fecha_vencimiento", "resultado"],
    cpe: [
        "numero_cpe",
        "ctg",
        "fecha_vencimiento",
        "dominio_chasis",
        "dominio_acoplado",
        "chofer",
        "cuit_chofer",
        "cuit_transportista",
        "planta_codigo",
        "numero_turno"
    ],
    cupo: [
        "codigo",
        "fecha",
        "planta_codigo",
        "dominio_chasis",
        "dominio_acoplado"
    ]
};

const requiredFields: Partial<Record<DocumentType, string[]>> = {
    dni: ["numero_dni", "apellido", "nombre"],
    licencia: ["numero_licencia", "clase", "fecha_vencimiento"],
    cedula_verde: ["dominio", "chasis", "titular"],
    seguro: ["dominio", "fecha_vencimiento"],
    vtv: ["dominio", "fecha_vencimiento", "resultado"],
    cpe: [
        "numero_cpe",
        "ctg",
        "fecha_vencimiento",
        "dominio_chasis",
        "chofer",
        "cuit_chofer",
        "planta_codigo"
    ],
    cupo: ["codigo", "fecha", "planta_codigo", "dominio_chasis"]
};

type DocOf<T extends DocumentType> = Extract<OcrDocument, { tipo: T }>;

const ofType = <T extends DocumentType>(
    docs: OcrDocument[],
    tipo: T
): DocOf<T>[] => docs.filter((doc): doc is DocOf<T> => doc.tipo === tipo);

const firstOf = <T extends DocumentType>(
    docs: OcrDocument[],
    tipo: T
): DocOf<T> | null => ofType(docs, tipo)[0] ?? null;

const pushCheck = (
    checks: ValidationCheck[],
    code: string,
    severity: CheckSeverity,
    message: string,
    extra: Partial<ValidationCheck> = {}
) => {
    checks.push({ code, severity, message, ...extra });
};

const hasValue = (value: string | null | undefined) =>
    value != null &&
    !["", "-", "--", "NO", "N/A", "NULL", "SIN DATO"].includes(
        value.trim().toUpperCase()
    );

const sameCode = (a: string | null, b: string | null) => {
    if (!a || !b) return null;
    return (
        a.toUpperCase().replace(/[^A-Z0-9]/g, "") ===
        b.toUpperCase().replace(/[^A-Z0-9]/g, "")
    );
};

const toNumber = (value: string | null) => {
    if (!value) return null;
    const digits = value.replace(/[^\d]/g, "");
    return digits ? Number(digits) : null;
};

export const isValidCuit = (value: string | null) => {
    const digits = normalizeCuit(value);
    if (!digits || digits.length !== 11) return false;

    const sum = cuitWeights.reduce(
        (total, weight, index) => total + Number(digits[index]) * weight,
        0
    );
    const mod = 11 - (sum % 11);
    const check = mod === 11 ? 0 : mod === 10 ? 9 : mod;
    return check === Number(digits[10]);
};

const isValidDni = (value: string | null) => {
    const digits = normalizeDni(value);
    return Boolean(digits && /^\d{7,8}$/.test(digits));
};

const isValidDomain = (value: string | null) => {
    const domain = normalizeDominio(value);
    if (!domain) return false;
    return /^[A-Z]{2}\d{3}[A-Z]{2}$/.test(domain) || /^[A-Z]{3}\d{3}$/.test(domain);
};

const isValidCpeNumber = (value: string | null) =>
    Boolean(value && /^\d{5}-\d{8}$/.test(value.trim()));

const isValidCtg = (value: string | null) =>
    Boolean(value && /^\d{11}$/.test(value.replace(/\D/g, "")));

const isValidTurnCode = (value: string | null) =>
    Boolean(value && /^[A-Z0-9]{4,24}$/.test(value.toUpperCase()));

const isInvalidCpeState = (value: string | null) => {
    if (!value) return false;
    const state = value.toUpperCase();
    return ["CONTING", "ANUL", "RECHAZ", "DESACTIV", "VENCID", "INACTIV"].some(
        (word) => state.indexOf(word) !== -1
    );
};

const expiryOf = (doc: OcrDocument): { date: string | null; field: string | null } => {
    if (doc.tipo === "cedula_verde") {
        return {
            date: doc.datos.sin_vencimiento ? null : doc.datos.vencimiento,
            field: "vencimiento"
        };
    }
    if (doc.tipo === "cupo") return { date: null, field: null };
    return {
        date: doc.datos.fecha_vencimiento,
        field: "fecha_vencimiento"
    };
};

function checkPresence(result: OcrResult, checks: ValidationCheck[]) {
    for (const tipo of requiredDocuments) {
        if (result.documentos.some((doc) => doc.tipo === tipo)) continue;
        pushCheck(
            checks,
            "DOC_FALTANTE",
            "error",
            `Falta el documento obligatorio "${tipo}".`,
            {
                documento: tipo,
                field: null,
                responsable: "camionero"
            }
        );
    }
}

function checkQuality(docs: OcrDocument[], checks: ValidationCheck[]) {
    for (const doc of docs) {
        if (doc.confianza < minConfidence) {
            pushCheck(
                checks,
                "OCR_BAJA_CONFIANZA",
                "warning",
                `La confianza de ${doc.tipo} es baja (${Math.round(doc.confianza * 100)}%).`,
                {
                    documento: doc.tipo,
                    obtenido: doc.confianza,
                    responsable: "camionero"
                }
            );
        }

        const critical = criticalFields[doc.tipo] ?? [];
        for (const field of doc.campos_ilegibles) {
            if (!critical.includes(field)) continue;
            pushCheck(
                checks,
                "CAMPO_ILEGIBLE",
                "warning",
                `No se pudo leer "${field}" en ${doc.tipo}.`,
                {
                    documento: doc.tipo,
                    field,
                    responsable: "camionero"
                }
            );
        }

        const required = requiredFields[doc.tipo] ?? [];
        for (const field of required) {
            const datos = doc.datos as Record<string, unknown>;
            const value = datos[field];
            if (value != null && value !== "") continue;
            if (doc.campos_ilegibles.includes(field)) continue;
            pushCheck(
                checks,
                "CAMPO_FALTANTE",
                "warning",
                `Falta "${field}" en ${doc.tipo}.`,
                {
                    documento: doc.tipo,
                    field,
                    responsable: "camionero"
                }
            );
        }
    }
}

function checkExpiries(
    docs: OcrDocument[],
    referenceDate: string,
    checks: ValidationCheck[]
) {
    for (const doc of docs) {
        const expiry = expiryOf(doc);
        if (!expiry.date || !expiry.field) continue;
        if (expiry.date >= referenceDate) continue;

        const responsable =
            doc.tipo === "dni" || doc.tipo === "licencia"
                ? "camionero"
                : "transportista";
        pushCheck(
            checks,
            "DOC_VENCIDO",
            "error",
            `${doc.tipo} está vencido (${expiry.date}).`,
            {
                documento: doc.tipo,
                field: expiry.field,
                esperado: referenceDate,
                obtenido: expiry.date,
                responsable
            }
        );
    }
}

function checkIdentity(
    docs: OcrDocument[],
    context: DocumentValidationContext,
    checks: ValidationCheck[]
) {
    const dni = firstOf(docs, "dni");
    const licencia = firstOf(docs, "licencia");

    if (dni && licencia) {
        const dniName = nameKey(
            `${dni.datos.apellido ?? ""} ${dni.datos.nombre ?? ""}`
        );
        const licenciaName = nameKey(
            `${licencia.datos.apellido ?? ""} ${licencia.datos.nombre ?? ""}`
        );
        if (dniName && licenciaName && dniName !== licenciaName) {
            pushCheck(
                checks,
                "IDENTIDAD_NO_COINCIDE",
                "error",
                "El nombre del DNI no coincide con la licencia.",
                {
                    documento: "dni",
                    field: "nombre",
                    esperado: licenciaName,
                    obtenido: dniName,
                    responsable: "camionero"
                }
            );
        }

        if (
            dni.datos.fecha_nacimiento &&
            licencia.datos.fecha_nacimiento &&
            dni.datos.fecha_nacimiento !== licencia.datos.fecha_nacimiento
        ) {
            pushCheck(
                checks,
                "IDENTIDAD_NO_COINCIDE",
                "warning",
                "La fecha de nacimiento del DNI no coincide con la licencia.",
                {
                    documento: "dni",
                    field: "fecha_nacimiento",
                    esperado: licencia.datos.fecha_nacimiento,
                    obtenido: dni.datos.fecha_nacimiento,
                    responsable: "camionero"
                }
            );
        }
    }

    const expectedDni = normalizeDni(context.driver?.dni ?? null);
    if (expectedDni && dni?.datos.numero_dni) {
        if (normalizeDni(dni.datos.numero_dni) !== expectedDni) {
            pushCheck(
                checks,
                "IDENTIDAD_NO_COINCIDE",
                "error",
                "El DNI del documento no coincide con el camionero del viaje.",
                {
                    documento: "dni",
                    field: "numero_dni",
                    esperado: expectedDni,
                    obtenido: dni.datos.numero_dni,
                    responsable: "camionero"
                }
            );
        }
    }

    const expectedLicence = normalizeDni(
        context.driver?.licenciaNumero ?? null
    );
    if (expectedLicence && licencia?.datos.numero_licencia) {
        if (normalizeDni(licencia.datos.numero_licencia) !== expectedLicence) {
            pushCheck(
                checks,
                "IDENTIDAD_NO_COINCIDE",
                "error",
                "El número de licencia no coincide con el declarado en el viaje.",
                {
                    documento: "licencia",
                    field: "numero_licencia",
                    esperado: expectedLicence,
                    obtenido: licencia.datos.numero_licencia,
                    responsable: "camionero"
                }
            );
        }
    }

    const cpe = firstOf(docs, "cpe");
    if (!cpe) return;

    const expectedName = nameKey(
        `${context.driver?.apellido ?? ""} ${context.driver?.nombre ?? ""}`
    );
    const cpeName = nameKey(cpe.datos.chofer);
    if (expectedName && cpeName && expectedName !== cpeName) {
        pushCheck(
            checks,
            "CPE_CHOFER_NO_COINCIDE",
            "error",
            "El chofer de la CPE no coincide con el camionero del viaje.",
            {
                documento: "cpe",
                field: "chofer",
                esperado: expectedName,
                obtenido: cpeName,
                responsable: "transportista"
            }
        );
    }

    const expectedCuit = normalizeCuit(context.driver?.cuit ?? null);
    if (expectedCuit && cpe.datos.cuit_chofer) {
        if (normalizeCuit(cpe.datos.cuit_chofer) !== expectedCuit) {
            pushCheck(
                checks,
                "CPE_CHOFER_NO_COINCIDE",
                "error",
                "El CUIT del chofer de la CPE no coincide con el del camionero.",
                {
                    documento: "cpe",
                    field: "cuit_chofer",
                    esperado: expectedCuit,
                    obtenido: cpe.datos.cuit_chofer,
                    responsable: "transportista"
                }
            );
        }
    }

    const carrierCuit = normalizeCuit(context.carrier?.cuit ?? null);
    if (carrierCuit && cpe.datos.cuit_transportista) {
        if (normalizeCuit(cpe.datos.cuit_transportista) !== carrierCuit) {
            pushCheck(
                checks,
                "CPE_TRANSPORTISTA_NO_COINCIDE",
                "error",
                "El CUIT del transportista de la CPE no coincide con el de la empresa.",
                {
                    documento: "cpe",
                    field: "cuit_transportista",
                    esperado: carrierCuit,
                    obtenido: cpe.datos.cuit_transportista,
                    responsable: "transportista"
                }
            );
        }
    }

    if (carrierCuit) {
        for (const cedula of ofType(docs, "cedula_verde")) {
            const titular = normalizeCuit(cedula.datos.documento_titular);
            if (!titular || titular === carrierCuit) continue;
            pushCheck(
                checks,
                "TITULAR_NO_COINCIDE",
                "warning",
                "El titular de la cédula no coincide con el CUIT del transportista.",
                {
                    documento: "cedula_verde",
                    field: "documento_titular",
                    esperado: carrierCuit,
                    obtenido: cedula.datos.documento_titular,
                    responsable: "transportista"
                }
            );
        }
    }
}

function checkVehicle(
    docs: OcrDocument[],
    context: DocumentValidationContext,
    checks: ValidationCheck[]
) {
    const cedulas = ofType(docs, "cedula_verde");
    const cedulaDomains = new Set(
        cedulas
            .map((cedula) => cedula.datos.dominio)
            .filter((domain): domain is string => domain !== null)
    );
    const cpe = firstOf(docs, "cpe");
    const cupo = firstOf(docs, "cupo");

    const expectedDomains = new Set<string>();
    for (const domain of [
        context.vehicle?.dominio,
        context.vehicle?.dominioAcoplado,
        cpe?.datos.dominio_chasis,
        cpe?.datos.dominio_acoplado
    ]) {
        const normalized = normalizeDominio(domain ?? null);
        if (normalized) expectedDomains.add(normalized);
    }

    if (
        context.vehicle?.dominio &&
        cedulaDomains.size > 0 &&
        !cedulaDomains.has(context.vehicle.dominio)
    ) {
        pushCheck(
            checks,
            "PATENTE_NO_COINCIDE",
            "error",
            "La cédula no coincide con el dominio del viaje.",
            {
                documento: "cedula_verde",
                field: "dominio",
                esperado: context.vehicle.dominio,
                obtenido: [...cedulaDomains].join(", "),
                responsable: "transportista"
            }
        );
    }

    const requiresTrailer = context.vehicle?.requiereCedulaAcoplado === true;
    if (
        requiresTrailer &&
        context.vehicle?.dominioAcoplado &&
        !cedulaDomains.has(context.vehicle.dominioAcoplado)
    ) {
        pushCheck(
            checks,
            "DOC_FALTANTE",
            "error",
            "Falta la cédula del acoplado.",
            {
                documento: "cedula_verde",
                field: "dominio",
                esperado: context.vehicle.dominioAcoplado,
                responsable: "transportista"
            }
        );
    }

    const domainChecks: Array<{
        documento: string;
        field: string;
        value: string | null;
    }> = [
        {
            documento: "cedula_verde",
            field: "dominio",
            value: cedulas[0]?.datos.dominio ?? null
        },
        {
            documento: "seguro",
            field: "dominio",
            value: firstOf(docs, "seguro")?.datos.dominio ?? null
        },
        {
            documento: "vtv",
            field: "dominio",
            value: firstOf(docs, "vtv")?.datos.dominio ?? null
        },
        {
            documento: "cpe",
            field: "dominio_chasis",
            value: cpe?.datos.dominio_chasis ?? null
        },
        {
            documento: "cpe",
            field: "dominio_acoplado",
            value: cpe?.datos.dominio_acoplado ?? null
        },
        {
            documento: "cupo",
            field: "dominio_chasis",
            value: cupo?.datos.dominio_chasis ?? null
        },
        {
            documento: "cupo",
            field: "dominio_acoplado",
            value: cupo?.datos.dominio_acoplado ?? null
        }
    ];

    for (const item of domainChecks) {
        if (!item.value) continue;
        if (!isValidDomain(item.value)) {
            pushCheck(
                checks,
                "FORMATO_INVALIDO",
                "warning",
                `El dominio "${item.value}" no tiene un formato válido.`,
                {
                    documento: item.documento,
                    field: item.field,
                    obtenido: item.value,
                    responsable: "transportista"
                }
            );
        }
        if (expectedDomains.size > 0 && !expectedDomains.has(item.value)) {
            pushCheck(
                checks,
                "PATENTE_NO_COINCIDE",
                "error",
                `El dominio de ${item.documento} no coincide con el viaje.`,
                {
                    documento: item.documento,
                    field: item.field,
                    esperado: [...expectedDomains].join(", "),
                    obtenido: item.value,
                    responsable: "transportista"
                }
            );
        }
    }

    const expectedChassis = context.vehicle?.chasis ?? null;
    const cedulaChassis = cedulas
        .map((cedula) => cedula.datos.chasis)
        .filter((chassis): chassis is string => chassis !== null);

    if (
        expectedChassis &&
        cedulaChassis.length > 0 &&
        !cedulaChassis.includes(expectedChassis)
    ) {
        pushCheck(
            checks,
            "CHASIS_NO_COINCIDE",
            "error",
            "El chasis de la cédula no coincide con el del viaje.",
            {
                documento: "cedula_verde",
                field: "chasis",
                esperado: expectedChassis,
                obtenido: cedulaChassis.join(", "),
                responsable: "transportista"
            }
        );
    }

    for (const item of [
        { documento: "seguro", value: firstOf(docs, "seguro")?.datos.chasis },
        { documento: "vtv", value: firstOf(docs, "vtv")?.datos.chasis }
    ]) {
        if (!item.value || cedulaChassis.length === 0) continue;
        if (cedulaChassis.includes(item.value)) continue;
        pushCheck(
            checks,
            "CHASIS_NO_COINCIDE",
            "warning",
            `El chasis de ${item.documento} no coincide con la cédula.`,
            {
                documento: item.documento,
                field: "chasis",
                esperado: cedulaChassis.join(", "),
                obtenido: item.value,
                responsable: "transportista"
            }
        );
    }
}

function checkLicenceClass(
    docs: OcrDocument[],
    context: DocumentValidationContext,
    checks: ValidationCheck[]
) {
    const licencia = firstOf(docs, "licencia");
    const type = context.vehicle?.tipo;
    if (!licencia?.datos.clase || !type) return;

    const classes = licencia.datos.clase
        .toUpperCase()
        .split(/[,\s/]+/)
        .filter(Boolean);

    if (type === "articulado" && !classes.includes("E1")) {
        pushCheck(
            checks,
            "LICENCIA_CLASE_INCOMPATIBLE",
            "error",
            "Un camión articulado requiere licencia clase E1.",
            {
                documento: "licencia",
                field: "clase",
                esperado: "E1",
                obtenido: licencia.datos.clase,
                responsable: "camionero"
            }
        );
    }

    if (
        type === "rigido" &&
        !classes.some(
            (clase) => ["C1", "C2", "C3", "E1"].indexOf(clase) !== -1
        )
    ) {
        pushCheck(
            checks,
            "LICENCIA_CLASE_INCOMPATIBLE",
            "error",
            "La licencia no habilita un camión rígido de carga.",
            {
                documento: "licencia",
                field: "clase",
                esperado: "C1, C2 o C3",
                obtenido: licencia.datos.clase,
                responsable: "camionero"
            }
        );
    }
}

function checkCpe(
    docs: OcrDocument[],
    context: DocumentValidationContext,
    cpeDuplicada: boolean,
    checks: ValidationCheck[]
) {
    const cpe = firstOf(docs, "cpe");
    if (!cpe) return;

    const datos = cpe.datos;
    if (isInvalidCpeState(datos.estado)) {
        pushCheck(
            checks,
            "CPE_ESTADO_INVALIDO",
            "error",
            `La CPE no está en un estado que habilite el traslado (${datos.estado}).`,
            {
                documento: "cpe",
                field: "estado",
                obtenido: datos.estado,
                responsable: "productor"
            }
        );
    }

    if (hasValue(datos.contingencia)) {
        pushCheck(
            checks,
            "CPE_ESTADO_INVALIDO",
            "error",
            "La CPE tiene una contingencia declarada.",
            {
                documento: "cpe",
                field: "contingencia",
                obtenido: datos.contingencia,
                responsable: "productor"
            }
        );
    }

    if (hasValue(datos.desactivacion)) {
        pushCheck(
            checks,
            "CPE_ESTADO_INVALIDO",
            "error",
            "La CPE está desactivada.",
            {
                documento: "cpe",
                field: "desactivacion",
                obtenido: datos.desactivacion,
                responsable: "productor"
            }
        );
    }

    if (cpeDuplicada) {
        pushCheck(
            checks,
            "CPE_DUPLICADA",
            "error",
            "La CPE ya fue usada en otra carga.",
            {
                documento: "cpe",
                field: "numero_cpe",
                obtenido: datos.numero_cpe,
                responsable: "transportista"
            }
        );
    }

    if (!isValidCpeNumber(datos.numero_cpe)) {
        pushCheck(
            checks,
            "FORMATO_INVALIDO",
            "warning",
            "El número de CPE no tiene el formato esperado.",
            {
                documento: "cpe",
                field: "numero_cpe",
                obtenido: datos.numero_cpe,
                responsable: "productor"
            }
        );
    }

    if (!isValidCtg(datos.ctg)) {
        pushCheck(
            checks,
            "FORMATO_INVALIDO",
            "warning",
            "El CTG no tiene 11 dígitos.",
            {
                documento: "cpe",
                field: "ctg",
                obtenido: datos.ctg,
                responsable: "productor"
            }
        );
    }

    if (!isValidTurnCode(datos.numero_turno)) {
        pushCheck(
            checks,
            "FORMATO_INVALIDO",
            "warning",
            "El N° de turno de la CPE no tiene un formato válido.",
            {
                documento: "cpe",
                field: "numero_turno",
                obtenido: datos.numero_turno,
                responsable: "transportista"
            }
        );
    }

    const expectedPlant = context.trip?.plantaCodigo ?? null;
    if (expectedPlant && datos.planta_codigo && datos.planta_codigo !== expectedPlant) {
        pushCheck(
            checks,
            "CPE_PLANTA_NO_COINCIDE",
            "error",
            "La planta de la CPE no coincide con la del viaje.",
            {
                documento: "cpe",
                field: "planta_codigo",
                esperado: expectedPlant,
                obtenido: datos.planta_codigo,
                responsable: "productor"
            }
        );
    }

    const expectedTurn = context.trip?.numeroTurno ?? null;
    if (expectedTurn && datos.numero_turno) {
        if (sameCode(expectedTurn, datos.numero_turno) === false) {
            pushCheck(
                checks,
                "CPE_TURNO_NO_COINCIDE",
                "error",
                "El N° de turno de la CPE no coincide con el del viaje.",
                {
                    documento: "cpe",
                    field: "numero_turno",
                    esperado: expectedTurn,
                    obtenido: datos.numero_turno,
                    responsable: "transportista"
                }
            );
        }
    }

    const expectedCampaign = context.trip?.campania ?? null;
    if (expectedCampaign && datos.campania) {
        if (sameCode(expectedCampaign, datos.campania) === false) {
            pushCheck(
                checks,
                "CPE_CAMPANIA_NO_COINCIDE",
                "error",
                "La campaña de la CPE no coincide con la del viaje.",
                {
                    documento: "cpe",
                    field: "campania",
                    esperado: expectedCampaign,
                    obtenido: datos.campania,
                    responsable: "productor"
                }
            );
        }
    }

    const expectedSpecies = context.trip?.especie ?? null;
    if (expectedSpecies && datos.grano_especie) {
        if (
            sameCode(expectedSpecies, datos.grano_especie) === false
        ) {
            pushCheck(
                checks,
                "CPE_ESPECIE_NO_COINCIDE",
                "warning",
                "La especie de la CPE no coincide con la del viaje.",
                {
                    documento: "cpe",
                    field: "grano_especie",
                    esperado: expectedSpecies,
                    obtenido: datos.grano_especie,
                    responsable: "productor"
                }
            );
        }
    }

    const bruto = toNumber(datos.peso_bruto_kg);
    const tara = toNumber(datos.peso_tara_kg);
    const neto = toNumber(datos.peso_neto_kg);
    if (bruto !== null && tara !== null && neto !== null) {
        const tolerance = Math.max(1000, neto * 0.01);
        if (Math.abs(bruto - tara - neto) > tolerance) {
            pushCheck(
                checks,
                "CPE_PESO_INCOHERENTE",
                "warning",
                "Los pesos de la CPE no cierran (bruto - tara ≠ neto).",
                {
                    documento: "cpe",
                    field: "peso_neto_kg",
                    esperado: bruto - tara,
                    obtenido: neto,
                    responsable: "productor"
                }
            );
        }
    }

    const expectedGross = context.trip?.pesoBrutoKg ?? null;
    if (expectedGross !== null && bruto !== null) {
        const tolerance = Math.max(1000, expectedGross * 0.01);
        if (Math.abs(bruto - expectedGross) > tolerance) {
            pushCheck(
                checks,
                "CPE_PESO_INCOHERENTE",
                "warning",
                "El peso bruto de la CPE no coincide con el del viaje.",
                {
                    documento: "cpe",
                    field: "peso_bruto_kg",
                    esperado: expectedGross,
                    obtenido: bruto,
                    responsable: "transportista"
                }
            );
        }
    }
}

function checkCupo(
    docs: OcrDocument[],
    context: DocumentValidationContext,
    checks: ValidationCheck[]
) {
    const cupo = firstOf(docs, "cupo");
    const cpe = firstOf(docs, "cpe");
    const expectedTurn = context.trip?.numeroTurno ?? null;
    const cpeTurn = cpe?.datos.numero_turno ?? null;

    if (!cupo && !cpeTurn && expectedTurn) {
        pushCheck(
            checks,
            "DOC_FALTANTE",
            "error",
            "El viaje tiene turno, pero ni la CPE ni el cupo lo informan.",
            {
                documento: "cupo",
                field: "codigo",
                esperado: expectedTurn,
                responsable: "transportista"
            }
        );
        return;
    }

    if (!cupo) return;

    if (expectedTurn && sameCode(expectedTurn, cupo.datos.codigo) === false) {
        pushCheck(
            checks,
            "CPE_TURNO_NO_COINCIDE",
            "error",
            "El código del cupo no coincide con el turno del viaje.",
            {
                documento: "cupo",
                field: "codigo",
                esperado: expectedTurn,
                obtenido: cupo.datos.codigo,
                responsable: "transportista"
            }
        );
    }

    if (cpeTurn && sameCode(cpeTurn, cupo.datos.codigo) === false) {
        pushCheck(
            checks,
            "CPE_TURNO_NO_COINCIDE",
            "error",
            "El código del cupo no coincide con el N° de turno de la CPE.",
            {
                documento: "cupo",
                field: "codigo",
                esperado: cpeTurn,
                obtenido: cupo.datos.codigo,
                responsable: "transportista"
            }
        );
    }

    const expectedPlant = context.trip?.plantaCodigo ?? null;
    if (
        expectedPlant &&
        cupo.datos.planta_codigo &&
        cupo.datos.planta_codigo !== expectedPlant
    ) {
        pushCheck(
            checks,
            "CPE_PLANTA_NO_COINCIDE",
            "error",
            "La planta del cupo no coincide con la del viaje.",
            {
                documento: "cupo",
                field: "planta_codigo",
                esperado: expectedPlant,
                obtenido: cupo.datos.planta_codigo,
                responsable: "transportista"
            }
        );
    }

    if (!isValidTurnCode(cupo.datos.codigo)) {
        pushCheck(
            checks,
            "FORMATO_INVALIDO",
            "warning",
            "El código de cupo no tiene un formato válido.",
            {
                documento: "cupo",
                field: "codigo",
                obtenido: cupo.datos.codigo,
                responsable: "transportista"
            }
        );
    }

    if (
        context.fechaViaje &&
        cupo.datos.fecha &&
        cupo.datos.fecha !== context.fechaViaje
    ) {
        pushCheck(
            checks,
            "CUPO_FECHA_NO_COINCIDE",
            "warning",
            "El cupo no es para la fecha del viaje.",
            {
                documento: "cupo",
                field: "fecha",
                esperado: context.fechaViaje,
                obtenido: cupo.datos.fecha,
                responsable: "transportista"
            }
        );
    }
}

function checkCuitField(
    checks: ValidationCheck[],
    documento: string,
    field: string,
    value: string | null
) {
    if (!value) return;

    const digits = normalizeCuit(value);
    if (!digits || digits.length !== 11) {
        pushCheck(
            checks,
            "FORMATO_INVALIDO",
            "warning",
            `El CUIT de ${field} no tiene 11 dígitos.`,
            {
                documento,
                field,
                obtenido: value,
                responsable: "transportista"
            }
        );
        return;
    }

    // El dígito verificador se informa, pero no bloquea: en el MVP la
    // validación fiscal no reemplaza a AFIP.
    if (isValidCuit(value)) return;
    pushCheck(
        checks,
        "CUIT_DIGITO_VERIFICADOR",
        "info",
        `El CUIT de ${field} tiene un dígito verificador que no cierra.`,
        {
            documento,
            field,
            obtenido: value,
            responsable: "transportista"
        }
    );
}

function checkFormats(docs: OcrDocument[], checks: ValidationCheck[]) {
    const dni = firstOf(docs, "dni");
    if (dni?.datos.numero_dni && !isValidDni(dni.datos.numero_dni)) {
        pushCheck(
            checks,
            "FORMATO_INVALIDO",
            "warning",
            "El DNI no tiene 7 u 8 dígitos.",
            {
                documento: "dni",
                field: "numero_dni",
                obtenido: dni.datos.numero_dni,
                responsable: "camionero"
            }
        );
    }

    const cpe = firstOf(docs, "cpe");
    checkCuitField(checks, "cpe", "cuit_chofer", cpe?.datos.cuit_chofer ?? null);
    checkCuitField(
        checks,
        "cpe",
        "cuit_transportista",
        cpe?.datos.cuit_transportista ?? null
    );

    const cupo = firstOf(docs, "cupo");
    checkCuitField(
        checks,
        "cupo",
        "cuit_transportista",
        cupo?.datos.cuit_transportista ?? null
    );
}

const dedupe = (checks: ValidationCheck[]) => {
    const seen = new Set<string>();
    return checks.filter((check) => {
        const key = [
            check.code,
            check.documento ?? "",
            check.field ?? "",
            String(check.obtenido ?? "")
        ].join("|");
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
};

export function pendingValidation(
    referenceDate: string
): DocumentValidationResult {
    return {
        semaforo: "en_revision",
        apto: false,
        puedeEmitirQr: false,
        checks: [
            {
                code: "OCR_PENDIENTE",
                severity: "warning",
                message:
                    "La carga todavía se está procesando; volvé a validar cuando termine.",
                responsable: "sistema"
            }
        ],
        validadoAt: new Date().toISOString(),
        fechaReferencia: referenceDate
    };
}

export function validateDocuments({
    result,
    context,
    referenceDate,
    cpeDuplicada = false
}: {
    result: OcrResult;
    context: DocumentValidationContext;
    referenceDate: string;
    cpeDuplicada?: boolean;
}): DocumentValidationResult {
    const checks: ValidationCheck[] = [];
    const docs = result.documentos;

    checkPresence(result, checks);
    checkQuality(docs, checks);
    checkExpiries(docs, referenceDate, checks);
    checkIdentity(docs, context, checks);
    checkVehicle(docs, context, checks);
    checkLicenceClass(docs, context, checks);
    checkCpe(docs, context, cpeDuplicada, checks);
    checkCupo(docs, context, checks);
    checkFormats(docs, checks);

    const uniqueChecks = dedupe(checks);
    const hasError = uniqueChecks.some((check) => check.severity === "error");
    const hasWarning = uniqueChecks.some(
        (check) => check.severity === "warning"
    );
    const semaforo = hasError ? "rojo" : hasWarning ? "amarillo" : "verde";

    return {
        semaforo,
        apto: semaforo === "verde" || semaforo === "amarillo",
        puedeEmitirQr: semaforo === "verde",
        checks: uniqueChecks,
        validadoAt: new Date().toISOString(),
        fechaReferencia: referenceDate
    };
}
