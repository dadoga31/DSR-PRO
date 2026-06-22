# DSR Pro · Suite CAD de Seguridad Técnica

Aplicación web profesional para el diseño de planos de seguridad (CCTV, Intrusión,
Detección de Incendios y Control de Accesos), con precisión tipo CAD: lienzo infinito,
zoom/paneo fluido, rejilla magnética, calibración a escala real y campos de visión (FoV)
interactivos para cámaras.

![stack](https://img.shields.io/badge/React-18-61dafb) ![stack](https://img.shields.io/badge/TypeScript-5-3178c6) ![stack](https://img.shields.io/badge/Tailwind-3-38bdf8) ![stack](https://img.shields.io/badge/Konva-9-0d83cd)

## ▶️ Arranque

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build de producción (tsc + vite)
npm run typecheck  # validación de tipos
```

> Sin las variables de Firebase configuradas, la app arranca y muestra una
> pantalla indicando qué falta. Configúralas para activar el login (ver abajo).

## 🔐 Autenticación y datos en la nube (Firebase)

Cada usuario inicia sesión con **email + contraseña** y ve **solo sus** clientes,
proyectos y planos desde cualquier dispositivo. Los datos viven en **Cloud
Firestore**, protegidos por **reglas de seguridad**: un documento bajo
`users/{uid}/…` solo es accesible por su dueño autenticado.

**Puesta en marcha (una sola vez):**

1. Crea un proyecto gratis en [console.firebase.google.com](https://console.firebase.google.com) → **Añadir proyecto**.
2. **Authentication → Sign-in method** → habilita **Email/Password** (el primero, no el de enlace).
3. **Firestore Database → Crear base de datos** (modo *producción*, la región que quieras).
4. **Firestore → Reglas** → pega el contenido de [`firebase/firestore.rules`](firebase/firestore.rules) → **Publicar**.
5. **Project Settings ⚙️ → General → Tus apps → `</>` (Web)**: registra una app web y copia el objeto `firebaseConfig`.
6. Crea un archivo `.env` (copia de [`.env.example`](.env.example)) con esos valores:
   ```
   VITE_FIREBASE_API_KEY=AIza...
   VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=tu-proyecto
   VITE_FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=000000000000
   VITE_FIREBASE_APP_ID=1:000000000000:web:abc123
   ```
7. `npm run dev` y entra en `Crear cuenta`.

> Los valores de `firebaseConfig` son **públicos** (van en el navegador): es
> seguro exponerlos. La seguridad real la imponen las reglas de Firestore (paso 4).
>
> **Verificación de email (opcional):** con email/contraseña, Firebase inicia
> sesión al registrarse sin exigir verificación. Si quieres obligar a verificar
> el correo, es un añadido posterior (enviar email de verificación + comprobar
> `emailVerified`). Por defecto la app entra directa tras el registro.
>
> **Imagen de fondo:** Firestore limita cada documento a 1 MiB, así que las
> imágenes de plano grandes se reescalan/recomprimen automáticamente al cargarlas
> para que quepan. Si en el futuro necesitas máxima resolución, se puede mover la
> imagen a Firebase Storage (requiere el plan Blaze).

## 🚀 Despliegue en Vercel

1. Sube el repo a GitHub e impórtalo en [vercel.com](https://vercel.com) (framework **Vite**, detectado automáticamente).
2. **Project → Settings → Environment Variables**: añade las seis variables `VITE_FIREBASE_*` con los mismos valores del `.env`.
3. En Firebase, **Authentication → Settings → Authorized domains**: añade tu
   dominio de Vercel (p. ej. `tu-app.vercel.app`) para que el login funcione en producción.
4. **Deploy**. Cada `git push` vuelve a desplegar.

## 🧱 Stack

| Capa | Tecnología | Motivo |
|------|------------|--------|
| Framework | **React 18 + TypeScript** | Componentización y tipado estricto del dominio |
| Estilos | **Tailwind CSS 3** | Dark-mode técnico, utilidades responsivas |
| Lienzo | **react-konva + Konva 9** | Vectores 2D de alto rendimiento sobre `<canvas>`, con drag, hit-testing y `Wedge` nativo (ideal para conos FoV) |
| Estado | **Zustand** | Store global mínimo y reactivo (dispositivos, capas, vista, calibración) |
| Export | **jsPDF** (+ `stage.toDataURL`) | PDF vectorial con cajetín y leyenda |
| Backend | **Firebase** (Auth + Firestore) | Login email/contraseña y datos por usuario en la nube, con reglas de seguridad |
| Iconos UI | **lucide-react** | Iconografía de la interfaz |

> **¿Por qué Konva y no react-flow / canvas nativo?**
> `react-flow` está orientado a grafos de nodos/aristas, no a dibujo técnico libre con
> transformaciones geométricas. El canvas nativo obligaría a reimplementar hit-testing,
> arrastre y capas. **Konva** ofrece un grafo de escena con primitivas vectoriales
> (incluido `Wedge`, perfecto para el cono de visión), drag&drop y exportación a imagen,
> integrado con el ciclo de vida de React vía `react-konva`.

## 📁 Estructura

```
src/
├── main.tsx                  # Punto de entrada
├── App.tsx                   # Layout: Toolbar · Sidebar · Canvas · Inspector · StatusBar
├── index.css                 # Tailwind + estilos base (scrollbars técnicas)
├── types/
│   └── index.ts              # Modelo de dominio (Device, Layer, CameraConfig, Tool…)
├── lib/
│   ├── constants.ts          # Capas por defecto, colores, límites de zoom, PPM
│   ├── geometry.ts           # Utilidades puras (snap, clamp, ángulos, distancias)
│   ├── icons.ts              # Registro de iconos SVG → markup y data-URL
│   ├── stageRegistry.ts      # Singleton del Stage de Konva (para exportar)
│   └── pdfExport.ts          # Generación del PDF (cajetín + leyenda)
├── data/
│   └── catalog.ts            # Catálogo de dispositivos y FoV por defecto
├── store/
│   └── useEditorStore.ts     # Estado global (Zustand)
├── hooks/
│   ├── useImage.ts           # Carga de HTMLImageElement
│   └── useElementSize.ts     # Tamaño del contenedor (ResizeObserver)
└── components/
    ├── canvas/
    │   ├── SecurityCanvas.tsx   # ★ Orquestador: Stage, zoom/pan, grid, fondo, drop
    │   ├── GridLayer.tsx        # Rejilla magnética recalculada por viewport
    │   ├── CameraNode.tsx       # ★ Cámara CCTV + cono FoV + handles interactivos
    │   ├── DeviceNode.tsx       # Dispositivo genérico (icono rotable)
    │   └── IconImage.tsx        # Icono SVG rasterizado sobre el lienzo
    ├── icons/
    │   └── DeviceGlyph.tsx      # Icono SVG inline (librería/leyenda)
    └── panels/
        ├── Toolbar.tsx          # Herramientas, carga de plano, snap/grid, export
        ├── Sidebar.tsx          # Librería de dispositivos (drag&drop)
        ├── LayersPanel.tsx      # Visibilidad/bloqueo de capas + opacidad del plano
        ├── PropertiesPanel.tsx  # Edición del dispositivo / datos de proyecto
        └── StatusBar.tsx        # Barra de estado inferior
```

## 🕹️ Controles

| Acción | Atajo |
|--------|-------|
| Seleccionar / Mover lienzo / Calibrar / Cablear | `V` / `H` / `M` / `L` |
| **Paneo (trackpad)** | Desplazar con **dos dedos** (sin pulsar nada) |
| **Zoom** | **Pellizco** del trackpad · `Cmd`/`Ctrl` + rueda · botones `+`/`−` |
| Paneo (ratón) | **Espacio** + arrastrar · **botón central** · herramienta mano |
| **Deshacer / Rehacer** | `⌘/Ctrl + Z` · `⇧⌘/Ctrl+Y` (o botones de la barra) |
| **Copiar / Pegar** | `⌘/Ctrl + C` · `⌘/Ctrl + V` (dispositivos, textos y formas) |
| **Seleccionar apilados** | clic repetido en el mismo punto → cicla entre los elementos solapados |
| Borrar selección | `Supr` / `Backspace` |
| Cancelar | `Esc` |

> **Historial:** deshacer/rehacer con `zundo`. Solo registra cambios reales del
> documento (los movimientos de zoom/paneo/selección no generan historial) y agrupa
> cada arrastre o ajuste de slider en **una sola entrada**. El **color del cono** de
> cada dispositivo se usa también en la leyenda del PDF.

> **Rotación desacoplada:** cada elemento tiene *Rotación del icono* (mantiene el
> símbolo recto respecto al plano) y, en cámaras, *Orientación del cono* (a dónde
> mira el FoV) de forma independiente. La colocación es **libre** (snap desactivado
> por defecto; actívalo con el botón imán si lo necesitas).

## ✨ Funcionalidades

- **Gestor de proyectos** (pantalla de inicio): organiza **Clientes › Proyectos › Planos**.
  Crea/renombra/elimina/duplica, y abre planos guardados desde tarjetas con miniatura.
  Persistencia local en **IndexedDB** y **auto-guardado** mientras editas.
- **Lienzo infinito** con rejilla magnética configurable (metros/celda) y snap-to-grid.
- **Carga de plano base** (PNG/JPG) con opacidad regulable y encaje automático.
- **Capas** independientes (Fondo, Cableado, CCTV, Intrusión, Incendios, Accesos) con
  visibilidad y bloqueo.
- **Cámaras CCTV con FoV multi-cono**: cada cámara admite **uno o varios conos**
  (hasta 4) para cubrir varias zonas/pasillos con un solo dispositivo. Cada cono
  tiene su orientación, apertura (10–350°), alcance (m) y opacidad, con nodos
  arrastrables para apuntar/alcance y para el ángulo.
- **Modo pasillo**: el cono se dibuja como un mini abanico de apertura junto a la
  cámara + un **haz paralelo** (ancho configurable) hacia el alcance, ideal para
  cubrir un pasillo sin tapar el resto del plano.
- **Calibración a escala real**: traza una distancia conocida → píxeles por metro reales.
- **Cableado magnético** entre dispositivos.
- **Librería de iconos SVG** para 5 disciplinas — CCTV, Intrusión, Incendios, Control de
  Accesos y **Redes y Comunicaciones** (switch, switch PoE, rack/armario, router, patch
  panel, punto de acceso, grabador NVR, servidor, SAI, roseta RJ45) — con rotación y escala.
- **Nombres legibles**: etiquetas con halo, **arrastrables** para separarlas si se pisan,
  y conmutador global para mostrarlas/ocultarlas.
- **Anotaciones de texto** libres sobre el plano (herramienta `T`): texto plano con
  formato completo — negrita, cursiva, subrayado, alineación, fuente (Sans/Serif/Mono),
  color, tamaño y rotación; se guardan con el plano.
- **Formas de dibujo**: líneas, flechas, rectángulos y círculos (clic-arrastre), con
  color y grosor de trazo, trazo discontinuo y relleno translúcido opcional. Movibles,
  redimensionables por sus extremos y guardadas con el plano.
- **Exportación PDF** A4 con cajetín de ingeniería (Proyecto, Autor, Fecha, Escala, Ref.)
  y hoja de **leyenda profesional**: tabla agrupada por disciplina, casilla de símbolo,
  cantidades y paginación (los símbolos usan el color del cono).

## 🛠️ Próximos pasos sugeridos

- Persistencia (localStorage / backend) e historial **undo/redo** (zundo).
- Code-splitting de `jspdf`/`konva` con `import()` dinámico.
- Solape de cobertura CCTV (mapa de calor) y detección de zonas ciegas.
- Multi-selección y alineación tipo CAD.
