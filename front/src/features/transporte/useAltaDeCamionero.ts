import { useState } from "react";
import { crearChofer } from "../../api/choferes";
import type { ChoferResumen, NuevoChofer } from "../../api/choferes";
import { getErrorMessage } from "../../lib/errors";
import { useToast } from "../../notifications/ToastProvider";

export type AltaDeCamioneroDeps = {
    alCrear: (chofer: ChoferResumen) => void;
};

// El alta es una sola acción de punta a punta: manda el form, avisa cómo
// entró el camionero y deja que la pantalla refresque la lista.
export function useAltaDeCamionero({ alCrear }: AltaDeCamioneroDeps) {
    const { showToast } = useToast();
    const [enviando, setEnviando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const crear = async (body: NuevoChofer) => {
        setError(null);
        setEnviando(true);

        try {
            const { data } = await crearChofer(body);
            showToast("success", `${data.nombre} ${data.apellido} ya puede entrar a la app.`);
            alCrear(data);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setEnviando(false);
        }
    };

    return { enviando, error, crear };
}
