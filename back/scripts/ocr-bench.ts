import * as dotenv from "dotenv";
import { readFile, writeFile } from "node:fs/promises";
import { basename, extname, join, resolve } from "node:path";
import { todayInArgentina } from "../src/lib/argentinaDate";
import {
    buildOcrResult,
    createOcrReaderFromEnv,
    criticalFields,
    normalizeDominio,
    resolveOcrConfig,
    toFileInput,
    type DocumentType,
    type FileInput,
    type OcrDocument,
    type OcrResult
} from "../src/lib/ocr";
import { normalizeDigits } from "../src/lib/ocr/normalize";

// Mismo orden de carga que scripts/ocr.ts: back/.env y después el de la raíz.
dotenv.config({ path: resolve(process.cwd(), ".env"), quiet: true });
dotenv.config({
    path: resolve(import.meta.dir, "../../.env"),
    quiet: true
});

const repoRoot = resolve(import.meta.dir, "../..");
const samplesDir = join(repoRoot, "docs/ejemplos-documentos/muestras-ficticias");
const corpusDir = join(repoRoot, "docs/ejemplos-documentos/pruebas-ocr");
const truthPath = join(corpusDir, "ground-truth.json");

type TruthValue = string | number | boolean | string[];

type DocumentTruth = {
    fields: Record<string, TruthValue>;
    mustBeNull: string[];
};

type GroundTruth = {
    documents: Record<DocumentType, DocumentTruth>;
};

type BenchCase = {
    id: string;
    name: string;
    files: string[];
    expected: Array<{ types: DocumentType[]; page: number }>;
    expectError?: string;
};

type Issue = {
    document: string;
    field: string;
    expected: string;
    obtained: string;
    critical: boolean;
    gated?: boolean;
    kind: "missing" | "wrong" | "hallucination" | "signal" | "extra" | "page";
};

type CaseReport = {
    id: string;
    name: string;
    documentsExpected: number;
    documentsFound: number;
    fieldsOk: number;
    fieldsTotal: number;
    criticalOk: number;
    criticalTotal: number;
    issues: Issue[];
    durationMs: number;
    tokens: number;
    confidence: Record<string, number>;
    error?: string;
    result?: OcrResult;
};

const sampleOrder = [
    "dni",
    "licencia",
    "cedula",
    "seguro",
    "vtv",
    "cpe",
    "cupo"
] as const;

const documentBySample: Record<
    (typeof sampleOrder)[number],
    DocumentType
> = {
    dni: "dni",
    licencia: "licencia",
    cedula: "cedula_verde",
    seguro: "seguro",
    vtv: "vtv",
    cpe: "cpe",
    cupo: "cupo"
};

const sampleFiles = (extension: string) =>
    sampleOrder.map((name) => join(samplesDir, `${name}.${extension}`));

const corpusFiles = (directory: string, names: string[]) =>
    names.map((name) => join(corpusDir, directory, name));

const expectedForSamples = (): BenchCase["expected"] =>
    sampleOrder.map((name, index) => ({
        types: [documentBySample[name]],
        page: index + 1
    }));

const cases: BenchCase[] = [
    {
        id: "C01",
        name: "Legajo limpio",
        files: sampleFiles("png"),
        expected: expectedForSamples()
    },
    {
        id: "C02",
        name: "Foto de celular",
        files: corpusFiles(
            "foto-celular",
            sampleOrder.map((name) => `${name}.jpg`)
        ),
        expected: expectedForSamples()
    },
    {
        id: "C03",
        name: "Rotada 90°",
        files: corpusFiles("rotada-90", ["dni.jpg", "cpe.jpg"]),
        expected: [
            { types: ["dni"], page: 1 },
            { types: ["cpe"], page: 2 }
        ]
    },
    {
        id: "C04",
        name: "Baja resolución",
        files: corpusFiles("baja-resolucion", ["dni.jpg", "cpe.jpg"]),
        expected: [
            { types: ["dni"], page: 1 },
            { types: ["cpe"], page: 2 }
        ]
    },
    {
        id: "C05",
        name: "Borrosa",
        files: corpusFiles("borrosa", [
            "licencia.jpg",
            "seguro.jpg",
            "vtv.jpg"
        ]),
        expected: [
            { types: ["licencia"], page: 1 },
            { types: ["seguro"], page: 2 },
            { types: ["vtv"], page: 3 }
        ]
    },
    {
        id: "C06",
        name: "Tapada",
        files: corpusFiles("tapada", ["dni.jpg", "cpe.jpg"]),
        expected: [
            { types: ["dni"], page: 1 },
            { types: ["cpe"], page: 2 }
        ]
    },
    {
        id: "C07",
        name: "Dos documentos en una página",
        files: corpusFiles("mixto", ["dni-licencia.jpg"]),
        expected: [{ types: ["dni", "licencia"], page: 1 }]
    },
    {
        id: "C08",
        name: "No es un documento",
        files: corpusFiles("no-documento", ["foto-no-documento.jpg"]),
        expected: []
    },
    {
        id: "C09",
        name: "PDF no soportado",
        files: corpusFiles("pdf", ["legajo-7-paginas.pdf"]),
        expected: [],
        expectError: "PDF todavía no soportado"
    }
];

