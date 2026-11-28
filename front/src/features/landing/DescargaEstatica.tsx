import { ACTOS_DE_LA_BARRA, GUION } from "./guion";
import type { PasoGuion } from "./guion";
import { DescargaFigura } from "./DescargaCartel";
import { DescargaFuentes, NOTA_FUENTES } from "./DescargaFuentes";

const RESULTADO = GUION.filter((paso) => paso.acto === "resultado");

function PasoEstatico({ paso }: { paso: PasoGuion }) {
    return (
        <li className="descarga-estatica__paso" data-acto={paso.acto}>
            <h4>{paso.titulo}</h4>
            <p>{paso.texto}</p>
            {paso.figuras.map((figura) => (
                <DescargaFigura key={figura.valor} figura={figura} />
            ))}
        </li>
    );
}

/** La historia sin 3D: en el celular y donde no hay WebGL se lee igual, paso por paso. */
export function DescargaEstatica() {
    return (
        <div className="descarga-estatica">
            {ACTOS_DE_LA_BARRA.map((acto) => (
                <section key={acto.nombre} className="descarga-estatica__acto" data-acto={acto.nombre === "Hoy" ? "hoy" : "sorgo"}>
                    <h3>{acto.nombre}</h3>
                    <ol>
                        {acto.pasos
                            .map((indice) => GUION[indice])
                            .filter((paso) => paso.acto !== "resultado")
                            .map((paso) => (
                                <PasoEstatico key={paso.id} paso={paso} />
                            ))}
                    </ol>
                </section>
            ))}
            {RESULTADO.map((paso) => (
                <section key={paso.id} className="descarga-cartel descarga-estatica__resultado" data-acto="resultado">
                    <div className="descarga-cartel__marco">
                        <h3 className="descarga-cartel__titulo">{paso.titulo}</h3>
                        <p className="descarga-cartel__texto">{paso.texto}</p>
                        {paso.figuras.map((figura) => (
                            <DescargaFigura key={figura.valor} figura={figura} />
                        ))}
                    </div>
                </section>
            ))}
            <details className="descarga-estatica__fuentes">
                <summary>Fuentes y supuestos</summary>
                <DescargaFuentes />
                <p className="descarga-fuentes__nota">{NOTA_FUENTES}</p>
            </details>
        </div>
    );
}
