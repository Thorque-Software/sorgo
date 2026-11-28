import * as THREE from "three";
import type { Turno } from "../engine/types";
import { crearDirector } from "./camara";
import type { ClaveToma, LiderCamara } from "./camara";
import { COLOR_GRANO, coloresPara, crearFlota } from "./camion";
import { avanzarGuion, COLA_INICIAL, crearGuion, FUNDIDO, crearRutasGuion, ID_PROTAGONISTA, planificarEscena, reiniciarGuion, sEnPlanta } from "./guion";
import { crearMundo } from "./mundo";
import type { EstadoMundo } from "./mundo";
import type { Equipo, EstadoEquipo } from "./camion";
import { crearDisposicion, EQUIPO } from "./disposicion";
import { crearGranos } from "./granos";
import type { EntradaGranos } from "./granos";
import { escaneoTerminado, FASES_TARA, PESOS, pesoMostrado, textoKilos } from "./lecturas";
import { COLOR_HORIZONTE, crearPaisaje } from "./paisaje";
import { crearPlanta } from "./planta";
import type { EntradaPlanta } from "./planta";
import { agregarCamion, avanzarRecorrido, crearRecorrido, FASES_VOLCADORA, poseEquipo, reiniciarEnEstacion, valorEnTrazado } from "./recorrido";
import type { CamionRecorrido, EstacionRecorrido, PoseEquipo, Trazado } from "./recorrido";
import { crearAtlas, crearLote, crearRecursos, DIRECCION_SOL } from "./recursos";
import type { Paleta } from "./recursos";
import { CAPAS_SUELO, materialesSuelo } from "./suelo";
import type { Controlador3D, EscenaGuion, EstadoMonitor3D, LecturaHud, OpcionesMonitor3D, PasoDescarga, VistaCamara } from "./tipos";

const MAX_CAMIONES = 3;
const INTERVALO_ENTRADA = 16;
const CAPACIDAD_SILO = 900;
const APORTE_POR_CAMION = CAPACIDAD_SILO / 10;
const TANGENTE_HORIZONTAL_MINIMA = Math.tan(THREE.MathUtils.degToRad(22.5)) * 1.6;
const FRAME_LENTO = 22;
const NIEBLA = 0.00105;
/** Más lejos que esto la cámara no viaja de una toma a otra: corta con un fundido. */
const SALTO_CON_FUNDIDO = 90;
const SOMBRA = { cerca: 48, lejos: 260 };
/** Cabina verde de Sorgo: en la fila y en la toma aérea el protagonista se distingue de los demás equipos. */
const COLORES_PROTAGONISTA = coloresPara(4);
const VISTAS_DE_PLANTA: readonly string[] = ["ingreso", "calado", "balanza", "volcadora", "tara", "salida", "ruta"];

const TURNO_PROTAGONISTA: Turno = {
    turnoId: "protagonista",
    cpe: "10100000000",
    chofer: "Chofer de ejemplo",
    patente: "AB 123 CD",
    grano: "Soja",
    siloId: "demo",
    fecha: "2026-01-01",
    fechaSalidaCPE: "2026-01-01",
    horaSalidaCPE: "08:00",
    slotInicio: "16:00",
    slotFin: "16:30",
    darsena: 1,
    qrToken: "sorgo-protagonista",
    estado: "ASIGNADO",
    etaMinutos: 0,
    horaLlegadaEstimada: "16:00",
    diaLlegada: 0,
    reprogramaciones: 0,
    historial: []
};

const MENSAJES: Record<PasoDescarga, string> = {
    ruta: "Camión en la ruta, con turno, hacia el ingreso",
    ingreso: "Lectura del QR en el ingreso",
    calado: "Calado de la muestra para el laboratorio",
    balanza: "Pesada con carga en la balanza de entrada",
    volcadora: "Descarga en la plataforma volcadora",
    tara: "Pesada vacío en la balanza de salida",
    salida: "Salida con el ticket de descarga"
};

type Visita = { equipo: Equipo; turno: Turno; cargaAnterior: number; contado: boolean };

type Depuracion = {
    info: () => { llamadas: number; triangulos: number; geometrias: number; texturas: number };
    reproducirEscena: (escena: EscenaGuion) => void;
    reiniciar: () => void;
    establecerVelocidad: (velocidad: number) => void;
    pausar: (pausado: boolean) => void;
    mirar: (desde: [number, number, number], hacia: [number, number, number]) => void;
    /** Cámara y camión seguido en este cuadro, para medir saltos desde la consola. */
    sonda: () => number[];
    guion: () => { lista: boolean; cortes: number; fundido: number; s: number; v: number; ruta: string; lugarEnCola: number | null; factor: number; toma: string };
    desglose: () => string[];
    toma: () => string;
    irA: (paso: PasoDescarga) => void;
    escala: (valor: number) => void;
    vista: (vista: VistaCamara | null) => void;
    adelantar: (segundos: number) => void;
};

export function crearMonitor3D(contenedor: HTMLElement, opciones: OpcionesMonitor3D): Controlador3D | null {
    let renderer: THREE.WebGLRenderer;
    try {
        renderer = new THREE.WebGLRenderer({ antialias: window.devicePixelRatio < 2, powerPreference: "high-performance" });
    } catch {
        // Sin WebGL (GPU bloqueada, driver viejo) three tira al crear el contexto: quien llama muestra su alternativa.
        return null;
    }
    // La escena es decorativa: si algo falla al armarla, la página sigue con su póster en vez de quedar en blanco.
    try {
        return montarEscena(renderer, contenedor, opciones);
    } catch (error) {
        console.error("No se pudo armar la escena 3D.", error);
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
        return null;
    }
}

