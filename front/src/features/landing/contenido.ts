export interface Tramo {
    id: string;
    km: number;
    etiqueta: string;
}

// El recorrido de la página es un viaje de 146 km: cada sección es un tramo y la barra de mojones lo sigue.
export const TRAMOS: readonly Tramo[] = [
    { id: "inicio", km: 0, etiqueta: "Salida" },
    { id: "problema", km: 20, etiqueta: "La playa" },
    { id: "eta", km: 40, etiqueta: "ETA real" },
    { id: "papeles", km: 60, etiqueta: "Papeles" },
    { id: "turnero", km: 80, etiqueta: "Turno" },
    { id: "roles", km: 100, etiqueta: "Roles" },
    { id: "descarga", km: 120, etiqueta: "Descarga" },
    { id: "precios", km: 133, etiqueta: "Precios" },
    { id: "cierre", km: 146, etiqueta: "Silo" }
];

export const KM_TOTAL = 146;
export const MOJONES = [0, 40, 80, 120, 146];

export const IDS_TRAMOS = TRAMOS.map((tramo) => tramo.id);

export const ACCESOS_HERO = [
    { href: "#eta", texto: "ETA según el camino y la lluvia" },
    { href: "#papeles", texto: "Papeles revisados con IA" },
    { href: "#turnero", texto: "Turno y QR de ingreso al silo" }
];

export interface Fuente {
    nombre: string;
    href: string;
}

export const PROBLEMAS: { titulo: string; texto: string; fuentes: Fuente[] }[] = [
    {
        titulo: "Lluvia y ripio",
        texto: "El único acceso a los puertos de Timbúes es de ripio y con lluvia se complica. Cuando para de llover vuelve la trilla, los camiones salen todos juntos y los puertos no dan abasto.",
        fuentes: [
            { nombre: "Agrofy, 2026", href: "https://news.agrofy.com.ar/noticia/209431/estado-insolito-calle-clave-cosecha-y-obra-que-inicio-cambio-esperado-tasa-que-cobran" },
            { nombre: "Infobae, 2026", href: "https://www.infobae.com/economia/2026/04/29/tras-el-fin-de-los-conflictos-con-el-transporte-y-la-mejora-del-clima-cientos-de-camiones-se-concentran-en-los-puertos-de-rosario/" }
        ]
    },
    {
        titulo: "Playas llenas",
        texto: "El 28 de abril de 2026 a las 7 había 5.519 camiones en las playas del Up-river, en el Gran Rosario, un 22\u00a0% más que un año antes. Y eso que, según la misma nota, el 90\u00a0% de los camiones llegaba con turno.",
        fuentes: [
            { nombre: "La Nación, 2026", href: "https://www.lanacion.com.ar/economia/campo/cosecha-record-y-rutas-colapsadas-los-puertos-del-gran-rosario-quedaron-atrapados-en-la-congestion-nid28042026/" }
        ]
    },
    {
        titulo: "Turno vencido",
        texto: "Si el camión se desvía a acondicionar la carga, el turno vence y hay que pedir otro. Y el CTG vale solo los días que le asigna el sistema según el origen y el destino.",
        fuentes: [
            { nombre: "Consiagro", href: "https://consiagro.wordpress.com/carta-de-porte/sistema-de-turnos-para-descargas-en-puertos/" },
            { nombre: "Res. 3253/2009", href: "https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-3253-2009-152360/actualizacion" }
        ]
    }
];

export const FUENTES_ETA = [
    { nombre: "OSRM", texto: "Distancia y velocidad de cada tramo." },
    { nombre: "OpenStreetMap", texto: "El tipo de suelo, asfalto, ripio o tierra." },
    { nombre: "Open-Meteo", texto: "La lluvia sobre el recorrido." }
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
            { nombre: "Licencia Nacional de Conducir, clase E.1", estado: "en-regla" },
            { nombre: "LiNTI", estado: "vence", nota: "Renovala antes de que venza." },
            { nombre: "Certificado de cobertura de ART", estado: "falta" }
        ]
    },
    {
        grupo: "Vehículo",
        documentos: [
            { nombre: "Cédulas del tractor y del acoplado", estado: "en-regla" },
            { nombre: "RTO/VTV", estado: "rechazado", nota: "La foto salió borrosa. Sacala de nuevo con buena luz." },
            { nombre: "Póliza de seguro", estado: "en-regla" },
            { nombre: "Inscripción en el R.U.T.A.", estado: "en-regla" }
        ]
    },
    {
        grupo: "Viaje",
        documentos: [{ nombre: "Carta de Porte Electrónica, CTG 10234567890", estado: "en-regla" }]
    }
];

export const PASOS_PAPELES = [
    { titulo: "Sacás la foto", texto: "DNI, licencia clase C o E.1, LiNTI, ART, cédulas, RTO/VTV y póliza, con el celular." },
    { titulo: "Sorgo la lee", texto: "El OCR lee los datos del papel y la IA los valida." },
    { titulo: "Ves el estado", texto: "Cada papel queda En regla, Vence en 5 días, Falta cargar o Rechazado, con lo que tenés que hacer." }
];

export const TURNOS_DEL_DIA: { hora: string; patente: string; estado: string; tono: "neutral" | "brand" | "accent" }[] = [
    { hora: "13:30", patente: "AD 913 LP", estado: "Descargando", tono: "neutral" },
    { hora: "14:00", patente: "AB 207 QX", estado: "En playa", tono: "neutral" },
    { hora: "14:30", patente: "AC 482 KD", estado: "Reprogramado", tono: "accent" },
    { hora: "15:00", patente: "Sin asignar", estado: "Libre", tono: "brand" }
];

export const PASOS_TURNERO = [
    "Pedís el turno con la carta de porte y el silo te da el primer hueco libre.",
    "El silo ve tu ETA real. Si llueve y te atrasás, el turno se corre y el QR se renueva.",
    "En portería escanean tu QR y entrás a la playa."
];

export const ROLES = [
    {
        icono: "truck",
        titulo: "Camionero",
        donde: "En el celular, con una mano.",
        items: ["Entrás con tu cuenta", "Cargás DNI, licencia y CUIT", "Ves la ruta y el ETA real", "Mostrás el QR en el silo"]
    },
    {
        icono: "building-2",
        titulo: "Transporte",
        donde: "En la oficina.",
        items: ["Das de alta a tus choferes", "Cargás rutas con el chofer asignado", "Revisás la documentación de cada viaje"]
    },
    {
        icono: "warehouse",
        titulo: "Silo",
        donde: "En la playa y la portería.",
        items: ["Manejás el turnero del día", "Ves quién llega y a qué hora", "Validás el QR en portería"]
    }
];

export const PLANES = [
    { nombre: "Acopio chico o pyme", camiones: "Hasta 50 camiones por día", precio: "USD 1.800", desde: false, pie: "Equivale a USD 150 por mes." },
    { nombre: "Planta regional o cooperativa", camiones: "De 50 a 200 camiones por día", precio: "USD 4.800", desde: false, pie: "Equivale a USD 400 por mes." },
    { nombre: "Terminal portuaria o gran acopio", camiones: "Más de 200 camiones por día", precio: "USD 12.000", desde: true, pie: "Plan a medida con integración API." }
];
