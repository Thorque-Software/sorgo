import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Recursos = {
    geometria: <T extends THREE.BufferGeometry>(geometria: T) => T;
    material: <T extends THREE.Material>(material: T) => T;
    textura: <T extends THREE.Texture>(textura: T) => T;
    liberar: () => void;
};

/** Todo lo que sube a la GPU pasa por acá: destruir() lo libera de una vez aunque la landing monte la escena varias veces. */
export function crearRecursos(): Recursos {
    const geometrias = new Set<THREE.BufferGeometry>();
    const materiales = new Set<THREE.Material>();
    const texturas = new Set<THREE.Texture>();
    return {
        geometria(geometria) {
            geometrias.add(geometria);
            return geometria;
        },
        material(material) {
            materiales.add(material);
            return material;
        },
        textura(textura) {
            texturas.add(textura);
            return textura;
        },
        liberar() {
            geometrias.forEach((geometria) => geometria.dispose());
            materiales.forEach((material) => material.dispose());
            texturas.forEach((textura) => textura.dispose());
            geometrias.clear();
            materiales.clear();
            texturas.clear();
        }
    };
}

export function lienzo(ancho: number, alto: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(512, ancho);
    canvas.height = Math.min(512, alto);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No se pudo crear el contexto 2D del canvas.");
    return { canvas, ctx };
}

export function texturaDeLienzo(recursos: Recursos, canvas: HTMLCanvasElement, repetir = false): THREE.CanvasTexture {
    const textura = recursos.textura(new THREE.CanvasTexture(canvas));
    textura.colorSpace = THREE.SRGBColorSpace;
    if (repetir) {
        textura.wrapS = THREE.RepeatWrapping;
        textura.wrapT = THREE.RepeatWrapping;
    }
    textura.anisotropy = 4;
    return textura;
}

export function fuente(peso: number, tamano: number, familia: "display" | "mono" = "display"): string {
    const variable = familia === "display" ? "--font-display" : "--font-mono";
    const pila = getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || "sans-serif";
    return `${peso} ${Math.round(tamano)}px ${pila}`;
}

export type Paleta = {
    materiales: Readonly<Record<string, THREE.Material>>;
    proyectan: ReadonlySet<string>;
    reciben: ReadonlySet<string>;
};

/** Hacia dónde está el sol; lo usan las luces de la escena y el sombreado horneado del paisaje lejano. */
export const DIRECCION_SOL = new THREE.Vector3(-0.8, 0.55, 0.35).normalize();

export type Transformacion = {
    /** Oscurece las caras que no miran al sol: da volumen a lo que se dibuja sin luz. */
    horneado?: boolean;
    rx?: number;
    ry?: number;
    rz?: number;
    sx?: number;
    sy?: number;
    sz?: number;
    material?: string;
};

export type Lote = {
    caja: (ancho: number, alto: number, profundo: number, x: number, y: number, z: number, color: number, extra?: Transformacion) => void;
    cilindro: (
        radio: number,
        alto: number,
        x: number,
        y: number,
        z: number,
        color: number,
        extra?: Transformacion & { radioAbajo?: number; segmentos?: number; abierto?: boolean }
    ) => void;
    esfera: (radio: number, x: number, y: number, z: number, color: number, extra?: Transformacion & { segmentos?: number }) => void;
    /** Agrega una geometría nueva; el lote la descarta después de fusionarla. */
    pieza: (geometria: THREE.BufferGeometry, x: number, y: number, z: number, color: number, extra?: Transformacion) => void;
    /** Barra recta entre dos puntos, para caños, cables tensos y diagonales de reticulado. */
    barra: (desde: THREE.Vector3Like, hasta: THREE.Vector3Like, grosor: number, color: number, material?: string) => void;
    en: (x: number, y: number, z: number, rotY: number, dibujar: () => void) => void;
    construir: (padre: THREE.Object3D, paleta: Paleta, recursos: Recursos) => THREE.Mesh[];
    /** Fusiona sólo las piezas de un material y devuelve la geometría, para usarla en un InstancedMesh o una malla propia. */
    geometria: (recursos?: Recursos, clave?: string) => THREE.BufferGeometry;
};

