import { useEffect, useRef, useState } from "react";
import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { addDays, firstOfMonth, monthWeeks, sameMonth, shiftMonth, weekStart } from "./calendarMonthDates";
import "./CalendarMonth.css";

/**
 * Month grid for screens where each day carries its own content (turnos, cupos): seven equal columns
 * from Monday, weekday header, today in a green disc, the chosen day outlined in route green and the
 * neighbour months' days muted. Arrow keys move a day or a week, Home and End go to the week's edges,
 * PageUp and PageDown change month, Enter or Space picks. Dates are yyyy-mm-dd strings.
 */
export interface CalendarMonthProps extends Omit<HTMLAttributes<HTMLTableElement>, "onSelect"> {
    /** Any date inside the month on show. */
    month: string;
    selected?: string;
    today?: string;
    onSelect: (date: string) => void;
    /** Called with the date the keyboard or a click moved to when it falls in another month. */
    onMonthChange: (date: string) => void;
    /** Content under the day number. Hide parts on phones with your own CSS: cells shrink to 44 px there. */
    renderDay?: (date: string) => ReactNode;
    /** Words added to the day's accessible name, e.g. "3 turnos, 37 libres". */
    dayLabel?: (date: string) => string;
    /** Days drawn sunken, like a closed day. They stay selectable. */
    isDayOff?: (date: string) => boolean;
}

const WEEKDAY_SHORT = new Intl.DateTimeFormat("es-AR", { weekday: "short", timeZone: "UTC" });
const WEEKDAY_LONG = new Intl.DateTimeFormat("es-AR", { weekday: "long", timeZone: "UTC" });
const FULL_DATE = new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const asDate = (date: string) => new Date(`${date}T12:00:00Z`);

const KEY_MOVES: Record<string, (date: string) => string> = {
    ArrowLeft: (date) => addDays(date, -1),
    ArrowRight: (date) => addDays(date, 1),
    ArrowUp: (date) => addDays(date, -7),
    ArrowDown: (date) => addDays(date, 7),
    Home: (date) => weekStart(date),
    End: (date) => addDays(weekStart(date), 6),
    PageUp: (date) => shiftMonth(date, -1),
    PageDown: (date) => shiftMonth(date, 1),
};

export function CalendarMonth({ month, selected, today, onSelect, onMonthChange, renderDay, dayLabel, isDayOff, className, ...rest }: CalendarMonthProps) {
    const [focused, setFocused] = useState(selected ?? today ?? firstOfMonth(month));
    const moveFocus = useRef(false);
    const table = useRef<HTMLTableElement>(null);
    const weeks = monthWeeks(month);
    // Roving tabindex: una sola celda del mes recibe Tab; si el mes cambió desde afuera, cae en la elegida o en el día 1.
    const tabStop = sameMonth(focused, month) ? focused : selected && sameMonth(selected, month) ? selected : firstOfMonth(month);

    useEffect(() => {
        if (!moveFocus.current) return;
        moveFocus.current = false;
        table.current?.querySelector<HTMLButtonElement>(`[data-date="${tabStop}"]`)?.focus();
    });

    function onKeyDown(event: KeyboardEvent<HTMLTableElement>) {
        const move = KEY_MOVES[event.key];
        if (!move) return;
        event.preventDefault();
        const next = move(tabStop);
        setFocused(next);
        moveFocus.current = true;
        if (!sameMonth(next, month)) onMonthChange(next);
    }

    function pick(date: string) {
        setFocused(date);
        onSelect(date);
        if (!sameMonth(date, month)) onMonthChange(date);
    }

    return (
        <table {...rest} ref={table} role="grid" className={"ds-calendar-month" + (className ? " " + className : "")} onKeyDown={onKeyDown}>
            <thead>
                <tr>
                    {weeks[0].map((date) => (
                        <th key={date} scope="col" abbr={WEEKDAY_LONG.format(asDate(date))}>
                            {WEEKDAY_SHORT.format(asDate(date)).replace(".", "")}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {weeks.map((week) => (
                    <tr key={week[0]}>
                        {week.map((date) => {
                            const extra = dayLabel?.(date);
                            return (
                                <td
                                    key={date}
                                    role="gridcell"
                                    aria-selected={date === selected}
                                    data-outside={sameMonth(date, month) ? undefined : ""}
                                    data-today={date === today ? "" : undefined}
                                    data-off={isDayOff?.(date) ? "" : undefined}
                                >
                                    <button
                                        type="button"
                                        className="ds-calendar-month__day"
                                        data-date={date}
                                        tabIndex={date === tabStop ? 0 : -1}
                                        aria-current={date === today ? "date" : undefined}
                                        aria-label={FULL_DATE.format(asDate(date)) + (date === today ? ", hoy" : "") + (extra ? `. ${extra}` : "")}
                                        onClick={() => pick(date)}
                                    >
                                        <span className="ds-calendar-month__number" aria-hidden="true">{Number(date.slice(8))}</span>
                                        {renderDay ? <span className="ds-calendar-month__content" aria-hidden="true">{renderDay(date)}</span> : null}
                                    </button>
                                </td>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
