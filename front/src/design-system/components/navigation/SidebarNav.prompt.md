Use `SidebarNav` as the app's only primary navigation. Mix `{section}` dividers with link items,
and give each item an `href` so it is a real link (`aria-current="page"` marks the active one).

```jsx
<SidebarNav value={view} onChange={(v) => navigate('/' + v)} items={[
  {value:'inicio',label:'Inicio',icon:'layout-dashboard',href:'/inicio'},
  {section:'Catálogo'},
  {value:'libros',label:'Libros',icon:'book-open',badge:168,href:'/libros'},
]} footer={<SessionUser name={user.username} onLogout={logout} />} />
```

Below 768 px it turns into a bottom tab bar by itself: five items at most, short labels (one word),
and the footer hides, so logout needs another home on phones (an account menu in `Topbar`'s
`user` slot). The layout must reserve `calc(var(--height-tabbar) + env(safe-area-inset-bottom))`
at the bottom of the content below 768 px.
