import { useContext } from "react";
import { TurneroContext } from "./TurneroContext";

export function useTurnero() {
    const contexto = useContext(TurneroContext);
    if (!contexto) {
        throw new Error("useTurnero debe usarse dentro de TurneroProvider.");
    }
    return contexto;
}
