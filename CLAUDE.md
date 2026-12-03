# Costea — rediseño y migración

## Estado actual (leer primero)
- **La migración terminó.** NO reconstruir ni rehacer fases de "Objetivo" ni de "Orden de trabajo": son historia.
- Costea está desplegado en Vercel (proyecto `costea-web`) desde la rama `master`: **todo lo que llegue a `master` se publica**.
- Fase actual: **Feria** (ver "Git y reglas de la fase Feria" y "Tareas de esta fase").

## Cómo correr el proyecto
- `npm install`, copiar `.env.example` a `.env.local`, y luego:
  - `npm run dev`: servidor local (http://localhost:3000).
  - `npm run build`: compilación de producción.
  - `npm start`: sirve la compilación.
  - `npm run lint`: ESLint.
  - `npm test`: Vitest, una sola pasada (las pruebas de base usan PGlite).
- Node: el repo no fija versión (sin `engines` ni `.nvmrc`). Next 16.4.5 exige Node >= 20.9.0.
- Variables de `.env.local` (solo nombres; los valores nunca se suben):
  - `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`: obligatorias (`lib/supabase/env.ts`).
  - `NEXT_PUBLIC_SITE_URL`: opcional, para enlaces de correo y retorno de Google (`lib/actions/auth.ts`).
  - `SUPABASE_DB_URL`: el código no la lee; sirve para aplicar migraciones.
- Next.js: leer `AGENTS.md` antes de escribir código (esta versión difiere de lo habitual).

## Mapa real del código
### Carpetas
- `app/`: rutas (landing, acceso y sistema); tokens y tema en `app/globals.css`.
- `components/app/`: interfaz del sistema, con subcarpetas por módulo.
- `components/auth/`, `components/brand/`, `components/landing/`: acceso, logo y landing.
- `components/ui/`: base reutilizable (`button`, `card`, `input`, `table`, `chart`, `number-ticker`, `marquee`, `border-beam`, `shimmer-button`).
- `components/motion/`: animaciones reutilizables.
- Reutilizables del sistema, en `components/app/`: `app-shell`, `page-header` (incluye `EmptyState`), `page-skeleton`, `dialog`, `form`, `select-menu`.
- `lib/costing/`: motor de cálculo y sus pruebas. `lib/data/`: lecturas. `lib/actions/`: acciones de servidor. `lib/supabase/`: cliente y tipos.
- `lib/*.ts`: reglas de formularios y presentación; menú en `lib/nav.ts`. `lib/__tests__/`: sus pruebas.
- `supabase/`: `migrations/` (esquema, RLS, catálogo), `scripts/`, `tests/`.
- `public/`: logos, cuadros del chef (`chef/`, `chef-m/`), fotos y videos (`media/`).
- `brand/`: logo, tokens y video del chef. `docs/screenshots/`: capturas del README. `legacy/`: Flask original.
- `proxy.ts`: sesión de Supabase y redirecciones de `/app`, `/ingresar` y `/registro`.

### Rutas
- `/`: `app/page.tsx` (landing).
- `/ingresar`, `/registro`, `/recuperar`, `/nueva-clave`: `page.tsx` en la carpeta del mismo nombre.
- `/auth/callback`: `app/auth/callback/route.ts` (retorno de autenticación).
- `/app`: `app/app/page.tsx` (Inicio, KPIs).
- `/app/empezar`: `app/app/empezar/page.tsx` (primer plato y precio, guiado).
- `/app/insumos` (+ `[id]`): `app/app/insumos/page.tsx`: insumos y versiones de precio.
- `/app/platos` (+ `[id]`): `app/app/platos/page.tsx`: platos, recetas y precio de carta.
- `/app/personal` (+ `[id]`): `app/app/personal/page.tsx`: planilla y mano de obra.
- `/app/gastos` (+ `[id]`): `app/app/gastos/page.tsx`: CIF, administración y ventas.
- `/app/costos` (+ `[lineId]`): `app/app/costos/page.tsx`: costo y precio por plato.
- `/app/plan` (+ `[id]`): `app/app/plan/page.tsx`: plan de producción.
- `/app/presupuestos` (+ `[id]`, `[id]/descargar`): `app/app/presupuestos/page.tsx`: presupuestos publicados.
- `/app/ventas`: `app/app/ventas/page.tsx`: registro y resultados de ventas.
- `/app/inventario`: `app/app/inventario/page.tsx`: existencias y kardex.
- `/app/reportes`: `app/app/reportes/page.tsx`: reportes y gráficos.
- `/app/configuracion`: `app/app/configuracion/page.tsx`: restaurantes, periodos, unidades, IGV.

### Moneda e IGV
- Formato de dinero, cantidades y fechas: `lib/format.ts` (`formatMoney`, `formatUnitPrice`, `formatQty`, `formatDate`).
- Etiqueta y validación del IGV: `lib/restaurants.ts` (`igvLabel`, `parseIgvRate`).
- El IGV es configurable por restaurante; 18 % es el valor por defecto (`IGV` en `lib/costing/sales.ts`).

## NO TOCAR sin avisar a Patrick
- `lib/costing/`.
- `supabase/` (migraciones y RLS).
- El hero del chef: `components/landing/hero.tsx`, `components/landing/chef-scrub.tsx`, `public/chef/`, `public/chef-m/`.
- Los datos del restaurante de demostración **«El Cevillano de FIIS»** y su **Plan de diciembre**: el artículo y el PPT de la feria usan esas cifras. Viven en Supabase, no en el repo. Para pruebas, crear un restaurante aparte.

## Git y reglas de la fase Feria
- Rama principal: `master` (no `main`). Nadie hace push directo a `master`.
- Una rama por tarea (`feat/...`) y Pull Requests pequeños.
- Antes de cada PR: `npm run build`, `npm test` y `npm run lint`.
- No instalar dependencias sin avisar.
- Solo Patrick cambia el esquema de Supabase.
- Los cálculos de costos que se muestran salen de `lib/costing/`; no recalcularlos dentro de componentes. (Hoy varias páginas derivan en línea porcentajes, totales y precio sin IGV, p. ej. `app/app/platos/page.tsx`: no añadir más.)
- Íconos con Lucide. Imágenes con `next/image` y texto alternativo (excepción existente: el hero del chef).
- Sin colores hex escritos a mano (excepción existente: `components/landing/hero.tsx`).
- Probar en móvil 390×844 y 360 de ancho.
- **Congelamiento: jueves 3 de diciembre de 2026, 8 pm.** Después, solo arreglos.

## Tareas de esta fase
### Patrick
- Campo `stock_minimo` en insumos (la categoría ya existe: `materials.category`).
- Reporte imprimible más completo (ya hay botón "Imprimir": `components/app/reportes/print-button.tsx`).
- Historial de merma (hoy la merma solo es un dato de la receta).
- Alerta de stock bajo comparada contra `stock_minimo` (hoy compara contra un lote de cada plato: `lib/inventory-view.ts`).

### Erick
- Íconos en Gastos.
- Íconos de insumos por categoría.
- Imágenes de platos.
- Avatares del personal.
- Revisión en celular.

## Descripción

Costea es una web app para que restaurantes calculen costos de platos, mano de obra, gastos, precios, producción y presupuestos.
Origen: proyecto del curso Contabilidad de Costos y Presupuestos (UNI). Era Flask + SQL Server/Azure; hoy es Next.js + Supabase, desplegado en Vercel.
Idioma de la interfaz y de los datos: español (Perú), moneda PEN por defecto, IGV configurable (18 % por defecto).

## Estructura del repositorio
- `legacy/`: el proyecto original en Flask (solo lectura y referencia; no se ejecuta, no se borra, no se edita).
- `brand/`: logo SVG, favicon, tokens de color y el video del chef.
- `app/`, `components/`, `lib/`, `supabase/`: el proyecto actual (Next.js), en la raíz.
- Secretos (claves de Supabase) solo en `.env.local`, que va en `.gitignore`. Nunca subirlos al repositorio.
- Hacer cambios pequeños. No leer `legacy/` completo: abrir solo los archivos que la fase necesite.

## Objetivo (historia: ya cumplido)
Reconstruir TODO el frontend y el backend en **Next.js (App Router) + React + TypeScript + Supabase** (sin Azure ni SQL Server),
**conservando la lógica de negocio, los módulos y las reglas de cálculo**. Cambian: diseño, orden de la navegación, nombre visual de marca.

## Fuente de verdad de la lógica (no inventar fórmulas)
- Código viejo: `legacy/Costea-main/costos_app/app/services/` (costing, planning, payroll, inventory, recipes, materials, labor_*, overhead_tables, sales…).
- Reglas escritas: `legacy/Costea-main/GUIA_RAPIDA.md`, `legacy/Costea-main/costos_app/RESTAURANTES.md`, `legacy/Costea-main/costos_app/MEJORAS_EXCEL.md`, `legacy/Costea-main/costos_app/INVENTARIOS.md`.
- Las pruebas en `legacy/Costea-main/costos_app/tests/` son la especificación: portar los casos a Vitest y deben dar los mismos resultados.
  Caso de comprobación de `legacy/Costea-main/GUIA_RAPIDA.md`: ventas 12000, materiales 4800, MOD 2000 + no absorbida 400, utilidad 3600, margen 30 %.
- Cálculos monetarios con `decimal.js` (el original usa Decimal exacto). Nunca `number` para dinero.

## Datos
- Supabase Postgres. Portar las tablas de `legacy/Costea-main/costos_app/app/models/` y el catálogo de `legacy/Costea-main/cevicheria_costos_completo.sql`
  (categorias, unidades_medida, insumos, platos, receta_detalles, datos laborales simulados) a migraciones de Supabase.
- Auth con Supabase Auth (reemplaza users + Flask-Login). Aislamiento por restaurante con **RLS**
  (reemplaza las verificaciones de propietario que hoy hay en cada ruta). Cada restaurante ve solo lo suyo.
- Se conservan: versiones de recetas, versiones de precio de insumos, presupuestos publicados inmutables, kardex con promedio ponderado.

## Marca (carpeta `brand/`)
- Nombre: **costea** (minúsculas). Estilo moderno y amigable: esquinas redondeadas, espacio en blanco, tarjetas suaves.
- Logo: `costea-symbol.svg` (claro), `costea-symbol-white.svg` (oscuro), `favicon.svg`. El texto "costea" va como texto en Nunito bold junto al símbolo.
- Colores y tokens: `costea-tokens.css` (Tailwind v4 `@theme`). Verde `#006B4B`, lima `#A9D63A`, verde oscuro `#032A1F`.
- Fuentes: Plus Jakarta Sans (interfaz), Nunito (marca y títulos grandes) con `next/font`.
- UI: Tailwind + shadcn/ui + iconos Lucide. No usar Bootstrap.

## Reglas de diseño
- Todo UI nuevo usa los tokens y componentes de `DESIGN.md` (sin colores hex escritos a mano) y sigue el tema de shadcn.

## Navegación (menú lateral, por restaurante)
- **Inicio**: panel con progreso de configuración y resultados clave (reemplaza la guía de texto).
- **Preparar**: Insumos · Platos y recetas (con pestaña Precios) · Personal · Gastos (CIF, administración, ventas)
- **Costear**: Costo y precio por plato · Plan de producción · Presupuestos
- **Operar**: Ventas · Inventario
- **Analizar**: Reportes
- Arriba: selector de restaurante y de mes de trabajo. Datos del restaurante, unidades y periodos van en Configuración (menú del avatar).

## Orden de trabajo (historia: no rehacer)
1. Esqueleto Next.js + Tailwind + shadcn + tokens + layout con el menú.
2. Supabase: esquema, RLS, auth, datos del catálogo.
3. Portar el motor de costos a `lib/costing/` con pruebas.
4. Módulos en este orden: Restaurantes/periodos → Insumos → Platos y recetas → Personal → Gastos → Costo y precio → Plan → Presupuestos → Ventas → Inventario → Reportes.
5. Verificar contra el caso de comprobación y contra el Excel `legacy/Costea-main/2026 2 UNI CCP COSTOS DE RESTAURANTES.xlsx`.

## Página principal (landing) y chef 3D
- Rutas: `/` = landing pública que vende el servicio; `/ingresar` y `/registro` = acceso; `/app/...` = sistema (menú lateral de arriba).
- Secciones de la landing (orden de `DESIGN.md` §13): portada con chef, franja de cifras, Qué incluye (9 funciones reales), galería, Cómo funciona (4 pasos), Qué ganas, Preguntas, Planes (precio y contenido por definir) + cierre, pie de página. No inventar testimonios ni cifras de clientes.
- Portada: marco redondeado crema sobre fondo claro (`DESIGN.md` §13), texto a la izquierda en verde oscuro, chef a la derecha.
- El chef es un video de Kling: `brand/costea-chef-scrub.mp4` (1916×1080 reales, 97 cuadros a 24 fps = 4,04 s, con pista de audio AAC que se ignora; es un solo giro continuo generado en Kling con cuadro inicial, medio y final, sin empalmes).
  Recorrido: cuadro 0 = mira a la izquierda (hacia el texto) · ≈2,1 s (cuadro ~50) = de frente, reposo · último cuadro = mira a la derecha.
- Comportamiento: se elige el cuadro según la posición horizontal del cursor
  (izquierda del chef → primera mitad del video; derecha → segunda mitad; reposo en el cuadro de frente, D×0.52), con suavizado (lerp ≈ 0.14) en `requestAnimationFrame`.
  En celular, con el dedo (`touchmove`). Con `prefers-reduced-motion`, quedarse en el cuadro de frente.
- Máscara: el borde izquierdo del chef se desvanece hacia el crema de la página (`mask-image`).
- El video trae marca de agua "KlingAI" abajo a la derecha. **Sin verificar** si los cuadros publicados la muestran.
- Maqueta de referencia de todas las pantallas: lienzo "Costea — maqueta de Inicio y menú" (Inicio, Inicio de sesión, Página principal, Portada con chef 3D).
- Implementación del hero: la especificación exacta está en `brand/HERO-REFERENCIA.md`. El chef no usa el `<video>`: se dibuja en un `<canvas>` con cuadros WebP precargados (`public/chef/` para escritorio, `public/chef-m/` para móvil, recortados y escalados alrededor del chef). En móvil el giro sigue el scroll de una escena anclada.
- Si se cambia el video, regenerar ambos juegos de cuadros con ffmpeg (97 cuadros cada uno) y revisar las poses extremas.

## Animación
- Usar el paquete `motion`, ya instalado (import desde "motion/react"); no instalar ni importar "framer-motion".
- Portada: entradas al hacer scroll y componentes de @magicui/@smoothui, coherentes con DESIGN.md (mismos colores, tipografías y radios; sin hex sueltos).
- App (/app): movimiento sobrio y funcional: aparición suave de tarjetas, contadores en los KPIs del Inicio, transiciones de paneles. Nada que retrase la lectura de números.
- Animar solo transform y opacity. Duración 150–400 ms, easing suave.
- Respetar `prefers-reduced-motion` en toda animación (reducir o desactivar).
- No tocar el hero del chef: ya tiene su propia lógica (video/canvas por scroll).
- Verificar en móvil 390×844 y 360 que no haya tirones ni scroll horizontal.
