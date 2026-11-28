import { Badge } from "../../design-system";
import type { TipoDeDato } from "./pitch";
import { SUPUESTOS } from "./pitch";
import type { ClaveSupuesto } from "./pitch";
import { DETALLE_SUPUESTO, FUENTE_STOP_5, NOMBRE_TIPO, valorDeSupuesto } from "./guion";

const TONO_TIPO: Record<TipoDeDato, "brand" | "warning" | "accent" | "neutral"> = {
    dato: "brand",
    dato_referencia: "brand",
    estimacion_propia: "warning",
    supuesto_a_medir: "accent",
    ejemplo_demo: "neutral",
    supuesto: "neutral"
};

const CLAVES = Object.keys(SUPUESTOS) as ClaveSupuesto[];

function Enlace({ href, texto }: { href: string | undefined; texto: string }) {
    // Las fuentes internas (un doc del repo, "supuesto del equipo") no tienen a dónde llevar.
    if (!href?.startsWith("http")) return <span>{texto}</span>;
    return (
        <a href={href} target="_blank" rel="noreferrer">
            {texto}
        </a>
    );
}

export function DescargaFuentes() {
    return (
        <ul className="descarga-fuentes">
            {CLAVES.map((clave) => {
                const supuesto = SUPUESTOS[clave];
                const detalle = DETALLE_SUPUESTO[clave];
                return (
                    <li key={clave}>
                        <p className="descarga-fuentes__que">
                            {detalle.que}: <b>{valorDeSupuesto(clave)}</b>
                        </p>
                        <p className="descarga-fuentes__origen">
                            <Badge tone={TONO_TIPO[supuesto.tipo]}>{NOMBRE_TIPO[supuesto.tipo]}</Badge>
                            <Enlace href={supuesto.fuente} texto={detalle.fuente} />
                        </p>
                    </li>
                );
            })}
            <li>
                <p className="descarga-fuentes__que">{FUENTE_STOP_5.que}</p>
                <p className="descarga-fuentes__origen">
                    <Badge tone="brand">{NOMBRE_TIPO.dato}</Badge>
                    <Enlace href={FUENTE_STOP_5.href} texto={FUENTE_STOP_5.fuente} />
                </p>
            </li>
        </ul>
    );
}

export const NOTA_FUENTES =
    "Las 6 a 7 h y las 4 h son declaraciones públicas de cuando arrancó el sistema STOP, en 2018 y 2019. FETRA cobra la estadía después de 24 h del primer turno hábil: la usamos sólo como valor de una hora de camión parado, no es lo que se paga hoy.";