const arriba = new THREE.Vector3(0, 1, 0);

/** Junta piezas estáticas por material: una planta entera cuesta una llamada de dibujo por material. */
export function crearLote(): Lote {
    const piezas = new Map<string, THREE.BufferGeometry[]>();
    const pila: THREE.Matrix4[] = [new THREE.Matrix4()];
    const color = new THREE.Color();
    const local = new THREE.Matrix4();
    const posicion = new THREE.Vector3();
    const escala = new THREE.Vector3();
    const giro = new THREE.Quaternion();
    const euler = new THREE.Euler();

    function agregar(geometria: THREE.BufferGeometry, x: number, y: number, z: number, hex: number, extra: Transformacion = {}): void {
        euler.set(extra.rx ?? 0, extra.ry ?? 0, extra.rz ?? 0);
        giro.setFromEuler(euler);
        posicion.set(x, y, z);
        escala.set(extra.sx ?? 1, extra.sy ?? 1, extra.sz ?? 1);
        local.compose(posicion, giro, escala).premultiply(pila[pila.length - 1]);
        geometria.applyMatrix4(local);
        sumarColor(geometria, hex, extra.horneado ?? false);
        const clave = extra.material ?? "mate";
        const lista = piezas.get(clave) ?? [];
        lista.push(geometria);
        piezas.set(clave, lista);
    }

    function sumarColor(geometria: THREE.BufferGeometry, hex: number, horneado: boolean): void {
        color.setHex(hex);
        const cantidad = geometria.getAttribute("position").count;
        const normales = geometria.getAttribute("normal");
        const colores = new Float32Array(cantidad * 3);
        for (let i = 0; i < cantidad; i += 1) {
            let factor = 1;
            if (horneado && normales) {
                const luz = normales.getX(i) * DIRECCION_SOL.x + normales.getY(i) * DIRECCION_SOL.y + normales.getZ(i) * DIRECCION_SOL.z;
                factor = 0.62 + 0.38 * Math.max(0, luz) + 0.12 * normales.getY(i);
            }
            colores[i * 3] = color.r * factor;
            colores[i * 3 + 1] = color.g * factor;
            colores[i * 3 + 2] = color.b * factor;
        }
        geometria.setAttribute("color", new THREE.BufferAttribute(colores, 3));
        if (!geometria.getAttribute("uv")) {
            geometria.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(cantidad * 2), 2));
        }
        if (!geometria.index) {
            const indices = new Uint32Array(cantidad);
            for (let i = 0; i < cantidad; i += 1) indices[i] = i;
            geometria.setIndex(new THREE.BufferAttribute(indices, 1));
        }
    }

    return {
        caja(ancho, alto, profundo, x, y, z, hex, extra) {
            agregar(new THREE.BoxGeometry(ancho, alto, profundo), x, y, z, hex, extra);
        },
        cilindro(radio, alto, x, y, z, hex, extra = {}) {
            const geometria = new THREE.CylinderGeometry(
                radio,
                extra.radioAbajo ?? radio,
                alto,
                extra.segmentos ?? 12,
                1,
                extra.abierto ?? false
            );
            agregar(geometria, x, y, z, hex, extra);
        },
        esfera(radio, x, y, z, hex, extra = {}) {
            const segmentos = extra.segmentos ?? 8;
            agregar(new THREE.SphereGeometry(radio, segmentos, Math.max(4, Math.round(segmentos * 0.75))), x, y, z, hex, extra);
        },
        pieza: agregar,
        barra(desde, hasta, grosor, hex, material) {
            const largo = Math.hypot(hasta.x - desde.x, hasta.y - desde.y, hasta.z - desde.z);
            if (largo < 1e-4) return;
            const geometria = new THREE.BoxGeometry(grosor, largo, grosor);
            const direccion = new THREE.Vector3(hasta.x - desde.x, hasta.y - desde.y, hasta.z - desde.z).normalize();
            geometria.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(arriba, direccion));
            agregar(geometria, (desde.x + hasta.x) / 2, (desde.y + hasta.y) / 2, (desde.z + hasta.z) / 2, hex, { material });
        },
        en(x, y, z, rotY, dibujar) {
            const marco = new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z);
            pila.push(pila[pila.length - 1].clone().multiply(marco));
            dibujar();
            pila.pop();
        },
        geometria(recursos, clave = "mate") {
            const lista = piezas.get(clave) ?? [];
            const fusionada = mergeGeometries(lista, false);
            lista.forEach((geometria) => geometria.dispose());
            piezas.delete(clave);
            if (!fusionada) throw new Error(`No se pudieron fusionar las piezas de "${clave}".`);
            fusionada.computeBoundingSphere();
            return recursos ? recursos.geometria(fusionada) : fusionada;
        },
        construir(padre, paleta, recursos) {
            const mallas: THREE.Mesh[] = [];
            piezas.forEach((lista, clave) => {
                const material = paleta.materiales[clave];
                if (!material) throw new Error(`Falta el material "${clave}" en la paleta.`);
                const fusionada = mergeGeometries(lista, false);
                lista.forEach((geometria) => geometria.dispose());
                if (!fusionada) throw new Error(`No se pudieron fusionar las piezas de "${clave}".`);
                fusionada.computeBoundingSphere();
                const malla = new THREE.Mesh(recursos.geometria(fusionada), material);
                malla.castShadow = paleta.proyectan.has(clave);
                malla.receiveShadow = paleta.reciben.has(clave);
                malla.matrixAutoUpdate = false;
                malla.updateMatrix();
                padre.add(malla);
                mallas.push(malla);
            });
            piezas.clear();
            return mallas;
        }
    };
}

