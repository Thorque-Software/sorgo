import type { Fuente } from "./contenido";

export function ListaDeFuentes({ fuentes, className }: { fuentes: readonly Fuente[]; className?: string }) {
    return (
        <p className={className}>
            Fuente:{" "}
            {fuentes.map((fuente, indice) => (
                <span key={fuente.href}>
                    {indice > 0 ? ", " : null}
                    <a href={fuente.href} target="_blank" rel="noreferrer">
                        {fuente.nombre}
                    </a>
                </span>
            ))}
        </p>
    );
}
