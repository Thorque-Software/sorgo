import { useCallback, useEffect, useRef, useState } from "react";
import QrScanner from "qr-scanner";

export type EstadoEscaner = "apagado" | "iniciando" | "activo" | "error";

type Opciones = {
    alLeer: (codigo: string) => void;
};

const SIN_CONTEXTO_SEGURO = "La cámara sólo funciona con HTTPS o en localhost. Abrí la app desde https o desde localhost.";

// La cámara es un recurso del sistema: un solo dueño (este hook) la prende,
// la apaga al desmontar y traduce el error del navegador a algo accionable.
// Qué hacer con el código leído lo decide la pantalla.
export function useEscanerQR({ alLeer }: Opciones) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const escanerRef = useRef<QrScanner | null>(null);
    const alLeerRef = useRef(alLeer);
    const [encendido, setEncendido] = useState(false);
    const [estado, setEstado] = useState<EstadoEscaner>("apagado");
    const [mensaje, setMensaje] = useState<string | null>(null);

    useEffect(() => {
        alLeerRef.current = alLeer;
    }, [alLeer]);

    useEffect(() => {
        if (!encendido) return;

        const video = videoRef.current;
        if (!video) return;

        const escaner = new QrScanner(
            video,
            (resultado) => alLeerRef.current(resultado.data),
            {
                preferredCamera: "environment",
                maxScansPerSecond: 8,
                returnDetailedScanResult: true,
                // Cada frame sin QR "falla": no es un error que haya que mostrar.
                onDecodeError: () => undefined
            }
        );
        escanerRef.current = escaner;

        let cancelado = false;
        escaner
            .start()
            .then(() => {
                if (!cancelado) setEstado("activo");
            })
            .catch((error: unknown) => {
                if (cancelado) return;
                setMensaje(mensajeDeError(error));
                setEstado("error");
                setEncendido(false);
            });

        return () => {
            cancelado = true;
            escaner.destroy();
            escanerRef.current = null;
        };
    }, [encendido]);

    const iniciar = useCallback(() => {
        // Sin contexto seguro el navegador ni siquiera expone getUserMedia: es
        // el caso de abrir la app por IP y HTTP desde el celular.
        if (!window.isSecureContext) {
            setEstado("error");
            setMensaje(SIN_CONTEXTO_SEGURO);
            return;
        }

        setMensaje(null);
        setEstado("iniciando");
        setEncendido(true);
    }, []);

    const detener = useCallback(() => {
        escanerRef.current?.stop();
        setEncendido(false);
        setEstado("apagado");
        setMensaje(null);
    }, []);

    return { videoRef, estado, mensaje, iniciar, detener };
}

// Los nombres son los de la spec de getUserMedia; `qr-scanner` propaga el
// DOMException tal cual.
function mensajeDeError(error: unknown): string {
    const nombre = typeof error === "object" && error !== null && "name" in error ? String((error as { name: unknown }).name) : "";

    if (nombre === "NotAllowedError" || nombre === "SecurityError") {
        return "El navegador bloqueó la cámara. Dale permiso para este sitio y volvé a intentar.";
    }
    if (nombre === "NotFoundError" || nombre === "OverconstrainedError") {
        return "No encontramos una cámara conectada. Podés cargar el código a mano.";
    }
    if (nombre === "NotReadableError" || nombre === "AbortError") {
        return "La cámara está ocupada por otra aplicación. Cerrala y volvé a intentar.";
    }
    if (error instanceof Error && error.message) return error.message;

    return "No pudimos abrir la cámara. Podés cargar el código a mano.";
}
