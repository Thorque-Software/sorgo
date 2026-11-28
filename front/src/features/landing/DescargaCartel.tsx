import { Badge } from "../../design-system";
import type { LecturaHud } from "../turnero/escena3d/tipos";
import { NOMBRE_ACTO } from "./guion";
import type { ActoGuion, FiguraGuion, PasoGuion } from "./guion";

export type EstacionEnCurso = { nombre: string; texto: string; lectura: LecturaHud | null };

const TONO_ACTO: Record<ActoGuion, "neutral" | "error" | "brand"> = {
    intro: "neutral",
    hoy: "error",
    sorgo: "brand",
    resultado: "brand"
};

export function DescargaFigura({ figura }: { figura: FiguraGuion }) {
    return (
        <p className="descarga-figura">
            <b>{figura.valor}</b>
            <span>{figura.etiqueta}</span>
            <small>{figura.origen}</small>
        </p>
    );
}

type Props = {
    paso: PasoGuion;
    numero: number;
    total: number;
    estacion: EstacionEnCurso | null;
};

export function DescargaCartel({ paso, numero, total, estacion }: Props) {
    return (
        <section className="descarga-cartel" data-acto={paso.acto} aria-label="Historia del viaje">
            <div className="descarga-cartel__marco">
                {/* Sólo el paso se anuncia: la lectura de la balanza cambia cada cuadro y quedaría hablando sin parar. */}
                <div className="descarga-cartel__paso" aria-live="polite" aria-atomic="true">
                    <h3 className="descarga-cartel__titulo">{paso.titulo}</h3>
                    <p className="descarga-cartel__texto">{paso.texto}</p>
                    {paso.figuras.map((figura) => (
                        <DescargaFigura key={figura.valor} figura={figura} />
                    ))}
                    <p className="descarga-cartel__pie">
                        <Badge tone={TONO_ACTO[paso.acto]}>{NOMBRE_ACTO[paso.acto]}</Badge>
                        <span>
                            Paso {numero} de {total}
                        </span>
                    </p>
                </div>
                {estacion ? (
                    <div className="descarga-cartel__estacion">
                        <p>
                            <b>{estacion.nombre}</b>
                            {estacion.lectura ? (
                                <span className="descarga-cartel__lectura">
                                    {estacion.lectura.etiqueta} {estacion.lectura.valor}
                                </span>
                            ) : null}
                        </p>
                        <p>{estacion.texto}</p>
                    </div>
                ) : null}
            </div>
        </section>
    );
}
