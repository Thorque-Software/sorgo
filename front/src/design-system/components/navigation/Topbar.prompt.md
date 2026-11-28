Use `Topbar` once per screen, at the top of the content column beside `SidebarNav`.

```jsx
<Topbar title="Viajes" search="Buscar por destino, acopio o CTG"
  actions={<Button size="sm" iconStart="plus">Nuevo viaje</Button>} user={<AccountMenu />} />
```

For a screen one level down, pass `onBack` (and `backLabel`) instead of a "Volver" button in
`actions`: on a phone the chevron is the only control that fits beside the title.
