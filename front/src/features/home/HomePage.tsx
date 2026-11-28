import { RouteSign, Topbar } from "../../design-system";
import { AccountMenu } from "../../layout/AccountMenu";
import { PageBody } from "../../layout/PageBody";

// shortcut: pantalla vacía hasta que exista el módulo de viajes en el back; ahí pasa a ser el inicio del camionero.
export function HomePage() {
    return (
        <>
            <Topbar title="Viajes" user={<AccountMenu />} />
            <PageBody>
                <RouteSign
                    tone="servicio"
                    destination="Sin viaje asignado"
                    detail="Cuando el transporte te asigne uno, vas a ver acá el viaje, el turno y la ruta."
                />
            </PageBody>
        </>
    );
}
