Use `Dialog` for short, self-contained tasks. Anything longer than ~6 fields becomes its own screen.

```jsx
<Dialog open={open} title="Cargar papel" onClose={close} footer={<><Button variant="secondary" onClick={close}>Cancelar</Button><Button>Guardar</Button></>}> … </Dialog>
```

It renders in the browser's top layer, so it can live anywhere in the tree. On desktop it is centred; under 640 px it is a bottom sheet and the footer buttons stack full width, primary on top. Pass `onClose` unless the user must answer: without it Escape and the backdrop do nothing.
