import { KmPosts } from "../../design-system";
import { KM_TOTAL, MOJONES, type Tramo } from "./contenido";

// Sobre el hero y la descarga ya hay mojones o controles propios: la barra se esconde para no repetirlos.
const TRAMOS_SIN_BARRA = ["inicio", "descarga"];

export function BarraDeViaje({ tramo }: { tramo: Tramo }) {
    return (
        <div className="landing-viaje" data-visible={!TRAMOS_SIN_BARRA.includes(tramo.id)} aria-hidden="true">
            <div className="landing-viaje__mojones">
                <KmPosts total={KM_TOTAL} posts={MOJONES} current={tramo.km} currentLabel={tramo.etiqueta} />
            </div>
        </div>
    );
}