const normalizedText = (value: string) =>
    value.normalize("NFC").toUpperCase().replace(/\s+/g, " ").trim();

const looseText = (value: string) =>
    normalizedText(value)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Z0-9 ]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

const asText = (value: unknown): string =>
    value == null ? "" : Array.isArray(value) ? value.join(" | ") : String(value);

const compareValue = (
    field: string,
    expected: TruthValue,
    obtained: unknown
): boolean => {
    if (typeof expected === "boolean") return obtained === expected;

    if (Array.isArray(expected)) {
        if (!Array.isArray(obtained)) return false;
        const key = (value: unknown) =>
            String(value).toUpperCase().replace(/[^A-Z0-9]/g, "");
        return (
            expected.map(key).sort().join("|") ===
            obtained.map(key).sort().join("|")
        );
    }

    if (obtained == null) return false;
    if (typeof obtained !== "string") return String(obtained) === expected;

    switch (field) {
        case "numero_dni":
        case "dni_chofer":
        case "documento_titular":
        case "cuit_transportista":
        case "cuit_chofer":
        case "ctg":
        case "planta_codigo":
        case "campania":
        case "peso_bruto_kg":
        case "peso_tara_kg":
        case "peso_neto_kg":
        case "km_a_recorrer":
        case "tarifa":
            return normalizeDigits(obtained) === normalizeDigits(expected);
        case "dominio":
        case "dominio_chasis":
        case "dominio_acoplado":
            return (
                normalizeDominio(obtained) === normalizeDominio(expected)
            );
        case "banda_horaria":
            return (
                obtained.replace(/\s+/g, "") === expected.replace(/\s+/g, "")
            );
        default:
            return looseText(obtained) === looseText(expected);
    }
};

const isCritical = (tipo: DocumentType, field: string) =>
    (criticalFields[tipo] ?? []).includes(field);

function addMissingDocument(
    issues: Issue[],
    tipo: DocumentType,
    page: number
) {
    issues.push({
        document: tipo,
        field: "-",
        expected: `documento en página ${page}`,
        obtained: "no detectado",
        critical: true,
        kind: "missing"
    });
}

type FieldScore = {
    fieldsOk: number;
    fieldsTotal: number;
    criticalOk: number;
    criticalTotal: number;
};

function evaluateDocument(
    truth: DocumentTruth,
    doc: OcrDocument,
    page: number,
    issues: Issue[],
    confidence: Record<string, number>
): FieldScore {
    confidence[doc.tipo] = doc.confianza;
    const score: FieldScore = {
        fieldsOk: 0,
        fieldsTotal: 0,
        criticalOk: 0,
        criticalTotal: 0
    };

    if (doc.pagina !== page) {
        issues.push({
            document: doc.tipo,
            field: "pagina",
            expected: String(page),
            obtained: String(doc.pagina),
            critical: false,
            kind: "page"
        });
    }

    for (const [field, expected] of Object.entries(truth.fields)) {
        const obtained = (doc.datos as Record<string, unknown>)[field];
        const ok = compareValue(field, expected, obtained);
        score.fieldsTotal += 1;
        if (ok) score.fieldsOk += 1;
        if (isCritical(doc.tipo, field)) {
            score.criticalTotal += 1;
            if (ok) score.criticalOk += 1;
        }
        if (ok) continue;

        const missing =
            obtained == null ||
            (typeof obtained === "string" && obtained.trim() === "");
        const critical = isCritical(doc.tipo, field);
        issues.push({
            document: doc.tipo,
            field,
            expected: asText(expected),
            obtained: missing ? "(vacío)" : asText(obtained),
            critical,
            gated: critical && doc.confianza < 0.8,
            kind: missing ? "missing" : "wrong"
        });

        if (
            missing &&
            !doc.campos_ilegibles.includes(field) &&
            doc.confianza >= 0.8
        ) {
            issues.push({
                document: doc.tipo,
                field,
                expected: "campo vacío señalado para revisión",
                obtained: `null con confianza ${doc.confianza.toFixed(2)}`,
                critical: false,
                kind: "signal"
            });
        }
    }

    for (const field of truth.mustBeNull) {
        const obtained = (doc.datos as Record<string, unknown>)[field];
        if (obtained == null || obtained === "") continue;
        issues.push({
            document: doc.tipo,
            field,
            expected: "(vacío)",
            obtained: asText(obtained),
            critical: false,
            kind: "hallucination"
        });
    }

    return score;
}

