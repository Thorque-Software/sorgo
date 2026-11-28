import * as THREE from "three";
import type { Turno } from "./engine/types";

export type VistaCamara = "g" | "a" | "i";
export type PasoDescarga = "arrive" | "scan" | "wait" | "gate" | "enter" | "unload" | "leave";

export type EstadoMonitor3D = {
    paso: PasoDescarga | null;
    turno: Turno | null;
    nivel: number;
    descargados: number;
    mensaje: string;
};

export type Controlador3D = {
    encolarTurno: (turno: Turno) => void;
    establecerTurnos: (turnos: Turno[]) => void;
    establecerVista: (vista: VistaCamara) => void;
    alternarSeguimiento: () => boolean;
    cambiarVelocidad: () => number;
    acercar: () => void;
    alejar: () => void;
    destruir: () => void;
};

type OpcionesMonitor3D = {
    nivelInicial: number;
    turnos: Turno[];
    onEstado: (estado: EstadoMonitor3D) => void;
};

type Camion = {
    grupo: THREE.Group;
    cama: THREE.Group;
    carga: THREE.Mesh;
    ruedas: THREE.Mesh[];
    x: number;
    etapa: PasoDescarga;
    t: number;
    velocidad: number;
    cargaAnterior: number;
    turno: Turno;
};

type Vista = {
    theta: number;
    phi: number;
    radio: number;
    objetivo: [number, number, number];
};

const CAPACIDAD_SILO = 900;
const APORTE_POR_CAMION = CAPACIDAD_SILO / 10;
const P45 = Math.PI / 4;
const SCANX = -24.8;
const BAY = 5;
const GAP = 11.5;
const INTERVALO_ENTRADA = 13;
const MAX_CAMIONES_EN_PREDIO = 3;
const CAB_COLORS = [0xb53a2c, 0x2f6aa8, 0xdba324, 0x3d8b5a, 0xe4e7e9];
const BED_COLORS = [0xe9e2cf, 0xb9c6d2, 0xd8c9a0];

const VISTAS: Record<VistaCamara, Vista> = {
    g: { theta: 0.55, phi: 1.08, radio: 80, objetivo: [-6, 4, -3] },
    a: { theta: 0.6, phi: 1.25, radio: 24, objetivo: [-19, 2.5, 0] },
    i: { theta: 0.55, phi: 1.15, radio: 34, objetivo: [3, 3, 0] }
};

const PASO_A_INDICE: Partial<Record<PasoDescarga, number>> = {
    arrive: 0,
    scan: 1,
    wait: 1,
    gate: 2,
    enter: 3,
    unload: 4
};

const MENSAJES: Record<Exclude<PasoDescarga, "leave">, string> = {
    arrive: "Camión llegando al acceso…",
    scan: "Escaneando el QR del parabrisas…",
    wait: "QR válido ✓ · esperando lugar en la tolva",
    gate: "Barrera levantada, pasá",
    enter: "Ingresando a la nave del silo",
    unload: "Descargando a 45° en la tolva"
};

function suavizar(valor: number): number {
    return valor * valor * (3 - 2 * valor);
}

function contexto(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No se pudo crear el contexto 2D del canvas.");
    return ctx;
}

