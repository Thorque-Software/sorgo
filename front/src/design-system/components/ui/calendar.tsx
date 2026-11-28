import * as React from "react"
import { DayPicker } from "react-day-picker"
import { Icon } from "../core/Icon"
import "./ui.css"

const CHEVRON_ICON = { left: "chevron-left", right: "chevron-right", up: "chevron-down", down: "chevron-down" } as const

// Generado con `bunx shadcn@latest add calendar` (radix-nova) y reducido: los días y la navegación se
// pintan desde ui.css sobre las clases rdp-* de react-day-picker, sin el Button de shadcn, para no
// tener un segundo botón paralelo al del sistema.
function Calendar({ showOutsideDays = true, components, ...props }: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      components={{
        Root: ({ rootRef, ...rootProps }) => <div data-slot="calendar" ref={rootRef} {...rootProps} />,
        Chevron: ({ orientation = "left" }) => <Icon name={CHEVRON_ICON[orientation]} size={18} />,
        ...components,
      }}
      {...props}
    />
  )
}

export { Calendar }
