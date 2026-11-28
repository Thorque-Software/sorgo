import { MINUTO_TURNO_CORRIDO, hora } from "./EtaEjemplo";

// Las secciones en orden: el header marca la que está en pantalla.
export const IDS_SECCIONES = ["inicio", "problema", "eta", "papeles", "turnero", "roles", "descarga", "precios", "cierre"];

// El QR apunta a la demo real: quien lo escanee desde la pantalla abre el turnero en el celular.
export const URL_DEMO_TURNERO = new URL("/turnero", window.location.href).href;

export interface Fuente {
    nombre: string;
    href: string;
}

export const PROBLEMAS: { titulo: string; texto: string; fuentes: Fuente[] }[] = [
    {
        titulo: "Llueve y el acceso es de ripio",
        texto: "A los puertos de Timbúes se entra por un solo acceso de ripio, y con lluvia se complica. Cuando para, vuelve la trilla, salen todos los camiones juntos y los puertos no dan abasto.",
        fuentes: [
            { nombre: "Agrofy, 2026", href: "https://news.agrofy.com.ar/noticia/209431/estado-insolito-calle-clave-cosecha-y-obra-que-inicio-cambio-esperado-tasa-que-cobran" },
            { nombre: "Infobae, 2026", href: "https://www.infobae.com/economia/2026/04/29/tras-el-fin-de-los-conflictos-con-el-transporte-y-la-mejora-del-clima-cientos-de-camiones-se-concentran-en-los-puertos-de-rosario/" }
        ]
    },
    {
        titulo: "La playa, llena",
        texto: "El 28 de abril de 2026 a las 7 había 5.519 camiones en las playas del Up-river, 22\u00a0% más que un año antes. Y el 90\u00a0% ya llegaba con turno.",
        fuentes: [
            { nombre: "La Nación, 2026", href: "https://www.lanacion.com.ar/economia/campo/cosecha-record-y-rutas-colapsadas-los-puertos-del-gran-rosario-quedaron-atrapados-en-la-congestion-nid28042026/" }
        ]
    },
    {
        titulo: "Se te vence el turno",
        texto: "Si te desviás a acondicionar la carga, el turno vence y tenés que sacar otro. El CTG también vence: dura los días que le da el sistema según origen y destino.",
        fuentes: [
            { nombre: "Consiagro", href: "https://consiagro.wordpress.com/carta-de-porte/sistema-de-turnos-para-descargas-en-puertos/" },
            { nombre: "Res. 3253/2009", href: "https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-3253-2009-152360/actualizacion" }
        ]
    }
];

export type EstadoDocumento = "en-regla" | "vence" | "falta" | "rechazado";

export const ESTADOS: Record<EstadoDocumento, { texto: string; tono: "success" | "warning" | "neutral" | "error" }> = {
    "en-regla": { texto: "En regla", tono: "success" },
    vence: { texto: "Vence en 5 días", tono: "warning" },
    falta: { texto: "Falta cargar", tono: "neutral" },
    rechazado: { texto: "Rechazado", tono: "error" }
};

export const LEGAJO: { grupo: string; documentos: { nombre: string; estado: EstadoDocumento; nota?: string }[] }[] = [
    {
        grupo: "Chofer",
        documentos: [
            { nombre: "DNI", estado: "en-regla" },
            { nombre: "Licencia clase E.1", estado: "en-regla" },
            { nombre: "LiNTI", estado: "vence", nota: "Renovala antes de salir." },
            { nombre: "Cobertura de ART", estado: "falta" }
        ]
    },
    {
        grupo: "Camión",
        documentos: [
            { nombre: "Cédulas de tractor y acoplado", estado: "en-regla" },
            { nombre: "RTO/VTV", estado: "rechazado", nota: "Salió borrosa. Sacale otra foto con luz." },
            { nombre: "Póliza de seguro", estado: "en-regla" },
            { nombre: "Inscripción en el R.U.T.A.", estado: "en-regla" }
        ]
    },
    {
        grupo: "Viaje",
        documentos: [{ nombre: "Carta de porte, CTG 10234567890", estado: "en-regla" }]
    }
];

export const PASOS_PAPELES = [
    { titulo: "Le sacás foto", texto: "DNI, licencia clase C o E.1, LiNTI, ART, cédulas, RTO/VTV, póliza, R.U.T.A. y la Carta de Porte Electrónica (CPE)." },
    { titulo: "Sorgo lo lee", texto: "El OCR saca los datos del papel y la IA los revisa." },
    { titulo: "Ves cómo está", texto: "En regla, por vencer, falta cargar o rechazado, y qué tenés que hacer." }
];

// La fila del AC 482 KD es el camión del viaje de ejemplo, ya con el turno corrido; las demás se ordenan alrededor.
export const TURNOS_DEL_DIA: { hora: string; patente: string; estado: string; tono: "neutral" | "brand" | "accent" | "success" }[] = [
    { hora: hora(MINUTO_TURNO_CORRIDO - 60), patente: "AD 913 LP", estado: "Descargando", tono: "success" },
    { hora: hora(MINUTO_TURNO_CORRIDO - 30), patente: "AB 207 QX", estado: "En playa", tono: "neutral" },
    { hora: hora(MINUTO_TURNO_CORRIDO), patente: "AC 482 KD", estado: "Se corrió", tono: "accent" },
    { hora: hora(MINUTO_TURNO_CORRIDO + 30), patente: "Sin asignar", estado: "Cupo libre", tono: "brand" }
];

export const PASOS_TURNERO = [
    "Sacás el turno con la carta de porte y el silo te da el primer cupo libre.",
    "El silo ve tu ETA real. Si llueve y te atrasás, te corre el turno y te renueva el QR.",
    "En portería te escanean el QR y pasás a la playa."
];

export const ROLES = [
    {
        icono: "truck",
        titulo: "Camionero",
        donde: "Desde el celular, en la cabina o en la playa.",
        items: [
            "Entrás con tu correo y contraseña",
            "Cargás DNI, licencia, nombre y apellido y CUIT",
            "Ves tu ruta con el ETA real",
            "Mostrás el QR en portería"
        ]
    },
    {
        icono: "building-2",
        titulo: "Transporte",
        donde: "Desde la oficina.",
        items: ["Das de alta a tus choferes", "Cargás las rutas con el chofer de cada una", "Revisás los papeles del chofer, del camión y del viaje"]
    },
    {
        icono: "warehouse",
        titulo: "Silo",
        donde: "Desde la playa y la portería.",
        items: ["Manejás el turnero", "Ves quién llega y a qué hora", "Validás el QR en portería"]
    }
];

export const PLANES = [
    { nombre: "Acopio chico o pyme", camiones: "Hasta 50 camiones por día", precio: "USD 1.800", desde: false, pie: "USD 150 por mes" },
    { nombre: "Planta regional o cooperativa", camiones: "De 50 a 200 camiones por día", precio: "USD 4.800", desde: false, pie: "USD 400 por mes" },
    { nombre: "Terminal portuaria o gran acopio", camiones: "Más de 200 camiones por día", precio: "USD 12.000", desde: true, pie: "Plan a medida con integración API" }
];
