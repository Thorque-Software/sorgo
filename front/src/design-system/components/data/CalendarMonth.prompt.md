Use `CalendarMonth` when a screen picks a day and every day shows its own data (turnos del día, cupos libres). For a date field inside a form, use `DatePicker`.

```jsx
<CalendarMonth
  month={mes}
  selected={fecha}
  today={hoy}
  onSelect={setFecha}
  onMonthChange={setMes}
  isDayOff={(fecha) => !dias[fecha]?.habilitado}
  dayLabel={(fecha) => `${cantidad(fecha)} turnos`}
  renderDay={(fecha) => <Ocupacion fecha={fecha} />}
  aria-labelledby="titulo-del-mes"
/>
```

The parent owns the month (`month`) and draws the title and the previous, next and "Hoy" controls; `shiftMonth`, `addDays` and `weekStart` from the barrel do the date steps. Name the grid with `aria-labelledby` pointing at that title. `renderDay` content is hidden from screen readers, so put the same facts in words in `dayLabel`. Under 768 px the cells shrink to about 46 by 56 px: show a count or a dot there and hide longer text with your own class.
