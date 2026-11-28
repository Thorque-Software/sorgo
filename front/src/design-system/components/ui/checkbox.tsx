import * as React from "react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"
import { Icon } from "../core/Icon"
import "./ui.css"

// Generado con `bunx shadcn@latest add checkbox` (radix-nova); el aspecto vive en ui.css.
function Checkbox({ ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root data-slot="checkbox" {...props}>
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator">
        <Icon name="check" size={14} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
