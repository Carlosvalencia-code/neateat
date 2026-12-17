# 🥑 NeatEat Perú — Planificador Nutricional por Presupuesto en Soles (MVP WebApp)

WebApp MVP diseñada bajo el contexto peruano a partir del **benchmark e ingeniería inversa de NeatEat** y comparativa con **Fitia, Yazio, MyFitnessPal, FatSecret, Eat This Much y Mealime**.

## ✨ Características Principales (MVP)

- **Onboarding guiado desde esquema vacío (5 pasos):** Sin datos precargados ni paywall bloqueante. Preguntas una a una con tarjetas clicables, canal de compra peruano (Mercado de Barrio, Plaza Vea, Metro, Tottus, Mass), slider de presupuesto semanal en Soles (`S/`), modo *Táper / Meal Prep*, alergias, electrodomésticos y calibración calórica (Mifflin-St Jeor).
- **Plan semanal de 7 días + Dual Ring Dashboard:** Anillos SVG de presupuesto semanal (`S/`) y calorías libres del día + barras de Proteína, Carbohidratos y Grasas, botón **Cambiar (Swap)** por plato y vista matriz de 7 días.
- **Lista de Compras Inteligente en Unidades Peruanas:** Consolida los ingredientes de la semana en unidades comerciales reales (`1/4 kg`, `1/2 kg`, `unid`, `jaba`, `atado`, `bandeja`), compara **Mercado vs. Supermercado** en tiempo real y genera texto formateado para **WhatsApp**.
- **Cocina, Refri e Importador de Recetas:** Detector de ingredientes disponibles en casa con descuento automático de compras + recetario peruano + importador desde texto/URL.
- **Diario Fit con Tablas Peruanas (TPCA INS/CENAN):** Registro de comidas del plan y platos típicos de menú/calle (*Lomo saltado, Pollo a la brasa, Arroz chaufa, Ceviche, Carapulcra, Tacu tacu*).
- **Despliegue Híbrido (Local SQLite + Vercel Serverless):** Funciona en local/VPS con `node:sqlite` (`apps/neateat-peru/src/server.ts`) y en **Vercel** de forma stateless vía `api/index.ts` + `vercel.json`.

## 📦 Estructura del Proyecto

```text
neateat/
├── api/
│   └── index.ts                      # Entrypoint Vercel Serverless
├── apps/
│   └── neateat-peru/
│       ├── Dockerfile                # Contenedor Node 24 + SQLite (Render/Railway/Fly.io)
│       ├── src/
│       │   ├── server.ts             # Servidor HTTP + API REST con SQLite (Node 24)
│       │   ├── storage.ts            # Persistencia SQLite (esquema vacío inicial)
│       │   ├── vercelHandler.ts      # Adaptador stateless para Vercel
│       │   └── ui.ts                 # Frontend WebApp responsivo (Wizard + 4 tabs)
│       └── tests/
│           └── webapp.test.ts        # Pruebas E2E HTTP, SQLite y Vercel handler
├── packages/
│   └── nutrition-core/               # Motor nutricional puro TypeScript (cero dependencias)
│       ├── src/
│       │   ├── calculator.ts         # TMB / TDEE / macros
│       │   ├── catalog.ts            # Insumos Perú PEN + recetas + platos TPCA INS
│       │   ├── planner.ts            # Generador semanal + filtros estrictos + Swap
│       │   ├── grocery.ts            # Consolidador de compras + WhatsApp
│       │   └── pantryAndImport.ts    # Escáner refri + importador de recetas
│       └── tests/
│           └── nutrition.test.ts     # Pruebas unitarias del motor nutricional
├── docs/
│   ├── BENCHMARK_Y_INGENIERIA_INVERSA_NEATEAT_PERU.md
│   ├── ROADMAP_IMPLEMENTACION_ETAPAS.md
│   └── DESPLIEGUE_VERCEL_Y_HOSTING.md
└── vercel.json
```

## 🚀 Inicio Rápido (Local con Node.js 24+)

```bash
npm test
npm start
```

Abrir en el navegador: `http://127.0.0.1:3010`

## ☁️ Despliegue en Vercel

1. Importa este repositorio en [vercel.com/new](https://vercel.com/new).
2. Selecciona **Framework Preset: `Other`** y **Root Directory: `./`**.
3. Haz clic en **Deploy** (sin Build Command requerido).
