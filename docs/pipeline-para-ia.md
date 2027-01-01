# Pipeline CI/CD del frontend: instrucciones de implementación

- **Proyecto:** frontend del gestor de taller (React + Vite + MUI), publicado en GitHub Pages.
- **Para quién:** la IA que trabaja en el repositorio del frontend. Lo marcado como "Mauro" se hace a mano en GitHub.
- **Fecha:** 01/01/2027.

## 1. Objetivo

Reemplazar `.github/workflows/deploy.yml`, que hace todo en un solo job, por un pipeline con cuatro jobs:

| Job (nombre del check) | Cuándo corre | Qué garantiza |
|---|---|---|
| `Calidad` | PR y `main` | Lint y tests correctos |
| `Build` | PR y `main` | Compila y no supera el peso máximo |
| `Dependencias` | Solo PR | El PR no agrega dependencias con vulnerabilidades altas o críticas |
| `Publicar` | Solo `main`, si `Calidad` y `Build` pasaron | Publica el sitio y comprueba que responde |

Crear todo en una rama y un PR, sin tocar `main` directamente.

## 2. Antes de escribir: revisar el repositorio

Informar a Mauro lo que no coincida, en lugar de suponerlo.

1. `package.json` tiene los scripts `lint`, `test` y `build`, y `package-lock.json` está versionado.
2. `build` controla los tipos si el proyecto usa TypeScript (`tsc -b && vite build`). Vite por sí solo no los controla.
3. `lint` no usa `--fix`: en CI ocultaría errores.
4. `test` ejecuta tests reales. No agregar `--passWithNoTests`: daría verde sin probar nada.
5. `base` en `vite.config` es `'/<nombre-del-repo>/'` si el sitio vive en `usuario.github.io/<repo>/`. Si se usa `BrowserRouter`, su `basename` es `import.meta.env.BASE_URL`.
6. Si se usa `BrowserRouter`, recargar una ruta interna en GitHub Pages da 404. Agregar al job `Build`, después de `Compilar`, un paso con `run: cp dist/index.html dist/404.html`. Con `HashRouter` no hace falta.

## 3. Archivos

### 3.1 `.github/workflows/ci-cd.yml` (nuevo)

Borrar `.github/workflows/deploy.yml` en el mismo PR. Si quedan los dos, el sitio se publica dos veces.

```yaml
name: CI/CD

on:
  pull_request:
  push:
    branches: [main]
  workflow_dispatch:

# Permiso mínimo para todos los jobs; "publicar" pide el suyo aparte.
permissions:
  contents: read

# En un PR, un commit nuevo cancela la corrida anterior. En main no se cancela nada en curso.
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  calidad:
    name: Calidad
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - name: Descargar el código
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false

      - name: Instalar Node.js
        uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version: 24
          cache: npm

      - name: Instalar dependencias
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Tests
        run: npm run test

  build:
    name: Build
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - name: Descargar el código
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false

      - name: Instalar Node.js
        uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version: 24
          cache: npm

      - name: Instalar dependencias
        run: npm ci

      - name: Compilar
        run: npm run build

      - name: Controlar el peso
        run: npm run size

      # Se guarda el sitio compilado para publicar exactamente lo que se controló.
      - name: Guardar el sitio
        if: github.ref == 'refs/heads/main'
        uses: actions/upload-pages-artifact@184611a949513b20f61dfa428290541c8711cfdf # v5.0.1
        with:
          path: dist

  dependencias:
    name: Dependencias
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - name: Descargar el código
        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false

      - name: Buscar vulnerabilidades en lo que agrega el PR
        uses: actions/dependency-review-action@bbc44d14a204704ccc493733616cd1e93a0321ec # v5.0.1
        with:
          fail-on-severity: high

  publicar:
    name: Publicar
    if: github.ref == 'refs/heads/main'
    needs: [calidad, build]
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Publicar en GitHub Pages
        id: deployment
        uses: actions/deploy-pages@368f82528645a54fb793d4d04e342629a3f51346 # v5.0.1

      - name: Comprobar que el sitio responde
        env:
          SITE_URL: ${{ steps.deployment.outputs.page_url }}
        run: curl --fail --silent --show-error --location --retry 5 --retry-all-errors --retry-delay 5 --output /dev/null "$SITE_URL"
```

