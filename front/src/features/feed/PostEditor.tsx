import { useId, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { Button, Field, Textarea } from "../../design-system";

type PostEditorProps = {
    /** Texto actual del posteo, como punto de partida de la corrección. */
    initialText: string;
    onSave: (text: string) => void;
    onCancel: () => void;
};

// Corrección en la misma tarjeta, sin modal: se sigue viendo el posteo que se
// está editando y su autor. Sólo se guarda con texto —vacío o con espacios
// queda igual que en el alta (PostComposer)— y Escape cancela sin tocar nada.
export function PostEditor({ initialText, onSave, onCancel }: PostEditorProps) {
    const textareaId = useId();
    const [text, setText] = useState(initialText);

    const canSave = text.trim().length > 0;

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!canSave) return;
        onSave(text.trim());
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === "Escape") onCancel();
    };

    return (
        <form
            onSubmit={handleSubmit}
            noValidate
            style={{
                marginTop: "var(--space-2)",
                display: "flex",
                flexDirection: "column",
                gap: "var(--space-2)"
            }}
        >
            <Field label="Editar posteo" htmlFor={textareaId}>
                <Textarea
                    id={textareaId}
                    rows={3}
                    autoFocus
                    value={text}
                    onKeyDown={handleKeyDown}
                    onChange={(e) => setText(e.target.value)}
                />
            </Field>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--space-2)" }}>
                <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
                    Cancelar
                </Button>
                <Button type="submit" size="sm" iconStart="check" disabled={!canSave}>
                    Guardar cambios
                </Button>
            </div>
        </form>
    );
}
