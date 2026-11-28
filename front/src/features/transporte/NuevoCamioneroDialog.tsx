import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Alert, Button, Dialog, Field, Input, PasswordField } from "../../design-system";
import type { NuevoChofer } from "../../api/choferes";
import { PASSWORD_RULE, validateEmail, validatePassword } from "../auth/validation";
import { useAltaDeCamionero } from "./useAltaDeCamionero";

type Errores = Partial<Record<keyof NuevoChofer, string>>;

const VACIO: NuevoChofer = { nombre: "", apellido: "", dni: "", cuit: "", email: "", password: "" };

const ID_DEL_FORM = "nuevo-camionero";

// Sólo la primera barrera: el back sigue siendo el que decide si el DNI se
// repite en la empresa o si el email ya tiene cuenta.
function validar(form: NuevoChofer): Errores {
    const errores: Errores = {};
    if (!form.nombre.trim()) errores.nombre = "Escribí el nombre.";
    if (!form.apellido.trim()) errores.apellido = "Escribí el apellido.";
    if (!/^\d{7,8}$/.test(form.dni.trim())) errores.dni = "El DNI tiene 7 u 8 dígitos, sin puntos.";
    if (!/^\d{11}$/.test(form.cuit.trim())) errores.cuit = "El CUIT tiene 11 dígitos, sin guiones.";

    const email = validateEmail(form.email);
    if (email) errores.email = email;
    const password = validatePassword(form.password);
    if (password) errores.password = password;

    return errores;
}

const CAMPOS_EN_DOS_COLUMNAS = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
    gap: "var(--space-4)"
} as const;

export type NuevoCamioneroDialogProps = {
    onClose: () => void;
    onCreado: () => void;
};

export function NuevoCamioneroDialog({ onClose, onCreado }: NuevoCamioneroDialogProps) {
    const { enviando, error, crear } = useAltaDeCamionero({ alCrear: onCreado });
    const [form, setForm] = useState<NuevoChofer>(VACIO);
    const [errores, setErrores] = useState<Errores>({});

    const cambiar = (campo: keyof NuevoChofer) => (event: ChangeEvent<HTMLInputElement>) => {
        const { value } = event.target;
        setForm((actual) => ({ ...actual, [campo]: value }));
        setErrores((actual) => ({ ...actual, [campo]: undefined }));
    };

    const enviar = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const problemas = validar(form);
        setErrores(problemas);
        if (Object.keys(problemas).length > 0) return;

        crear({
            nombre: form.nombre.trim(),
            apellido: form.apellido.trim(),
            dni: form.dni.trim(),
            cuit: form.cuit.trim(),
            email: form.email.trim().toLowerCase(),
            password: form.password
        });
    };

    return (
        <Dialog
            title="Nuevo camionero"
            description="Le creamos la cuenta con la que va a entrar a ver sus viajes."
            onClose={onClose}
            width={560}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={enviando}>
                        Cancelar
                    </Button>
                    <Button type="submit" form={ID_DEL_FORM} loading={enviando}>
                        Crear camionero
                    </Button>
                </>
            }
        >
            <form id={ID_DEL_FORM} onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                {error ? (
                    <Alert tone="error" title="No se pudo crear el camionero">
                        {error}
                    </Alert>
                ) : null}

                <div style={CAMPOS_EN_DOS_COLUMNAS}>
                    <Field label="Nombre" htmlFor="chofer-nombre" required error={errores.nombre}>
                        <Input
                            id="chofer-nombre"
                            value={form.nombre}
                            onChange={cambiar("nombre")}
                            invalid={Boolean(errores.nombre)}
                            autoFocus
                            autoComplete="off"
                        />
                    </Field>
                    <Field label="Apellido" htmlFor="chofer-apellido" required error={errores.apellido}>
                        <Input
                            id="chofer-apellido"
                            value={form.apellido}
                            onChange={cambiar("apellido")}
                            invalid={Boolean(errores.apellido)}
                            autoComplete="off"
                        />
                    </Field>
                </div>

                <div style={CAMPOS_EN_DOS_COLUMNAS}>
                    <Field label="DNI" htmlFor="chofer-dni" required error={errores.dni}>
                        <Input
                            id="chofer-dni"
                            value={form.dni}
                            onChange={cambiar("dni")}
                            invalid={Boolean(errores.dni)}
                            inputMode="numeric"
                            maxLength={8}
                            autoComplete="off"
                        />
                    </Field>
                    <Field label="CUIT" htmlFor="chofer-cuit" required error={errores.cuit}>
                        <Input
                            id="chofer-cuit"
                            value={form.cuit}
                            onChange={cambiar("cuit")}
                            invalid={Boolean(errores.cuit)}
                            inputMode="numeric"
                            maxLength={11}
                            autoComplete="off"
                        />
                    </Field>
                </div>

                <Field label="Email" htmlFor="chofer-email" required error={errores.email} hint="Con este email inicia sesión.">
                    <Input
                        id="chofer-email"
                        type="email"
                        value={form.email}
                        onChange={cambiar("email")}
                        invalid={Boolean(errores.email)}
                        autoComplete="off"
                    />
                </Field>

                <PasswordField
                    id="chofer-password"
                    label="Contraseña inicial"
                    hint={PASSWORD_RULE}
                    required
                    error={errores.password}
                    value={form.password}
                    onChange={cambiar("password")}
                    autoComplete="new-password"
                />
            </form>
        </Dialog>
    );
}
