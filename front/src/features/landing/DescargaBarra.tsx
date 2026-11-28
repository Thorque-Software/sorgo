import type { KeyboardEvent } from "react";
import { Button, IconButton } from "../../design-system";
import { ACTOS_DE_LA_BARRA, GUION, NOMBRE_ACTO } from "./guion";
import { siguienteVelocidad } from "./guionReproductor";
import type { AccionReproductor, EstadoReproductor } from "./guionReproductor";

const VELOCIDAD_VISIBLE = new Intl.NumberFormat("es-AR");

type Props = {
    estado: EstadoReproductor;
    despachar: (accion: AccionReproductor) => void;
    fuentesAbiertas: boolean;
    onFuentes: () => void;
    pantallaCompleta: boolean;
    onPantallaCompleta: () => void;
};

function avanceDelCapitulo(estado: EstadoReproductor, indice: number): number {
    if (indice < estado.indice) return 1;
    if (indice > estado.indice) return 0;
    return Math.min(1, estado.transcurridoS / GUION[indice].maximoS);
}

const TECLAS_DE_CAPITULO: Record<string, (actual: number) => number> = {
    ArrowRight: (actual) => actual + 1,
    ArrowLeft: (actual) => actual - 1,
    Home: () => 0,
    End: () => GUION.length - 1
};

export function DescargaBarra(props: Props) {
    const { estado, despachar, fuentesAbiertas, onFuentes, pantallaCompleta, onPantallaCompleta } = props;
    const velocidad = `${VELOCIDAD_VISIBLE.format(estado.velocidad)}×`;

    function alTeclearCapitulo(evento: KeyboardEvent<HTMLElement>) {
        const mover = TECLAS_DE_CAPITULO[evento.key];
        if (!mover) return;
        evento.preventDefault();
        const destino = Math.max(0, Math.min(GUION.length - 1, mover(estado.indice)));
        despachar({ tipo: "ir", indice: destino });
        evento.currentTarget.querySelector<HTMLButtonElement>(`[data-capitulo="${destino}"]`)?.focus();
    }

    return (
        <div className="descarga-barra">
            <div className="descarga-barra__grupo">
                <IconButton
                    data-boton="reproducir"
                    icon={estado.reproduciendo ? "pause" : "play"}
                    label={estado.reproduciendo ? "Pausar" : "Reproducir"}
                    size="lg"
                    variant="solid"
                    onClick={() => despachar({ tipo: estado.reproduciendo ? "pausar" : "reproducir" })}
                />
                <IconButton icon="rotate-ccw" label="Reiniciar" size="lg" onClick={() => despachar({ tipo: "reiniciar" })} />
                <IconButton
                    icon="skip-back"
                    label="Paso anterior"
                    size="lg"
                    onClick={() => despachar({ tipo: "anterior" })}
                />
                <IconButton
                    icon="skip-forward"
                    label="Paso siguiente"
                    size="lg"
                    disabled={estado.indice === GUION.length - 1}
                    onClick={() => despachar({ tipo: "siguiente" })}
                />
            </div>

            <nav className="descarga-capitulos" aria-label="Pasos de la historia" onKeyDown={alTeclearCapitulo}>
                {ACTOS_DE_LA_BARRA.map((acto) => (
                    <div
                        key={acto.nombre}
                        className="descarga-acto"
                        data-acto={acto.nombre === "Hoy" ? "hoy" : "sorgo"}
                        data-actual={acto.pasos.includes(estado.indice) || undefined}
                        style={{ flexGrow: acto.pasos.length }}
                    >
                        <span className="descarga-acto__nombre" aria-hidden="true">
                            {acto.nombre}
                        </span>
                        <div className="descarga-acto__pasos">
                            {acto.pasos.map((indice) => {
                                const paso = GUION[indice];
                                const actual = indice === estado.indice;
                                return (
                                    <button
                                        key={paso.id}
                                        type="button"
                                        className="descarga-capitulo"
                                        data-capitulo={indice}
                                        aria-label={`Paso ${indice + 1} de ${GUION.length}, ${NOMBRE_ACTO[paso.acto]}: ${paso.titulo}`}
                                        aria-current={actual ? "step" : undefined}
                                        title={paso.titulo}
                                        tabIndex={actual ? 0 : -1}
                                        onClick={() => despachar({ tipo: "ir", indice })}
                                    >
                                        <span className="descarga-capitulo__pista">
                                            <span
                                                className="descarga-capitulo__relleno"
                                                style={{ transform: `scaleX(${avanceDelCapitulo(estado, indice)})` }}
                                            />
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            <div className="descarga-barra__grupo">
                <Button
                    size="sm"
                    variant="secondary"
                    aria-label={`Velocidad ${velocidad}`}
                    title="Cambiar la velocidad"
                    onClick={() => despachar({ tipo: "velocidad", velocidad: siguienteVelocidad(estado.velocidad) })}
                >
                    {velocidad}
                </Button>
                <Button
                    size="sm"
                    variant={fuentesAbiertas ? "primary" : "secondary"}
                    iconStart="file-text"
                    aria-expanded={fuentesAbiertas}
                    aria-controls="descarga-fuentes"
                    onClick={onFuentes}
                >
                    Fuentes
                </Button>
                <IconButton
                    data-boton="pantalla-completa"
                    icon={pantallaCompleta ? "minimize" : "maximize"}
                    label={pantallaCompleta ? "Salir de pantalla completa" : "Pantalla completa"}
                    size="lg"
                    onClick={onPantallaCompleta}
                />
            </div>
        </div>
    );
}