### 3.2 `.github/dependabot.yml` (nuevo)

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    cooldown:
      default-days: 7
    groups:
      menores:
        update-types: [minor, patch]

  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
    cooldown:
      default-days: 7
    groups:
      actions:
        patterns: ["*"]
```

### 3.3 `.env.production` (nuevo)

```
VITE_API_BASE_URL=https://pc-repair-management.onrender.com
```

- Reemplaza al secret `VITE_API_BASE_URL`. Vite copia las variables `VITE_*` dentro del JavaScript publicado, así que esta URL es pública de todos modos.
- Comprobar que `.gitignore` no lo excluya. Si excluye `.env*`, agregar la excepción `!.env.production`.
- **No poner nunca una clave en una variable `VITE_*`.**
- No definir `VITE_API_BASE_URL` en el workflow: un valor vacío le gana al archivo y el sitio se publica sin la URL de la API, sin ningún error.

### 3.4 Control de peso, en `package.json`

```bash
npm install --save-dev size-limit @size-limit/file
```

Agregar el script `"size": "size-limit"` y esta configuración:

```json
"size-limit": [
  {
    "name": "JavaScript",
    "path": "dist/assets/*.js",
    "limit": "250 kB",
    "gzip": true
  }
]
```

El límite suma todos los archivos JavaScript, comprimidos con gzip. Una prueba mínima con React, React Router y algunos componentes de MUI pesó unos 150 kB. Ejecutar `npm run build && npm run size` y ajustar el límite a **un 20 % más que el peso real**. Si más adelante se supera, primero buscar la causa; subir el límite es una decisión que se explica en el PR.

## 4. Reglas que no se deben romper

- Cada acción se fija a un **SHA completo**, con la versión en un comentario. No cambiarlo por `@v7`. Dependabot actualiza ambos.
- El permiso general es `contents: read`. Un permiso mayor se pide solo en el job que lo necesita.
- No usar `pull_request_target`.
- No escribir `${{ github.event... }}` dentro de un `run`: se pasa por `env`, porque el título de un PR puede contener comandos.
- No cambiar los `name` de los jobs sin avisar a Mauro: las reglas de `main` los buscan por ese nombre.
- No desactivar un test ni una regla de lint para que el check pase.

## 5. Verificación

Antes de abrir el PR, localmente:

```bash
npm ci
npm run lint
npm run test
npm run build
npm run size
```

En el PR deben aparecer `Calidad`, `Build` y `Dependencias` en verde, y `Publicar` omitido. Después del merge, `Publicar` corre en `main` y muestra la URL del sitio.

## 6. Lo que hace Mauro en GitHub

**Antes del merge:**

1. *Settings → Pages → Source*: elegir **GitHub Actions**.
2. *Settings → Environments → github-pages*, si existe: en *Deployment branches and tags*, permitir `main`. Si solo figura `gh-pages`, la publicación se rechaza.

**Después del primer despliegue correcto:**

3. *Settings → Rulesets → New branch ruleset*, con estado **Active** y la rama por defecto como destino:
   - Exigir un pull request antes del merge, con **0 aprobaciones**: GitHub no deja aprobar un PR propio.
   - Exigir los checks `Calidad`, `Build` y `Dependencias`.
   - Exigir que la rama esté actualizada con `main`.
   - Impedir el borrado y el *force push*.
4. *Settings → Advanced Security*: activar las alertas y actualizaciones de seguridad de Dependabot, CodeQL con la configuración **Default** y la protección de secretos al hacer push.
5. Borrar el secret `VITE_API_BASE_URL` y la rama `gh-pages`, que ya no se usan.

`Dependencias` y los rulesets gratuitos requieren un **repositorio público**.
