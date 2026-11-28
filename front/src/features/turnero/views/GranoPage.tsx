import { Topbar } from "../../../design-system";
import { PageBody } from "../../../layout/PageBody";
import { StockDelSilo } from "../components/StockDelSilo";

// El grano del silo es otra tarea que los turnos: la portería mira acá
// cuánto hay y cuánto viene, sin mezclarlo con la grilla del día.
export function GranoPage() {
    return (
        <>
            <Topbar breadcrumb="Portería" title="Grano en el silo" />
            <PageBody>
                <StockDelSilo />
            </PageBody>
        </>
    );
}
