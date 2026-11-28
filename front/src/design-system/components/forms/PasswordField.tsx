import React from 'react';
import { Field } from './Field';
import { Input } from './Input';
import { IconButton } from '../core/IconButton';

/** Contraseña: `Field` + `Input` del sistema con el botón de mostrar/ocultar superpuesto. */
export interface PasswordFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  id: string;
  label?: React.ReactNode;
  /** Texto de ayuda; se oculta cuando hay `error`. */
  hint?: React.ReactNode;
  /** Mensaje de error del campo (marca el control como inválido). */
  error?: React.ReactNode;
  required?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

// Campo de contraseña: el Field + Input del sistema más el botón de
// mostrar/ocultar superpuesto. Vive acá y no en cada pantalla porque todo
// formulario con contraseña necesita las tres piezas juntas: control
// enmascarado, revelado a pedido y etiqueta/error consistentes.
//
// El botón se superpone en vez de usar `suffix` del Input para no heredar el
// tratamiento mono (el sufijo es para unidades: ARS, %).
const CONTROL_HEIGHT: Record<string, string> = { sm:'var(--height-control-sm)', md:'var(--height-control)', lg:'var(--height-control-lg)' };

export function PasswordField({ id, label, hint, error, required, size = 'md', style, ...rest }: PasswordFieldProps) {
  const [visible, setVisible] = React.useState(false);
  const invalid = Boolean(error);
  // El botón es un cuadrado del alto del control: en el teléfono el token sube a 44px y el blanco de toque con él.
  const reveal = CONTROL_HEIGHT[size] || CONTROL_HEIGHT.md;

  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={id} style={style}>
      <div style={{ position: 'relative' }}>
        <Input
          id={id}
          size={size}
          type={visible ? 'text' : 'password'}
          invalid={invalid}
          aria-invalid={invalid || undefined}
          style={{ paddingRight: reveal }}
          {...rest}
        />
        <IconButton
          icon={visible ? 'eye-off' : 'eye'}
          label={visible ? 'Ocultar la contraseña' : 'Mostrar la contraseña'}
          aria-pressed={visible}
          onClick={() => setVisible(v => !v)}
          style={{ position: 'absolute', top: 0, right: 0, width: reveal, height: reveal }}
        />
      </div>
    </Field>
  );
}