export type EstiloCartel = "ruta" | "blanco" | "amarillo" | "oscuro";

const ESTILOS: Record<EstiloCartel, { fondo: string; borde: string; texto: string }> = {
    ruta: { fondo: "#0f6b3f", borde: "#f4f4ef", texto: "#f4f4ef" },
    blanco: { fondo: "#f4f4ef", borde: "#1d1f1c", texto: "#1d1f1c" },
    amarillo: { fondo: "#f5c400", borde: "#1d1f1c", texto: "#1d1f1c" },
    oscuro: { fondo: "#262925", borde: "#f5c400", texto: "#f5c400" }
};

export type Atlas = {
    /** Un material por página de 512 px; se suman a la paleta al construir el lote. */
    materiales: () => Record<string, THREE.Material>;
    cartel: (lineas: string[], ancho: number, alto: number, estilo: EstiloCartel) => PiezaAtlas;
    dibujo: (alto: number, aspecto: number, dibujar: (ctx: CanvasRenderingContext2D, ancho: number, alto: number) => void, ancho: number, altoMetros: number) => PiezaAtlas;
    redibujar: () => void;
};

/** Plano con la porción del atlas que tiene el dibujo, y la clave del material de su página. */
export type PiezaAtlas = { geometria: THREE.PlaneGeometry; material: string };

type PaginaAtlas = {
    ctx: CanvasRenderingContext2D;
    textura: THREE.CanvasTexture;
    material: THREE.MeshBasicMaterial;
    x: number;
    y: number;
    altoFila: number;
};

