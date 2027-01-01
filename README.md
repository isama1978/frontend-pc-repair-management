# P.C.R.M

Frontend del gestor de un taller de reparación de PCs: órdenes, clientes, repuestos y usuarios. El nombre es provisorio.

Está hecho con React, TypeScript, Vite, MUI y Redux Toolkit (RTK Query). El backend está en [pc-repair-management](https://github.com/isama1978/pc-repair-management).

**En desarrollo.** El avance está en el [plan de implementación](docs/plan-implementacion.md).

## Cómo levantarlo

Requiere Node 24 y el backend en `http://localhost:3000`. Para usar otra dirección, copiar `.env.example` como `.env.local` y cambiarla.

```bash
npm install
npm run dev
```

## Controles

```bash
npm run lint
npm run test
npm run build
npm run size
```

`size` mide el JavaScript que dejó `build` y falla si supera el límite de `package.json`.

Cada pull request pasa estos controles y una revisión de las dependencias que agrega. Lo que entra a `main` se publica en GitHub Pages ([cómo funciona](docs/pipeline-para-ia.md)).

`npm run build` usa el backend de `.env.production`, que es el de la demo.

## Documentación

- [Guía del backend](docs/guia-frontend.md): reglas del negocio y contrato de la API.
- [Guía de estilos](docs/guia-estilos.md): diseño visual.
- [Plan de implementación](docs/plan-implementacion.md): historias de usuario y decisiones.
