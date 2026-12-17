export function renderWebAppHtml(): string {
  return `<!DOCTYPE html>
<html lang="es-PE">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>NeatEat Perú — Tu menú semanal inteligente en Soles</title>
  <style>
    :root {
      --bg: #F8FAF5;
      --surface: #FFFFFF;
      --surface-soft: #F2F6EC;
      --border: #E4EAD9;
      --text: #14200D;
      --muted: #5F6E52;
      --primary: #16A34A;
      --primary-hover: #15803D;
      --primary-soft: #DCFCE7;
      --lime: #65A30D;
      --amber: #F59E0B;
      --amber-soft: #FEF3C7;
      --danger: #DC2626;
      --shadow-sm: 0 2px 10px rgba(20, 32, 13, 0.04);
      --shadow: 0 10px 30px rgba(20, 32, 13, 0.07);
      --radius: 20px;
      --radius-sm: 13px;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.48;
      -webkit-font-smoothing: antialiased;
    }

    .hidden { display: none !important; }

    /* ================= BUTTONS & PILLS ================= */
    .btn {
      border: none;
      border-radius: 999px;
      padding: 11px 18px;
      font-size: 0.9rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: transform 0.12s ease, background 0.15s ease, box-shadow 0.15s ease;
    }
    .btn:active { transform: scale(0.97); }
    .btn:disabled { opacity: 0.45; cursor: not-allowed; }

    .btn-primary {
      background: var(--primary);
      color: #fff;
      box-shadow: 0 6px 16px rgba(22, 163, 74, 0.24);
    }
    .btn-primary:hover:not(:disabled) { background: var(--primary-hover); }

    .btn-dark {
      background: #14200D;
      color: #fff;
    }
    .btn-dark:hover:not(:disabled) { background: #223516; }

    .btn-outline {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
    }
    .btn-outline:hover { background: var(--surface-soft); }

    .btn-ghost {
      background: transparent;
      color: var(--muted);
      padding: 8px 12px;
    }
    .btn-ghost:hover { color: var(--text); background: var(--surface-soft); }

    .btn-sm { padding: 7px 13px; font-size: 0.8rem; }
    .btn-block { width: 100%; padding: 14px 20px; font-size: 0.98rem; }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
      background: var(--surface-soft);
      color: var(--muted);
    }
    .badge.green { background: var(--primary-soft); color: #166534; }
    .badge.amber { background: var(--amber-soft); color: #92400E; }

    /* ================= ONBOARDING WIZARD ================= */
    .wizard-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: radial-gradient(circle at 80% 10%, #ECFCCB 0%, #F8FAF5 45%, #FFFFFF 100%);
    }

    .wizard-top {
      max-width: 640px;
      width: 100%;
      margin: 0 auto;
      padding: 18px 20px 8px;
    }

    .wizard-nav-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }

    .brand-mini {
      display: flex;
      align-items: center;
      gap: 9px;
      font-weight: 800;
      font-size: 1.05rem;
    }
    .brand-logo {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: linear-gradient(135deg, #22C55E, #15803D);
      display: grid;
      place-items: center;
      color: #fff;
      font-size: 18px;
    }

    .progress-track {
      width: 100%;
      height: 8px;
      background: #E5ECD8;
      border-radius: 999px;
      overflow: hidden;
    }
    .progress-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #22C55E, #16A34A);
      border-radius: 999px;
      transition: width 0.3s ease;
    }

    .wizard-body {
      max-width: 600px;
      width: 100%;
      margin: 0 auto;
      padding: 20px 20px 42px;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .step-kicker {
      font-size: 0.78rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--primary);
      margin-bottom: 6px;
    }

    .step-title {
      font-size: clamp(1.45rem, 4vw, 1.9rem);
      font-weight: 800;
      letter-spacing: -0.025em;
      line-height: 1.2;
      margin-bottom: 8px;
    }

    .step-subtitle {
      color: var(--muted);
      font-size: 0.96rem;
      margin-bottom: 22px;
    }

    .option-stack {
      display: grid;
      gap: 11px;
    }

    .choice-card {
      width: 100%;
      text-align: left;
      background: var(--surface);
      border: 2px solid var(--border);
      border-radius: 18px;
      padding: 15px 16px;
      display: flex;
      align-items: center;
      gap: 14px;
      cursor: pointer;
      transition: all 0.15s ease;
      box-shadow: var(--shadow-sm);
    }
    .choice-card:hover {
      border-color: #A3E635;
      transform: translateY(-1px);
    }
    .choice-card.selected {
      border-color: var(--primary);
      background: #F0FDF4;
      box-shadow: 0 6px 20px rgba(22, 163, 74, 0.12);
    }

    .choice-icon {
      width: 46px;
      height: 46px;
      border-radius: 14px;
      background: var(--surface-soft);
      display: grid;
      place-items: center;
      font-size: 22px;
      flex-shrink: 0;
    }
    .choice-card.selected .choice-icon { background: #DCFCE7; }

    .choice-text strong {
      display: block;
      font-size: 0.98rem;
      font-weight: 700;
    }
    .choice-text span {
      display: block;
      font-size: 0.82rem;
      color: var(--muted);
      margin-top: 2px;
    }

    .choice-check {
      margin-left: auto;
      width: 24px;
      height: 24px;
      border-radius: 999px;
      border: 2px solid #CBD5C0;
      display: grid;
      place-items: center;
      font-size: 13px;
      color: #fff;
      flex-shrink: 0;
    }
    .choice-card.selected .choice-check {
      background: var(--primary);
      border-color: var(--primary);
    }

    .store-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 12px;
    }
    .store-card {
      background: var(--surface);
      border: 2px solid var(--border);
      border-radius: 18px;
      padding: 16px 14px;
      text-align: center;
      cursor: pointer;
      position: relative;
      transition: all 0.15s ease;
    }
    .store-card.selected {
      border-color: var(--primary);
      background: #F0FDF4;
    }
    .store-badge-dot {
      width: 48px;
      height: 48px;
      border-radius: 14px;
      margin: 0 auto 10px;
      display: grid;
      place-items: center;
      font-size: 22px;
      font-weight: 800;
      color: #fff;
    }

    .budget-hero-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 22px;
      padding: 22px;
      box-shadow: var(--shadow);
      margin-bottom: 16px;
      text-align: center;
    }
    .budget-big {
      font-size: 2.5rem;
      font-weight: 900;
      color: var(--primary);
      letter-spacing: -0.03em;
    }
    input[type="range"] {
      width: 100%;
      accent-color: var(--primary);
      margin: 14px 0 8px;
      height: 8px;
      cursor: pointer;
    }

    .stepper-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 14px;
    }
    .stepper-box {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 12px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .stepper-ctrl {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .stepper-btn {
      width: 30px;
      height: 30px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-soft);
      font-weight: 800;
      cursor: pointer;
    }

    .wizard-footer {
      margin-top: 24px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .why-note {
      font-size: 0.8rem;
      color: var(--muted);
      text-align: center;
    }

    /* ================= MAIN APP LAYOUT ================= */
    .app-shell {
      padding-bottom: 92px;
    }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
    }

    .topbar-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 11px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .desktop-nav {
      display: flex;
      gap: 6px;
      background: var(--surface-soft);
      padding: 4px;
      border-radius: 999px;
    }
    .nav-pill {
      border: none;
      background: transparent;
      color: var(--muted);
      padding: 8px 14px;
      border-radius: 999px;
      font-size: 0.84rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
      transition: all 0.15s;
    }
    .nav-pill.active {
      background: var(--surface);
      color: var(--text);
      box-shadow: 0 2px 8px rgba(0,0,0,0.06);
    }

    .nav-count {
      background: var(--primary);
      color: #fff;
      font-size: 0.7rem;
      padding: 1px 6px;
      border-radius: 999px;
    }

    .bottom-nav {
      display: none;
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 50;
      background: rgba(255, 255, 255, 0.97);
      backdrop-filter: blur(12px);
      border-top: 1px solid var(--border);
      padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
      justify-content: space-around;
      align-items: center;
    }
    .bottom-tab {
      border: none;
      background: transparent;
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 700;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      padding: 5px 10px;
      cursor: pointer;
      position: relative;
    }
    .bottom-tab.active { color: var(--primary); }
    .bottom-tab span.ico { font-size: 1.25rem; line-height: 1; }

    .container {
      max-width: 1120px;
      margin: 18px auto;
      padding: 0 18px;
    }

    /* ================= HERO SUMMARY DUAL RING ================= */
    .hero-grid {
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 14px;
      margin-bottom: 18px;
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 18px;
      box-shadow: var(--shadow-sm);
      margin-bottom: 14px;
    }

    .hero-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 22px;
      padding: 18px 20px;
      box-shadow: var(--shadow);
      display: flex;
      align-items: center;
      gap: 18px;
    }

    .ring-wrap {
      position: relative;
      width: 108px;
      height: 108px;
      flex-shrink: 0;
    }
    .ring-center {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }
    .ring-center strong { font-size: 1.05rem; font-weight: 900; line-height: 1.1; }
    .ring-center small { font-size: 0.7rem; color: var(--muted); font-weight: 600; }

    .macro-bars {
      display: grid;
      gap: 9px;
      width: 100%;
    }
    .macro-row-head {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      font-weight: 700;
      margin-bottom: 3px;
    }
    .mini-track {
      height: 7px;
      border-radius: 999px;
      background: var(--surface-soft);
      overflow: hidden;
    }
    .mini-fill {
      height: 100%;
      border-radius: 999px;
    }

    /* ================= DAY STRIP & MEAL CARDS ================= */
    .day-strip {
      display: grid;
      grid-template-columns: repeat(7, minmax(84px, 1fr));
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 4px;
      margin-bottom: 16px;
    }

    .day-pill {
      background: var(--surface);
      border: 1.5px solid var(--border);
      border-radius: 15px;
      padding: 10px 8px;
      text-align: center;
      cursor: pointer;
      transition: all 0.15s;
    }
    .day-pill.active {
      background: #14200D;
      color: #fff;
      border-color: #14200D;
      box-shadow: 0 6px 14px rgba(20, 32, 13, 0.16);
    }
    .day-pill strong { display: block; font-size: 0.85rem; }
    .day-pill span { display: block; font-size: 0.74rem; opacity: 0.75; margin-top: 2px; }

    .meals-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 13px;
    }

    .meal-card {
      background: var(--surface);
      border: 1.5px solid var(--border);
      border-radius: 18px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
      transition: transform 0.12s ease, border-color 0.15s ease;
    }
    .meal-card:hover { border-color: #C7D7B2; }
    .meal-card.eaten {
      background: #F4FDF6;
      border-color: var(--primary);
    }

    .meal-head {
      display: flex;
      gap: 12px;
      align-items: center;
    }
    .meal-thumb {
      width: 58px;
      height: 58px;
      border-radius: 15px;
      display: grid;
      place-items: center;
      font-size: 27px;
      color: #fff;
      flex-shrink: 0;
    }
    .meal-title {
      font-size: 0.95rem;
      font-weight: 800;
      line-height: 1.28;
      margin-top: 3px;
    }
    .meal-subline {
      font-size: 0.79rem;
      color: var(--muted);
      margin-top: 4px;
      font-weight: 600;
    }
    .meal-actions {
      display: flex;
      gap: 7px;
      flex-wrap: wrap;
    }

    /* ================= GROCERIES ================= */
    .aisle-card {
      margin-bottom: 14px;
    }
    .aisle-head {
      font-size: 0.82rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #166534;
      background: var(--primary-soft);
      padding: 7px 12px;
      border-radius: 10px;
      margin-bottom: 6px;
    }
    .grocery-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 8px;
      border-bottom: 1px solid var(--border);
    }
    .grocery-item.checked {
      opacity: 0.5;
      text-decoration: line-through;
    }
    .grocery-check-label {
      display: flex;
      align-items: center;
      gap: 11px;
      cursor: pointer;
      flex: 1;
    }
    .grocery-check-label input {
      width: 20px;
      height: 20px;
      accent-color: var(--primary);
      cursor: pointer;
    }

    /* ================= INPUTS & CHIPS ================= */
    .form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
      gap: 12px;
    }
    label.field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--muted);
    }
    input[type="text"], input[type="number"], select, textarea {
      width: 100%;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1.5px solid var(--border);
      background: #fff;
      font: inherit;
      font-size: 0.92rem;
      color: var(--text);
    }
    input:focus, select:focus, textarea:focus {
      outline: none;
      border-color: var(--primary);
    }

    .chip-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .chip {
      padding: 7px 13px;
      border-radius: 999px;
      border: 1.5px solid var(--border);
      background: var(--surface);
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.12s;
    }
    .chip.selected {
      background: var(--primary);
      border-color: var(--primary);
      color: #fff;
    }

    /* ================= MATRIX TABLE ================= */
    .matrix-scroll { overflow-x: auto; margin-top: 14px; }
    .matrix-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 760px;
      font-size: 0.8rem;
    }
    .matrix-table th, .matrix-table td {
      border: 1px solid var(--border);
      padding: 8px;
      vertical-align: top;
      text-align: left;
    }
    .matrix-table th { background: var(--surface-soft); }

    /* ================= MODALS & TOAST ================= */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 8, 0.48);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 80;
    }
    .modal-backdrop.open { display: flex; }
    .modal {
      background: #fff;
      border-radius: 22px;
      max-width: 680px;
      width: 100%;
      max-height: 90vh;
      overflow-y: auto;
      padding: 22px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.22);
    }

    .toast {
      position: fixed;
      bottom: 84px;
      left: 50%;
      transform: translateX(-50%);
      background: #14200D;
      color: #fff;
      padding: 11px 18px;
      border-radius: 999px;
      font-size: 0.86rem;
      font-weight: 700;
      z-index: 100;
      display: none;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);
    }
    .toast.show { display: block; }

    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    .section-title {
      font-size: 1.12rem;
      font-weight: 800;
      letter-spacing: -0.015em;
    }

    @media (max-width: 980px) {
      .hero-grid { grid-template-columns: 1fr; }
      .desktop-nav { display: none; }
      .bottom-nav { display: flex; }
      .stepper-row { grid-template-columns: 1fr; }
      .container { padding: 0 13px; }
      .topbar-inner { padding: 10px 13px; }
    }
  </style>
</head>
<body>

  <!-- ==================== 1. WIZARD DE INICIO (ESQUEMA VACÍO) ==================== -->
  <div id="onboardingShell" class="wizard-shell">
    <div class="wizard-top">
      <div class="wizard-nav-row">
        <div class="brand-mini">
          <div class="brand-logo">🥑</div>
          <span>NeatEat Perú</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <button class="btn btn-ghost btn-sm" id="wizBtnBack" type="button">← Atrás</button>
          <button class="btn btn-outline btn-sm" id="wizBtnDemo" type="button">Explorar ejemplo</button>
        </div>
      </div>
      <div class="progress-track">
        <div class="progress-bar-fill" id="wizProgressBar" style="width: 20%;"></div>
      </div>
    </div>

    <div class="wizard-body" id="wizardStepContainer"></div>
  </div>

  <!-- ==================== 2. APP PRINCIPAL ==================== -->
  <div id="mainAppShell" class="app-shell hidden">
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand-mini">
          <div class="brand-logo">🥑</div>
          <div>
            <div style="font-weight:800;font-size:1.02rem;line-height:1.1;">NeatEat Perú</div>
            <div id="topGreeting" style="font-size:0.75rem;color:var(--muted);font-weight:600;">Tu semana saludable</div>
          </div>
        </div>

        <nav class="desktop-nav" aria-label="Navegación principal">
          <button class="nav-pill active" data-nav="plan">📅 Mi Plan</button>
          <button class="nav-pill" data-nav="groceries">🛒 Compras <span class="nav-count" id="navGroceryBadge">0</span></button>
          <button class="nav-pill" data-nav="kitchen">🍳 Cocina y Refri</button>
          <button class="nav-pill" data-nav="profile">👤 Perfil y Diario</button>
        </nav>

        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
          <span class="badge green" id="topHouseholdPill" style="white-space:nowrap;">🏠 MI-HOGAR</span>
          <button class="btn btn-outline btn-sm" id="btnRestartWizard" style="white-space:nowrap;" title="Volver al cuestionario inicial">✨ Editar metas</button>
        </div>
      </div>
    </header>

    <main class="container">
      <!-- VISTA 1: MI PLAN -->
      <section id="view-plan">
        <div class="hero-grid" id="heroSummaryGrid"></div>

        <div class="card">
          <div class="section-head">
            <div>
              <div class="section-title">Menú de la semana</div>
              <div id="planMetaSubtitle" style="font-size:0.82rem;color:var(--muted);"></div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-outline btn-sm" id="btnToggleMatrix">📋 Ver 7 días</button>
              <button class="btn btn-primary btn-sm" id="btnRegeneratePlan">🔄 Nuevo menú</button>
            </div>
          </div>

          <div class="day-strip" id="dayStrip"></div>
          <div class="meals-grid" id="dayMealsGrid"></div>
          <div id="matrixWrapper" class="matrix-scroll hidden"></div>
        </div>
      </section>

      <!-- VISTA 2: COMPRAS -->
      <section id="view-groceries" class="hidden">
        <div class="hero-grid" id="groceryCompareCards"></div>

        <div class="card">
          <div class="section-head">
            <div>
              <div class="section-title">Tu lista de compras en unidades reales</div>
              <div id="grocerySub" style="font-size:0.82rem;color:var(--muted);"></div>
            </div>
            <button class="btn btn-primary" id="btnCopyWhatsapp">📲 Enviar por WhatsApp</button>
          </div>
          <div id="groceryGroupsContainer"></div>
        </div>
      </section>

      <!-- VISTA 3: COCINA Y REFRI -->
      <section id="view-kitchen" class="hidden">
        <div class="card">
          <div class="section-head">
            <div>
              <div class="section-title">🧊 ¿Qué ya tienes en tu refri o despensa?</div>
              <div style="font-size:0.82rem;color:var(--muted);">
                Marca o escribe lo que tienes en casa: lo descontamos de tu lista de compras y te mostramos qué puedes cocinar hoy.
              </div>
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <input type="text" id="pantryScanInput" placeholder="Ej: tengo pollo, papa amarilla, cebolla roja y limón..." style="flex:1;min-width:220px;" />
            <button class="btn btn-primary" id="btnScanPantry">✨ Detectar</button>
          </div>
          <div class="chip-wrap" id="pantryChipsWrap"></div>
        </div>

        <div class="card">
          <div class="section-head">
            <div class="section-title">🥘 Platos que aprovechan lo que ya tienes</div>
          </div>
          <div class="meals-grid" id="pantryMatchesGrid"></div>
        </div>

        <div class="card">
          <div class="section-head">
            <div>
              <div class="section-title">📖 Recetario peruano</div>
              <div style="font-size:0.82rem;color:var(--muted);">Explora todas las recetas o importa una de TikTok/Web.</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input type="text" id="recipeSearchInput" placeholder="Buscar plato..." style="width:200px;" />
              <button class="btn btn-outline btn-sm" id="btnOpenImportModal">➕ Importar receta</button>
            </div>
          </div>
          <div class="meals-grid" id="recipesCatalogGrid"></div>
        </div>
      </section>

      <!-- VISTA 4: PERFIL Y DIARIO TPCA -->
      <section id="view-profile" class="hidden">
        <div class="card">
          <div class="section-head">
            <div>
              <div class="section-title">🍽️ Diario de hoy (Platos típicos y menú de la calle · TPCA INS)</div>
              <div id="diaryTargetLine" style="font-size:0.82rem;color:var(--muted);"></div>
            </div>
          </div>

          <div class="form-grid" style="margin-bottom:12px;">
            <label class="field">¿Qué comiste fuera del plan?
              <select id="tpcaDishSelect"></select>
            </label>
            <label class="field">Momento del día
              <select id="tpcaSlotSelect">
                <option value="almuerzo">Almuerzo</option>
                <option value="desayuno">Desayuno</option>
                <option value="cena">Cena</option>
                <option value="snack">Snack</option>
              </select>
            </label>
            <label class="field">Porción aprox. (gramos)
              <input type="number" id="tpcaGramsInput" min="50" max="1200" step="10" value="400" />
            </label>
          </div>
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px;">
            <button class="btn btn-primary btn-sm" id="btnLogTpcaDish">➕ Sumar a mi día</button>
            <span id="tpcaPreviewText" style="font-size:0.82rem;color:var(--muted);"></span>
          </div>

          <div id="todayLogsList"></div>
        </div>

        <div class="card">
          <div class="section-head">
            <div>
              <div class="section-title">🏠 Tu Hogar y Preferencias</div>
              <div style="font-size:0.82rem;color:var(--muted);">Comparte tu código de hogar o reinicia el cuestionario desde cero.</div>
            </div>
          </div>
          <div id="profileSummaryBox" style="margin-bottom:14px;"></div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="btnProfileReconfigure">⚙️ Volver a configurar metas</button>
            <button class="btn btn-outline btn-sm" id="btnSwitchHousehold">🔑 Cambiar código de hogar</button>
            <button class="btn btn-outline btn-sm" id="btnResetEmpty">🧹 Empezar desde cero (vacío)</button>
          </div>
        </div>
      </section>
    </main>

    <!-- NAVEGACIÓN INFERIOR MÓVIL -->
    <nav class="bottom-nav" aria-label="Menú inferior móvil">
      <button class="bottom-tab active" data-nav="plan"><span class="ico">📅</span><span>Mi Plan</span></button>
      <button class="bottom-tab" data-nav="groceries"><span class="ico">🛒</span><span>Compras</span></button>
      <button class="bottom-tab" data-nav="kitchen"><span class="ico">🍳</span><span>Cocina</span></button>
      <button class="bottom-tab" data-nav="profile"><span class="ico">👤</span><span>Perfil</span></button>
    </nav>
  </div>

  <!-- MODAL DETALLE / SWAP / IMPORTAR -->
  <div class="modal-backdrop" id="appModal">
    <div class="modal" id="appModalBody"></div>
  </div>

  <div class="toast" id="toast"></div>

  <script>
    const MOTIVATIONS = [
      { id: 'ahorrar', emoji: '💰', title: 'Ahorrar en mis compras semanales', desc: 'Menús caseros ricos cuidando cada Sol en el mercado o súper.' },
      { id: 'bajar_peso', emoji: '🥗', title: 'Bajar grasa sin dejar comida criolla', desc: 'Porciones calibradas con Lomo, Ceviche, Causa y menestras.' },
      { id: 'ganar_musculo', emoji: '💪', title: 'Ganar masa muscular y energía', desc: 'Platos altos en proteína dentro de tu presupuesto semanal.' },
      { id: 'organizar_familia', emoji: '⏱️', title: 'Dejar de pensar qué cocinar hoy', desc: 'Plan de 7 días y lista de mercado lista para WhatsApp.' }
    ];

    const STORES = [
      { id: 'mercado', name: 'Mercado de Barrio', sub: 'Precios más bajos en frescos', emoji: '🥬', color: '#16A34A' },
      { id: 'plaza_vea', name: 'Plaza Vea', sub: 'Súper tradicional', emoji: '🔴', color: '#DC2626' },
      { id: 'metro', name: 'Metro', sub: 'Variedad semanal', emoji: '🟡', color: '#CA8A04' },
      { id: 'tottus', name: 'Tottus', sub: 'Ofertas y abarrotes', emoji: '🟢', color: '#15803D' },
      { id: 'mass', name: 'Tiendas Mass', sub: 'Compra rápida cerca', emoji: '🔵', color: '#2563EB' }
    ];

    const DIETS = [
      { id: 'balanceada', emoji: '🇵🇪', title: 'Balanceada peruana', desc: 'De todo un poco, equilibrado y casero.' },
      { id: 'economica_criolla', emoji: '🍲', title: 'Económica criolla', desc: 'Máximo ahorro con menestras, pollo y bonito.' },
      { id: 'alta_proteina', emoji: '🥩', title: 'Alta en proteína', desc: 'Prioriza saciedad y tono muscular.' },
      { id: 'baja_carbo', emoji: '🥑', title: 'Baja en carbohidratos', desc: 'Menos harinas, más palta, huevo y verduras.' },
      { id: 'vegetariana', emoji: '🧀', title: 'Vegetariana', desc: 'Sin carnes ni pescados (incluye huevo/lácteos).' },
      { id: 'vegana', emoji: '🌱', title: '100% Vegana', desc: 'Solo ingredientes de origen vegetal.' },
      { id: 'sin_gluten', emoji: '🌾', title: 'Sin gluten', desc: 'A base de papa, camote, quinua y arroz.' }
    ];

    const ALLERGIES = [
      { id: 'lacteos', label: 'Lácteos' },
      { id: 'huevo', label: 'Huevo' },
      { id: 'gluten', label: 'Gluten' },
      { id: 'pescado', label: 'Pescado' },
      { id: 'mani', label: 'Maní' },
      { id: 'soya', label: 'Soya' }
    ];

    const APPLIANCES = [
      { id: 'cocina_gas', label: 'Cocina a gas' },
      { id: 'sarten', label: 'Sartén' },
      { id: 'arrocera', label: 'Olla arrocera' },
      { id: 'licuadora', label: 'Licuadora' },
      { id: 'horno', label: 'Horno' },
      { id: 'air_fryer', label: 'Air Fryer' },
      { id: 'microondas', label: 'Microondas' }
    ];

    const ACTIVITIES = [
      { id: 'sedentario', emoji: '💻', title: 'Trabajo sentado / poco movimiento', desc: 'Casi sin ejercicio semanal.' },
      { id: 'ligero', emoji: '🚶', title: 'Ligero (1 a 2 días/sem)', desc: 'Caminatas o deporte suave.' },
      { id: 'moderado', emoji: '🏃', title: 'Moderado (3 a 4 días/sem)', desc: 'Entreno o actividad regular.' },
      { id: 'intenso', emoji: '🏋️', title: 'Intenso (5+ días/sem)', desc: 'Entrenamiento frecuente o trabajo físico.' }
    ];

    let householdCode = localStorage.getItem('neateat_pe_household') || 'MI-HOGAR';
    let appData = null;
    let activeTab = 'plan';
    let selectedDayIndex = 0;
    let showMatrix = false;
    let wizStep = 1;

    // Estado borrador del cuestionario (arranca vacío / neutro)
    let draft = {
      primaryMotivation: '',
      channel: '',
      weeklyBudgetPen: 160,
      adults: 1,
      children: 0,
      mealPrepMode: false,
      dietStyle: '',
      allergies: [],
      appliances: ['cocina_gas', 'sarten', 'licuadora'],
      name: '',
      sex: 'F',
      age: 28,
      weightKg: 65,
      heightCm: 165,
      activityLevel: 'moderado'
    };

    function esc(v) {
      return String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      setTimeout(() => el.classList.remove('show'), 2600);
    }

    function saveLocalState() {
      if (appData && appData.state) {
        try {
          localStorage.setItem('neateat_pe_state_' + householdCode, JSON.stringify(appData.state));
        } catch {}
      }
    }

    function loadLocalState() {
      try {
        const raw = localStorage.getItem('neateat_pe_state_' + householdCode);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }

    async function api(path, method = 'GET', body = null) {
      const sep = path.includes('?') ? '&' : '?';
      const url = path + sep + 'household=' + encodeURIComponent(householdCode);
      const opts = { method, headers: {} };
      if (body !== null) {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify({
          ...body,
          householdCode,
          clientState: appData ? appData.state : loadLocalState()
        });
      }
      const res = await fetch(url, opts);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error en servidor');
      return data;
    }

    async function bootstrap() {
      const data = await api('/api/bootstrap');
      const cached = loadLocalState();
      // Si el backend es stateless (ej. Vercel) y aún está vacío pero el usuario ya tiene plan guardado en este navegador, restaurarlo
      if (!data.state.onboarded && cached && cached.onboarded && cached.plan) {
        data.state = cached;
      }
      appData = data;
      saveLocalState();
      renderRoot();
    }

    function renderRoot() {
      if (!appData) return;
      const isOnboarded = Boolean(appData.state.onboarded && appData.state.plan);
      document.getElementById('onboardingShell').classList.toggle('hidden', isOnboarded);
      document.getElementById('mainAppShell').classList.toggle('hidden', !isOnboarded);

      if (!isOnboarded) {
        renderWizardStep();
      } else {
        renderApp();
      }
    }

    /* ==================== RENDER WIZARD (DESDE CERO) ==================== */
    function renderWizardStep() {
      const pct = Math.round((wizStep / 5) * 100);
      document.getElementById('wizProgressBar').style.width = pct + '%';
      document.getElementById('wizBtnBack').classList.toggle('hidden', wizStep === 1);

      const box = document.getElementById('wizardStepContainer');

      if (wizStep === 1) {
        box.innerHTML =
          '<div class="step-kicker">Paso 1 de 5 · Tu objetivo</div>' +
          '<h1 class="step-title">¿Qué quieres lograr primero con tu alimentación?</h1>' +
          '<p class="step-subtitle">En menos de 1 minuto armamos tu menú semanal peruano y tu lista de compras.</p>' +
          '<div class="option-stack">' +
            MOTIVATIONS.map((m) =>
              '<button type="button" class="choice-card ' + (draft.primaryMotivation === m.id ? 'selected' : '') + '" data-wiz-motivation="' + m.id + '">' +
                '<div class="choice-icon">' + m.emoji + '</div>' +
                '<div class="choice-text"><strong>' + esc(m.title) + '</strong><span>' + esc(m.desc) + '</span></div>' +
                '<div class="choice-check">' + (draft.primaryMotivation === m.id ? '✓' : '') + '</div>' +
              '</button>'
            ).join('') +
          '</div>';
      } else if (wizStep === 2) {
        box.innerHTML =
          '<div class="step-kicker">Paso 2 de 5 · Lugar de compra</div>' +
          '<h1 class="step-title">¿Dónde sueles comprar tus víveres?</h1>' +
          '<p class="step-subtitle">Calculamos precios reales en Soles (S/) según el canal que elijas.</p>' +
          '<div class="store-grid">' +
            STORES.map((s) =>
              '<button type="button" class="store-card ' + (draft.channel === s.id ? 'selected' : '') + '" data-wiz-store="' + s.id + '">' +
                '<div class="store-badge-dot" style="background:' + s.color + '">' + s.emoji + '</div>' +
                '<strong style="display:block;font-size:0.95rem;">' + esc(s.name) + '</strong>' +
                '<span style="display:block;font-size:0.78rem;color:var(--muted);margin-top:3px;">' + esc(s.sub) + '</span>' +
              '</button>'
            ).join('') +
          '</div>';
      } else if (wizStep === 3) {
        const servingsTotal = draft.adults + draft.children * 0.6;
        const perMeal = (draft.weeklyBudgetPen / (7 * 3.5 * Math.max(1, servingsTotal))).toFixed(2);
        box.innerHTML =
          '<div class="step-kicker">Paso 3 de 5 · Presupuesto y hogar</div>' +
          '<h1 class="step-title">¿Cuánto planeas gastar esta semana?</h1>' +
          '<p class="step-subtitle">Ajustamos las recetas e ingredientes para respetar tu bolsillo.</p>' +
          '<div class="budget-hero-box">' +
            '<div style="font-size:0.82rem;font-weight:700;color:var(--muted);">PRESUPUESTO SEMANAL</div>' +
            '<div class="budget-big" id="wizBudgetDisplay">S/ ' + draft.weeklyBudgetPen + '</div>' +
            '<input type="range" id="wizBudgetRange" min="70" max="450" step="5" value="' + draft.weeklyBudgetPen + '" />' +
            '<div id="wizBudgetHint" style="font-size:0.82rem;color:var(--muted);">Aprox. <strong>S/ ' + perMeal + '</strong> por plato servido</div>' +
          '</div>' +
          '<div class="stepper-row">' +
            '<div class="stepper-box"><div><strong>Adultos</strong><div style="font-size:0.76rem;color:var(--muted);">Mayores de 14 años</div></div>' +
              '<div class="stepper-ctrl"><button type="button" class="stepper-btn" data-step-field="adults" data-delta="-1">−</button><strong id="wizAdultsVal">' + draft.adults + '</strong><button type="button" class="stepper-btn" data-step-field="adults" data-delta="1">+</button></div>' +
            '</div>' +
            '<div class="stepper-box"><div><strong>Niños</strong><div style="font-size:0.76rem;color:var(--muted);">Porciones ajustadas</div></div>' +
              '<div class="stepper-ctrl"><button type="button" class="stepper-btn" data-step-field="children" data-delta="-1">−</button><strong id="wizChildrenVal">' + draft.children + '</strong><button type="button" class="stepper-btn" data-step-field="children" data-delta="1">+</button></div>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="choice-card ' + (draft.mealPrepMode ? 'selected' : '') + '" id="wizToggleMealPrep">' +
            '<div class="choice-icon">🥡</div>' +
            '<div class="choice-text"><strong>Activar Modo Táper / Meal Prep</strong><span>Cocina cada 2 días para ahorrar gas, tiempo y llevar al trabajo.</span></div>' +
            '<div class="choice-check">' + (draft.mealPrepMode ? '✓' : '') + '</div>' +
          '</button>' +
          '<div class="wizard-footer"><button type="button" class="btn btn-primary btn-block" id="wizBtnNext3">Continuar →</button></div>';
      } else if (wizStep === 4) {
        box.innerHTML =
          '<div class="step-kicker">Paso 4 de 5 · Tus gustos y cocina</div>' +
          '<h1 class="step-title">¿Cómo te gustaría comer?</h1>' +
          '<p class="step-subtitle">Filtramos ingredientes uno por uno para no sugerirte algo que no comes.</p>' +
          '<div class="option-stack" style="margin-bottom:16px;">' +
            DIETS.map((d) =>
              '<button type="button" class="choice-card ' + (draft.dietStyle === d.id ? 'selected' : '') + '" data-wiz-diet="' + d.id + '">' +
                '<div class="choice-icon">' + d.emoji + '</div>' +
                '<div class="choice-text"><strong>' + esc(d.title) + '</strong><span>' + esc(d.desc) + '</span></div>' +
                '<div class="choice-check">' + (draft.dietStyle === d.id ? '✓' : '') + '</div>' +
              '</button>'
            ).join('') +
          '</div>' +
          '<div class="card" style="margin-bottom:12px;">' +
            '<div style="font-size:0.84rem;font-weight:800;margin-bottom:8px;">¿Alguna alergia o alimento que evitas? (opcional)</div>' +
            '<div class="chip-wrap">' +
              ALLERGIES.map((a) =>
                '<button type="button" class="chip ' + (draft.allergies.includes(a.id) ? 'selected' : '') + '" data-wiz-allergy="' + a.id + '">' + esc(a.label) + '</button>'
              ).join('') +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div style="font-size:0.84rem;font-weight:800;margin-bottom:8px;">¿Qué usas en tu cocina?</div>' +
            '<div class="chip-wrap">' +
              APPLIANCES.map((a) =>
                '<button type="button" class="chip ' + (draft.appliances.includes(a.id) ? 'selected' : '') + '" data-wiz-appliance="' + a.id + '">' + esc(a.label) + '</button>'
              ).join('') +
            '</div>' +
          '</div>' +
          '<div class="wizard-footer"><button type="button" class="btn btn-primary btn-block" id="wizBtnNext4" ' + (!draft.dietStyle ? 'disabled' : '') + '>Continuar →</button></div>';
      } else if (wizStep === 5) {
        box.innerHTML =
          '<div class="step-kicker">Paso 5 de 5 · Tus porciones exactas</div>' +
          '<h1 class="step-title">Último paso para calibrar tus calorías</h1>' +
          '<p class="step-subtitle">Solo usamos estos datos para calcular el tamaño ideal de tus platos. Sin cuentas ni tarjetas.</p>' +
          '<div class="card">' +
            '<div class="form-grid" style="margin-bottom:12px;">' +
              '<label class="field">¿Cómo te llamas? (opcional)<input type="text" id="wizName" placeholder="Ej: Camila" value="' + esc(draft.name) + '" /></label>' +
              '<label class="field">Sexo biológico (TMB)<select id="wizSex"><option value="F" ' + (draft.sex === 'F' ? 'selected' : '') + '>Mujer</option><option value="M" ' + (draft.sex === 'M' ? 'selected' : '') + '>Hombre</option></select></label>' +
              '<label class="field">Edad (años)<input type="number" id="wizAge" min="16" max="90" value="' + draft.age + '" /></label>' +
              '<label class="field">Peso actual (kg)<input type="number" id="wizWeight" min="35" max="220" step="0.5" value="' + draft.weightKg + '" /></label>' +
              '<label class="field">Estatura (cm)<input type="number" id="wizHeight" min="120" max="220" value="' + draft.heightCm + '" /></label>' +
            '</div>' +
            '<div style="font-size:0.82rem;font-weight:800;color:var(--muted);margin-bottom:8px;">Tu nivel de actividad física:</div>' +
            '<div class="option-stack">' +
              ACTIVITIES.map((act) =>
                '<button type="button" class="choice-card ' + (draft.activityLevel === act.id ? 'selected' : '') + '" data-wiz-activity="' + act.id + '">' +
                  '<div class="choice-icon">' + act.emoji + '</div>' +
                  '<div class="choice-text"><strong>' + esc(act.title) + '</strong><span>' + esc(act.desc) + '</span></div>' +
                  '<div class="choice-check">' + (draft.activityLevel === act.id ? '✓' : '') + '</div>' +
                '</button>'
              ).join('') +
            '</div>' +
          '</div>' +
          '<div class="wizard-footer">' +
            '<button type="button" class="btn btn-primary btn-block" id="wizBtnFinish">✨ Crear mi menú de 7 días</button>' +
            '<div class="why-note">100% gratis · Listo al instante con precios de Perú</div>' +
          '</div>';
      }
    }

    async function finishWizard() {
      const box = document.getElementById('wizardStepContainer');
      box.innerHTML =
        '<div style="text-align:center;padding:48px 16px;">' +
          '<div style="font-size:54px;margin-bottom:14px;">🍳</div>' +
          '<h2 class="step-title">Armando tu menú semanal peruano...</h2>' +
          '<p class="step-subtitle">Optimizando recetas dentro de <strong>S/ ' + draft.weeklyBudgetPen + '</strong> y ajustando porciones a tus metas.</p>' +
        '</div>';

      const goalMap = {
        ahorrar: 'mantener',
        organizar_familia: 'mantener',
        bajar_peso: 'bajar_peso',
        ganar_musculo: 'ganar_musculo'
      };

      const res = await api('/api/onboarding', 'POST', {
        primaryMotivation: draft.primaryMotivation || 'ahorrar',
        channel: draft.channel || 'mercado',
        weeklyBudgetPen: draft.weeklyBudgetPen,
        adults: draft.adults,
        children: draft.children,
        mealPrepMode: draft.mealPrepMode,
        dietStyle: draft.dietStyle || 'balanceada',
        allergies: draft.allergies,
        appliances: draft.appliances.length > 0 ? draft.appliances : ['cocina_gas'],
        profile: {
          name: draft.name.trim() || 'Mi Hogar',
          sex: draft.sex,
          age: draft.age,
          weightKg: draft.weightKg,
          heightCm: draft.heightCm,
          activityLevel: draft.activityLevel,
          goal: goalMap[draft.primaryMotivation] || 'bajar_peso'
        }
      });

      appData.state = res.state;
      if (res.pantryMatches) appData.pantryMatches = res.pantryMatches;
      saveLocalState();
      activeTab = 'plan';
      selectedDayIndex = 0;
      renderRoot();
      showToast('¡Tu menú semanal está listo!');
    }

    /* ==================== RENDER APP PRINCIPAL ==================== */
    function renderApp() {
      const { config, grocery } = appData.state;
      const pendingCount = grocery ? grocery.items.filter((i) => !i.checked && i.gramsToBuy > 0).length : 0;

      document.getElementById('topGreeting').textContent =
        config.profile.name && config.profile.name !== 'Mi Hogar'
          ? 'Hola, ' + config.profile.name + ' 👋'
          : 'Tu plan semanal inteligente';
      document.getElementById('topHouseholdPill').textContent = '🏠 ' + config.householdCode;
      document.getElementById('navGroceryBadge').textContent = String(pendingCount);

      document.querySelectorAll('[data-nav]').forEach((el) => {
        el.classList.toggle('active', el.getAttribute('data-nav') === activeTab);
      });
      ['plan', 'groceries', 'kitchen', 'profile'].forEach((v) => {
        document.getElementById('view-' + v).classList.toggle('hidden', v !== activeTab);
      });

      renderPlanView();
      renderGroceriesView();
      renderKitchenView();
      renderProfileView();
    }

    function svgRing(pct, color) {
      const clamped = Math.max(0, Math.min(100, pct));
      const r = 44;
      const c = 2 * Math.PI * r;
      const offset = c - (clamped / 100) * c;
      return '<svg width="108" height="108" viewBox="0 0 108 108">' +
        '<circle cx="54" cy="54" r="' + r + '" fill="none" stroke="#E8EFE0" stroke-width="10" />' +
        '<circle cx="54" cy="54" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 54 54)" />' +
      '</svg>';
    }

    function renderPlanView() {
      const { config, plan, grocery, todayLogs } = appData.state;
      if (!plan || !grocery) return;

      const budgetPct = Math.round((grocery.totalEstimatedPen / Math.max(1, config.weeklyBudgetPen)) * 100);
      const budgetColor = budgetPct > 105 ? '#DC2626' : budgetPct > 92 ? '#F59E0B' : '#16A34A';

      const eatenTotals = todayLogs.reduce((acc, l) => ({
        kcal: acc.kcal + l.kcal,
        p: acc.p + l.proteinG,
        c: acc.c + l.carbsG,
        g: acc.g + l.fatG
      }), { kcal: 0, p: 0, c: 0, g: 0 });

      const kcalPct = Math.round((eatenTotals.kcal / Math.max(1, config.targets.targetKcal)) * 100);
      const remainingKcal = Math.max(0, Math.round(config.targets.targetKcal - eatenTotals.kcal));

      const budgetBadgeText = grocery.totalEstimatedPen <= config.weeklyBudgetPen
        ? '✅ Dentro de presupuesto'
        : '⚠️ Excede por S/ ' + (grocery.totalEstimatedPen - config.weeklyBudgetPen).toFixed(0);
      const budgetBadgeClass = grocery.totalEstimatedPen <= config.weeklyBudgetPen ? 'green' : 'amber';

      document.getElementById('heroSummaryGrid').innerHTML =
        '<div class="hero-card">' +
          '<div class="ring-wrap">' +
            svgRing(budgetPct, budgetColor) +
            '<div class="ring-center"><strong>S/&nbsp;' + grocery.totalEstimatedPen.toFixed(0) + '</strong><small>de S/&nbsp;' + config.weeklyBudgetPen + '</small></div>' +
          '</div>' +
          '<div style="flex:1;">' +
            '<span class="badge ' + budgetBadgeClass + '">' + budgetBadgeText + '</span>' +
            '<div style="font-weight:800;font-size:1.02rem;margin-top:6px;">Presupuesto de tu semana</div>' +
            '<div style="font-size:0.82rem;color:var(--muted);margin-top:3px;">' +
              'Ahorro en Mercado vs. Súper: <strong style="white-space:nowrap;">S/&nbsp;' + grocery.savingsVsSuperPen.toFixed(2) + '</strong>' +
              (grocery.pantrySavingsPen > 0 ? ' · <span style="white-space:nowrap;">Refri: -S/&nbsp;' + grocery.pantrySavingsPen.toFixed(2) + '</span>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="hero-card">' +
          '<div class="ring-wrap">' +
            svgRing(kcalPct, '#16A34A') +
            '<div class="ring-center"><strong>' + remainingKcal + '</strong><small>kcal libres hoy</small></div>' +
          '</div>' +
          '<div class="macro-bars">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:0.9rem;">Meta hoy: ' + config.targets.targetKcal + ' kcal</strong><span style="font-size:0.78rem;color:var(--muted);">Comido: ' + Math.round(eatenTotals.kcal) + '</span></div>' +
            '<div><div class="macro-row-head"><span>Proteína</span><span>' + eatenTotals.p.toFixed(0) + ' / ' + config.targets.proteinG + 'g</span></div><div class="mini-track"><div class="mini-fill" style="width:' + Math.min(100, Math.round((eatenTotals.p / Math.max(1, config.targets.proteinG)) * 100)) + '%;background:#16A34A;"></div></div></div>' +
            '<div><div class="macro-row-head"><span>Carbohidratos</span><span>' + eatenTotals.c.toFixed(0) + ' / ' + config.targets.carbsG + 'g</span></div><div class="mini-track"><div class="mini-fill" style="width:' + Math.min(100, Math.round((eatenTotals.c / Math.max(1, config.targets.carbsG)) * 100)) + '%;background:#F59E0B;"></div></div></div>' +
            '<div><div class="macro-row-head"><span>Grasas</span><span>' + eatenTotals.g.toFixed(0) + ' / ' + config.targets.fatG + 'g</span></div><div class="mini-track"><div class="mini-fill" style="width:' + Math.min(100, Math.round((eatenTotals.g / Math.max(1, config.targets.fatG)) * 100)) + '%;background:#0EA5E9;"></div></div></div>' +
          '</div>' +
        '</div>';

      const storeObj = STORES.find((s) => s.id === config.channel);
      document.getElementById('planMetaSubtitle').textContent =
        (storeObj ? storeObj.name : config.channel) + ' · ' + config.adults + ' adulto(s)' +
        (config.children ? ' + ' + config.children + ' niño(s)' : '') +
        (config.mealPrepMode ? ' · Modo Táper activo' : '');

      document.getElementById('dayStrip').innerHTML = plan.days.map((d, idx) =>
        '<button type="button" class="day-pill ' + (idx === selectedDayIndex ? 'active' : '') + '" data-day="' + idx + '">' +
          '<strong>' + esc(d.dayLabel.slice(0, 3)) + '</strong>' +
          '<span>' + d.totalKcalPerPerson + ' kcal</span>' +
          '<span>S/ ' + d.totalCostPen.toFixed(1) + '</span>' +
        '</button>'
      ).join('');

      const day = plan.days[selectedDayIndex] || plan.days[0];
      const slotNames = { desayuno: 'Desayuno', almuerzo: 'Almuerzo', cena: 'Cena', snack: 'Snack' };

      document.getElementById('dayMealsGrid').innerHTML = day.meals.map((m) =>
        '<div class="meal-card ' + (m.eaten ? 'eaten' : '') + '">' +
          '<div>' +
            '<div class="meal-head">' +
              '<div class="meal-thumb" style="background:' + esc(m.accentColor) + '">' + esc(m.imageEmoji) + '</div>' +
              '<div>' +
                '<span class="badge green">' + esc(slotNames[m.slotType]) + (m.isPrepLeftover ? ' · Táper' : '') + '</span>' +
                '<div class="meal-title">' + esc(m.recipeName) + '</div>' +
                '<div class="meal-subline">' + m.kcalPerPerson + ' kcal · ' + m.proteinG + 'g prot · S/ ' + m.estimatedCostPen.toFixed(2) + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="meal-actions">' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="detail" data-recipe="' + esc(m.recipeId) + '" data-mult="' + m.servingsMultiplier + '">👁️ Receta</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="swap" data-day="' + day.dayIndex + '" data-slot="' + esc(m.slotType) + '">↻ Cambiar</button>' +
            '<button type="button" class="btn ' + (m.eaten ? 'btn-primary' : 'btn-outline') + ' btn-sm" data-action="toggle-eaten" data-day="' + day.dayIndex + '" data-slot="' + esc(m.slotType) + '">' + (m.eaten ? '✅ Comido' : 'Marcar comido') + '</button>' +
          '</div>' +
        '</div>'
      ).join('');

      const matrix = document.getElementById('matrixWrapper');
      if (showMatrix) {
        matrix.classList.remove('hidden');
        const slots = ['desayuno', 'almuerzo', 'cena', 'snack'];
        matrix.innerHTML =
          '<table class="matrix-table"><thead><tr><th>Comida</th>' +
          plan.days.map((d) => '<th>' + esc(d.dayLabel) + '<br><small>S/ ' + d.totalCostPen.toFixed(1) + '</small></th>').join('') +
          '</tr></thead><tbody>' +
          slots.map((s) =>
            '<tr><td><strong>' + esc(slotNames[s]) + '</strong></td>' +
            plan.days.map((d) => {
              const meal = d.meals.find((x) => x.slotType === s);
              return meal ? '<td>' + esc(meal.imageEmoji) + ' ' + esc(meal.recipeName) + '</td>' : '<td>-</td>';
            }).join('') +
            '</tr>'
          ).join('') +
          '</tbody></table>';
      } else {
        matrix.classList.add('hidden');
      }
    }

    function renderGroceriesView() {
      const { grocery } = appData.state;
      if (!grocery) return;

      document.getElementById('groceryCompareCards').innerHTML =
        '<div class="hero-card"><div><span class="badge green">En Mercado de Barrio</span><div style="font-size:1.55rem;font-weight:900;margin-top:6px;">S/ ' + grocery.totalMercadoPen.toFixed(2) + '</div><div style="font-size:0.82rem;color:var(--muted);">Ahorras S/ ' + grocery.savingsVsSuperPen.toFixed(2) + ' frente al supermercado</div></div></div>' +
        '<div class="hero-card"><div><span class="badge">En Supermercado</span><div style="font-size:1.55rem;font-weight:900;margin-top:6px;">S/ ' + grocery.totalSuperPen.toFixed(2) + '</div><div style="font-size:0.82rem;color:var(--muted);">Plaza Vea / Metro / Tottus referencial</div></div></div>';

      document.getElementById('grocerySub').textContent =
        'Presupuesto meta: S/ ' + grocery.weeklyBudgetPen +
        (grocery.pantrySavingsPen > 0 ? ' · Ya descontamos S/ ' + grocery.pantrySavingsPen.toFixed(2) + ' de tu refri' : '');

      const groups = {};
      for (const it of grocery.items) {
        if (!groups[it.aisle]) groups[it.aisle] = [];
        groups[it.aisle].push(it);
      }

      document.getElementById('groceryGroupsContainer').innerHTML = Object.entries(groups).map(([aisle, items]) =>
        '<div class="aisle-card">' +
          '<div class="aisle-head">' + esc(aisle) + ' (' + items.length + ')</div>' +
          items.map((it) =>
            '<div class="grocery-item ' + (it.checked ? 'checked' : '') + '">' +
              '<label class="grocery-check-label">' +
                '<input type="checkbox" ' + (it.checked ? 'checked' : '') + ' data-action="toggle-grocery" data-id="' + esc(it.ingredientId) + '" />' +
                '<div><strong>' + esc(it.name) + '</strong><div style="font-size:0.78rem;color:var(--muted);">' +
                  (it.pantryGramsCovered > 0 ? 'Ya tienes ' + it.pantryGramsCovered + 'g en refri' : 'Necesitas ' + it.totalGramsNeeded + 'g') +
                '</div></div>' +
              '</label>' +
              '<div style="text-align:right;"><strong>' + esc(it.displayQuantity) + '</strong><div style="font-size:0.78rem;color:var(--muted);">~S/ ' + it.estimatedCostPen.toFixed(2) + '</div></div>' +
            '</div>'
          ).join('') +
        '</div>'
      ).join('');
    }

    function renderKitchenView() {
      const pantrySet = new Set(appData.state.pantryIds);
      document.getElementById('pantryChipsWrap').innerHTML = appData.catalog.ingredients.map((ing) =>
        '<button type="button" class="chip ' + (pantrySet.has(ing.id) ? 'selected' : '') + '" data-action="toggle-pantry" data-id="' + esc(ing.id) + '">' +
          (pantrySet.has(ing.id) ? '✓ ' : '') + esc(ing.name) +
        '</button>'
      ).join('');

      const matches = (appData.pantryMatches || []).slice(0, 6);
      document.getElementById('pantryMatchesGrid').innerHTML = matches.map((m) =>
        '<div class="meal-card">' +
          '<div class="meal-head">' +
            '<div class="meal-thumb" style="background:' + esc(m.recipe.accentColor) + '">' + esc(m.recipe.imageEmoji) + '</div>' +
            '<div>' +
              '<span class="badge ' + (m.coveragePct >= 50 ? 'green' : '') + '">' + m.coveragePct + '% en tu casa</span>' +
              '<div class="meal-title">' + esc(m.recipe.name) + '</div>' +
              '<div class="meal-subline">' + (m.missingIngredients.length === 0 ? 'Tienes todo para cocinarlo' : 'Falta: ' + esc(m.missingIngredients.slice(0, 2).join(', '))) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="meal-actions"><button type="button" class="btn btn-outline btn-sm" data-action="detail" data-recipe="' + esc(m.recipe.id) + '" data-mult="1">👁️ Ver pasos</button></div>' +
        '</div>'
      ).join('');

      const q = (document.getElementById('recipeSearchInput').value || '').toLowerCase().trim();
      const catalog = appData.catalog.recipes.filter((r) => !q || r.name.toLowerCase().includes(q) || r.cuisineTag.toLowerCase().includes(q));
      document.getElementById('recipesCatalogGrid').innerHTML = catalog.map((r) =>
        '<div class="meal-card">' +
          '<div class="meal-head">' +
            '<div class="meal-thumb" style="background:' + esc(r.accentColor) + '">' + esc(r.imageEmoji) + '</div>' +
            '<div>' +
              '<span class="badge">' + esc(r.cuisineTag) + '</span>' +
              '<div class="meal-title">' + esc(r.name) + '</div>' +
              '<div class="meal-subline">' + r.kcal + ' kcal · ' + r.proteinG + 'g prot · ' + (r.prepMin + r.cookMin) + ' min</div>' +
            '</div>' +
          '</div>' +
          '<div class="meal-actions"><button type="button" class="btn btn-outline btn-sm" data-action="detail" data-recipe="' + esc(r.id) + '" data-mult="1">👁️ Ver receta</button></div>' +
        '</div>'
      ).join('');
    }

    function renderProfileView() {
      const { config, todayLogs } = appData.state;
      document.getElementById('diaryTargetLine').textContent =
        'Meta diaria: ' + config.targets.targetKcal + ' kcal · Proteína: ' + config.targets.proteinG + 'g · Carbs: ' + config.targets.carbsG + 'g';

      const sel = document.getElementById('tpcaDishSelect');
      if (sel.options.length === 0) {
        appData.catalog.typicalDishesIns.forEach((d) => {
          const opt = document.createElement('option');
          opt.value = d.id;
          opt.textContent = d.name;
          sel.appendChild(opt);
        });
      }
      updateTpcaPreview();

      document.getElementById('todayLogsList').innerHTML = todayLogs.length === 0
        ? '<div style="font-size:0.86rem;color:var(--muted);">Aún no registras comidas hoy. Marca un plato en <strong>Mi Plan</strong> o agrega un plato típico arriba.</div>'
        : todayLogs.map((l) =>
            '<div class="grocery-item">' +
              '<div><strong>' + esc(l.foodName) + '</strong> <span class="badge">' + esc(l.slotType) + '</span><div style="font-size:0.78rem;color:var(--muted);">' + l.grams + 'g · P: ' + l.proteinG + 'g · C: ' + l.carbsG + 'g · G: ' + l.fatG + 'g</div></div>' +
              '<div style="display:flex;align-items:center;gap:8px;"><strong>' + Math.round(l.kcal) + ' kcal</strong><button type="button" class="btn btn-outline btn-sm" data-action="delete-log" data-id="' + esc(l.id) + '">🗑️</button></div>' +
            '</div>'
          ).join('');

      document.getElementById('profileSummaryBox').innerHTML =
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
          '<span class="badge green">Hogar: ' + esc(config.householdCode) + '</span>' +
          '<span class="badge">Presupuesto: S/ ' + config.weeklyBudgetPen + '/sem</span>' +
          '<span class="badge">Dieta: ' + esc(config.dietStyle) + '</span>' +
          '<span class="badge">TMB: ' + config.targets.bmr + ' kcal · TDEE: ' + config.targets.tdee + ' kcal</span>' +
        '</div>';
    }

    function updateTpcaPreview() {
      const id = document.getElementById('tpcaDishSelect').value;
      const grams = Number(document.getElementById('tpcaGramsInput').value) || 400;
      const dish = appData.catalog.typicalDishesIns.find((d) => d.id === id);
      if (!dish) return;
      const f = grams / 100;
      document.getElementById('tpcaPreviewText').textContent =
        Math.round(dish.kcalPer100g * f) + ' kcal · ' + (dish.proteinPer100g * f).toFixed(1) + 'g prot (' + dish.source + ')';
    }

    function openRecipeModal(recipeId, mult) {
      const recipe = appData.catalog.recipes.find((r) => r.id === recipeId);
      if (!recipe) return;
      const ingMap = new Map(appData.catalog.ingredients.map((i) => [i.id, i]));
      document.getElementById('appModalBody').innerHTML =
        '<div class="section-head"><div><span class="badge green">' + esc(recipe.cuisineTag) + '</span><h3 style="margin-top:6px;">' + esc(recipe.imageEmoji) + ' ' + esc(recipe.name) + '</h3></div><button type="button" class="btn btn-outline btn-sm" data-action="close-modal">Cerrar</button></div>' +
        '<p style="font-size:0.9rem;color:var(--muted);margin-bottom:12px;">' + esc(recipe.description) + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">' +
          '<span class="badge">🔥 ' + Math.round(recipe.kcal * mult) + ' kcal</span>' +
          '<span class="badge">🥩 Prot ' + (recipe.proteinG * mult).toFixed(1) + 'g</span>' +
          '<span class="badge">🍚 Carbs ' + (recipe.carbsG * mult).toFixed(1) + 'g</span>' +
          '<span class="badge">🩸 Hierro ' + (recipe.ironMg * mult).toFixed(1) + 'mg</span>' +
        '</div>' +
        '<h4 style="margin-bottom:6px;">Ingredientes (porción ' + mult + 'x)</h4>' +
        '<ul style="padding-left:18px;margin-bottom:14px;font-size:0.88rem;">' +
          recipe.ingredients.map((i) => {
            const meta = ingMap.get(i.ingredientId);
            return '<li><strong>' + esc(meta ? meta.name : i.ingredientId) + '</strong>: ' + Math.round(i.grams * mult) + 'g (' + esc(i.householdMeasure) + ')</li>';
          }).join('') +
        '</ul>' +
        '<h4 style="margin-bottom:6px;">Preparación</h4>' +
        '<ol style="padding-left:18px;font-size:0.88rem;display:grid;gap:6px;">' + recipe.steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>';
      document.getElementById('appModal').classList.add('open');
    }

    function openSwapModal(dayIndex, slotType) {
      const list = appData.catalog.recipes.filter((r) => r.slotTypes.includes(slotType));
      document.getElementById('appModalBody').innerHTML =
        '<div class="section-head"><div class="section-title">↻ Cambiar ' + esc(slotType) + '</div><button type="button" class="btn btn-outline btn-sm" data-action="close-modal">Cerrar</button></div>' +
        list.map((r) =>
          '<div class="grocery-item"><div><strong>' + esc(r.imageEmoji) + ' ' + esc(r.name) + '</strong><div style="font-size:0.78rem;color:var(--muted);">' + r.kcal + ' kcal · ' + r.proteinG + 'g prot</div></div><button type="button" class="btn btn-primary btn-sm" data-action="confirm-swap" data-day="' + dayIndex + '" data-slot="' + esc(slotType) + '" data-recipe="' + esc(r.id) + '">Elegir</button></div>'
        ).join('');
      document.getElementById('appModal').classList.add('open');
    }

    function openImportModal() {
      document.getElementById('appModalBody').innerHTML =
        '<div class="section-head"><div class="section-title">📥 Importar receta al catálogo</div><button type="button" class="btn btn-outline btn-sm" data-action="close-modal">Cerrar</button></div>' +
        '<div class="form-grid" style="margin-bottom:10px;">' +
          '<label class="field">Nombre del plato<input type="text" id="impTitle" placeholder="Ej: Saltado de vainitas" /></label>' +
          '<label class="field">Momento<select id="impSlot"><option value="almuerzo">Almuerzo</option><option value="desayuno">Desayuno</option><option value="cena">Cena</option><option value="snack">Snack</option></select></label>' +
        '</div>' +
        '<label class="field" style="margin-bottom:10px;">Ingredientes (uno por línea)<textarea id="impIngredients" rows="3" placeholder="200g pechuga de pollo&#10;150g vainitas&#10;1 papa amarilla"></textarea></label>' +
        '<label class="field" style="margin-bottom:14px;">Pasos<textarea id="impSteps" rows="3" placeholder="1. Saltear pollo..."></textarea></label>' +
        '<button type="button" class="btn btn-primary btn-block" data-action="submit-import">Guardar receta</button>';
      document.getElementById('appModal').classList.add('open');
    }

    /* ==================== EVENTOS DELEGADOS ==================== */
    document.addEventListener('click', async (ev) => {
      const target = ev.target && ev.target.closest ? ev.target : null;
      if (!target) return;

      // Wizard eventos
      const motBtn = target.closest('[data-wiz-motivation]');
      if (motBtn) {
        draft.primaryMotivation = motBtn.getAttribute('data-wiz-motivation');
        wizStep = 2;
        renderWizardStep();
        return;
      }
      const storeBtn = target.closest('[data-wiz-store]');
      if (storeBtn) {
        draft.channel = storeBtn.getAttribute('data-wiz-store');
        wizStep = 3;
        renderWizardStep();
        return;
      }
      const stepBtn = target.closest('[data-step-field]');
      if (stepBtn) {
        const f = stepBtn.getAttribute('data-step-field');
        const delta = Number(stepBtn.getAttribute('data-delta'));
        const min = f === 'adults' ? 1 : 0;
        draft[f] = Math.max(min, Math.min(10, draft[f] + delta));
        renderWizardStep();
        return;
      }
      if (target.closest('#wizToggleMealPrep')) {
        draft.mealPrepMode = !draft.mealPrepMode;
        renderWizardStep();
        return;
      }
      if (target.closest('#wizBtnNext3')) { wizStep = 4; renderWizardStep(); return; }
      const dietBtn = target.closest('[data-wiz-diet]');
      if (dietBtn) {
        draft.dietStyle = dietBtn.getAttribute('data-wiz-diet');
        renderWizardStep();
        return;
      }
      const allergyBtn = target.closest('[data-wiz-allergy]');
      if (allergyBtn) {
        const id = allergyBtn.getAttribute('data-wiz-allergy');
        draft.allergies = draft.allergies.includes(id) ? draft.allergies.filter((x) => x !== id) : [...draft.allergies, id];
        renderWizardStep();
        return;
      }
      const appBtn = target.closest('[data-wiz-appliance]');
      if (appBtn) {
        const id = appBtn.getAttribute('data-wiz-appliance');
        draft.appliances = draft.appliances.includes(id) ? draft.appliances.filter((x) => x !== id) : [...draft.appliances, id];
        renderWizardStep();
        return;
      }
      if (target.closest('#wizBtnNext4')) { wizStep = 5; renderWizardStep(); return; }
      const actBtn = target.closest('[data-wiz-activity]');
      if (actBtn) {
        draft.activityLevel = actBtn.getAttribute('data-wiz-activity');
        renderWizardStep();
        return;
      }
      if (target.closest('#wizBtnFinish')) {
        draft.name = document.getElementById('wizName').value;
        draft.sex = document.getElementById('wizSex').value;
        draft.age = Number(document.getElementById('wizAge').value) || 28;
        draft.weightKg = Number(document.getElementById('wizWeight').value) || 65;
        draft.heightCm = Number(document.getElementById('wizHeight').value) || 165;
        await finishWizard();
        return;
      }

      // Navegación principal
      const navBtn = target.closest('[data-nav]');
      if (navBtn) {
        activeTab = navBtn.getAttribute('data-nav');
        renderApp();
        return;
      }
      const dayBtn = target.closest('[data-day]');
      if (dayBtn && dayBtn.classList.contains('day-pill')) {
        selectedDayIndex = Number(dayBtn.getAttribute('data-day'));
        renderPlanView();
        return;
      }

      const actEl = target.closest('[data-action]');
      if (!actEl) return;
      const action = actEl.getAttribute('data-action');

      if (action === 'detail') {
        openRecipeModal(actEl.getAttribute('data-recipe'), Number(actEl.getAttribute('data-mult') || 1));
      } else if (action === 'swap') {
        openSwapModal(Number(actEl.getAttribute('data-day')), actEl.getAttribute('data-slot'));
      } else if (action === 'confirm-swap') {
        const res = await api('/api/plan/swap', 'POST', {
          dayIndex: Number(actEl.getAttribute('data-day')),
          slotType: actEl.getAttribute('data-slot'),
          recipeId: actEl.getAttribute('data-recipe')
        });
        appData.state = res.state;
        saveLocalState();
        document.getElementById('appModal').classList.remove('open');
        renderApp();
        showToast('Plato cambiado y lista recalculada');
      } else if (action === 'toggle-eaten') {
        const res = await api('/api/plan/toggle-eaten', 'POST', {
          dayIndex: Number(actEl.getAttribute('data-day')),
          slotType: actEl.getAttribute('data-slot')
        });
        appData.state = res.state;
        saveLocalState();
        renderApp();
        showToast('Estado actualizado');
      } else if (action === 'toggle-pantry') {
        const id = actEl.getAttribute('data-id');
        const set = new Set(appData.state.pantryIds);
        if (set.has(id)) set.delete(id); else set.add(id);
        const res = await api('/api/pantry', 'POST', { pantryIds: [...set] });
        appData.state = res.state;
        appData.pantryMatches = res.pantryMatches;
        saveLocalState();
        renderApp();
      } else if (action === 'delete-log') {
        const res = await api('/api/diary/delete', 'POST', { logId: actEl.getAttribute('data-id') });
        appData.state = res.state;
        saveLocalState();
        renderApp();
        showToast('Registro eliminado');
      } else if (action === 'submit-import') {
        const title = document.getElementById('impTitle').value;
        if (!title.trim()) { showToast('Escribe un nombre para la receta'); return; }
        const res = await api('/api/recipes/import', 'POST', {
          title,
          slotType: document.getElementById('impSlot').value,
          rawIngredientsText: document.getElementById('impIngredients').value,
          rawStepsText: document.getElementById('impSteps').value
        });
        appData.state = res.state;
        appData.catalog.recipes.unshift(res.importedRecipe);
        saveLocalState();
        document.getElementById('appModal').classList.remove('open');
        renderApp();
        showToast('Receta agregada a tu recetario');
      } else if (action === 'close-modal') {
        document.getElementById('appModal').classList.remove('open');
      }
    });

    document.addEventListener('change', async (ev) => {
      const el = ev.target && ev.target.closest ? ev.target.closest('[data-action="toggle-grocery"]') : null;
      if (el) {
        const res = await api('/api/grocery/toggle', 'POST', { ingredientId: el.getAttribute('data-id') });
        appData.state = res.state;
        saveLocalState();
        renderApp();
      }
    });

    document.addEventListener('input', (ev) => {
      if (ev.target && ev.target.id === 'wizBudgetRange') {
        draft.weeklyBudgetPen = Number(ev.target.value);
        document.getElementById('wizBudgetDisplay').textContent = 'S/ ' + draft.weeklyBudgetPen;
        const serv = draft.adults + draft.children * 0.6;
        const perMeal = (draft.weeklyBudgetPen / (7 * 3.5 * Math.max(1, serv))).toFixed(2);
        document.getElementById('wizBudgetHint').innerHTML = 'Aprox. <strong>S/ ' + perMeal + '</strong> por plato servido';
      }
      if (ev.target && ev.target.id === 'wizName') draft.name = ev.target.value;
      if (ev.target && ev.target.id === 'recipeSearchInput') renderKitchenView();
      if (ev.target && ev.target.id === 'tpcaGramsInput') updateTpcaPreview();
    });

    document.getElementById('wizBtnBack').addEventListener('click', () => {
      if (wizStep > 1) { wizStep -= 1; renderWizardStep(); }
    });

    document.getElementById('wizBtnDemo').addEventListener('click', async () => {
      const res = await api('/api/household/demo', 'POST', {});
      appData.state = res.state;
      if (res.pantryMatches) appData.pantryMatches = res.pantryMatches;
      saveLocalState();
      renderRoot();
      showToast('Ejemplo peruano cargado');
    });

    document.getElementById('btnRegeneratePlan').addEventListener('click', async () => {
      const res = await api('/api/plan/regenerate', 'POST', {});
      appData.state = res.state;
      saveLocalState();
      renderApp();
      showToast('Nuevo menú semanal generado');
    });

    document.getElementById('btnToggleMatrix').addEventListener('click', () => {
      showMatrix = !showMatrix;
      document.getElementById('btnToggleMatrix').textContent = showMatrix ? '📋 Ocultar 7 días' : '📋 Ver 7 días';
      renderPlanView();
    });

    document.getElementById('btnCopyWhatsapp').addEventListener('click', async () => {
      const txt = appData.state.grocery ? appData.state.grocery.whatsappText : '';
      try {
        await navigator.clipboard.writeText(txt);
        showToast('Lista copiada para pegar en WhatsApp');
      } catch {
        showToast('Lista lista para compartir');
      }
    });

    document.getElementById('btnScanPantry').addEventListener('click', async () => {
      const scanText = document.getElementById('pantryScanInput').value;
      const res = await api('/api/pantry', 'POST', { pantryIds: appData.state.pantryIds, scanText });
      appData.state = res.state;
      appData.pantryMatches = res.pantryMatches;
      document.getElementById('pantryScanInput').value = '';
      saveLocalState();
      renderApp();
      showToast('Despensa actualizada');
    });

    document.getElementById('btnOpenImportModal').addEventListener('click', openImportModal);

    document.getElementById('tpcaDishSelect').addEventListener('change', () => {
      const dish = appData.catalog.typicalDishesIns.find((d) => d.id === document.getElementById('tpcaDishSelect').value);
      if (dish) document.getElementById('tpcaGramsInput').value = dish.defaultPortionGrams;
      updateTpcaPreview();
    });

    document.getElementById('btnLogTpcaDish').addEventListener('click', async () => {
      const id = document.getElementById('tpcaDishSelect').value;
      const slotType = document.getElementById('tpcaSlotSelect').value;
      const grams = Number(document.getElementById('tpcaGramsInput').value) || 400;
      const dish = appData.catalog.typicalDishesIns.find((d) => d.id === id);
      if (!dish) return;
      const f = grams / 100;
      const res = await api('/api/diary/log', 'POST', {
        slotType,
        foodName: dish.name,
        grams,
        kcal: Math.round(dish.kcalPer100g * f),
        proteinG: Number((dish.proteinPer100g * f).toFixed(1)),
        carbsG: Number((dish.carbsPer100g * f).toFixed(1)),
        fatG: Number((dish.fatPer100g * f).toFixed(1)),
        source: 'tpca_plato'
      });
      appData.state = res.state;
      saveLocalState();
      renderApp();
      showToast('Comida registrada en tu diario');
    });

    function goBackToWizard(prefill) {
      if (prefill && appData && appData.state) {
        const c = appData.state.config;
        draft = {
          primaryMotivation: c.primaryMotivation || 'ahorrar',
          channel: c.channel,
          weeklyBudgetPen: c.weeklyBudgetPen,
          adults: c.adults,
          children: c.children,
          mealPrepMode: c.mealPrepMode,
          dietStyle: c.dietStyle,
          allergies: [...c.allergies],
          appliances: [...c.appliances],
          name: c.profile.name,
          sex: c.profile.sex,
          age: c.profile.age,
          weightKg: c.profile.weightKg,
          heightCm: c.profile.heightCm,
          activityLevel: c.profile.activityLevel
        };
      }
      wizStep = 1;
      appData.state.onboarded = false;
      renderRoot();
    }

    document.getElementById('btnRestartWizard').addEventListener('click', () => goBackToWizard(true));
    document.getElementById('btnProfileReconfigure').addEventListener('click', () => goBackToWizard(true));

    document.getElementById('btnResetEmpty').addEventListener('click', async () => {
      const res = await api('/api/household/reset', 'POST', {});
      localStorage.removeItem('neateat_pe_state_' + householdCode);
      appData.state = res.state;
      appData.pantryMatches = res.pantryMatches;
      draft = {
        primaryMotivation: '',
        channel: '',
        weeklyBudgetPen: 160,
        adults: 1,
        children: 0,
        mealPrepMode: false,
        dietStyle: '',
        allergies: [],
        appliances: ['cocina_gas', 'sarten', 'licuadora'],
        name: '',
        sex: 'F',
        age: 28,
        weightKg: 65,
        heightCm: 165,
        activityLevel: 'moderado'
      };
      wizStep = 1;
      renderRoot();
      showToast('Esquema reiniciado desde cero');
    });

    document.getElementById('btnSwitchHousehold').addEventListener('click', async () => {
      const next = prompt('Ingresa o crea un código de hogar (ej. FAMILIA-QUISPE):', householdCode);
      if (next && next.trim()) {
        householdCode = next.trim().toUpperCase();
        localStorage.setItem('neateat_pe_household', householdCode);
        await bootstrap();
      }
    });

    bootstrap().catch((err) => showToast('Error cargando app: ' + err.message));
  </script>
</body>
</html>`;
}
