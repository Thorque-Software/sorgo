import { useState } from "react";
import type { FormEvent } from "react";
import { Avatar, Button, Card, Field, Textarea } from "../../design-system";
import { useAuth } from "../../auth/AuthContext";

type PostComposerProps = {
    onSubmit: (text: string) => void;
};

// Sólo se publica con texto: mientras el campo esté vacío o tenga únicamente
// espacios, el botón queda deshabilitado y el submit no avanza.
export function PostComposer({ onSubmit }: PostComposerProps) {
    const { user } = useAuth();
    const [text, setText] = useState("");
    const [error, setError] = useState<string | null>(null);

    const canPublish = text.trim().length > 0;

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!canPublish) {
            setError("Escribí algo para publicar.");
            return;
        }
        onSubmit(text.trim());
        setText("");
        setError(null);
    };

    return (
        <Card>
            <form
                onSubmit={handleSubmit}
                noValidate
                style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}
            >
                <div style={{ display: "flex", gap: "var(--space-3)", alignItems: "flex-start" }}>
                    <Avatar name={user?.username ?? ""} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <Field htmlFor="post-text" error={error}>
                            <Textarea
                                id="post-text"
                                rows={3}
                                placeholder="¿Qué querés compartir con la comunidad?"
                                value={text}
                                invalid={Boolean(error)}
                                onChange={(e) => {
                                    setText(e.target.value);
                                    if (error) setError(null);
                                }}
                            />
                        </Field>
                    </div>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <Button type="submit" iconStart="plus" disabled={!canPublish}>
                        Publicar
                    </Button>
                </div>
            </form>
        </Card>
    );
}