function evaluateCase(
    benchCase: BenchCase,
    result: OcrResult,
    truth: GroundTruth
): {
    fieldsOk: number;
    fieldsTotal: number;
    criticalOk: number;
    criticalTotal: number;
    issues: Issue[];
    confidence: Record<string, number>;
} {
    const issues: Issue[] = [];
    const confidence: Record<string, number> = {};
    const score: FieldScore = {
        fieldsOk: 0,
        fieldsTotal: 0,
        criticalOk: 0,
        criticalTotal: 0
    };
    const expectedTypes = benchCase.expected.flatMap((entry) => entry.types);

    for (const entry of benchCase.expected) {
        for (const tipo of entry.types) {
            const documentTruth = truth.documents[tipo];
            const doc = result.documentos.find((item) => item.tipo === tipo);
            if (!doc) {
                addMissingDocument(issues, tipo, entry.page);
                score.fieldsTotal += Object.keys(documentTruth.fields).length;
                score.criticalTotal += Object.keys(
                    documentTruth.fields
                ).filter((field) => isCritical(tipo, field)).length;
                continue;
            }

            const documentScore = evaluateDocument(
                documentTruth,
                doc,
                entry.page,
                issues,
                confidence
            );
            score.fieldsOk += documentScore.fieldsOk;
            score.fieldsTotal += documentScore.fieldsTotal;
            score.criticalOk += documentScore.criticalOk;
            score.criticalTotal += documentScore.criticalTotal;
        }
    }

    for (const doc of result.documentos) {
        if (expectedTypes.includes(doc.tipo)) continue;
        issues.push({
            document: doc.tipo,
            field: "-",
            expected: "ningún documento",
            obtained: `detectado en página ${doc.pagina}`,
            critical: true,
            kind: "extra"
        });
    }

    return {
        ...score,
        issues,
        confidence
    };
}

async function toInput(path: string): Promise<FileInput> {
    return toFileInput(
        basename(path),
        await readFile(path),
        extname(path)
    );
}

function formatFields(report: CaseReport): string {
    if (report.fieldsTotal === 0) return "sin campos";
    const percent = (
        (report.fieldsOk / report.fieldsTotal) *
        100
    ).toFixed(1);
    return `${report.fieldsOk}/${report.fieldsTotal} (${percent}%)`;
}

function formatCritical(report: CaseReport): string {
    if (report.criticalTotal === 0) return "sin críticos";
    return `${report.criticalOk}/${report.criticalTotal}`;
}

function caseStatus(report: CaseReport): string {
    if (report.error) return "ERROR";
    if (report.issues.some((issue) => issue.critical && !issue.gated)) {
        return "FAIL";
    }
    return report.issues.length > 0 ? "WARN" : "OK";
}

function issueTag(issue: Issue): string {
    if (issue.kind === "signal") return "SIN SEÑAL";
    if (issue.kind === "hallucination") return "INVENTADO";
    if (issue.kind === "extra") return "EXTRA";
    if (!issue.critical) return issue.kind.toUpperCase();
    return issue.gated ? "CRÍTICO (REVISIÓN)" : "CRÍTICO";
}

function printCase(report: CaseReport) {
    console.log(
        `${report.id} ${report.name} · ${caseStatus(report)} · ` +
            `${report.documentsFound}/${report.documentsExpected} docs · ` +
            `campos ${formatFields(report)} · ` +
            `críticos ${formatCritical(report)} · ` +
            `${report.durationMs} ms · ${report.tokens} tokens`
    );

    if (report.error) {
        console.log(`  ${report.error}`);
    }

    for (const issue of report.issues) {
        console.log(
            `  ${issueTag(issue)} ${issue.document}.${issue.field}: esperado ` +
                `"${issue.expected}", obtenido "${issue.obtained}"`
        );
    }
}

