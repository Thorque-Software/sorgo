import type { HTMLAttributes, ReactNode } from "react";

/** The workhorse for lists: rutas, choferes, papeles, turnos. Micro-caps header, hairline rows, no zebra. */
export interface TableColumn<R> {
  header: ReactNode;
  /** Row property to read when `cell` is not given. */
  key?: keyof R & string;
  /** Custom renderer for Badges, buttons or composed cells. */
  cell?: (row: R, index: number) => ReactNode;
  align?: "left" | "right" | "center";
  width?: number | string;
  /** JetBrains Mono, for codes like CTG or patentes. */
  mono?: boolean;
  muted?: boolean;
  /** Allow the cell to wrap (default: nowrap). */
  wrap?: boolean;
}

export interface TableProps<R> extends HTMLAttributes<HTMLDivElement> {
  columns: TableColumn<R>[];
  rows: R[];
  dense?: boolean;
  rowKey: (row: R, index: number) => string | number;
  onRowClick?: (row: R, index: number) => void;
  /** Message shown when `rows` is empty. */
  empty?: ReactNode;
}

// En el teléfono la tabla scrollea de costado dentro de su caja: la página nunca se ensancha.
export function Table<R>({ columns, rows, dense, rowKey, onRowClick, empty, style, ...rest }: TableProps<R>) {
  const pad = dense ? "8px 12px" : "11px 16px";
  return (
    <div style={{ overflowX: "auto", ...style }} {...rest}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-body)", fontSize: "var(--text-sm)" }}>
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th
                key={index}
                style={{
                  textAlign: column.align ?? "left", padding: pad, whiteSpace: "nowrap",
                  fontSize: "var(--text-xs)", fontWeight: "var(--weight-semibold)",
                  letterSpacing: "var(--tracking-caps)", textTransform: "uppercase",
                  color: "var(--text-muted)", background: "var(--asfalto-50)",
                  borderBottom: "1px solid var(--border-subtle)", width: column.width,
                }}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} style={{ padding: "var(--space-10)", textAlign: "center", color: "var(--text-muted)" }}>{empty ?? "Sin registros"}</td>
            </tr>
          ) : (
            rows.map((row, rowIndex) => (
              <tr
                key={rowKey(row, rowIndex)}
                onClick={onRowClick ? () => onRowClick(row, rowIndex) : undefined}
                style={{ cursor: onRowClick ? "pointer" : "default" }}
              >
                {columns.map((column, columnIndex) => (
                  <td
                    key={columnIndex}
                    style={{
                      padding: pad, textAlign: column.align ?? "left",
                      borderBottom: "1px solid var(--border-subtle)",
                      color: column.muted ? "var(--text-muted)" : "var(--text-body)",
                      fontFamily: column.mono ? "var(--font-mono)" : "inherit",
                      fontVariantNumeric: column.align === "right" ? "tabular-nums" : undefined,
                      whiteSpace: column.wrap ? "normal" : "nowrap",
                    }}
                  >
                    {column.cell ? column.cell(row, rowIndex) : column.key ? String(row[column.key] ?? "") : null}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