function montarEscena(renderer: THREE.WebGLRenderer, contenedor: HTMLElement, opciones: OpcionesMonitor3D): Controlador3D {
    const liviana = opciones.calidad === "liviana";
    const pantallaChica = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
    let sombras = !(liviana && pantallaChica);
    const maxCamiones = opciones.maxCamiones ?? MAX_CAMIONES;
    let tope = Math.min(window.devicePixelRatio, liviana && pantallaChica ? 1 : 1.5);
    renderer.setPixelRatio(tope);
    renderer.shadowMap.enabled = sombras;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setClearColor(COLOR_HORIZONTE);
    const lienzo = renderer.domElement;
    lienzo.style.display = "block";
    lienzo.style.width = "100%";
    lienzo.style.height = "100%";
    lienzo.style.cursor = "grab";
    let capturaRueda = opciones.capturarRueda !== false;
    lienzo.style.touchAction = capturaRueda ? "none" : "pan-y";
    if (opciones.nombreAccesible) {
        lienzo.setAttribute("role", "img");
        lienzo.setAttribute("aria-label", opciones.nombreAccesible);
    }
    contenedor.appendChild(lienzo);

    const escena = new THREE.Scene();
    const niebla = new THREE.FogExp2(COLOR_HORIZONTE, NIEBLA);
    escena.fog = niebla;
    const camara = new THREE.PerspectiveCamera(45, 1, 0.4, 4300);
    const cielo = new THREE.HemisphereLight(0xd6e5f7, 0x8c7d5a, 1.3);
    escena.add(cielo);
    const sol = new THREE.DirectionalLight(0xffe0b4, 2.5);
    const centroPlanta = new THREE.Vector3(18, 0, -66);
    sol.position.copy(DIRECCION_SOL).multiplyScalar(220).add(centroPlanta);
    sol.target.position.copy(centroPlanta);
    sol.castShadow = sombras;
    sol.shadow.mapSize.setScalar(1024);
    sol.shadow.bias = -0.0005;
    sol.shadow.normalBias = 0.28;
    const sombra = sol.shadow.camera;
    sombra.left = -118;
    sombra.right = 118;
    sombra.top = 95;
    sombra.bottom = -95;
    sombra.near = 60;
    sombra.far = 420;
    sombra.updateProjectionMatrix();
    escena.add(sol, sol.target);

    const recursos = crearRecursos();
    const atlas = crearAtlas(recursos);
    const paleta: Paleta = {
        materiales: {
            mate: recursos.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.04 })),
            ...materialesSuelo(recursos),
            luz: recursos.material(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
            lejos: recursos.material(new THREE.MeshBasicMaterial({ vertexColors: true })),
            silueta: recursos.material(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })),
            cristal: recursos.material(
                new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.32, roughness: 0.1, metalness: 0.2, depthWrite: false })
            )
        },
        proyectan: new Set(["mate"]),
        reciben: new Set<string>(["mate", ...CAPAS_SUELO])
    };
    const disposicion = crearDisposicion();
    const { trazado, estaciones } = disposicion;
    const lote = crearLote();
    const paisaje = crearPaisaje({ escena, recursos, paleta, lote });
    const planta = crearPlanta({ escena, recursos, paleta, lote, atlas, disposicion });
    const rutas = crearRutasGuion(disposicion);
    const mundo = crearMundo({ escena, recursos, paleta, lote, atlas, rutas });
    lote.construir(escena, { ...paleta, materiales: { ...paleta.materiales, ...atlas.materiales() } }, recursos);
    const flota = crearFlota(escena, recursos, paleta, maxCamiones + 1);
    let polvo = !(liviana && pantallaChica);
    const granos = crearGranos(escena, recursos, planta.fosa, polvo);
    const recorrido = crearRecorrido(disposicion.configuracion);
    const indiceVolcadora = disposicion.configuracion.indiceVolcadora;
    const guion = crearGuion(rutas);
    // "libre" es el bucle del monitor del silo; "guion" lo arranca el pitch y desde ahí sólo se mueve el protagonista.
    let modo: "libre" | "guion" = "libre";
    let cortesVistos = guion.cortes;
    let escenaCamara: EscenaGuion | null = null;
    const espejo: CamionRecorrido = { ...guion.protagonista };
    const espejos: CamionRecorrido[] = [espejo];
    const estadoMundo: EstadoMundo = { lluvia: false, lineaEta: false, cola: COLA_INICIAL, lugarProtagonista: null, anillo: "verde", sEta: 0 };
    const tiempoSubida = FASES_VOLCADORA.calzas + FASES_VOLCADORA.subida * 0.85;
    const director = crearDirector(planta.pose, tiempoSubida, FASES_VOLCADORA.calzas + FASES_VOLCADORA.subida + FASES_VOLCADORA.vuelco);

    document.fonts?.ready.then(() => {
        if (destruido) return;
        atlas.redibujar();
        planta.invalidarPantallas();
    });

    const visitas = new Map<number, Visita>();
    const cola: Turno[] = [];
    let turnosCiclo = opciones.turnos;
    let indiceCiclo = 0;
    let esperaEntrada = 0;
    let siloT = Math.max(0, Math.min(CAPACIDAD_SILO, (opciones.nivelInicial / 100) * CAPACIDAD_SILO));
    const siloMinimo = siloT;
    let descargados = 0;
    let velocidad = 1;
    let tiempo = 0;
    let tiempoVisita = 0;
    let idLider = -1;
    let caudal = 0;

    function siguienteTurno(): Turno | undefined {
        const encolado = cola.shift();
        if (encolado) return encolado;
        if (turnosCiclo.length === 0) return undefined;
        for (let intento = 0; intento < turnosCiclo.length; intento += 1) {
            const turno = turnosCiclo[indiceCiclo % turnosCiclo.length];
            indiceCiclo += 1;
            if (![...visitas.values()].some((visita) => visita.turno.turnoId === turno.turnoId)) return turno;
        }
        return undefined;
    }

    function nuevaVisita(camion: CamionRecorrido, turno: Turno): void {
        const semilla = Array.from(turno.turnoId).reduce((valor, caracter) => valor + caracter.charCodeAt(0), turno.darsena * 3);
        const equipo = flota.agregar(camion.id, coloresPara(semilla), turno.grano);
        visitas.set(camion.id, { equipo, turno, cargaAnterior: camion.carga, contado: camion.indice > indiceVolcadora });
    }

    /** Los turnos de ejemplo entran de a uno: el siguiente sale a la ruta cuando el anterior llega a la salida, así la cámara filma cada visita entera. */
    function hayLugarParaEjemplo(): boolean {
        const ultimo = recorrido.camiones[recorrido.camiones.length - 1];
        return esperaEntrada <= 0 && (!ultimo || ultimo.indice >= estaciones.length - 1);
    }

    function intentarEntrada(dt: number): void {
        esperaEntrada -= dt;
        if (recorrido.camiones.length >= maxCamiones || (cola.length === 0 && !hayLugarParaEjemplo())) return;
        const turno = siguienteTurno();
        if (!turno) return;
        const camion = agregarCamion(recorrido);
        if (!camion) {
            cola.unshift(turno);
            return;
        }
        nuevaVisita(camion, turno);
        esperaEntrada = INTERVALO_ENTRADA;
    }

    function quitarSalientes(): void {
        for (const id of recorrido.salieron) {
            const visita = visitas.get(id);
            if (!visita) continue;
            flota.quitar(visita.equipo);
            visitas.delete(id);
        }
    }

    function lider(): CamionRecorrido | null {
        for (const camion of recorrido.camiones) if (camion.indice < estaciones.length) return camion;
        return recorrido.camiones[0] ?? null;
    }

    function pasoDe(camion: CamionRecorrido): PasoDescarga {
        if (camion.indice >= estaciones.length) return "salida";
        if (camion.indice === 0 && !camion.enEstacion) return "ruta";
        return estaciones[camion.indice].clave;
    }

    const pose: PoseEquipo = { tractor: { x: 0, z: 0, rumbo: 0 }, semi: { x: 0, z: 0, rumbo: 0 } };
    const bisagra = new THREE.Matrix4();
    const origen = new THREE.Vector3();
    const lateral = new THREE.Vector3();
    const atras = new THREE.Vector3();
    const datosLider: LiderCamara = { frente: { x: 0, z: 0, rumbo: 0 }, paso: "ruta", anterior: null, enEstacion: false, t: 0, distanciaParada: 0, tiempoVisita: 0 };
    const equipos: Equipo[] = [];
    // Objetos que el bucle reescribe en cada cuadro en vez de crear nuevos.
    const estadoEquipo: EstadoEquipo = {
        pose,
        alturaTractor: 0,
        cabeceoTractor: 0,
        alturaSemi: 0,
        cabeceoSemi: 0,
        bisagra: null,
        avance: 0,
        aceleracion: 0,
        detenido: false,
        curvaDelante: 0,
        curvaRuedas: 0,
        tiempo: 0,
        carga: 1,
        compuerta: 0,
        dt: 0,
        balanceo: 0
    };
    const entradaGranos: EntradaGranos = { dt: 0, origen: null, lateral, atras, caudal: 0, color: COLOR_GRANO.Sorgo };
    const entradaPlanta: EntradaPlanta = {
        dt: 0,
        tiempo: 0,
        camiones: recorrido.camiones,
        turnoDe: (id) => visitas.get(id)?.turno ?? null,
        nivel: 0,
        caudal: 0,
        ingreso: "qr",
        retenerIngreso: false
    };

    /** desfase lleva el s del trazado actual al del bucle libre, que es el que conoce la planta. */
    function ubicarCamiones(dt: number, camiones: readonly CamionRecorrido[], trazadoActual: Trazado, desfase: number): void {
        equipos.length = 0;
        let hayVolcado = false;
        let colorVolcado = COLOR_GRANO.Sorgo;
        for (const camion of camiones) {
            const visita = visitas.get(camion.id);
            if (!visita) continue;
            poseEquipo(trazadoActual, camion.s, EQUIPO, pose);
            const sEje = camion.s - EQUIPO.ejeTractor - desfase;
            const sobreBalanza = camion.enEstacion ? planta.hundimiento(camion.indice) : 0;
            const atrasTractor = planta.altura(sEje) + sobreBalanza;
            const adelanteTractor = planta.altura(camion.s - desfase - EQUIPO.ejeDelantero) + sobreBalanza;
            const ejeSemi = planta.altura(sEje + EQUIPO.quintaRueda - EQUIPO.distanciaEjeSemi) + sobreBalanza;
            const enVolcadora = camion.enEstacion && camion.indice === indiceVolcadora;
            if (enVolcadora && camion.inclinacion > 0) planta.bisagra(camion.inclinacion, bisagra);
            const finBajada = FASES_VOLCADORA.calzas + FASES_VOLCADORA.subida + FASES_VOLCADORA.vuelco + FASES_VOLCADORA.bajada;
            const compuerta = enVolcadora && camion.t > FASES_VOLCADORA.calzas && camion.t < finBajada ? camion.inclinacion + 0.08 : 0;
            const curvaAdelante = valorEnTrazado(trazadoActual, trazadoActual.curvatura, camion.s + 16);
            estadoEquipo.alturaTractor = atrasTractor;
            estadoEquipo.cabeceoTractor = Math.atan2(adelanteTractor - atrasTractor, EQUIPO.ejeTractor - EQUIPO.ejeDelantero);
            estadoEquipo.alturaSemi = atrasTractor;
            estadoEquipo.cabeceoSemi = Math.atan2(atrasTractor - ejeSemi, EQUIPO.distanciaEjeSemi);
            estadoEquipo.bisagra = enVolcadora && camion.inclinacion > 0 ? bisagra : null;
            estadoEquipo.avance = camion.v * dt;
            estadoEquipo.aceleracion = camion.a;
            estadoEquipo.detenido = camion.v === 0;
            estadoEquipo.curvaDelante = camion.enEstacion ? 0 : curvaAdelante !== 0 ? curvaAdelante : valorEnTrazado(trazadoActual, trazadoActual.curvatura, camion.s - 4);
            estadoEquipo.curvaRuedas = valorEnTrazado(trazadoActual, trazadoActual.curvatura, camion.s - EQUIPO.ejeDelantero);
            estadoEquipo.balanceo = balanceoEnTierra(camion);
            estadoEquipo.tiempo = tiempo;
            estadoEquipo.carga = camion.carga;
            estadoEquipo.compuerta = compuerta;
            estadoEquipo.dt = dt;
            flota.ubicar(visita.equipo, estadoEquipo);
            equipos.push(visita.equipo);
            const volcado = visita.cargaAnterior - camion.carga;
            visita.cargaAnterior = camion.carga;
            if (volcado > 0) {
                siloT = Math.min(CAPACIDAD_SILO, siloT + volcado * APORTE_POR_CAMION);
                hayVolcado = true;
                colorVolcado = COLOR_GRANO[visita.turno.grano];
                visita.equipo.raiz.updateMatrixWorld(true);
                const semi = visita.equipo.semi.matrixWorld;
                origen.set(-EQUIPO.colaSemi - 0.2, EQUIPO.pisoSemi + 0.25, 0).applyMatrix4(semi);
                lateral.setFromMatrixColumn(semi, 2).normalize();
                atras.setFromMatrixColumn(semi, 0).normalize().negate();
                caudal = Math.min(1.4, (volcado / Math.max(dt, 1e-3)) * 7);
            }
            if (!visita.contado && camion.indice > indiceVolcadora) {
                visita.contado = true;
                descargados += 1;
            }
        }
        flota.cerrarCuadro(equipos);
        if (!hayVolcado) caudal = 0;
        entradaGranos.dt = dt;
        entradaGranos.origen = hayVolcado ? origen : null;
        entradaGranos.caudal = caudal;
        entradaGranos.color = colorVolcado;
        granos.actualizar(entradaGranos);
    }

    /** En el barro mojado el equipo se mece apenas; en seco o fuera de la tierra va derecho. */
    function balanceoEnTierra(camion: CamionRecorrido): number {
        if (modo !== "guion" || camion.v === 0 || camion.s > guion.ruta.finTierra + 6) return 0;
        return Math.sin(tiempo * 2.7) * 0.03 * mundo.mojado() * Math.min(1, camion.v / 2);
    }

    function reflejarProtagonista(): readonly CamionRecorrido[] {
        Object.assign(espejo, guion.protagonista);
        espejo.s = sEnPlanta(guion);
        return espejos;
    }

    function actualizarEstadoMundo(): EstadoMundo {
        if (modo === "libre") return estadoMundo;
        const escenaActual = guion.escena;
        estadoMundo.lluvia = escenaActual.lluvia;
        estadoMundo.lineaEta = escenaActual.lineaEta;
        estadoMundo.cola = escenaActual.cola;
        estadoMundo.lugarProtagonista = guion.lugarEnCola;
        estadoMundo.anillo = escenaActual.anillo;
        estadoMundo.sEta = guion.ruta === rutas.directa ? guion.protagonista.s : 0;
        return estadoMundo;
    }

    function vaciarBucleLibre(): void {
        for (const visita of visitas.values()) flota.quitar(visita.equipo);
        visitas.clear();
        recorrido.camiones.length = 0;
        recorrido.salieron.length = 0;
        cola.length = 0;
    }

    function visitaProtagonista(): Visita {
        const existente = visitas.get(ID_PROTAGONISTA);
        if (existente) return existente;
        const turno = turnosCiclo[0] ? { ...turnosCiclo[0], grano: TURNO_PROTAGONISTA.grano } : TURNO_PROTAGONISTA;
        const visita = { equipo: flota.agregar(ID_PROTAGONISTA, COLORES_PROTAGONISTA, turno.grano), turno, cargaAnterior: 1, contado: false };
        visitas.set(ID_PROTAGONISTA, visita);
        return visita;
    }

    /** En el pico del fundido: el camión ya saltó, así que la carga no cuenta como grano volcado y la cámara corta. */
    function alCortar(): void {
        if (guion.cortes === cortesVistos) return;
        cortesVistos = guion.cortes;
        if (recorrido.camiones.length > 0) vaciarBucleLibre();
        const visita = visitaProtagonista();
        visita.cargaAnterior = guion.protagonista.carga;
        visita.contado = guion.protagonista.indice > indiceVolcadora;
        director.cortar();
    }

    let caudalCinta = 0;
    function avanzar(dt: number): void {
        tiempo += dt;
        if (modo === "libre") {
            intentarEntrada(dt);
            avanzarRecorrido(recorrido, dt);
            quitarSalientes();
            ubicarCamiones(dt, recorrido.camiones, trazado, 0);
            entradaPlanta.camiones = recorrido.camiones;
        } else {
            avanzarGuion(guion, dt);
            alCortar();
            ubicarCamiones(dt, guion.recorrido.camiones, guion.ruta.trazado, guion.ruta.desfase);
            entradaPlanta.camiones = reflejarProtagonista();
            entradaPlanta.ingreso = guion.escena.ingreso;
            entradaPlanta.retenerIngreso = !guion.escena.descarga && guion.escena.camionEn === "ingreso";
        }
        caudalCinta += ((caudal > 0 ? 1 : 0) - caudalCinta) * Math.min(1, dt * (caudal > 0 ? 2 : 0.15));
        if (siloT >= CAPACIDAD_SILO) siloT = CAPACIDAD_SILO;
        if (siloT >= CAPACIDAD_SILO - 0.01 && caudal === 0) siloT = siloMinimo;
        entradaPlanta.dt = dt;
        entradaPlanta.tiempo = tiempo;
        entradaPlanta.nivel = siloT / CAPACIDAD_SILO;
        entradaPlanta.caudal = caudalCinta;
        planta.actualizar(entradaPlanta);
        mundo.actualizar(dt, tiempo, actualizarEstadoMundo());
        paisaje.actualizar(dt, tiempo, camara.position, mundo.mojado());
    }

    function lecturaDe(camion: CamionRecorrido, turno: Turno): LecturaHud | null {
        if (!camion.enEstacion) return null;
        const clave = estaciones[camion.indice].clave;
        if (clave === "ingreso" && escaneoTerminado(camion.t)) return { etiqueta: "Turno", valor: `${turno.slotInicio} · Dársena ${turno.darsena}` };
        if (clave === "balanza") return { etiqueta: "Bruto", valor: textoKilos(pesoMostrado(PESOS.bruto, camion.t)) };
        if (clave === "tara") {
            return camion.t < FASES_TARA.neto
                ? { etiqueta: "Tara", valor: textoKilos(pesoMostrado(PESOS.tara, camion.t)) }
                : { etiqueta: "Neto", valor: textoKilos(PESOS.neto) };
        }
        return null;
    }

    function camionSeguido(): CamionRecorrido | null {
        return modo === "guion" ? guion.protagonista : lider();
    }

    function estacionesActuales(): readonly EstacionRecorrido[] {
        return modo === "guion" ? guion.ruta.estaciones : estaciones;
    }

    function estado(): EstadoMonitor3D {
        const camion = camionSeguido();
        const visita = camion ? visitas.get(camion.id) : undefined;
        const nivel = Math.round(Math.min(1, siloT / CAPACIDAD_SILO) * 100);
        // Con un corte de cámara pendiente el espectador todavía no ve la escena pedida.
        const escenaLista = modo === "guion" && guion.lista && escenaCamara === guion.escena && tomaEnEspera === undefined && fundidoCamara === 0;
        if (!camion || !visita) {
            return { paso: null, progreso: 0, lectura: null, turno: null, nivel, descargados, mensaje: "Esperando camión…", camaraGuiada: director.guiado(), escenaLista };
        }
        const paso = pasoDe(camion);
        const actuales = estacionesActuales();
        const duracion = camion.indice < actuales.length ? actuales[camion.indice].duracion : 1;
        return {
            paso,
            progreso: camion.enEstacion ? Math.min(1, camion.t / duracion) : 0,
            lectura: camion.indice < actuales.length ? lecturaDe(camion, visita.turno) : null,
            turno: visita.turno,
            nivel,
            descargados,
            mensaje: MENSAJES[paso],
            camaraGuiada: director.guiado(),
            escenaLista
        };
    }

    /** Con descarga la cámara vuelve al director, que sigue la visita igual que en el bucle libre. */
    function tomaDe(escenaActual: EscenaGuion): ClaveToma | null {
        if (escenaActual.descarga && VISTAS_DE_PLANTA.includes(escenaActual.vista)) return null;
        // Sin QR la toma abre para que se vea la barrera baja (y, en manual, la revisión).
        if (escenaActual.vista === "ingreso" && escenaActual.ingreso !== "qr") return "ingresoManual";
        return escenaActual.vista;
    }

    function aplicarToma(toma: ClaveToma | null): void {
        if (toma) director.irA(toma);
        else director.reanudar();
    }

    // undefined: nada pendiente; null: devolverle la cámara al director.
    let tomaEnEspera: ClaveToma | null | undefined = undefined;
    let fundidoCamara = 0;
    /** Entre un primer plano y la toma aérea la cámara no viaja atravesando el camión: corta con un fundido corto. */
    function encuadrarEscena(dt: number): void {
        if (tomaEnEspera !== undefined) {
            fundidoCamara = Math.min(1, fundidoCamara + dt / FUNDIDO.baja);
            if (fundidoCamara >= 1) {
                aplicarToma(tomaEnEspera);
                director.cortar();
                tomaEnEspera = undefined;
            }
        } else {
            fundidoCamara = Math.max(0, fundidoCamara - dt / FUNDIDO.sube);
        }
        if (modo !== "guion" || guion.escena === escenaCamara) return;
        // El fundido del guion ya tapa el cambio: un corte de cámara pendiente quedó viejo.
        if (guion.fase === "baja") {
            tomaEnEspera = undefined;
            return;
        }
        escenaCamara = guion.escena;
        const toma = tomaDe(escenaCamara);
        const lejos = guion.fundido < 0.99 && director.distanciaA(toma, datosLider) > SALTO_CON_FUNDIDO;
        tomaEnEspera = lejos ? toma : undefined;
        if (!lejos) aplicarToma(toma);
    }

    function actualizarCamara(dt: number): void {
        encuadrarEscena(dt);
        const camion = camionSeguido();
        const actuales = estacionesActuales();
        if (camion && camion.id !== idLider) {
            idLider = camion.id;
            tiempoVisita = 0;
        }
        tiempoVisita += dt;
        if (camion) {
            poseEquipo(modo === "guion" ? guion.ruta.trazado : trazado, camion.s, EQUIPO, pose);
            const rumbo = pose.tractor.rumbo;
            datosLider.frente.x = pose.tractor.x + Math.cos(rumbo) * EQUIPO.ejeTractor;
            datosLider.frente.z = pose.tractor.z + Math.sin(rumbo) * EQUIPO.ejeTractor;
            datosLider.frente.rumbo = rumbo;
            datosLider.paso = pasoDe(camion);
            datosLider.anterior = camion.indice > 0 && camion.indice <= actuales.length ? estaciones[camion.indice - 1].clave : null;
            datosLider.enEstacion = camion.enEstacion;
            datosLider.t = camion.t;
            datosLider.distanciaParada = camion.indice < actuales.length ? actuales[camion.indice].sParada - camion.s : -1;
            datosLider.tiempoVisita = tiempoVisita;
        }
        director.actualizar(dt, camion ? datosLider : null, camara);
        ajustarPlanos();
        ajustarLuz();
    }

    let nearAplicado = camara.near;
    /** El plano cercano sube con la altura: en la toma aérea el buffer de profundidad alcanza para separar las capas del piso. */
    function ajustarPlanos(): void {
        const near = THREE.MathUtils.clamp(camara.position.y * 0.035, 0.3, 4);
        if (Math.abs(near - nearAplicado) / nearAplicado < 0.04) return;
        nearAplicado = near;
        camara.near = near;
        camara.updateProjectionMatrix();
    }

    const fundido = new THREE.Mesh(
        recursos.geometria(new THREE.PlaneGeometry(20, 20)),
        recursos.material(new THREE.MeshBasicMaterial({ color: 0x111311, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false }))
    );
    fundido.renderOrder = 1000;
    fundido.frustumCulled = false;
    fundido.visible = false;
    camara.add(fundido);
    escena.add(camara);
    const materialFundido = fundido.material as THREE.MeshBasicMaterial;

    const colorHorizonte = new THREE.Color(COLOR_HORIZONTE);
    const colorTormenta = new THREE.Color(0x8d918e);
    const foco = new THREE.Vector3();
    const rayo = new THREE.Vector3();
    let mitadSombra = 0;
    /** En el guion la sombra y la niebla siguen a lo que se ve: el único mapa de sombra cubre el campo o la planta, según la toma. */
    function ajustarLuz(): void {
        const mojado = mundo.mojado();
        sol.intensity = 2.5 - 1.1 * mojado;
        cielo.intensity = 1.3 - 0.35 * mojado;
        niebla.color.lerpColors(colorHorizonte, colorTormenta, mojado * 0.7);
        fundido.position.set(0, 0, -(camara.near + 0.05));
        materialFundido.opacity = modo === "guion" ? Math.max(guion.fundido, fundidoCamara) : 0;
        fundido.visible = materialFundido.opacity > 0.001;
        if (modo !== "guion") return;
        camara.getWorldDirection(rayo);
        const distancia = rayo.y < -0.05 ? Math.min(900, camara.position.y / -rayo.y) : 300;
        foco.copy(camara.position).addScaledVector(rayo, distancia);
        foco.y = 0;
        niebla.density = NIEBLA * THREE.MathUtils.clamp(200 / distancia, 0.4, 1);
        const mitad = THREE.MathUtils.clamp(distancia * 0.55, SOMBRA.cerca, SOMBRA.lejos);
        const texel = (mitad * 2) / 1024;
        foco.x = Math.round(foco.x / texel) * texel;
        foco.z = Math.round(foco.z / texel) * texel;
        sol.target.position.copy(foco);
        sol.position.copy(DIRECCION_SOL).multiplyScalar(220 + mitad).add(foco);
        if (Math.abs(mitad - mitadSombra) / mitad < 0.05) return;
        mitadSombra = mitad;
        mundo.sombraDeLaFila(mitad < 120);
        sombra.left = -mitad;
        sombra.right = mitad;
        sombra.top = mitad * 0.8;
        sombra.bottom = -mitad * 0.8;
        sombra.far = 440 + mitad * 2;
        sombra.updateProjectionMatrix();
    }

    function ajustarTamano(): void {
        const ancho = Math.max(1, contenedor.clientWidth);
        const alto = Math.max(1, contenedor.clientHeight);
        renderer.setSize(ancho, alto, false);
        camara.aspect = ancho / alto;
        // En un celular vertical el campo de 45° corta el camión a los costados: se abre hasta cubrir lo mismo que una pantalla 16:10.
        camara.fov = Math.min(75, THREE.MathUtils.radToDeg(2 * Math.atan(TANGENTE_HORIZONTAL_MINIMA / Math.min(camara.aspect, 1.6))));
        camara.updateProjectionMatrix();
    }

    let destruido = false;
    let corriendo = false;
    let enPantalla = true;
    let pausadoPorUsuario = false;
    let contextoPerdido = false;
    let identificadorAnimacion = 0;
    let ultimo = performance.now();
    let reporteT = 0;
    let medicionT = 0;
    let medicionCuadros = 0;
    let lentoDesde = -1;
    let calentamiento = 2;

    function dibujar(): void {
        if (!contextoPerdido && !destruido) renderer.render(escena, camara);
    }

    actualizarCamara(0);
    ajustarTamano();
    // Cambiar el tamaño borra el canvas: se redibuja ya para que no quede en blanco si el bucle está en pausa.
    const observador = new ResizeObserver(() => {
        ajustarTamano();
        dibujar();
    });
    observador.observe(contenedor);

    /** Una sola vez: si la máquina no llega, baja resolución, sombras y polvo y no vuelve a subirlos. */
    function vigilarRendimiento(dtCrudo: number): void {
        if (calentamiento > 0) {
            calentamiento -= dtCrudo;
            return;
        }
        medicionT += dtCrudo;
        medicionCuadros += 1;
        if (medicionT < 0.5) return;
        const promedio = (medicionT / medicionCuadros) * 1000;
        medicionT = 0;
        medicionCuadros = 0;
        if (promedio <= FRAME_LENTO) {
            lentoDesde = -1;
            return;
        }
        if (lentoDesde < 0) lentoDesde = tiempoReal;
        if (tiempoReal - lentoDesde < 2 || (tope <= 1 && !sombras && !polvo)) return;
        tope = 1;
        renderer.setPixelRatio(1);
        sombras = false;
        polvo = false;
        renderer.shadowMap.enabled = false;
        sol.castShadow = false;
        granos.usarPolvo(false);
        ajustarTamano();
    }

    let tiempoReal = 0;
    function bucle(ahora: number): void {
        if (!corriendo) return;
        identificadorAnimacion = requestAnimationFrame(bucle);
        const dtCrudo = Math.min(0.05, (ahora - ultimo) / 1000);
        ultimo = ahora;
        tiempoReal += dtCrudo;
        const dt = dtCrudo * velocidad;
        avanzar(dt);
        actualizarCamara(dtCrudo);
        dibujar();
        vigilarRendimiento(dtCrudo);
        reporteT += dtCrudo;
        if (reporteT >= 0.2) {
            reporteT = 0;
            opciones.onEstado(estado());
        }
    }

    // Único lugar que arranca o corta el bucle: pantalla, pestaña, pausa y contexto no pueden pedir dos cuadros a la vez.
    function sincronizarBucle(): void {
        const debeCorrer = !destruido && enPantalla && !document.hidden && !pausadoPorUsuario && !contextoPerdido;
        if (debeCorrer === corriendo) return;
        corriendo = debeCorrer;
        if (corriendo) {
            // Reanuda desde ahora: el tiempo en pausa no se simula de golpe.
            ultimo = performance.now();
            calentamiento = 1;
            identificadorAnimacion = requestAnimationFrame(bucle);
        } else {
            cancelAnimationFrame(identificadorAnimacion);
        }
    }

    const observadorPantalla = new IntersectionObserver((entradas) => {
        enPantalla = entradas[entradas.length - 1].isIntersecting;
        sincronizarBucle();
    });
    observadorPantalla.observe(contenedor);
    document.addEventListener("visibilitychange", sincronizarBucle);

    function alPerderContexto(evento: Event): void {
        evento.preventDefault();
        contextoPerdido = true;
        sincronizarBucle();
        opciones.onContextoPerdido?.();
    }
    function alRecuperarContexto(): void {
        contextoPerdido = false;
        sincronizarBucle();
    }
    lienzo.addEventListener("webglcontextlost", alPerderContexto);
    lienzo.addEventListener("webglcontextrestored", alRecuperarContexto);

    let arrastre: [number, number] | null = null;
    let recorridoArrastre = 0;
    function alPresionar(evento: PointerEvent): void {
        arrastre = [evento.clientX, evento.clientY];
        recorridoArrastre = 0;
        lienzo.setPointerCapture(evento.pointerId);
        lienzo.style.cursor = "grabbing";
    }
    function alSoltar(evento: PointerEvent): void {
        arrastre = null;
        if (lienzo.hasPointerCapture(evento.pointerId)) lienzo.releasePointerCapture(evento.pointerId);
        lienzo.style.cursor = "grab";
    }
    function alMover(evento: PointerEvent): void {
        if (!arrastre) return;
        const recorridoPrevio = recorridoArrastre;
        const dx = evento.clientX - arrastre[0];
        // Con pan-y el dedo que baja la página manda unos píxeles verticales antes del scroll: no mueven la cámara.
        const dy = !capturaRueda && evento.pointerType === "touch" ? 0 : evento.clientY - arrastre[1];
        recorridoArrastre += Math.abs(dx) + Math.abs(dy);
        arrastre = [evento.clientX, evento.clientY];
        // Un toque o el inicio de un scroll no cuentan: sólo un arrastre real le saca la cámara al director.
        if (recorridoArrastre <= 6) return;
        if (recorridoPrevio <= 6) opciones.onArrastre?.();
        director.orbitar(dx, dy);
        if (!corriendo) {
            director.actualizar(0, null, camara);
            dibujar();
        }
    }
    function alDesplazar(evento: WheelEvent): void {
        evento.preventDefault();
        director.zoom(1 + Math.sign(evento.deltaY) * 0.08);
    }
    lienzo.addEventListener("pointerdown", alPresionar);
    lienzo.addEventListener("pointerup", alSoltar);
    lienzo.addEventListener("pointercancel", alSoltar);
    lienzo.addEventListener("pointermove", alMover);
    if (capturaRueda) lienzo.addEventListener("wheel", alDesplazar, { passive: false });

    function reiniciarEquipos(): void {
        quitarSalientes();
        for (const camion of recorrido.camiones) {
            if (visitas.has(camion.id)) continue;
            const turno = siguienteTurno() ?? turnosCiclo[0];
            if (turno) nuevaVisita(camion, turno);
        }
    }

    function entrarEnGuion(): boolean {
        if (modo === "guion") return false;
        modo = "guion";
        estadoMundo.anillo = guion.escena.anillo;
        return true;
    }

    function reproducir(escenaNueva: EscenaGuion): void {
        const primeraVez = entrarEnGuion();
        planificarEscena(guion, escenaNueva, primeraVez);
        opciones.onEstado(estado());
    }

    function volverAlInicio(): void {
        entrarEnGuion();
        reiniciarGuion(guion);
        opciones.onEstado(estado());
    }

    if (import.meta.env.DEV) {
        const depuracion: Depuracion = {
            reproducirEscena: reproducir,
            reiniciar: volverAlInicio,
            sonda() {
                const direccion = camara.getWorldDirection(new THREE.Vector3());
                return [camara.position.x, camara.position.y, camara.position.z, direccion.x, direccion.y, direccion.z, datosLider.frente.x, datosLider.frente.z, camara.near];
            },
            mirar(desde, hacia) {
                director.colocar({ x: desde[0], y: desde[1], z: desde[2] }, { x: hacia[0], y: hacia[1], z: hacia[2] });
            },
            establecerVelocidad(valor) {
                velocidad = valor;
            },
            pausar(pausado) {
                pausadoPorUsuario = pausado;
                sincronizarBucle();
            },
            guion: () => ({
                lista: guion.lista,
                cortes: guion.cortes,
                fundido: guion.fundido,
                s: guion.protagonista.s,
                v: guion.protagonista.v,
                ruta: guion.ruta.nombre,
                lugarEnCola: guion.lugarEnCola,
                factor: guion.factor,
                toma: director.toma()
            }),
            info: () => ({
                llamadas: renderer.info.render.calls,
                triangulos: renderer.info.render.triangles,
                geometrias: renderer.info.memory.geometries,
                texturas: renderer.info.memory.textures
            }),
            toma: () => director.toma(),
            desglose() {
                const filas: [number, string][] = [];
                escena.traverse((objeto) => {
                    if (!(objeto instanceof THREE.Mesh) || !objeto.visible) return;
                    const geometria = objeto.geometry as THREE.BufferGeometry;
                    const caras = (geometria.index ? geometria.index.count : geometria.getAttribute("position").count) / 3;
                    const instancias = objeto instanceof THREE.InstancedMesh ? objeto.count : 1;
                    const material = objeto.material as THREE.Material;
                    filas.push([caras * instancias, `${objeto.type} ${material.type} x${instancias} sombra:${objeto.castShadow}`]);
                });
                return filas.sort((a, b) => b[0] - a[0]).slice(0, 14).map(([caras, texto]) => `${Math.round(caras)} ${texto}`);
            },
            irA(paso) {
                const indice = paso === "ruta" ? 0 : estaciones.findIndex((estacion) => estacion.clave === paso);
                if (indice < 0) return;
                reiniciarEnEstacion(recorrido, indice);
                reiniciarEquipos();
                if (paso === "ruta") {
                    recorrido.camiones[0].s = estaciones[0].sParada - 140;
                    recorrido.camiones[0].enEstacion = false;
                }
                esperaEntrada = INTERVALO_ENTRADA;
            },
            escala(valor) {
                velocidad = valor;
            },
            vista(vista) {
                if (vista) director.irA(vista);
                else director.reanudar();
            },
            adelantar(segundos) {
                for (let paso = 0; paso < segundos * 30; paso += 1) avanzar(1 / 30);
                actualizarCamara(1);
                dibujar();
            }
        };
        (window as unknown as { __sorgo3d?: Depuracion }).__sorgo3d = depuracion;
    }

    sincronizarBucle();
    opciones.onEstado(estado());
    // Compila de antemano los shaders de lo visible: el primer corte a otra toma no se traba esperando al driver.
    void renderer.compileAsync(escena, camara);

    return {
        encolarTurno(turno) {
            if ([...visitas.values()].some((visita) => visita.turno.turnoId === turno.turnoId) || cola.some((otro) => otro.turnoId === turno.turnoId)) return;
            cola.push(turno);
        },
        establecerTurnos(turnos) {
            turnosCiclo = turnos;
            indiceCiclo = 0;
        },
        irAEstacion(vista) {
            director.irA(vista);
        },
        reanudarRecorrido() {
            director.reanudar();
        },
        establecerZoomConRueda(activo) {
            if (activo === capturaRueda) return;
            capturaRueda = activo;
            lienzo.style.touchAction = activo ? "none" : "pan-y";
            if (activo) lienzo.addEventListener("wheel", alDesplazar, { passive: false });
            else lienzo.removeEventListener("wheel", alDesplazar);
        },
        cambiarVelocidad() {
            velocidad = velocidad === 1 ? 2 : velocidad === 2 ? 0.5 : 1;
            return velocidad;
        },
        establecerVelocidad(valor) {
            velocidad = valor;
        },
        reproducirEscena(escenaNueva) {
            reproducir(escenaNueva);
        },
        reiniciar() {
            volverAlInicio();
        },
        acercar() {
            director.zoom(0.8);
        },
        alejar() {
            director.zoom(1.25);
        },
        pausar(pausado) {
            pausadoPorUsuario = pausado;
            sincronizarBucle();
        },
        destruir() {
            if (destruido) return;
            destruido = true;
            sincronizarBucle();
            observador.disconnect();
            observadorPantalla.disconnect();
            document.removeEventListener("visibilitychange", sincronizarBucle);
            lienzo.removeEventListener("pointerdown", alPresionar);
            lienzo.removeEventListener("pointerup", alSoltar);
            lienzo.removeEventListener("pointercancel", alSoltar);
            lienzo.removeEventListener("pointermove", alMover);
            lienzo.removeEventListener("wheel", alDesplazar);
            lienzo.removeEventListener("webglcontextlost", alPerderContexto);
            lienzo.removeEventListener("webglcontextrestored", alRecuperarContexto);
            if (import.meta.env.DEV) delete (window as unknown as { __sorgo3d?: Depuracion }).__sorgo3d;
            escena.traverse((objeto) => {
                if (objeto instanceof THREE.InstancedMesh) objeto.dispose();
            });
            flota.liberar();
            recursos.liberar();
            renderer.dispose();
            // Libera el contexto ya: la landing puede montar y desmontar la escena varias veces.
            renderer.forceContextLoss();
            lienzo.remove();
        }
    };
}