async function main() {
    const args = process.argv.slice(2);
    if (args.includes("--help") || args.includes("-h")) {
        console.log(
            "Uso: bun scripts/ocr-bench.ts [--only C02] [--json salida.json]\n" +
                "Corre el corpus de docs/ejemplos-documentos/pruebas-ocr y compara " +
                "contra ground-truth.json."
        );
        return;
    }

    const onlyIndex = args.indexOf("--only");
    const only = onlyIndex >= 0 ? args[onlyIndex + 1]?.toLowerCase() : null;
    const jsonIndex = args.indexOf("--json");
    const jsonPath = jsonIndex >= 0 ? args[jsonIndex + 1] : null;

    const truth = JSON.parse(
        await readFile(truthPath, "utf8")
    ) as GroundTruth;
    const config = resolveOcrConfig();
    const mode =
        config.mode === "mock" ? "mock" : `${config.provider}:${config.model}`;
    const reader = createOcrReaderFromEnv();

    const selected = cases.filter((benchCase) => {
        if (!only) return true;
        return (
            benchCase.id.toLowerCase().includes(only) ||
            benchCase.name.toLowerCase().includes(only)
        );
    });

    if (selected.length === 0) {
        throw new Error(`No hay casos que coincidan con "${only}"`);
    }

    console.log(`[bench] ${mode} · ${selected.length} caso(s)\n`);
    const reports: CaseReport[] = [];

    for (const benchCase of selected) {
        const pages = await Promise.all(benchCase.files.map(toInput));
        const startedAt = Date.now();
        const read = await reader.readPages(pages);
        const durationMs = Date.now() - startedAt;

        if (!read.success) {
            const expected = benchCase.expectError;
            const ok = Boolean(expected && read.message.includes(expected));
            const issues: Issue[] = [];
            if (!ok) {
                issues.push({
                    document: "-",
                    field: "-",
                    expected: expected ?? "lectura exitosa",
                    obtained: read.message,
                    critical: true,
                    kind: "missing"
                });
            }
            const report: CaseReport = {
                id: benchCase.id,
                name: benchCase.name,
                documentsExpected: 0,
                documentsFound: 0,
                fieldsOk: 0,
                fieldsTotal: 0,
                criticalOk: 0,
                criticalTotal: 0,
                issues,
                durationMs,
                tokens: read.usage.totalTokens,
                confidence: {},
                error: ok ? undefined : read.message
            };
            reports.push(report);
            printCase(report);
            console.log("");
            continue;
        }

        const result = buildOcrResult(read.data, {
            pageCount: pages.length,
            today: todayInArgentina()
        });
        const evaluated = evaluateCase(benchCase, result, truth);
        const report: CaseReport = {
            id: benchCase.id,
            name: benchCase.name,
            documentsExpected: benchCase.expected.reduce(
                (total, entry) => total + entry.types.length,
                0
            ),
            documentsFound: result.documentos.length,
            ...evaluated,
            durationMs,
            tokens: read.usage.totalTokens,
            result
        };
        reports.push(report);
        printCase(report);
        console.log("");
    }

    const totalCritical = reports.reduce(
        (total, report) =>
            total +
            report.issues.filter((i) => i.critical && !i.gated).length,
        0
    );
    const gatedCritical = reports.reduce(
        (total, report) =>
            total + report.issues.filter((i) => i.critical && i.gated).length,
        0
    );
    const totalTokens = reports.reduce(
        (total, report) => total + report.tokens,
        0
    );
    const failed = reports.filter(
        (report) =>
            report.error ||
            report.issues.some((issue) => issue.critical && !issue.gated)
    ).length;
    const warnings = reports.filter(
        (report) =>
            !report.error &&
            !report.issues.some((issue) => issue.critical && !issue.gated) &&
            report.issues.length > 0
    ).length;

    console.log(
        `[bench] ${reports.length - failed} ok · ${failed} con error · ` +
            `${warnings} con advertencias · ${totalCritical} crítico(s) sin revisión · ` +
            `${gatedCritical} crítico(s) en revisión · ${totalTokens} tokens`
    );

    if (jsonPath) {
        await writeFile(
            resolve(jsonPath),
            JSON.stringify(
                {
                    mode,
                    ranAt: new Date().toISOString(),
                    reports
                },
                null,
                2
            )
        );
        console.log(`[bench] resultados en ${resolve(jsonPath)}`);
    }

    if (failed > 0) process.exitCode = 1;
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
