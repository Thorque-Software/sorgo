import { Card, EmptyState, Topbar } from "../../design-system";
import { AccountMenu } from "../../layout/AccountMenu";
import { PageBody } from "../../layout/PageBody";

// shortcut: pantalla vacía hasta que exista el módulo de viajes en el back; ahí pasa a ser el inicio del camionero.
export function HomePage() {
    return (
        <>
            <Topbar title="Viajes" user={<AccountMenu />} />
            <PageBody>
                <Card>
                    <EmptyState
                        icon="truck"
                        title="Todavía no tenés viajes"
                        description="Cuando el transporte te asigne uno, lo vas a ver acá con el turno y la ruta."
                    />
                </Card>
            </PageBody>
        </>
    );
}