/** Carteles fijos en lienzos de 512 px compartidos: una llamada de dibujo por página, no por cartel. */
export function crearAtlas(recursos: Recursos): Atlas {
    const paginas: PaginaAtlas[] = [];
    const dibujos: (() => void)[] = [];

    function nuevaPagina(): PaginaAtlas {
        const { canvas, ctx } = lienzo(512, 512);
        const textura = texturaDeLienzo(recursos, canvas);
        const material = recursos.material(new THREE.MeshBasicMaterial({ map: textura, toneMapped: false }));
        const pagina = { ctx, textura, material, x: 0, y: 0, altoFila: 0 };
        paginas.push(pagina);
        return pagina;
    }

    function reservar(anchoPx: number, altoPx: number): { pagina: PaginaAtlas; indice: number; px: number; py: number } {
        let pagina = paginas[paginas.length - 1] ?? nuevaPagina();
        if (pagina.x + anchoPx > 512) {
            pagina.x = 0;
            pagina.y += pagina.altoFila;
            pagina.altoFila = 0;
        }
        if (pagina.y + altoPx > 512) pagina = nuevaPagina();
        const lugar = { pagina, indice: paginas.indexOf(pagina), px: pagina.x, py: pagina.y };
        pagina.x += anchoPx;
        pagina.altoFila = Math.max(pagina.altoFila, altoPx);
        return lugar;
    }

    function plano(px: number, py: number, anchoPx: number, altoPx: number, ancho: number, alto: number): THREE.PlaneGeometry {
        const geometria = new THREE.PlaneGeometry(ancho, alto);
        const uv = geometria.getAttribute("uv");
        for (let i = 0; i < uv.count; i += 1) {
            uv.setXY(i, (px + uv.getX(i) * anchoPx) / 512, 1 - (py + (1 - uv.getY(i)) * altoPx) / 512);
        }
        return geometria;
    }

    function dibujo(
        altoPx: number,
        aspecto: number,
        dibujar: (contexto: CanvasRenderingContext2D, ancho: number, alto: number) => void,
        ancho: number,
        alto: number
    ): PiezaAtlas {
        const anchoPx = Math.min(512, Math.round(altoPx * aspecto));
        const { pagina, indice, px, py } = reservar(anchoPx, altoPx);
        const pintar = () => {
            const ctx = pagina.ctx;
            ctx.save();
            ctx.beginPath();
            ctx.rect(px, py, anchoPx, altoPx);
            ctx.clip();
            ctx.translate(px, py);
            dibujar(ctx, anchoPx, altoPx);
            ctx.restore();
            pagina.textura.needsUpdate = true;
        };
        pintar();
        dibujos.push(pintar);
        return { geometria: plano(px, py, anchoPx, altoPx, ancho, alto), material: `cartel${indice}` };
    }

    return {
        materiales() {
            return Object.fromEntries(paginas.map((pagina, indice) => [`cartel${indice}`, pagina.material]));
        },
        dibujo,
        cartel(lineas, ancho, alto, estilo) {
            const colores = ESTILOS[estilo];
            const altoPx = lineas.length > 1 ? 80 : 52;
            return dibujo(
                altoPx,
                ancho / alto,
                (contexto, anchoPx, alturaPx) => {
                    contexto.fillStyle = colores.fondo;
                    contexto.fillRect(0, 0, anchoPx, alturaPx);
                    contexto.strokeStyle = colores.borde;
                    contexto.lineWidth = 3;
                    contexto.strokeRect(4, 4, anchoPx - 8, alturaPx - 8);
                    contexto.fillStyle = colores.texto;
                    contexto.textAlign = "center";
                    contexto.textBaseline = "middle";
                    const altoLinea = (alturaPx - 14) / lineas.length;
                    contexto.font = fuente(700, altoLinea * 0.78);
                    lineas.forEach((linea, indice) => {
                        contexto.fillText(linea, anchoPx / 2, 7 + altoLinea * (indice + 0.55), anchoPx - 20);
                    });
                },
                ancho,
                alto
            );
        },
        redibujar() {
            dibujos.forEach((pintar) => pintar());
        }
    };
}

export type Pantalla = {
    material: THREE.MeshBasicMaterial;
    ctx: CanvasRenderingContext2D;
    ancho: number;
    alto: number;
    /** Marca el lienzo para subirlo a la GPU; se llama sólo cuando cambió lo que muestra. */
    subir: () => void;
};

export function crearPantalla(recursos: Recursos, ancho: number, alto: number): Pantalla {
    const { canvas, ctx } = lienzo(ancho, alto);
    const textura = texturaDeLienzo(recursos, canvas);
    const material = recursos.material(new THREE.MeshBasicMaterial({ map: textura, toneMapped: false }));
    return {
        material,
        ctx,
        ancho: canvas.width,
        alto: canvas.height,
        subir() {
            textura.needsUpdate = true;
        }
    };
}