function colorToken(nombre: string): string {
    return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

function clonarVista(vista: VistaCamara): Vista {
    const original = VISTAS[vista];
    return { ...original, objetivo: [...original.objetivo] };
}

export function crearMonitor3D(contenedor: HTMLElement, opciones: OpcionesMonitor3D): Controlador3D {
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.cursor = "grab";
    contenedor.appendChild(renderer.domElement);

    const escena = new THREE.Scene();
    const geometrias = new Set<THREE.BufferGeometry>();
    const materiales = new Set<THREE.Material>();
    const texturas = new Set<THREE.Texture>();

    function registrarGeometria<T extends THREE.BufferGeometry>(geometria: T): T {
        geometrias.add(geometria);
        return geometria;
    }

    function registrarMaterial<T extends THREE.Material>(material: T): T {
        materiales.add(material);
        return material;
    }

    function texturaDe(canvas: HTMLCanvasElement): THREE.CanvasTexture {
        const textura = new THREE.CanvasTexture(canvas);
        textura.colorSpace = THREE.SRGBColorSpace;
        texturas.add(textura);
        return textura;
    }

    const cielo = document.createElement("canvas");
    cielo.width = 4;
    cielo.height = 256;
    const cieloCtx = contexto(cielo);
    const degradado = cieloCtx.createLinearGradient(0, 0, 0, 256);
    degradado.addColorStop(0, "#5f9bd6");
    degradado.addColorStop(0.55, "#bcd9ea");
    degradado.addColorStop(1, "#f8dcae");
    cieloCtx.fillStyle = degradado;
    cieloCtx.fillRect(0, 0, 4, 256);
    const texturaCielo = texturaDe(cielo);
    escena.background = texturaCielo;
    escena.fog = new THREE.Fog(0xeed6ae, 80, 280);

    const camara = new THREE.PerspectiveCamera(45, 1, 0.5, 500);
    escena.add(new THREE.HemisphereLight(0xcfe2ff, 0x8f7a4a, 0.8));
    const sol = new THREE.DirectionalLight(0xffd9a0, 1.25);
    sol.position.set(40, 34, 28);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    sol.shadow.bias = -0.0004;
    const sombra = sol.shadow.camera as THREE.OrthographicCamera;
    sombra.left = -60;
    sombra.right = 60;
    sombra.top = 60;
    sombra.bottom = -60;
    sombra.far = 180;
    sombra.updateProjectionMatrix();
    escena.add(sol);

    const caja = (ancho: number, alto: number, profundo: number) =>
        registrarGeometria(new THREE.BoxGeometry(ancho, alto, profundo));
    const cilindro = (radio: number, alto: number, segmentos = 16) =>
        registrarGeometria(new THREE.CylinderGeometry(radio, radio, alto, segmentos));
    const plano = (ancho: number, alto: number) => registrarGeometria(new THREE.PlaneGeometry(ancho, alto));
    const esfera = (radio: number, anchos = 10, altos = 8) =>
        registrarGeometria(new THREE.SphereGeometry(radio, anchos, altos));

    function mk(
        geometria: THREE.BufferGeometry,
        color: THREE.ColorRepresentation,
        x: number,
        y: number,
        z: number,
        padre: THREE.Object3D = escena,
        opcionesMaterial: THREE.MeshStandardMaterialParameters = {}
    ): THREE.Mesh {
        const material = registrarMaterial(
            new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0, ...opcionesMaterial })
        );
        const malla = new THREE.Mesh(geometria, material);
        malla.position.set(x, y, z);
        malla.castShadow = true;
        malla.receiveShadow = true;
        padre.add(malla);
        return malla;
    }

    function etiqueta(
        texto: string,
        ancho: number,
        alto: number,
        x: number,
        y: number,
        z: number,
        rotacionY: number,
        fondo: string,
        frente: string
    ): void {
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = Math.round((512 * alto) / ancho);
        const ctx = contexto(canvas);
        ctx.fillStyle = fondo;
        ctx.fillRect(0, 0, 512, canvas.height);
        ctx.fillStyle = frente;
        ctx.font = `700 ${Math.round(canvas.height * 0.42)}px ${colorToken("--font-display")}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(texto, 256, canvas.height / 2, 480);
        const malla = new THREE.Mesh(
            plano(ancho, alto),
            registrarMaterial(new THREE.MeshBasicMaterial({ map: texturaDe(canvas) }))
        );
        malla.position.set(x, y, z);
        malla.rotation.y = rotacionY;
        escena.add(malla);
    }

    function texturaLogo(): THREE.CanvasTexture {
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 256;
        const ctx = contexto(canvas);
        ctx.fillStyle = colorToken("--ruta-700");
        ctx.fillRect(0, 0, 512, 256);
        ctx.fillStyle = colorToken("--senal-400");
        ctx.fillRect(24, 24, 464, 12);
        ctx.fillRect(24, 220, 464, 12);
        ctx.font = `800 74px ${colorToken("--font-display")}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = colorToken("--asfalto-0");
        ctx.fillText("SORGO", 256, 132, 460);
        return texturaDe(canvas);
    }

    function texturaQr(turno: Turno): THREE.CanvasTexture {
        const canvas = document.createElement("canvas");
        canvas.width = 168;
        canvas.height = 168;
        const ctx = contexto(canvas);
        ctx.fillStyle = colorToken("--asfalto-0");
        ctx.fillRect(0, 0, 168, 168);
        ctx.translate(12, 12);
        let semilla = Array.from(turno.qrToken).reduce(
            (valor, caracter) => (valor * 31 + caracter.charCodeAt(0)) >>> 0,
            7
        );
        const aleatorio = () => {
            semilla = (semilla * 1664525 + 1013904223) >>> 0;
            return semilla / 0xffffffff;
        };
        const cantidad = 21;
        const tamano = 144 / cantidad;
        ctx.fillStyle = colorToken("--asfalto-900");
        for (let fila = 0; fila < cantidad; fila += 1) {
            for (let columna = 0; columna < cantidad; columna += 1) {
                if (aleatorio() < 0.5) ctx.fillRect(fila * tamano, columna * tamano, tamano, tamano);
            }
        }
        [
            [0, 0],
            [14, 0],
            [0, 14]
        ].forEach(([fila, columna]) => {
            ctx.fillStyle = colorToken("--asfalto-0");
            ctx.fillRect(fila * tamano, columna * tamano, 7 * tamano, 7 * tamano);
            ctx.fillStyle = colorToken("--asfalto-900");
            ctx.fillRect(fila * tamano, columna * tamano, 7 * tamano, 7 * tamano);
            ctx.fillStyle = colorToken("--asfalto-0");
            ctx.fillRect((fila + 1) * tamano, (columna + 1) * tamano, 5 * tamano, 5 * tamano);
            ctx.fillStyle = colorToken("--asfalto-900");
            ctx.fillRect((fila + 2) * tamano, (columna + 2) * tamano, 3 * tamano, 3 * tamano);
        });
        return texturaDe(canvas);
    }

    const logoMaterial = registrarMaterial(
        new THREE.MeshBasicMaterial({ map: texturaLogo(), toneMapped: false })
    );

    mk(caja(520, 0.2, 520), 0x86a050, 0, -0.1, 0);
    mk(caja(80, 0.08, 30), 0xbfb08a, -2, 0.02, -12);
    mk(caja(280, 0.12, 9), 0x5a5750, 0, 0.05, 0);
    mk(caja(280, 0.13, 0.3), 0xcfc6a8, 0, 0.06, 4.6);
    mk(caja(280, 0.13, 0.3), 0xcfc6a8, 0, 0.06, -4.6);
    for (let x = -130; x < 130; x += 8) mk(caja(3, 0.02, 0.25), 0xf0e2a8, x, 0.12, 0);
    for (let i = 0; i < 8; i += 1) {
        mk(caja(320, 0.06, 3), [0x9fb44e, 0xc9b552, 0x7a9a45, 0xd9c06a][i % 4], 0, 0.03, 16 + i * 3.4);
    }
    for (let i = 0; i < 5; i += 1) {
        mk(caja(320, 0.06, 3.2), [0xd7bf5e, 0xb9a444][i % 2], 0, 0.03, -36 - i * 3.4);
    }

    function arbol(x: number, z: number, escala: number): void {
        const grupo = new THREE.Group();
        grupo.position.set(x, 0, z);
        grupo.scale.setScalar(escala);
        escena.add(grupo);
        mk(cilindro(0.25, 2.4, 6), 0x6a4a2c, 0, 1.2, 0, grupo);
        [
            [0, 3.4, 0, 1.7, 0x4f7f3a],
            [0.7, 4.3, 0.3, 1.3, 0x5f9145],
            [-0.6, 4.1, -0.4, 1.2, 0x44742f]
        ].forEach(([px, py, pz, radio, color]) => {
            mk(
                registrarGeometria(new THREE.IcosahedronGeometry(radio, 1)),
                color,
                px,
                py,
                pz,
                grupo,
                { flatShading: true }
            );
        });
    }

    for (let i = 0; i < 30; i += 1) {
        arbol(-120 + i * 8 + Math.sin(i * 7) * 2, -58 - (i % 3) * 4, 0.9 + Math.abs(Math.sin(i)) * 0.7);
    }
    for (let i = 0; i < 8; i += 1) arbol(-100 + i * 28, 10 + Math.sin(i * 5), 1);

    const nubes: THREE.Group[] = [];
    for (let i = 0; i < 7; i += 1) {
        const grupo = new THREE.Group();
        for (let parte = 0; parte < 5; parte += 1) {
            const malla = new THREE.Mesh(
                esfera(4 + Math.random() * 3, 10, 8),
                registrarMaterial(
                    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false })
                )
            );
            malla.position.set(parte * 5 - 10, Math.random() * 2, Math.random() * 3);
            malla.scale.y = 0.55;
            grupo.add(malla);
        }
        grupo.position.set(-160 + i * 55, 70 + Math.random() * 15, -120);
        escena.add(grupo);
        nubes.push(grupo);
    }

    const SX = -1;
    const SZ = -12;

    function bloqueSilo(x: number, altura: number, radio: number, color: number, techo: number): void {
        mk(cilindro(radio + 0.4, 0.8, 40), 0x9a9a94, x, 0.4, SZ);
        for (let i = 0; i < 26; i += 1) {
            const angulo = (i / 26) * Math.PI * 2;
            mk(
                caja(0.14, altura, 0.14),
                color,
                x + Math.cos(angulo) * (radio + 0.04),
                altura / 2 + 0.4,
                SZ + Math.sin(angulo) * (radio + 0.04),
                escena,
                { metalness: 0.2, roughness: 0.5 }
            );
        }
        for (let nivel = 1; nivel < 5; nivel += 1) {
            mk(
                registrarGeometria(new THREE.TorusGeometry(radio + 0.06, 0.07, 6, 48).rotateX(Math.PI / 2)),
                0xa9aeb2,
                x,
                0.4 + (nivel * altura) / 5,
                SZ
            ).castShadow = false;
        }
        mk(
            registrarGeometria(new THREE.ConeGeometry(radio + 0.25, 2.8, 40)),
            techo,
            x,
            altura + 1.8,
            SZ
        );
    }

    mk(cilindro(5, 14, 48), 0xe9e2cf, SX, 7.4, SZ, escena, {
        transparent: true,
        opacity: 0.28,
        metalness: 0.2
    }).castShadow = false;
    bloqueSilo(SX, 14, 5, 0xd8d3c4, 0xb5543a);
    bloqueSilo(-13, 12, 4, 0xbfc7cd, 0x7e8a92);
    bloqueSilo(11, 10, 4, 0xc9a46a, 0x7a5a3a);

    const grano = mk(
        registrarGeometria(new THREE.CylinderGeometry(4.75, 4.75, 1, 32).translate(0, 0.5, 0)),
        0xe6b937,
        SX,
        0.8,
        SZ,
        escena,
        { roughness: 0.9 }
    );
    grano.scale.y = 0.01;

    const logoSilo = new THREE.Mesh(
        registrarGeometria(new THREE.CylinderGeometry(5.16, 5.16, 2.4, 28, 1, true, -0.6, 1.2)),
        logoMaterial
    );
    logoSilo.position.set(SX, 10.2, SZ);
    escena.add(logoSilo);

    const puntoA = new THREE.Vector3(SX, 0.7, -1.8);
    const puntoB = new THREE.Vector3(SX, 15.8, -9.6);
    const longitudCinta = puntoA.distanceTo(puntoB);
    const cinta = mk(caja(1.2, 0.9, longitudCinta), 0x59606a, 0, 0, 0);
    cinta.position.copy(puntoA).lerp(puntoB, 0.5);
    cinta.lookAt(puntoB);
    for (let u = 0.35; u <= 0.95; u += 0.2) {
        const punto = puntoA.clone().lerp(puntoB, u);
        mk(caja(0.3, punto.y, 0.3), 0x7a7f86, punto.x + 0.7, punto.y / 2, punto.z);
        mk(caja(0.3, punto.y, 0.3), 0x7a7f86, punto.x - 0.7, punto.y / 2, punto.z);
    }
    mk(caja(9, 3.6, 5.5), 0xe8dcc0, -28, 1.8, -7);
    mk(caja(10, 0.4, 6.5), 0x9c4a34, -28, 3.9, -7);

    const X0 = -7;
    const X1 = 12;
    const CX = (X0 + X1) / 2;
    const LN = X1 - X0;
    mk(caja(5, 0.05, 3.4), 0x1a1712, -1, 0.16, 0);
    for (let i = -4; i <= 4; i += 1) mk(caja(0.12, 0.08, 3.4), 0x8a8a86, -1 + i * 0.5, 0.2, 0);
    mk(caja(LN + 1, 0.3, 9.8), 0xb5543a, CX, 7.4, 0, escena, {
        transparent: true,
        opacity: 0.5
    }).castShadow = false;
    [X0, 0, 6, X1].forEach((x) => {
        [4.5, -4.5].forEach((z) => mk(caja(0.4, 7.4, 0.4), 0x8d7b66, x, 3.7, z));
    });
    [4.5, -4.5].forEach((z) => {
        mk(caja(LN, 0.35, 0.35), 0x6e5c48, CX, 7.3, z);
        mk(caja(LN, 1, 0.2), 0xcfc6a8, CX, 0.5, z);
    });
    mk(caja(0.4, 0.6, 9.4), 0x6e5c48, X0, 7.1, 0);
    etiqueta("RECEPCIÓN DE GRANOS", 7.6, 1.1, X0 - 0.25, 6.5, 0, -Math.PI / 2, "#7a3a28", "#f6e8cc");

    const GX = -18;
    const puntoLaser = new THREE.Vector3(-18.85, 4.7, 0);
    [4.9, -4.9].forEach((z) => mk(caja(0.5, 5.8, 0.5), 0x4b5057, GX, 2.9, z));
    mk(caja(0.5, 0.6, 10.3), 0x4b5057, GX, 5.8, 0);
    etiqueta(
        "CONTROL DE ACCESO · MOSTRÁ EL QR",
        9,
        0.55,
        GX - 0.28,
        5.8,
        0,
        -Math.PI / 2,
        "#2d3a45",
        "#ffe9a8"
    );
    mk(caja(0.8, 0.9, 0.9), 0x1b1d21, GX - 0.4, 4.7, 0);
    mk(
        registrarGeometria(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 18).rotateZ(Math.PI / 2)),
        0x0a0a0a,
        -18.84,
        4.7,
        0
    );
    const semaforo = mk(esfera(0.16, 10, 8), 0xffb020, GX - 0.4, 5.3, 0, escena, {
        emissive: 0xffb020,
        emissiveIntensity: 1
    });
    const materialSemaforo = semaforo.material as THREE.MeshStandardMaterial;
    const materialLaser = registrarMaterial(new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    const materialHaz = registrarMaterial(
        new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.35, depthWrite: false })
    );
    const laser = new THREE.Mesh(caja(0.03, 0.05, 1.1), materialLaser);
    const haz = new THREE.Mesh(caja(0.04, 0.04, 1), materialHaz);
    laser.visible = false;
    haz.visible = false;
    escena.add(laser, haz);
    mk(caja(0.5, 1.2, 0.5), 0x555555, -15, 0.6, 5.3);

    const barrera = new THREE.Group();
    barrera.position.set(-15, 1.3, 4.9);
    escena.add(barrera);
    for (let i = 0; i < 6; i += 1) {
        mk(caja(0.18, 0.18, 1.55), i % 2 ? 0xffffff : 0xd33a2c, 0, 0, -0.8 - i * 1.55, barrera);
    }
    mk(caja(3.2, 2.8, 2.6), 0xe8dcc0, -14, 1.4, 7.6);
    mk(caja(3.8, 0.35, 3.2), 0x9c4a34, -14, 3, 7.6);
    mk(caja(1.6, 0.9, 0.1), 0x8fc0dc, -14, 1.9, 6.28);
    [-27, 22].forEach((x) => {
        mk(cilindro(0.14, 9, 8), 0x4a4a4a, x, 4.5, -5.5);
        mk(caja(0.7, 0.12, 0.35), 0xfff0b0, x + 0.6, 8.9, -5.5, escena, {
            emissive: 0xffe9a0,
            emissiveIntensity: 0.8
        });
    });

    const llanta = registrarGeometria(new THREE.CylinderGeometry(0.62, 0.62, 0.46, 18).rotateX(Math.PI / 2));
    const cubo = registrarGeometria(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 12).rotateX(Math.PI / 2));

    function crearCamion(x: number, turno: Turno): Camion {
        const grupo = new THREE.Group();
        const colorCabina = CAB_COLORS[turno.darsena % CAB_COLORS.length];
        const colorCama = BED_COLORS[turno.darsena % BED_COLORS.length];
        mk(caja(9.2, 0.5, 2.4), 0x25282d, 0, 1, 0, grupo);
        mk(caja(2.3, 2.2, 2.6), colorCabina, 3.5, 2.35, 0, grupo);
        mk(caja(1.6, 0.8, 2.4), colorCabina, 3.2, 3.7, 0, grupo);
        mk(caja(0.08, 1.1, 2.25), 0x7fb2d6, 4.66, 2.8, 0, grupo, { roughness: 0.2 });
        const codigoQr = new THREE.Mesh(
            plano(1.05, 1.05),
            registrarMaterial(new THREE.MeshBasicMaterial({ map: texturaQr(turno) }))
        );
        codigoQr.position.set(4.72, 2.8, 0);
        codigoQr.rotation.y = Math.PI / 2;
        grupo.add(codigoQr);
        [1, -1].forEach((lado) => {
            mk(caja(1.3, 0.95, 0.06), 0x7fb2d6, 3.6, 2.85, lado * 1.31, grupo, { roughness: 0.2 });
            mk(esfera(0.2, 8, 8), 0xfff2c0, 4.68, 1.75, lado * 0.95, grupo, {
                emissive: 0xffe08a,
                emissiveIntensity: 0.9
            });
            mk(cilindro(0.09, 2.6, 8), 0xc9ced2, 2.2, 3.2, lado * 1.5, grupo);
            mk(
                registrarGeometria(new THREE.CylinderGeometry(0.45, 0.45, 1.7, 14).rotateZ(Math.PI / 2)),
                0x9aa0a6,
                1,
                0.85,
                lado * 1.5,
                grupo
            );
        });
        mk(caja(0.1, 0.7, 1.7), 0x1c1c1c, 4.7, 1.5, 0, grupo);
        mk(caja(0.3, 0.35, 2.7), 0xcfd3d6, 4.72, 1, 0, grupo, { roughness: 0.3 });
        const ruedas: THREE.Mesh[] = [];
        [
            [-3.3, 1.35],
            [-2.2, 1.35],
            [3.5, 1.35],
            [-3.3, -1.35],
            [-2.2, -1.35],
            [3.5, -1.35]
        ].forEach(([rx, rz]) => {
            const rueda = mk(llanta, 0x16171a, rx, 0.62, rz, grupo);
            mk(cubo, 0xc4c8cc, 0, 0, 0, rueda, { roughness: 0.3 });
            ruedas.push(rueda);
        });
        const cama = new THREE.Group();
        cama.position.set(-4.4, 1.3, 0);
        grupo.add(cama);
        mk(caja(8.8, 0.2, 2.8), 0x7e838c, 4.4, 0, 0, cama);
        [1, -1].forEach((lado) => {
            mk(caja(8.8, 1.5, 0.1), colorCama, 4.4, 0.75, lado * 1.35, cama);
            for (let i = 0; i < 8; i += 1) {
                mk(caja(0.14, 1.5, 0.16), 0x8d8f92, 0.6 + i * 1.1, 0.75, lado * 1.4, cama);
            }
        });
        mk(caja(0.1, 1.5, 2.8), colorCama, 8.8, 0.75, 0, cama);
        [1, -1].forEach((lado) => {
            const marca = new THREE.Mesh(plano(3.4, 1.38), logoMaterial);
            marca.position.set(4.4, 0.75, lado * 1.5);
            if (lado < 0) marca.rotation.y = Math.PI;
            cama.add(marca);
        });
        const carga = mk(
            registrarGeometria(new THREE.BoxGeometry(8.2, 1, 2.5).translate(0, 0.5, 0)),
            0xe6b937,
            4.3,
            0.1,
            0,
            cama,
            { roughness: 0.95 }
        );
        carga.scale.y = 1.45;
        grupo.position.set(x, 0, 0);
        escena.add(grupo);
        return {
            grupo,
            cama,
            carga,
            ruedas,
            x,
            etapa: "arrive",
            t: 0,
            velocidad: 0,
            cargaAnterior: 1.45,
            turno
        };
    }

    const camiones: Camion[] = [];
    const granos: { malla: THREE.Mesh; velocidad: THREE.Vector3 }[] = [];
    const bultos: { malla: THREE.Mesh; u: number }[] = [];
    const geometriaGrano = caja(0.2, 0.2, 0.2);
    const materialGrano = registrarMaterial(new THREE.MeshStandardMaterial({ color: 0xe6b937, roughness: 0.9 }));
    let bahiaOcupada = false;
    let siloT = Math.max(0, Math.min(CAPACIDAD_SILO, (opciones.nivelInicial / 100) * CAPACIDAD_SILO));
    const siloMinimo = siloT;
    let descargados = 0;
    let velocidad = 1;
    let cintaT = 0;
    let anguloBarrera = 0;
    let objetivoBarrera = 0;
    let camionActivo: Camion | null = null;
    let pasoActual: PasoDescarga | null = null;
    let mensajeActual = "Esperando camión…";
    let reporteT = 0;
    let turnosReales = opciones.turnos;
    let indiceTurno = 0;
    let entradaT = 0;

    function apuntarLaser(altura: number): void {
        const objetivo = new THREE.Vector3(-20.06, altura, 0);
        haz.position.copy(puntoLaser).lerp(objetivo, 0.5);
        haz.scale.z = puntoLaser.distanceTo(objetivo);
        haz.lookAt(objetivo);
        laser.position.copy(objetivo);
    }

    function girarRuedas(camion: Camion, movimiento: number): void {
        camion.ruedas.forEach((rueda) => {
            rueda.rotation.z -= movimiento / 0.62;
        });
    }

    function reportar(): void {
        opciones.onEstado({
            paso: pasoActual,
            turno: camionActivo?.turno ?? null,
            nivel: Math.round(Math.min(1, siloT / CAPACIDAD_SILO) * 100),
            descargados,
            mensaje: mensajeActual
        });
    }

    function siguienteTurno(): Turno | undefined {
        if (turnosReales.length === 0) return undefined;
        for (let intento = 0; intento < turnosReales.length; intento += 1) {
            const turno = turnosReales[indiceTurno % turnosReales.length];
            indiceTurno += 1;
            if (!camiones.some((camion) => camion.turno.turnoId === turno.turnoId)) return turno;
        }
        const turno = turnosReales[indiceTurno % turnosReales.length];
        indiceTurno += 1;
        return turno;
    }

    function avanzar(dt: number): void {
        laser.visible = false;
        haz.visible = false;
        let colorSemaforo = 0xffb020;

        entradaT -= dt;
        if (entradaT <= 0 && camiones.length < MAX_CAMIONES_EN_PREDIO) {
            const turno = siguienteTurno();
            if (turno) {
                camiones.push(crearCamion(camiones.length === 0 ? -48 : -85, turno));
                entradaT = INTERVALO_ENTRADA;
            }
        }

        for (const camion of camiones) {
            if (camion.etapa === "arrive") {
                let limite = SCANX;
                for (const otro of camiones) {
                    if (otro !== camion && otro.etapa !== "leave" && otro.x > camion.x) {
                        limite = Math.min(limite, otro.x - GAP);
                    }
                }
                const movimiento = Math.min(9 * dt, Math.max(0, limite - camion.x));
                camion.x += movimiento;
                girarRuedas(camion, movimiento);
                camion.grupo.position.y = movimiento > 0 ? Math.sin(camion.x * 5) * 0.02 : 0;
                if (SCANX - camion.x < 0.02) {
                    camion.etapa = "scan";
                    camion.t = 0;
                    camion.x = SCANX;
                }
            } else if (camion.etapa === "scan") {
                camion.t += dt;
                colorSemaforo = 0x2ecc71;
                if (camion.t > 1 && camion.t < 4.2) {
                    materialLaser.color.set(0x2ecc71);
                    materialHaz.color.set(0x2ecc71);
                    laser.visible = true;
                    haz.visible = true;
                    apuntarLaser(2.8);
                }
                if (camion.t >= 4.6) camion.etapa = "wait";
            } else if (camion.etapa === "wait") {
                colorSemaforo = 0x2ecc71;
                if (!bahiaOcupada) {
                    bahiaOcupada = true;
                    camion.etapa = "gate";
                    camion.t = 0;
                    objetivoBarrera = 1.35;
                }
            } else if (camion.etapa === "gate") {
                colorSemaforo = 0x2ecc71;
                camion.t += dt;
                if (camion.t > 1.6) camion.etapa = "enter";
            } else if (camion.etapa === "enter") {
                colorSemaforo = 0x2ecc71;
                camion.velocidad = Math.min(7, camion.velocidad + 5 * dt);
                const movimiento = Math.min(camion.velocidad * dt, BAY - camion.x);
                camion.x += movimiento;
                girarRuedas(camion, movimiento);
                if (camion.x > -9) objetivoBarrera = 0;
                if (BAY - camion.x < 0.02) {
                    camion.etapa = "unload";
                    camion.t = 0;
                    camion.x = BAY;
                    camion.velocidad = 0;
                }
            } else if (camion.etapa === "unload") {
                camion.t += dt;
                const tiempo = camion.t;
                let angulo: number;
                if (tiempo < 3) angulo = P45 * suavizar(tiempo / 3);
                else if (tiempo < 9.5) angulo = P45;
                else angulo = P45 * (1 - suavizar(Math.min(1, (tiempo - 9.5) / 3)));
                camion.cama.rotation.z = angulo;

                const alturaCarga = 1.45 - 1.4 * suavizar(Math.min(1, Math.max(0, (tiempo - 3.2) / 6)));
                const diferencia = camion.cargaAnterior - alturaCarga;
                camion.cargaAnterior = alturaCarga;
                if (diferencia > 0 && !camiones.some((otro) => otro.etapa === "unload" && otro !== camion)) {
                    siloT += (diferencia / 1.4) * APORTE_POR_CAMION;
                }
                if (angulo >= P45 - 0.001 && diferencia > 0) {
                    if (granos.length < 420) {
                        const grano = new THREE.Mesh(geometriaGrano, materialGrano);
                        grano.position.set(
                            camion.x - 4.6,
                            1.4 + Math.sin(angulo) * 0.3,
                            (Math.random() - 0.5) * 2.4
                        );
                        escena.add(grano);
                        granos.push({
                            malla: grano,
                            velocidad: new THREE.Vector3(
                                -1 - Math.random() * 1.6,
                                Math.random() * 0.8,
                                (Math.random() - 0.5) * 0.8
                            )
                        });
                    }
                }
                if (tiempo >= 12.5) {
                    camion.cama.rotation.z = 0;
                    camion.etapa = "leave";
                    bahiaOcupada = false;
                    descargados += 1;
                }
            } else {
                camion.velocidad = Math.min(14, camion.velocidad + 6 * dt);
                camion.x += camion.velocidad * dt;
                girarRuedas(camion, camion.velocidad * dt);
            }
            camion.grupo.position.x = camion.x;
        }

        for (let i = camiones.length - 1; i >= 0; i -= 1) {
            if (camiones[i].x > 90) {
                escena.remove(camiones[i].grupo);
                camiones.splice(i, 1);
            }
        }

        materialSemaforo.color.set(colorSemaforo);
        materialSemaforo.emissive.set(colorSemaforo);
        anguloBarrera += (objetivoBarrera - anguloBarrera) * Math.min(1, dt * 3);
        barrera.rotation.x = anguloBarrera;

        for (let i = granos.length - 1; i >= 0; i -= 1) {
            const grano = granos[i];
            grano.velocidad.y -= 18 * dt;
            grano.malla.position.addScaledVector(grano.velocidad, dt);
            grano.malla.rotation.x += dt * 5;
            if (grano.malla.position.y < 0.25) {
                escena.remove(grano.malla);
                granos.splice(i, 1);
            }
        }

        if (camiones.some((camion) => camion.etapa === "unload" && camion.t > 3)) {
            cintaT -= dt;
            if (cintaT <= 0) {
                cintaT = 0.14;
                const bulto = new THREE.Mesh(geometriaGrano, materialGrano);
                bulto.scale.setScalar(2.4);
                escena.add(bulto);
                bultos.push({ malla: bulto, u: 0 });
            }
        }
        for (let i = bultos.length - 1; i >= 0; i -= 1) {
            const bulto = bultos[i];
            bulto.u += (dt * 9) / longitudCinta;
            bulto.malla.position.copy(puntoA).lerp(puntoB, bulto.u);
            bulto.malla.position.y += 0.6;
            if (bulto.u >= 1) {
                escena.remove(bulto.malla);
                bultos.splice(i, 1);
            }
        }

        if (siloT >= CAPACIDAD_SILO) siloT = CAPACIDAD_SILO;
        if (siloT >= CAPACIDAD_SILO - 0.01) {
            siloT -= 140 * dt;
            if (siloT <= siloMinimo) siloT = siloMinimo;
        }
        grano.scale.y = Math.max(0.01, Math.min(1, siloT / CAPACIDAD_SILO) * 13.2);

        nubes.forEach((nube) => {
            nube.position.x += dt * 1.2;
            if (nube.position.x > 220) nube.position.x = -220;
        });
    }

    function actualizarHud(): void {
        camionActivo = null;
        let mejor = -1;
        for (const camion of camiones) {
            const indice = PASO_A_INDICE[camion.etapa];
            if (indice !== undefined && indice > mejor) {
                mejor = indice;
                camionActivo = camion;
            }
        }
        if (!camionActivo) {
            pasoActual = null;
            mensajeActual = camiones.length > 0 ? "Camión descargado, saliendo del predio…" : "Esperando camión…";
            return;
        }
        pasoActual = camionActivo.etapa;
        mensajeActual =
            camionActivo.etapa === "wait" && camionActivo.t >= 0
                ? MENSAJES.wait
                : MENSAJES[camionActivo.etapa as Exclude<PasoDescarga, "leave">];
    }

    let actual: Vista = clonarVista("g");
    let objetivo: Vista = clonarVista("g");
    let siguiendo = false;

    function actualizarCamara(dt: number): void {
        if (siguiendo && camionActivo) objetivo.objetivo = [camionActivo.x, 2.5, 0];
        const factor = 1 - Math.pow(0.001, (Math.min(0.05, dt || 0.016) * 1.5) / Math.max(velocidad, 0.5));
        actual.theta += (objetivo.theta - actual.theta) * factor;
        actual.phi += (objetivo.phi - actual.phi) * factor;
        actual.radio += (objetivo.radio - actual.radio) * factor;
        for (let i = 0; i < 3; i += 1) {
            actual.objetivo[i] += (objetivo.objetivo[i] - actual.objetivo[i]) * factor;
        }
        camara.position.set(
            actual.objetivo[0] + actual.radio * Math.sin(actual.phi) * Math.sin(actual.theta),
            actual.objetivo[1] + actual.radio * Math.cos(actual.phi),
            actual.objetivo[2] + actual.radio * Math.sin(actual.phi) * Math.cos(actual.theta)
        );
        camara.lookAt(actual.objetivo[0], actual.objetivo[1], actual.objetivo[2]);
    }

    function ajustarTamano(): void {
        const ancho = Math.max(1, contenedor.clientWidth);
        const alto = Math.max(1, contenedor.clientHeight);
        renderer.setSize(ancho, alto, false);
        camara.aspect = ancho / alto;
        camara.updateProjectionMatrix();
    }

    const observador = new ResizeObserver(ajustarTamano);
    observador.observe(contenedor);
    ajustarTamano();

    let arrastre: [number, number] | null = null;
    function alPresionar(evento: PointerEvent): void {
        arrastre = [evento.clientX, evento.clientY];
        renderer.domElement.setPointerCapture(evento.pointerId);
        renderer.domElement.style.cursor = "grabbing";
    }
    function alSoltar(evento: PointerEvent): void {
        arrastre = null;
        if (renderer.domElement.hasPointerCapture(evento.pointerId)) {
            renderer.domElement.releasePointerCapture(evento.pointerId);
        }
        renderer.domElement.style.cursor = "grab";
    }
    function alMover(evento: PointerEvent): void {
        if (!arrastre) return;
        objetivo.theta -= (evento.clientX - arrastre[0]) * 0.007;
        objetivo.phi = Math.min(1.5, Math.max(0.15, objetivo.phi - (evento.clientY - arrastre[1]) * 0.007));
        arrastre = [evento.clientX, evento.clientY];
    }
    function alDesplazar(evento: WheelEvent): void {
        evento.preventDefault();
        objetivo.radio = Math.min(140, Math.max(10, objetivo.radio * (1 + Math.sign(evento.deltaY) * 0.08)));
    }
    renderer.domElement.addEventListener("pointerdown", alPresionar);
    renderer.domElement.addEventListener("pointerup", alSoltar);
    renderer.domElement.addEventListener("pointermove", alMover);
    renderer.domElement.addEventListener("wheel", alDesplazar, { passive: false });

    let destruido = false;
    let identificadorAnimacion = 0;
    let ultimo = performance.now();

    function bucle(ahora: number): void {
        if (destruido) return;
        identificadorAnimacion = requestAnimationFrame(bucle);
        const dtCrudo = Math.min(0.05, (ahora - ultimo) / 1000);
        const dt = dtCrudo * velocidad;
        ultimo = ahora;
        avanzar(dt);
        actualizarHud();
        actualizarCamara(dt);
        renderer.render(escena, camara);
        reporteT += dtCrudo;
        if (reporteT >= 0.2) {
            reporteT = 0;
            reportar();
        }
    }
    identificadorAnimacion = requestAnimationFrame(bucle);
    reportar();

    return {
        encolarTurno(turno) {
            if (camiones.some((camion) => camion.turno.turnoId === turno.turnoId)) return;
            camiones.push(crearCamion(camiones.length === 0 ? -48 : -85, turno));
            reportar();
        },
        establecerTurnos(turnos) {
            turnosReales = turnos;
            indiceTurno = 0;
            entradaT = 0;
        },
        establecerVista(vista) {
            siguiendo = false;
            objetivo = clonarVista(vista);
        },
        alternarSeguimiento() {
            siguiendo = !siguiendo;
            if (siguiendo) objetivo.radio = Math.min(objetivo.radio, 32);
            return siguiendo;
        },
        cambiarVelocidad() {
            velocidad = velocidad === 1 ? 2 : velocidad === 2 ? 0.5 : 1;
            return velocidad;
        },
        acercar() {
            objetivo.radio = Math.max(10, objetivo.radio * 0.8);
        },
        alejar() {
            objetivo.radio = Math.min(140, objetivo.radio * 1.25);
        },
        destruir() {
            if (destruido) return;
            destruido = true;
            cancelAnimationFrame(identificadorAnimacion);
            observador.disconnect();
            renderer.domElement.removeEventListener("pointerdown", alPresionar);
            renderer.domElement.removeEventListener("pointerup", alSoltar);
            renderer.domElement.removeEventListener("pointermove", alMover);
            renderer.domElement.removeEventListener("wheel", alDesplazar);
            geometrias.forEach((geometria) => geometria.dispose());
            materiales.forEach((material) => material.dispose());
            texturas.forEach((textura) => textura.dispose());
            renderer.dispose();
            renderer.domElement.remove();
        }
    };
}
