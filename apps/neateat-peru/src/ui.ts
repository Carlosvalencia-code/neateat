import { BRAND_CONFIG } from '../../../packages/nutrition-core/src/brand.ts';

export function renderWebAppHtml(): string {
  return `<!DOCTYPE html>
<html lang="es-PE">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#6EAD2A" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <title>${BRAND_CONFIG.displayName} (${BRAND_CONFIG.stageBadge}) — ${BRAND_CONFIG.tagline}</title>
  <style>
    :root {
      --bg: #FAFBF8;
      --surface: #FFFFFF;
      --surface-soft: #F4F7EF;
      --surface-sage: #EAF3DE;
      --border: #E5EAD9;
      --text: #1A2213;
      --muted: #627057;
      --primary: #6EAD2A;
      --primary-dark: #4E8216;
      --forest: #203314;
      --gold: #F7C600;
      --blue: #0EA5E9;
      --amber: #F59E0B;
      --danger: #DC2626;
      --danger-soft: #FEE2E2;
      --shadow-sm: 0 2px 10px rgba(26, 34, 19, 0.05);
      --shadow-md: 0 10px 28px rgba(26, 34, 19, 0.08);
      --radius: 20px;
      --radius-sm: 14px;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }

    html, body {
      max-width: 100%;
      overflow-x: hidden;
      background: var(--bg);
      color: var(--text);
      font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
      line-height: 1.45;
    }

    body {
      padding-bottom: calc(82px + env(safe-area-inset-bottom));
    }

    .hidden { display: none !important; }

    /* ===== TOP APP BAR (MOBILE FIRST) ===== */
    .topbar {
      position: sticky;
      top: 0;
      z-index: 45;
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
    }

    .topbar-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 10px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }

    .brand-logo {
      width: 36px;
      height: 36px;
      border-radius: 11px;
      background: linear-gradient(135deg, #74B72E, #4E8216);
      color: #fff;
      display: grid;
      place-items: center;
      font-size: 18px;
      flex-shrink: 0;
      box-shadow: 0 4px 10px rgba(110, 173, 42, 0.25);
    }

    .brand-name {
      font-size: 1.05rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      white-space: nowrap;
    }
    .brand-name span { color: var(--primary); }
    .brand-sub {
      font-size: 0.7rem;
      color: var(--muted);
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .top-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .pill-btn {
      border: 1px solid var(--border);
      background: var(--surface-soft);
      color: var(--text);
      border-radius: 999px;
      padding: 6px 11px;
      font-size: 0.76rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      min-height: 34px;
    }
    .pill-btn.primary {
      background: var(--primary);
      color: #fff;
      border-color: var(--primary);
    }
    .hide-xs { display: none; }
    @media (min-width: 600px) {
      .hide-xs { display: inline; }
    }

    /* ===== DESKTOP TOP TABS (>= 900px) ===== */
    .desktop-nav {
      display: none;
      max-width: 1120px;
      margin: 12px auto 0;
      padding: 0 16px;
      gap: 8px;
    }

    .d-tab {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--muted);
      border-radius: 999px;
      padding: 9px 16px;
      font-size: 0.86rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .d-tab.active {
      background: var(--forest);
      color: #fff;
      border-color: var(--forest);
    }

    /* ===== MOBILE BOTTOM NAVIGATION (< 900px) ===== */
    .bottom-nav {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 50;
      background: rgba(255, 255, 255, 0.97);
      backdrop-filter: blur(12px);
      border-top: 1px solid var(--border);
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
      box-shadow: 0 -6px 20px rgba(26, 34, 19, 0.06);
    }

    .b-nav-item {
      border: none;
      background: transparent;
      color: var(--muted);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      padding: 4px 2px;
      font-size: 0.68rem;
      font-weight: 700;
      cursor: pointer;
      min-height: 46px;
      border-radius: 12px;
    }
    .b-nav-item svg { width: 20px; height: 20px; stroke-width: 2.1; }
    .b-nav-item.active {
      color: var(--primary-dark);
      background: var(--surface-sage);
    }

    @media (min-width: 900px) {
      .desktop-nav { display: flex; }
      .bottom-nav { display: none; }
      body { padding-bottom: 32px; }
    }

    /* ===== CONTAINERS & CARDS ===== */
    .container {
      max-width: 1120px;
      margin: 12px auto;
      padding: 0 12px;
    }
    @media (min-width: 680px) {
      .container { padding: 0 16px; margin-top: 16px; }
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 15px;
      box-shadow: var(--shadow-sm);
      margin-bottom: 14px;
    }

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }

    .section-title {
      font-size: 1.02rem;
      font-weight: 800;
      letter-spacing: -0.015em;
    }
    .section-sub {
      font-size: 0.78rem;
      color: var(--muted);
    }

    .btn {
      border: none;
      border-radius: 999px;
      padding: 11px 18px;
      font-size: 0.88rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 44px;
      transition: transform 0.1s ease, opacity 0.15s ease;
    }
    .btn:active { transform: scale(0.98); }
    .btn-primary { background: var(--primary); color: #fff; box-shadow: 0 6px 16px rgba(110, 173, 42, 0.25); }
    .btn-forest { background: var(--forest); color: #fff; }
    .btn-outline { background: #fff; color: var(--text); border: 1px solid var(--border); }
    .btn-sm { padding: 7px 12px; font-size: 0.78rem; min-height: 36px; }
    .btn-block { width: 100%; }

    /* ===== ONBOARDING WIZARD (NO FAKE DEFAULT PERSONA) ===== */
    .wizard-shell {
      max-width: 560px;
      margin: 10px auto 28px;
      padding: 0 12px;
    }

    .wizard-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 24px;
      padding: 18px 16px 22px;
      box-shadow: var(--shadow-md);
    }

    .wizard-top {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 14px;
    }

    .circle-back {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: 1px solid var(--border);
      background: var(--surface-soft);
      font-size: 1rem;
      font-weight: 800;
      cursor: pointer;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .wizard-track {
      flex: 1;
      height: 7px;
      background: var(--surface-soft);
      border-radius: 999px;
      overflow: hidden;
    }
    .wizard-fill {
      height: 100%;
      background: var(--primary);
      border-radius: 999px;
      transition: width 0.25s ease;
    }

    .wizard-step-label {
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--muted);
      white-space: nowrap;
    }

    .wizard-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: var(--surface-sage);
      color: var(--primary-dark);
      font-size: 0.72rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 4px 10px;
      border-radius: 999px;
      margin-bottom: 8px;
    }

    .wizard-title {
      font-size: 1.32rem;
      font-weight: 800;
      letter-spacing: -0.025em;
      line-height: 1.2;
      margin-bottom: 6px;
    }

    .wizard-desc {
      font-size: 0.86rem;
      color: var(--muted);
      margin-bottom: 16px;
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;
    }
    .form-grid .full { grid-column: 1 / -1; }
    @media (min-width: 680px) {
      .form-grid-3 { grid-template-columns: repeat(3, 1fr); }
    }

    label.field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--muted);
    }

    input[type="text"], input[type="number"], select, textarea {
      width: 100%;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: #fff;
      font: inherit;
      font-size: 0.92rem;
      color: var(--text);
      min-height: 44px;
    }

    /* Option cards (Fitia / NeatEat style) */
    .option-grid-2 {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 9px;
    }

    .option-card {
      position: relative;
      border: 1.5px solid var(--border);
      background: var(--surface-soft);
      border-radius: 16px;
      padding: 11px 30px 11px 11px;
      text-align: left;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 9px;
      min-height: 52px;
      transition: all 0.15s ease;
      font: inherit;
      color: var(--text);
    }
    .option-card .opt-ico { font-size: 1.25rem; flex-shrink: 0; }
    .option-card .opt-text strong { display: block; font-size: 0.85rem; line-height: 1.2; }
    .option-card .opt-text small { display: block; font-size: 0.72rem; color: var(--muted); }
    .option-card.selected {
      background: var(--surface-sage);
      border-color: var(--primary);
    }
    .option-card.selected::after {
      content: '✓';
      position: absolute;
      top: 6px;
      right: 6px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: var(--primary);
      color: #fff;
      font-size: 0.68rem;
      font-weight: 800;
      display: grid;
      place-items: center;
    }

    .chip-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      margin-top: 6px;
    }

    .toggle-chip {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      border-radius: 999px;
      padding: 7px 12px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      min-height: 36px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .toggle-chip.selected {
      background: var(--primary);
      color: #fff;
      border-color: var(--primary);
    }
    .toggle-chip.danger-sel {
      background: var(--danger-soft);
      color: var(--danger);
      border-color: #FCA5A5;
    }

    .custom-tag-row {
      display: flex;
      gap: 8px;
      margin-top: 8px;
    }
    .custom-tag-row input { flex: 1; }

    .live-tdee-box {
      background: var(--forest);
      color: #fff;
      border-radius: 16px;
      padding: 12px 14px;
      margin-top: 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .live-tdee-box strong { font-size: 1.15rem; color: #C2F084; }

    .wizard-footer {
      margin-top: 18px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    /* ===== DASHBOARD HERO: ARC + MACROS + BUDGET (FITIA + NEATEAT) ===== */
    .hero-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 12px;
      margin-bottom: 14px;
    }
    @media (min-width: 760px) {
      .hero-grid { grid-template-columns: 1.25fr 1fr; }
    }

    .arc-wrap {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .arc-svg-box {
      position: relative;
      width: 118px;
      height: 76px;
      flex-shrink: 0;
    }
    .arc-center-text {
      position: absolute;
      inset: 22px 0 0 0;
      text-align: center;
    }
    .arc-center-text strong { font-size: 1.15rem; display: block; line-height: 1.05; }
    .arc-center-text small { font-size: 0.68rem; color: var(--muted); }

    .macro-bars-3 {
      flex: 1;
      display: grid;
      gap: 7px;
    }
    .macro-row-head {
      display: flex;
      justify-content: space-between;
      font-size: 0.74rem;
      font-weight: 700;
      margin-bottom: 2px;
    }
    .bar-track {
      height: 7px;
      background: var(--surface-soft);
      border-radius: 999px;
      overflow: hidden;
    }
    .bar-fill { height: 100%; border-radius: 999px; transition: width 0.25s ease; }

    .budget-hero-amount {
      font-size: 1.55rem;
      font-weight: 800;
      color: var(--primary-dark);
      letter-spacing: -0.02em;
    }

    /* ===== HORIZONTAL DAY STRIP (FITIA STYLE) ===== */
    .day-strip {
      display: flex;
      gap: 7px;
      overflow-x: auto;
      padding-bottom: 4px;
      margin-bottom: 12px;
      scrollbar-width: none;
    }
    .day-strip::-webkit-scrollbar { display: none; }

    .day-pill {
      flex: 1 0 74px;
      border: 1px solid var(--border);
      background: var(--surface);
      border-radius: 14px;
      padding: 8px 6px;
      text-align: center;
      cursor: pointer;
    }
    .day-pill strong { display: block; font-size: 0.82rem; }
    .day-pill span { display: block; font-size: 0.68rem; color: var(--muted); margin-top: 1px; }
    .day-pill.active {
      background: var(--forest);
      color: #fff;
      border-color: var(--forest);
    }
    .day-pill.active span { color: #CBE5A5; }

    /* ===== COMPACT MOBILE MEAL CARDS (NEATEAT + EAT THIS MUCH) ===== */
    .meals-list {
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
    }
    @media (min-width: 760px) {
      .meals-list { grid-template-columns: repeat(2, 1fr); }
    }

    .meal-card {
      border: 1px solid var(--border);
      background: var(--surface);
      border-radius: 18px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .meal-card.eaten {
      border-color: var(--primary);
      background: #F8FCF2;
    }

    .meal-row-main {
      display: flex;
      align-items: center;
      gap: 11px;
    }

    .meal-thumb {
      width: 50px;
      height: 50px;
      border-radius: 14px;
      display: grid;
      place-items: center;
      font-size: 24px;
      color: #fff;
      flex-shrink: 0;
    }

    .meal-info { flex: 1; min-width: 0; }

    .slot-tag {
      display: inline-block;
      font-size: 0.66rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--primary-dark);
      background: var(--surface-sage);
      padding: 2px 8px;
      border-radius: 999px;
      margin-bottom: 3px;
    }

    .meal-name {
      font-size: 0.92rem;
      font-weight: 700;
      line-height: 1.25;
    }

    .meal-subline {
      font-size: 0.74rem;
      color: var(--muted);
      margin-top: 3px;
    }

    .meal-actions {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      border-top: 1px dashed var(--border);
      padding-top: 8px;
    }

    /* ===== GROCERY & LISTS ===== */
    .aisle-title {
      font-size: 0.78rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--primary-dark);
      background: var(--surface-sage);
      padding: 6px 12px;
      border-radius: 10px;
      margin: 10px 0 6px;
    }

    .grocery-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 6px;
      border-bottom: 1px solid var(--border);
    }
    .grocery-row.checked { opacity: 0.52; text-decoration: line-through; }

    .grocery-left {
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      flex: 1;
    }
    .grocery-left input { width: 20px; height: 20px; accent-color: var(--primary); flex-shrink: 0; }

    /* ===== MODALS (BOTTOM SHEET ON MOBILE) ===== */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 8, 0.48);
      display: none;
      align-items: flex-end;
      justify-content: center;
      z-index: 90;
    }
    .modal-backdrop.open { display: flex; }

    .modal-sheet {
      background: #fff;
      width: 100%;
      max-width: 680px;
      max-height: 90vh;
      overflow-y: auto;
      border-radius: 22px 22px 0 0;
      padding: 18px 16px calc(22px + env(safe-area-inset-bottom));
      box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.22);
    }

    @media (min-width: 680px) {
      .modal-backdrop { align-items: center; padding: 18px; }
      .modal-sheet { border-radius: 22px; padding: 22px; }
    }

    .matrix-scroll { overflow-x: auto; margin-top: 12px; }
    .matrix-table { width: 100%; border-collapse: collapse; min-width: 720px; font-size: 0.78rem; }
    .matrix-table th, .matrix-table td { border: 1px solid var(--border); padding: 7px; text-align: left; vertical-align: top; }
    .matrix-table th { background: var(--surface-soft); }

    .toast {
      position: fixed;
      bottom: 84px;
      left: 50%;
      transform: translateX(-50%);
      background: var(--forest);
      color: #fff;
      padding: 10px 16px;
      border-radius: 999px;
      font-size: 0.82rem;
      font-weight: 600;
      z-index: 99;
      display: none;
      white-space: nowrap;
      max-width: 92vw;
      overflow: hidden;
      text-overflow: ellipsis;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
    }
    .toast.show { display: block; }

    /* ===== V3 MINIMAL ADDITIONS (MOBILE FIRST) ===== */
    .v3-guest-banner {
      display: flex;
      flex-direction: column;
      gap: 8px;
      background: var(--surface-soft);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 10px 12px;
      margin-bottom: 12px;
      font-size: 0.76rem;
      color: var(--muted);
    }
    @media (min-width: 600px) {
      .v3-guest-banner {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
    }
    .v3-guest-banner strong { color: var(--text); }
    .v3-consent-box {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      font-size: 0.8rem;
      color: var(--text);
      line-height: 1.4;
      cursor: pointer;
    }
    .v3-consent-box input[type="checkbox"] {
      width: 17px;
      height: 17px;
      margin-top: 2px;
      flex-shrink: 0;
      accent-color: var(--primary);
    }
    .v3-plan-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
      margin-top: 12px;
    }
    .v3-plan-card {
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px;
      background: var(--surface);
    }
    .v3-plan-card.active {
      border-color: var(--primary);
      background: #F8FCF2;
    }
    .v3-sub-meta {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      background: var(--surface-soft);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 10px 12px;
      font-size: 0.76rem;
      margin-top: 10px;
    }
    .v3-sub-meta small { color: var(--muted); display: block; font-size: 0.68rem; }
    .v3-sub-meta strong { color: var(--text); font-size: 0.8rem; }
    .legal-footer {
      max-width: 1120px;
      margin: 18px auto 0;
      padding: 12px 16px 6px;
      border-top: 1px solid var(--border);
      font-size: 0.72rem;
      color: var(--muted);
      line-height: 1.45;
      text-align: center;
    }
    .legal-footer strong { color: var(--text); }
    .auth-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      background: var(--surface-soft);
      padding: 4px;
      border-radius: 12px;
      margin-bottom: 12px;
    }
    .auth-tab {
      border: 0;
      background: transparent;
      color: var(--muted);
      font-weight: 700;
      font-size: 0.84rem;
      padding: 8px 10px;
      border-radius: 9px;
      cursor: pointer;
    }
    .auth-tab.active {
      background: var(--surface);
      color: var(--primary-dark);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
    }
    .auth-note {
      font-size: 0.74rem;
      color: var(--muted);
      background: var(--surface-soft);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 10px;
      line-height: 1.4;
      margin-bottom: 10px;
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <div class="brand-logo">🥑</div>
        <div style="min-width:0;">
          <div class="brand-name">${BRAND_CONFIG.displayName} <span>${BRAND_CONFIG.stageBadge}</span></div>
          <small class="brand-sub" id="topSubLabel">${BRAND_CONFIG.tagline} (precios y nutrición referenciales)</small>
        </div>
      </div>
      <div class="top-actions" id="topActions">
        <button class="pill-btn" id="btnOpenAccountModal" title="Ingresar o registrarse para no perder tu plan">👤 <span id="accountBtnLabel">Ingresar</span></button>
        <button class="pill-btn hidden" id="btnOpenPlanModal" title="Ver estado del plan manual Yape/Plin">💳 <span class="hide-xs">Plan</span></button>
        <button class="pill-btn hidden" id="btnSwitchHousehold" title="Cambiar o compartir código de hogar">🏠 <span class="hide-xs" id="householdCodeText">MI-PLAN</span></button>
        <button class="pill-btn primary hidden" id="btnEditPreferences">⚙️ Ajustar<span class="hide-xs"> plan</span></button>
      </div>
    </div>
  </header>

  <!-- DESKTOP TABS -->
  <nav class="desktop-nav hidden" id="desktopNav" aria-label="Navegación escritorio">
    <button class="d-tab active" data-tab="plan">📅 Plan</button>
    <button class="d-tab" data-tab="groceries">🛒 Compras</button>
    <button class="d-tab" data-tab="pantry">🧊 Mi Despensa</button>
    <button class="d-tab" data-tab="recipes">📖 Recetario</button>
    <button class="d-tab" data-tab="diary">📊 Diario TPCA</button>
  </nav>

  <!-- =========================================================
       VISTA 0: ONBOARDING GUIADO (REAL PARA USUARIO NUEVO)
       ========================================================= -->
  <section class="wizard-shell hidden" id="wizardShell">
    <div class="wizard-card">
      <div class="v3-guest-banner" id="guestDraftBanner">
        <div>
          <strong>Modo visitante temporal:</strong> tus respuestas se guardan en <span style="font-family:monospace;">sessionStorage</span> y se borran al cerrar esta pestaña.
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;flex-shrink:0;">
          <button type="button" class="btn btn-outline btn-sm" id="btnClearGuestDraft">Descartar</button>
          <button type="button" class="btn btn-outline btn-sm" id="btnBannerLogin">Ingresar</button>
          <button type="button" class="btn btn-primary btn-sm" id="btnOpenConsentModal">Guardar en cuenta Free</button>
        </div>
      </div>
      <div class="wizard-top">
        <button type="button" class="circle-back" id="wizBack" aria-label="Paso anterior">←</button>
        <div class="wizard-track"><div class="wizard-fill" id="wizProgressFill" style="width:20%"></div></div>
        <span class="wizard-step-label" id="wizStepLabel">Paso 1 de 5</span>
      </div>

      <!-- STEP 1: PERFIL Y META -->
      <div class="wiz-step" data-step="1">
        <span class="wizard-badge">🌱 Tu plan real en segundos</span>
        <h1 class="wizard-title">Cuéntanos sobre ti</h1>
        <p class="wizard-desc">Calculamos tus calorías y proteínas reales sin empezar con perfiles inventados.</p>

        <div class="form-grid">
          <label class="field full">¿Cómo te llamas? (opcional)
            <input type="text" id="wName" placeholder="Ej: Lucía, Mateo..." />
          </label>
          <label class="field">Sexo (TMB)
            <select id="wSex">
              <option value="F">Mujer</option>
              <option value="M">Hombre</option>
            </select>
          </label>
          <label class="field">Edad
            <input type="number" id="wAge" min="16" max="90" value="28" />
          </label>
          <label class="field">Peso (kg)
            <input type="number" id="wWeight" min="35" max="220" step="0.5" value="65" />
          </label>
          <label class="field">Estatura (cm)
            <input type="number" id="wHeight" min="120" max="220" value="165" />
          </label>
          <label class="field full">Nivel de actividad física
            <select id="wActivity">
              <option value="sedentario">Sedentario (oficina / poco movimiento)</option>
              <option value="ligero">Ligero (caminatas o ejercicio 1-2 días/sem)</option>
              <option value="moderado" selected>Moderado (ejercicio 3-4 días/sem)</option>
              <option value="intenso">Intenso (entrenamiento 5+ días/sem)</option>
            </select>
          </label>
        </div>

        <div style="margin-top:12px;">
          <div style="font-size:0.78rem;font-weight:700;color:var(--muted);margin-bottom:6px;">Tu objetivo principal</div>
          <div class="option-grid-2" id="wGoalCards">
            <button type="button" class="option-card" data-goal="bajar_peso"><span class="opt-ico">🔥</span><span class="opt-text"><strong>Bajar grasa</strong><small>Déficit saludable</small></span></button>
            <button type="button" class="option-card selected" data-goal="mantener"><span class="opt-ico">⚖️</span><span class="opt-text"><strong>Mantener</strong><small>Energía diaria</small></span></button>
            <button type="button" class="option-card" data-goal="ganar_musculo"><span class="opt-ico">💪</span><span class="opt-text"><strong>Ganar músculo</strong><small>Superávit proteico</small></span></button>
          </div>
        </div>

        <div class="live-tdee-box">
          <div>
            <div style="font-size:0.72rem;opacity:0.8;">Meta diaria estimada (Mifflin-St Jeor)</div>
            <strong id="wLiveKcal">1920 kcal / día</strong>
          </div>
          <span style="font-size:0.76rem;text-align:right;" id="wLiveMacro">Prot ~105g</span>
        </div>
      </div>

      <!-- STEP 2: COMIDAS DEL DÍA Y ESTILO -->
      <div class="wiz-step hidden" data-step="2">
        <span class="wizard-badge">🍽️ Horarios y estilo</span>
        <h2 class="wizard-title">¿Qué comidas quieres planificar?</h2>
        <p class="wizard-desc">Elige si deseas desayuno, media mañana, almuerzo, lonche/snack o cena.</p>

        <div class="option-grid-2" id="wSlotsCards">
          <button type="button" class="option-card selected" data-slot="desayuno"><span class="opt-ico">🌅</span><span class="opt-text"><strong>Desayuno</strong><small>Mañana</small></span></button>
          <button type="button" class="option-card" data-slot="media_manana"><span class="opt-ico">🍎</span><span class="opt-text"><strong>Media mañana</strong><small>Fruta o ligero</small></span></button>
          <button type="button" class="option-card selected" data-slot="almuerzo"><span class="opt-ico">🍽️</span><span class="opt-text"><strong>Almuerzo</strong><small>Plato principal</small></span></button>
          <button type="button" class="option-card selected" data-slot="snack"><span class="opt-ico">🥪</span><span class="opt-text"><strong>Lonche / Snack</strong><small>Media tarde</small></span></button>
          <button type="button" class="option-card selected" data-slot="cena"><span class="opt-ico">🌙</span><span class="opt-text"><strong>Cena</strong><small>Noche</small></span></button>
        </div>

        <div style="margin-top:14px;">
          <label class="field">Estilo de alimentación
            <select id="wDietStyle">
              <option value="balanceada">Balanceada peruana (variada)</option>
              <option value="economica_criolla">Económica criolla (menor gasto S/)</option>
              <option value="alta_proteina">Alta en proteína (fitness / saciedad)</option>
              <option value="baja_carbo">Baja en carbohidratos</option>
              <option value="vegetariana">Vegetariana</option>
              <option value="vegana">Vegana (100% vegetal)</option>
              <option value="sin_gluten">Sin gluten</option>
              <option value="antianemia">Anti-anemia (alto hierro)</option>
              <option value="suave_gastritis">Suave / Gastritis (sin picante ni ácidos)</option>
            </select>
          </label>
        </div>

        <label class="option-card" id="wMealPrepCard" style="margin-top:12px;">
          <span class="opt-ico">🥡</span>
          <span class="opt-text"><strong>Activar Modo Meal Prep / Táper</strong><small>Cocinar almuerzo/cena para 2 días y ahorrar gas y tiempo</small></span>
        </label>
      </div>

      <!-- STEP 3: ALERGIAS, PROHIBIDOS Y QUÉ NO TE GUSTA -->
      <div class="wiz-step hidden" data-step="3">
        <span class="wizard-badge">🚫 Filtros estrictos</span>
        <h2 class="wizard-title">Alergias y alimentos que evitas</h2>
        <p class="wizard-desc">Los filtramos ingrediente por ingrediente para que nunca aparezcan en tu plan.</p>

        <div style="font-size:0.78rem;font-weight:800;color:var(--text);">1. Alergias o alimentos que NO debes comer:</div>
        <div class="chip-wrap" id="wAllergiesWrap"></div>
        <div class="custom-tag-row">
          <input type="text" id="wCustomForbiddenInput" placeholder="Otro alimento prohibido (ej: mariscos, cerdo...)" />
          <button type="button" class="btn btn-outline btn-sm" id="btnAddForbidden">Agregar</button>
        </div>
        <div class="chip-wrap" id="wCustomForbiddenWrap"></div>

        <div style="font-size:0.78rem;font-weight:800;color:var(--text);margin-top:14px;">2. Alimentos que NO te gustan:</div>
        <div class="chip-wrap" id="wDislikedWrap"></div>
        <div class="custom-tag-row">
          <input type="text" id="wCustomDislikedInput" placeholder="Escribe otro que no te guste (ej: culantro, hígado...)" />
          <button type="button" class="btn btn-outline btn-sm" id="btnAddDisliked">Agregar</button>
        </div>
        <div class="chip-wrap" id="wCustomDislikedWrap"></div>
      </div>

      <!-- STEP 4: ELEMENTOS DE COCINA Y LO QUE YA TIENES -->
      <div class="wiz-step hidden" data-step="4">
        <span class="wizard-badge">🍳 Tu cocina y despensa</span>
        <h2 class="wizard-title">Tus equipos y lo que ya tienes</h2>
        <p class="wizard-desc">Solo sugerimos platos que puedas preparar con tus equipos y descontamos lo que ya tienes en casa.</p>

        <div style="font-size:0.78rem;font-weight:800;color:var(--text);">Elementos de cocina disponibles:</div>
        <div class="chip-wrap" id="wAppliancesWrap"></div>

        <div style="font-size:0.78rem;font-weight:800;color:var(--text);margin-top:14px;">¿Qué ingredientes YA tienes en tu refri o alacena?</div>
        <div class="custom-tag-row">
          <input type="text" id="wPantryTextInput" placeholder="Ej: tengo arroz, huevos, papa amarilla, pollo..." />
        </div>
        <div class="chip-wrap" id="wPantryChipsWrap"></div>
      </div>

      <!-- STEP 5: TIENDA Y PRESUPUESTO EN SOLES -->
      <div class="wiz-step hidden" data-step="5">
        <span class="wizard-badge">💰 Presupuesto en Soles</span>
        <h2 class="wizard-title">¿Dónde compras y cuánto presupuestar?</h2>
        <p class="wizard-desc">Comparamos Mercado de Barrio vs. Supermercados en Perú con unidades reales.</p>

        <div style="font-size:0.78rem;font-weight:800;color:var(--text);margin-bottom:6px;">Canal de compra principal</div>
        <div class="option-grid-2" id="wChannelCards">
          <button type="button" class="option-card selected" data-channel="mercado"><span class="opt-ico">🧺</span><span class="opt-text"><strong>Mercado de Barrio</strong><small>Frescos más baratos</small></span></button>
          <button type="button" class="option-card" data-channel="plaza_vea"><span class="opt-ico">🛒</span><span class="opt-text"><strong>Plaza Vea</strong><small>Supermercado</small></span></button>
          <button type="button" class="option-card" data-channel="metro"><span class="opt-ico">🛍️</span><span class="opt-text"><strong>Metro</strong><small>Supermercado</small></span></button>
          <button type="button" class="option-card" data-channel="tottus"><span class="opt-ico">🏪</span><span class="opt-text"><strong>Tottus</strong><small>Supermercado</small></span></button>
          <button type="button" class="option-card" data-channel="mass"><span class="opt-ico">🏷️</span><span class="opt-text"><strong>Tiendas Mass</strong><small>Descuento</small></span></button>
        </div>

        <div style="margin-top:14px;background:var(--surface-soft);padding:14px;border-radius:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:0.82rem;font-weight:700;color:var(--muted);">Presupuesto semanal</span>
            <strong style="font-size:1.35rem;color:var(--primary-dark);" id="wBudgetLabel">S/ 180 / sem</strong>
          </div>
          <input type="range" id="wBudgetRange" min="60" max="600" step="10" value="180" style="width:100%;margin-top:8px;accent-color:var(--primary);" />
        </div>

        <div class="form-grid" style="margin-top:12px;">
          <label class="field">Adultos en casa
            <input type="number" id="wAdults" min="1" max="10" value="1" />
          </label>
          <label class="field">Niños en casa
            <input type="number" id="wChildren" min="0" max="10" value="0" />
          </label>
        </div>
      </div>

      <div class="wizard-footer">
        <button type="button" class="btn btn-primary btn-block" id="wizNextBtn">Continuar →</button>
      </div>
    </div>
  </section>

  <!-- =========================================================
       APP PRINCIPAL (TRAS COMPLETAR ONBOARDING)
       ========================================================= -->
  <main class="container hidden" id="appMain">
    <!-- TAB 1: PLAN SEMANAL -->
    <section id="tab-plan">
      <div class="hero-grid" id="heroGrid"></div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="section-title">Tu Semana Saludable</div>
            <div class="section-sub" id="planSubtitle"></div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-outline btn-sm" id="btnToggleMatrix">Grilla 7 días</button>
            <button class="btn btn-primary btn-sm" id="btnRegeneratePlan">🔄 Regenerar</button>
          </div>
        </div>

        <div class="day-strip" id="dayStrip"></div>
        <div id="dayMealsContainer" class="meals-list"></div>
        <div id="matrixContainer" class="matrix-scroll hidden"></div>
      </div>
    </section>

    <!-- TAB 2: LISTA DE COMPRAS -->
    <section id="tab-groceries" class="hidden">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="section-title">🛒 Lista de Compras en Soles</div>
            <div class="section-sub" id="grocerySubtitle"></div>
          </div>
          <button class="btn btn-primary btn-sm" id="btnCopyWhatsapp">📲 Copiar WhatsApp</button>
        </div>

        <div id="groceryComparisonStrip" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin-bottom:12px;"></div>
        <div id="groceryListContainer"></div>
      </div>
    </section>

    <!-- TAB 3: MI DESPENSA / LO QUE YA TIENES -->
    <section id="tab-pantry" class="hidden">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="section-title">🧊 Lo que ya tienes en casa</div>
            <div class="section-sub">Descuenta estos insumos de tus compras y prioriza recetas compatibles.</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;margin-bottom:10px;">
          <input type="text" id="pantryScanInput" placeholder="Ej: tengo pollo, papa amarilla, limon, arroz..." style="flex:1;" />
          <button class="btn btn-primary btn-sm" id="btnScanPantryText">✨ Detectar</button>
        </div>
        <div class="chip-wrap" id="pantryChips"></div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-bottom:10px;">Platos que aprovechan tu despensa</div>
        <div id="pantryMatchesGrid" class="meals-list"></div>
      </div>
    </section>

    <!-- TAB 4: RECETARIO E IMPORTAR -->
    <section id="tab-recipes" class="hidden">
      <div class="card">
        <div class="card-header">
          <div class="section-title">📖 Catálogo por Tiempo de Comida</div>
          <input type="text" id="recipeSearchInput" placeholder="Buscar plato o ingrediente..." style="max-width:240px;" />
        </div>
        <div class="chip-wrap" id="recipeSlotFilterWrap" style="margin-bottom:12px;"></div>
        <div id="recipesCatalogGrid" class="meals-list"></div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-bottom:4px;">📥 Agregar o Importar Receta Propia</div>
        <div class="section-sub" style="margin-bottom:10px;">Pega ingredientes y pasos; elige si es desayuno, media mañana, almuerzo, snack o cena.</div>
        <div class="form-grid">
          <label class="field full">Nombre del plato
            <input type="text" id="impTitle" placeholder="Ej: Saltado de vainitas con pollo" />
          </label>
          <label class="field">Tiempo de comida
            <select id="impSlot">
              <option value="desayuno">Desayuno</option>
              <option value="media_manana">Media mañana</option>
              <option value="almuerzo" selected>Almuerzo</option>
              <option value="snack">Lonche / Snack</option>
              <option value="cena">Cena</option>
            </select>
          </label>
          <label class="field">URL Blog / Fuente (opcional)
            <input type="text" id="impUrl" placeholder="https://..." />
          </label>
          <label class="field full">URL Video YouTube (opcional)
            <input type="text" id="impVideoUrl" placeholder="https://youtube.com/watch?v=..." />
          </label>
          <label class="field full">Ingredientes (uno por línea o comas)
            <textarea id="impIngredients" rows="2" placeholder="200g pollo, 1 papa amarilla, 1/2 cebolla roja, sillao"></textarea>
          </label>
          <label class="field full">Pasos de preparación
            <textarea id="impSteps" rows="2" placeholder="1. Saltear pollo.&#10;2. Agregar verduras y servir."></textarea>
          </label>
        </div>
        <button class="btn btn-primary btn-block" style="margin-top:10px;" id="btnImportRecipe">➕ Guardar en mi Recetario</button>
      </div>
    </section>

    <!-- TAB 5: DIARIO FIT TPCA -->
    <section id="tab-diary" class="hidden">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="section-title">📊 Diario Nutricional de Hoy</div>
            <div class="section-sub" id="diarySummaryText"></div>
          </div>
        </div>
        <div id="diaryMacroCards" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:14px;"></div>

        <div style="border-top:1px solid var(--border);padding-top:12px;">
          <div style="font-size:0.9rem;font-weight:800;margin-bottom:8px;">🍽️ Registrar Plato Típico (TPCA INS/CENAN)</div>
          <div class="form-grid">
            <label class="field full">Plato peruano
              <select id="tpcaDishSelect"></select>
            </label>
            <label class="field">Comida
              <select id="tpcaSlotSelect">
                <option value="desayuno">Desayuno</option>
                <option value="media_manana">Media mañana</option>
                <option value="almuerzo" selected>Almuerzo</option>
                <option value="snack">Lonche / Snack</option>
                <option value="cena">Cena</option>
              </select>
            </label>
            <label class="field">Porción (g)
              <input type="number" id="tpcaGramsInput" min="50" max="1200" step="10" value="400" />
            </label>
          </div>
          <div class="section-sub" id="tpcaPreviewText" style="margin:8px 0;"></div>
          <button class="btn btn-primary btn-block" id="btnLogTpcaDish">➕ Registrar en mi diario de hoy</button>
        </div>
      </div>

      <div class="card">
        <div class="section-title" style="margin-bottom:8px;">Comidas registradas hoy</div>
        <div id="todayLogsContainer"></div>
      </div>
    </section>
  </main>

  <!-- MOBILE BOTTOM NAVIGATION -->
  <nav class="bottom-nav hidden" id="bottomNav" aria-label="Navegación móvil">
    <button class="b-nav-item active" data-tab="plan">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
      <span>Plan</span>
    </button>
    <button class="b-nav-item" data-tab="groceries">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
      <span>Compras</span>
    </button>
    <button class="b-nav-item" data-tab="pantry">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M3 10h18M8 6v1M8 14v3"/></svg>
      <span>Despensa</span>
    </button>
    <button class="b-nav-item" data-tab="recipes">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
      <span>Recetas</span>
    </button>
    <button class="b-nav-item" data-tab="diary">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/></svg>
      <span>Diario</span>
    </button>
  </nav>

  <!-- FOOTER LEGAL FIJO POST-HIDRATACIÓN -->
  <div id="legalFooterHost"></div>

  <!-- MODAL / BOTTOM SHEET -->
  <div class="modal-backdrop" id="modalBackdrop">
    <div class="modal-sheet" id="modalSheetBody"></div>
  </div>

  <div class="toast" id="toast"></div>

  <script>
    const ALLERGY_OPTIONS = [
      { id: 'lacteos', label: '🥛 Lácteos / Lactosa' },
      { id: 'huevo', label: '🥚 Huevo' },
      { id: 'gluten', label: '🌾 Gluten / Trigo' },
      { id: 'pescado', label: '🐟 Pescado' },
      { id: 'mariscos', label: '🦐 Mariscos' },
      { id: 'mani', label: '🥜 Maní' },
      { id: 'frutos_secos', label: '🌰 Frutos secos' },
      { id: 'soya', label: '🫘 Soya / Sillao' },
      { id: 'picante', label: '🌶️ Ají / Picante' },
      { id: 'citricos', label: '🍋 Cítricos / Ácidos' },
      { id: 'carnes_rojas', label: '🥩 Carnes rojas' },
      { id: 'cerdo', label: '🥓 Cerdo' },
      { id: 'menestras', label: '🍲 Menestras' },
      { id: 'azucar_anadida', label: '🍬 Azúcar añadida' },
      { id: 'alto_sodio', label: '🧂 Alto sodio' },
      { id: 'cafeina', label: '☕ Cafeína' }
    ];

    const DISLIKED_PRESETS = [
      'Cebolla', 'Tomate', 'Brócoli', 'Espinaca', 'Palta', 'Quinua',
      'Sangrecita', 'Atún', 'Tofu', 'Avena', 'Camote', 'Lentejas',
      'Frejoles', 'Queso fresco', 'Plátano', 'Zanahoria', 'Choclo', 'Culantro'
    ];

    const APPLIANCE_OPTIONS = [
      { id: 'cocina_gas', label: '🔥 Cocina a gas/inducción' },
      { id: 'sarten', label: '🍳 Sartén / Wok' },
      { id: 'arrocera', label: '🍚 Olla arrocera' },
      { id: 'olla_presion', label: '⏲️ Olla a presión' },
      { id: 'licuadora', label: '🥤 Licuadora' },
      { id: 'procesador', label: '🔪 Picatodo / Procesador' },
      { id: 'air_fryer', label: '🍟 Air Fryer' },
      { id: 'horno', label: '♨️ Horno' },
      { id: 'microondas', label: '📡 Microondas' },
      { id: 'sandwichera', label: '🥪 Sandwichera / Waflera' },
      { id: 'vaporera', label: '💨 Vaporera' },
      { id: 'hervidor', label: '🫖 Hervidor eléctrico' },
      { id: 'batidora', label: '🥣 Batidora' },
      { id: 'parrilla', label: '🥩 Plancha / Parrilla' }
    ];

    const SLOT_LABELS = {
      desayuno: 'Desayuno',
      media_manana: 'Media mañana',
      almuerzo: 'Almuerzo',
      snack: 'Lonche / Snack',
      cena: 'Cena'
    };

    function getOrCreateSessionHousehold() {
      let code = localStorage.getItem('neateat_pe_household');
      if (!code) {
        const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
        code = 'USR-' + rand;
        localStorage.setItem('neateat_pe_household', code);
      }
      return code;
    }

    let householdCode = getOrCreateSessionHousehold();
    let appData = null;
    let selectedDayIndex = 0;
    let showMatrix = false;
    let recipeSlotFilter = 'todos';
    let currentStep = 1;

    // Estado temporal del Wizard (para que el usuario arme su propio perfil desde cero)
    const wiz = {
      goal: 'mantener',
      activeMealSlots: new Set(['desayuno', 'almuerzo', 'snack', 'cena']),
      mealPrepMode: false,
      allergies: new Set(),
      forbiddenCustom: new Set(),
      disliked: new Set(),
      appliances: new Set(['cocina_gas', 'sarten', 'arrocera', 'licuadora']),
      pantryIds: new Set(),
      channel: 'mercado'
    };

    function esc(str) {
      return String(str ?? '')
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
      setTimeout(() => el.classList.remove('show'), 2500);
    }

    let csrfToken = '';
    let previewSessionToken = '';
    let currentAccount = null;

    function syncAccountUI() {
      const label = document.getElementById('accountBtnLabel');
      const banner = document.getElementById('guestDraftBanner');
      if (label) {
        label.textContent = currentAccount ? 'Cuenta' : 'Ingresar';
      }
      if (banner) {
        banner.classList.toggle('hidden', Boolean(currentAccount));
      }
    }

    async function refreshAccountMe() {
      try {
        const headers = {};
        if (previewSessionToken) {
          headers['Authorization'] = 'Bearer ' + previewSessionToken;
        }
        const res = await fetch('/api/account/me', {
          method: 'GET',
          credentials: 'same-origin',
          headers,
        });
        if (!res.ok) return null;
        const data = await readJsonSafe(res);
        currentAccount = data.account || null;
        syncAccountUI();
        return currentAccount;
      } catch {
        return null;
      }
    }

    async function readJsonSafe(res) {
      const text = await res.text();
      if (!text) return {};
      try {
        return JSON.parse(text);
      } catch {
        return {};
      }
    }

    async function ensureSession() {
      const headers = { 'Content-Type': 'application/json' };
      if (previewSessionToken) {
        headers['Authorization'] = 'Bearer ' + previewSessionToken;
      }
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({})
      });
      const data = await readJsonSafe(res);
      if (!res.ok) throw new Error(data.error || 'No se pudo iniciar sesión');
      csrfToken = data.csrfToken || '';
      previewSessionToken = data.previewSessionToken || '';
      if (data.householdCode) {
        householdCode = data.householdCode;
        localStorage.setItem('neateat_pe_household', householdCode);
      }
      return data;
    }

    async function api(path, method = 'GET', body = null, retried = false) {
      const sep = path.includes('?') ? '&' : '?';
      const url = path + sep + 'household=' + encodeURIComponent(householdCode);
      const opts = { method, credentials: 'same-origin', headers: {} };
      if (previewSessionToken) {
        opts.headers['Authorization'] = 'Bearer ' + previewSessionToken;
      }
      if (csrfToken && method !== 'GET') {
        opts.headers['X-CSRF-Token'] = csrfToken;
      }
      if (body !== null) {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify({ ...body, householdCode });
      }
      const res = await fetch(url, opts);
      const data = await readJsonSafe(res);
      if (res.status === 401 && !retried) {
        previewSessionToken = '';
        await ensureSession();
        return api(path, method, body, true);
      }
      if (!res.ok) throw new Error(data.error || 'Error en servidor');
      return data;
    }

    const GUEST_DRAFT_KEY = 'kuskaplan:v3:guest_draft';
    let guestOnlyMode = false;

    function readGuestDraft() {
      try {
        const raw = window.sessionStorage.getItem(GUEST_DRAFT_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || parsed.schemaVersion !== 1) {
          window.sessionStorage.removeItem(GUEST_DRAFT_KEY);
          return null;
        }
        return parsed;
      } catch {
        return null;
      }
    }

    function persistGuestDraft() {
      try {
        const draft = {
          schemaVersion: 1,
          updatedAt: new Date().toISOString(),
          name: document.getElementById('wName').value.trim(),
          sex: document.getElementById('wSex').value,
          age: Number(document.getElementById('wAge').value) || 28,
          weightKg: Number(document.getElementById('wWeight').value) || 65,
          heightCm: Number(document.getElementById('wHeight').value) || 165,
          activityLevel: document.getElementById('wActivity').value,
          goal: wiz.goal,
          activeMealSlots: [...wiz.activeMealSlots],
          dietStyle: document.getElementById('wDietStyle').value,
          mealPrepMode: wiz.mealPrepMode,
          allergies: [...wiz.allergies],
          forbiddenFoodsCustom: [...wiz.forbiddenCustom],
          dislikedIngredients: [...wiz.disliked],
          appliances: [...wiz.appliances],
          pantryIds: [...wiz.pantryIds],
          pantryScanText: document.getElementById('wPantryTextInput').value,
          channel: wiz.channel,
          weeklyBudgetPen: Number(document.getElementById('wBudgetRange').value) || 180,
          adults: Number(document.getElementById('wAdults').value) || 1,
          children: Number(document.getElementById('wChildren').value) || 0,
        };
        window.sessionStorage.setItem(GUEST_DRAFT_KEY, JSON.stringify(draft));
      } catch {
        // Sin fallback a memoria compartida del servidor si sessionStorage no está disponible.
      }
    }

    function clearGuestDraft() {
      try {
        window.sessionStorage.removeItem(GUEST_DRAFT_KEY);
      } catch {
        // Ignorar
      }
    }

    function applyGuestDraftToWizard(draft) {
      if (!draft) return;
      document.getElementById('wName').value = draft.name || '';
      document.getElementById('wSex').value = draft.sex || 'F';
      document.getElementById('wAge').value = draft.age || 28;
      document.getElementById('wWeight').value = draft.weightKg || 65;
      document.getElementById('wHeight').value = draft.heightCm || 165;
      document.getElementById('wActivity').value = draft.activityLevel || 'moderado';
      document.getElementById('wDietStyle').value = draft.dietStyle || 'balanceada';
      document.getElementById('wPantryTextInput').value = draft.pantryScanText || '';
      document.getElementById('wBudgetRange').value = draft.weeklyBudgetPen || 180;
      document.getElementById('wBudgetLabel').textContent = 'S/ ' + (draft.weeklyBudgetPen || 180) + ' / sem';
      document.getElementById('wAdults').value = draft.adults || 1;
      document.getElementById('wChildren').value = draft.children || 0;
      wiz.goal = draft.goal || 'mantener';
      wiz.activeMealSlots = new Set(Array.isArray(draft.activeMealSlots) && draft.activeMealSlots.length ? draft.activeMealSlots : ['desayuno', 'almuerzo', 'snack', 'cena']);
      wiz.mealPrepMode = Boolean(draft.mealPrepMode);
      wiz.allergies = new Set(Array.isArray(draft.allergies) ? draft.allergies : []);
      wiz.forbiddenCustom = new Set(Array.isArray(draft.forbiddenFoodsCustom) ? draft.forbiddenFoodsCustom : []);
      wiz.disliked = new Set(Array.isArray(draft.dislikedIngredients) ? draft.dislikedIngredients : []);
      wiz.appliances = new Set(Array.isArray(draft.appliances) && draft.appliances.length ? draft.appliances : ['cocina_gas', 'sarten', 'arrocera', 'licuadora']);
      wiz.pantryIds = new Set(Array.isArray(draft.pantryIds) ? draft.pantryIds : []);
      wiz.channel = draft.channel || 'mercado';
      renderWizardInteractiveControls();
      updateLiveTdeePreview();
    }

    function mountLegalFooter() {
      const host = document.getElementById('legalFooterHost');
      if (!host) return;
      host.innerHTML =
        '<footer class="legal-footer" role="contentinfo">' +
          '<strong>${BRAND_CONFIG.displayName}</strong> · Aviso no clínico: no reemplaza asesoría médica ni nutricional. ' +
          'Privacidad según Ley N° 29733 (puedes eliminar tu hogar vía <code>/api/households/delete</code>) · ' +
          'Precios y nutrición referenciales en soles (S/).' +
        '</footer>';
    }

    async function bootstrap() {
      mountLegalFooter();
      try {
        await ensureSession();
        const data = await api('/api/bootstrap');
        await refreshAccountMe();
        guestOnlyMode = false;
        appData = data;
        syncViewMode();
      } catch (err) {
        // Degradación explícita si faltan credenciales en deploy (sin fallback silencioso a :memory:).
        const pubRes = await fetch('/api/public/catalog');
        if (!pubRes.ok) throw err;
        const pubData = await pubRes.json();
        guestOnlyMode = true;
        appData = {
          state: {
            config: {
              householdCode: 'VISITANTE',
              onboardingCompleted: false,
              profile: { name: '', sex: 'F', age: 28, weightKg: 65, heightCm: 165, activityLevel: 'moderado', goal: 'mantener' },
              targets: { bmr: 0, tdee: 0, targetKcal: 1920, proteinG: 105, carbsG: 220, fatG: 65, fiberG: 28 },
              weeklyBudgetPen: 180,
              channel: 'mercado',
              adults: 1,
              children: 0,
              dietStyle: 'balanceada',
              activeMealSlots: ['desayuno', 'almuerzo', 'snack', 'cena'],
              allergies: [],
              dislikedIngredients: [],
              forbiddenFoodsCustom: [],
              appliances: ['cocina_gas', 'sarten', 'arrocera', 'licuadora'],
              mealPrepMode: false,
            },
            plan: { days: [] },
            pantryIds: [],
          },
          catalog: pubData.catalog,
          plans: pubData.plans || [],
        };
        syncViewMode();
        showToast('Modo visitante activo (sin persistencia remota)');
      }
    }

    function syncViewMode() {
      const cfg = appData.state.config;
      const isReady = Boolean(!guestOnlyMode && cfg.onboardingCompleted && appData.state.plan.days.length > 0);

      document.getElementById('wizardShell').classList.toggle('hidden', isReady);
      document.getElementById('appMain').classList.toggle('hidden', !isReady);
      document.getElementById('desktopNav').classList.toggle('hidden', !isReady);
      document.getElementById('bottomNav').classList.toggle('hidden', !isReady);
      document.getElementById('btnOpenPlanModal').classList.toggle('hidden', !isReady);
      document.getElementById('btnSwitchHousehold').classList.toggle('hidden', !isReady);
      document.getElementById('btnEditPreferences').classList.toggle('hidden', !isReady);

      if (isReady) {
        const userLabel = cfg.profile.name ? cfg.profile.name + ' · ' : '';
        document.getElementById('topSubLabel').textContent = userLabel + cfg.targets.targetKcal + ' kcal/día · S/ ' + cfg.weeklyBudgetPen + '/sem';
        document.getElementById('householdCodeText').textContent = cfg.householdCode;
        renderAllApp();
      } else {
        document.getElementById('topSubLabel').textContent = 'Configura tu plan personalizado en 5 pasos';
        const savedDraft = readGuestDraft();
        isHydratingWizard = true;
        initWizardFromConfig(cfg, appData.state.pantryIds);
        if (savedDraft) applyGuestDraftToWizard(savedDraft);
        isHydratingWizard = false;
        renderWizardStep();
      }
    }

    let isHydratingWizard = false;

    /* ===== WIZARD LOGIC ===== */
    function initWizardFromConfig(cfg, pantryIds) {
      document.getElementById('wName').value = cfg.profile.name || '';
      document.getElementById('wSex').value = cfg.profile.sex || 'F';
      document.getElementById('wAge').value = cfg.profile.age || 28;
      document.getElementById('wWeight').value = cfg.profile.weightKg || 65;
      document.getElementById('wHeight').value = cfg.profile.heightCm || 165;
      document.getElementById('wActivity').value = cfg.profile.activityLevel || 'moderado';
      document.getElementById('wDietStyle').value = cfg.dietStyle || 'balanceada';
      document.getElementById('wBudgetRange').value = cfg.weeklyBudgetPen || 180;
      document.getElementById('wBudgetLabel').textContent = 'S/ ' + (cfg.weeklyBudgetPen || 180) + ' / sem';
      document.getElementById('wAdults').value = cfg.adults || 1;
      document.getElementById('wChildren').value = cfg.children || 0;

      wiz.goal = cfg.profile.goal || 'mantener';
      wiz.activeMealSlots = new Set(cfg.activeMealSlots?.length ? cfg.activeMealSlots : ['desayuno', 'almuerzo', 'snack', 'cena']);
      wiz.mealPrepMode = Boolean(cfg.mealPrepMode);
      wiz.allergies = new Set(cfg.allergies || []);
      wiz.forbiddenCustom = new Set(cfg.forbiddenFoodsCustom || []);
      wiz.disliked = new Set(cfg.dislikedIngredients || []);
      wiz.appliances = new Set(cfg.appliances?.length ? cfg.appliances : ['cocina_gas', 'sarten', 'arrocera', 'licuadora']);
      wiz.pantryIds = new Set(pantryIds || []);
      wiz.channel = cfg.channel || 'mercado';

      renderWizardInteractiveControls();
      updateLiveTdeePreview();
    }

    function updateLiveTdeePreview() {
      const sex = document.getElementById('wSex').value;
      const age = Number(document.getElementById('wAge').value) || 28;
      const w = Number(document.getElementById('wWeight').value) || 65;
      const h = Number(document.getElementById('wHeight').value) || 165;
      const act = document.getElementById('wActivity').value;
      const mult = { sedentario: 1.2, ligero: 1.375, moderado: 1.55, intenso: 1.725 }[act] || 1.55;
      const delta = { bajar_peso: -420, mantener: 0, ganar_musculo: 300 }[wiz.goal] || 0;
      const bmr = 10 * w + 6.25 * h - 5 * age + (sex === 'M' ? 5 : -161);
      const target = Math.max(sex === 'M' ? 1400 : 1200, Math.round(bmr * mult + delta));
      const prot = Math.round(w * (wiz.goal === 'ganar_musculo' ? 1.9 : 1.65));
      document.getElementById('wLiveKcal').textContent = target + ' kcal / día';
      document.getElementById('wLiveMacro').textContent = 'Proteína sugerida ~' + prot + 'g';
    }

    function renderWizardInteractiveControls() {
      document.querySelectorAll('#wGoalCards .option-card').forEach((el) => {
        el.classList.toggle('selected', el.getAttribute('data-goal') === wiz.goal);
      });
      document.querySelectorAll('#wSlotsCards .option-card').forEach((el) => {
        el.classList.toggle('selected', wiz.activeMealSlots.has(el.getAttribute('data-slot')));
      });
      document.getElementById('wMealPrepCard').classList.toggle('selected', wiz.mealPrepMode);
      document.querySelectorAll('#wChannelCards .option-card').forEach((el) => {
        el.classList.toggle('selected', el.getAttribute('data-channel') === wiz.channel);
      });

      document.getElementById('wAllergiesWrap').innerHTML = ALLERGY_OPTIONS.map((a) =>
        '<button type="button" class="toggle-chip ' + (wiz.allergies.has(a.id) ? 'danger-sel' : '') + '" data-wiz-allergy="' + a.id + '">' + esc(a.label) + '</button>'
      ).join('');

      document.getElementById('wCustomForbiddenWrap').innerHTML = [...wiz.forbiddenCustom].map((item) =>
        '<button type="button" class="toggle-chip danger-sel" data-rm-forbidden="' + esc(item) + '">✕ ' + esc(item) + '</button>'
      ).join('');

      document.getElementById('wDislikedWrap').innerHTML = DISLIKED_PRESETS.map((food) =>
        '<button type="button" class="toggle-chip ' + (wiz.disliked.has(food) ? 'danger-sel' : '') + '" data-wiz-disliked="' + esc(food) + '">' + (wiz.disliked.has(food) ? '✕ ' : '') + esc(food) + '</button>'
      ).join('');

      const customDisliked = [...wiz.disliked].filter((d) => !DISLIKED_PRESETS.includes(d));
      document.getElementById('wCustomDislikedWrap').innerHTML = customDisliked.map((food) =>
        '<button type="button" class="toggle-chip danger-sel" data-wiz-disliked="' + esc(food) + '">✕ ' + esc(food) + '</button>'
      ).join('');

      document.getElementById('wAppliancesWrap').innerHTML = APPLIANCE_OPTIONS.map((a) =>
        '<button type="button" class="toggle-chip ' + (wiz.appliances.has(a.id) ? 'selected' : '') + '" data-wiz-app="' + a.id + '">' + esc(a.label) + '</button>'
      ).join('');

      const ings = appData ? appData.catalog.ingredients : [];
      document.getElementById('wPantryChipsWrap').innerHTML = ings.map((ing) =>
        '<button type="button" class="toggle-chip ' + (wiz.pantryIds.has(ing.id) ? 'selected' : '') + '" data-wiz-pantry="' + esc(ing.id) + '">' + (wiz.pantryIds.has(ing.id) ? '✓ ' : '') + esc(ing.name) + '</button>'
      ).join('');
      if (!isHydratingWizard) {
        persistGuestDraft();
      }
    }

    function renderWizardStep() {
      document.querySelectorAll('.wiz-step').forEach((el) => {
        el.classList.toggle('hidden', Number(el.getAttribute('data-step')) !== currentStep);
      });
      document.getElementById('wizStepLabel').textContent = 'Paso ' + currentStep + ' de 5';
      document.getElementById('wizProgressFill').style.width = (currentStep * 20) + '%';
      document.getElementById('wizBack').style.visibility = currentStep === 1 ? 'hidden' : 'visible';
      document.getElementById('wizNextBtn').textContent = currentStep === 5 ? '✨ Generar mi Plan Personalizado' : 'Continuar →';
    }

    async function submitWizard() {
      if (wiz.activeMealSlots.size === 0) {
        showToast('Selecciona al menos un tiempo de comida');
        currentStep = 2;
        renderWizardStep();
        return;
      }
      const payload = {
        profile: {
          name: document.getElementById('wName').value.trim(),
          sex: document.getElementById('wSex').value,
          age: Number(document.getElementById('wAge').value) || 28,
          weightKg: Number(document.getElementById('wWeight').value) || 65,
          heightCm: Number(document.getElementById('wHeight').value) || 165,
          activityLevel: document.getElementById('wActivity').value,
          goal: wiz.goal,
        },
        activeMealSlots: [...wiz.activeMealSlots],
        dietStyle: document.getElementById('wDietStyle').value,
        mealPrepMode: wiz.mealPrepMode,
        allergies: [...wiz.allergies],
        forbiddenFoodsCustom: [...wiz.forbiddenCustom],
        dislikedIngredients: [...wiz.disliked],
        appliances: wiz.appliances.size > 0 ? [...wiz.appliances] : ['cocina_gas'],
        pantryIds: [...wiz.pantryIds],
        pantryScanText: document.getElementById('wPantryTextInput').value,
        channel: wiz.channel,
        weeklyBudgetPen: Number(document.getElementById('wBudgetRange').value) || 180,
        adults: Number(document.getElementById('wAdults').value) || 1,
        children: Number(document.getElementById('wChildren').value) || 0,
      };
      if (guestOnlyMode) {
        persistGuestDraft();
        openSaveConsentModal(() => submitWizard());
        return;
      }
      const res = await api('/api/onboarding', 'POST', payload);
      clearGuestDraft();
      appData.state = res.state;
      appData.pantryMatches = res.pantryMatches;
      syncViewMode();
      showToast('¡Tu plan semanal en Soles está listo!');
    }

    /* ===== RENDER MAIN APP ===== */
    function renderAllApp() {
      renderHero();
      renderPlanTab();
      renderGroceryTab();
      renderPantryTab();
      renderRecipesTab();
      renderDiaryTab();
    }

    function renderHero() {
      const { config, plan, grocery, todayLogs } = appData.state;
      const eatenKcal = todayLogs.reduce((s, l) => s + l.kcal, 0);
      const eatenP = todayLogs.reduce((s, l) => s + l.proteinG, 0);
      const eatenC = todayLogs.reduce((s, l) => s + l.carbsG, 0);
      const eatenF = todayLogs.reduce((s, l) => s + l.fatG, 0);

      const targetKcal = Math.max(1, config.targets.targetKcal);
      const arcPct = Math.min(1, eatenKcal / targetKcal);
      const dashLen = 141; // semicirculo r=45 -> pi*45 = 141.3
      const offset = (dashLen * (1 - arcPct)).toFixed(1);

      const pPct = Math.min(100, Math.round((eatenP / Math.max(1, config.targets.proteinG)) * 100));
      const cPct = Math.min(100, Math.round((eatenC / Math.max(1, config.targets.carbsG)) * 100));
      const fPct = Math.min(100, Math.round((eatenF / Math.max(1, config.targets.fatG)) * 100));

      const budgetPct = Math.min(100, Math.round((grocery.totalEstimatedPen / Math.max(1, config.weeklyBudgetPen)) * 100));

      document.getElementById('heroGrid').innerHTML =
        '<div class="card" style="margin-bottom:0;">' +
          '<div class="section-sub" style="margin-bottom:6px;">Metas nutricionales · Promedio plan: <strong>' + plan.avgDailyKcal + ' kcal/día</strong></div>' +
          '<div class="arc-wrap">' +
            '<div class="arc-svg-box">' +
              '<svg viewBox="0 0 110 70" width="118" height="76">' +
                '<path d="M 10 60 A 45 45 0 0 1 100 60" fill="none" stroke="#ECF2E3" stroke-width="10" stroke-linecap="round" />' +
                '<path d="M 10 60 A 45 45 0 0 1 100 60" fill="none" stroke="#6EAD2A" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + dashLen + '" stroke-dashoffset="' + offset + '" />' +
              '</svg>' +
              '<div class="arc-center-text"><strong>' + Math.round(eatenKcal) + '</strong><small>/' + targetKcal + ' kcal</small></div>' +
            '</div>' +
            '<div class="macro-bars-3">' +
              '<div><div class="macro-row-head"><span>Proteínas</span><span>' + eatenP.toFixed(0) + '/' + config.targets.proteinG + 'g</span></div><div class="bar-track"><div class="bar-fill" style="width:' + pPct + '%;background:var(--blue)"></div></div></div>' +
              '<div><div class="macro-row-head"><span>Carbohidratos</span><span>' + eatenC.toFixed(0) + '/' + config.targets.carbsG + 'g</span></div><div class="bar-track"><div class="bar-fill" style="width:' + cPct + '%;background:var(--primary)"></div></div></div>' +
              '<div><div class="macro-row-head"><span>Grasas</span><span>' + eatenF.toFixed(0) + '/' + config.targets.fatG + 'g</span></div><div class="bar-track"><div class="bar-fill" style="width:' + fPct + '%;background:var(--amber)"></div></div></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card" style="margin-bottom:0;display:flex;flex-direction:column;justify-content:space-between;">' +
          '<div>' +
            '<div class="section-sub">Presupuesto semanal (' + config.adults + ' ad.' + (config.children ? ' + ' + config.children + ' niños' : '') + ')</div>' +
            '<div class="budget-hero-amount">S/ ' + grocery.totalEstimatedPen.toFixed(2) + ' <span style="font-size:0.86rem;color:var(--muted);font-weight:600;">/ S/ ' + config.weeklyBudgetPen + '</span></div>' +
            '<div class="bar-track" style="margin-top:7px;"><div class="bar-fill" style="width:' + budgetPct + '%;background:' + (grocery.totalEstimatedPen > config.weeklyBudgetPen ? 'var(--danger)' : 'var(--primary)') + '"></div></div>' +
          '</div>' +
          '<div class="section-sub" style="margin-top:8px;">🧺 Mercado: <strong>S/ ' + grocery.totalMercadoPen.toFixed(2) + '</strong> vs Super: S/ ' + grocery.totalSuperPen.toFixed(2) + ' · Despensa ahorra <strong>S/ ' + grocery.pantrySavingsPen.toFixed(2) + '</strong></div>' +
        '</div>';
    }

    function renderPlanTab() {
      const { config, plan } = appData.state;
      const activeNames = (config.activeMealSlots || []).map((s) => SLOT_LABELS[s] || s).join(', ');
      document.getElementById('planSubtitle').textContent =
        config.dietStyle.replace('_', ' ') + ' · Comidas: ' + activeNames + (config.mealPrepMode ? ' · Meal Prep' : '');

      const dayStrip = document.getElementById('dayStrip');
      dayStrip.innerHTML = plan.days.map((d, idx) =>
        '<button type="button" class="day-pill ' + (idx === selectedDayIndex ? 'active' : '') + '" data-day-select="' + idx + '">' +
          '<strong>' + esc(d.dayLabel.slice(0, 3)) + '</strong>' +
          '<span>' + d.totalKcalPerPerson + ' kcal</span>' +
          '<span>S/ ' + d.totalCostPen.toFixed(1) + '</span>' +
        '</button>'
      ).join('');

      const day = plan.days[selectedDayIndex] || plan.days[0];
      if (!day) return;

      document.getElementById('dayMealsContainer').innerHTML = day.meals.map((m) =>
        '<article class="meal-card ' + (m.eaten ? 'eaten' : '') + '">' +
          '<div class="meal-row-main">' +
            '<div class="meal-thumb" style="background:' + esc(m.accentColor) + '">' + esc(m.imageEmoji) + '</div>' +
            '<div class="meal-info">' +
              '<span class="slot-tag">' + esc(SLOT_LABELS[m.slotType] || m.slotType) + (m.isPrepLeftover ? ' · Táper' : '') + '</span>' +
              '<div class="meal-name">' + esc(m.recipeName) + '</div>' +
              '<div class="meal-subline">' + m.kcalPerPerson + ' kcal · P ' + m.proteinG + 'g · C ' + m.carbsG + 'g · S/ ' + m.estimatedCostPen.toFixed(2) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="meal-actions">' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="detail" data-recipe="' + esc(m.recipeId) + '" data-mult="' + m.servingsMultiplier + '">👁️ Receta</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="swap" data-day="' + day.dayIndex + '" data-slot="' + esc(m.slotType) + '">🔁 Cambiar</button>' +
            '<button type="button" class="btn ' + (m.eaten ? 'btn-primary' : 'btn-outline') + ' btn-sm" data-action="toggle-eaten" data-day="' + day.dayIndex + '" data-slot="' + esc(m.slotType) + '">' + (m.eaten ? '✅ Comido' : '⬜ Registrar') + '</button>' +
          '</div>' +
        '</article>'
      ).join('');

      const matrix = document.getElementById('matrixContainer');
      if (showMatrix) {
        matrix.classList.remove('hidden');
        const slots = config.activeMealSlots?.length ? config.activeMealSlots : ['desayuno', 'almuerzo', 'cena', 'snack'];
        matrix.innerHTML =
          '<table class="matrix-table"><thead><tr><th>Tiempo</th>' +
          plan.days.map((d) => '<th>' + esc(d.dayLabel) + '<br><small>' + d.totalKcalPerPerson + ' kcal · S/ ' + d.totalCostPen.toFixed(1) + '</small></th>').join('') +
          '</tr></thead><tbody>' +
          slots.map((s) =>
            '<tr><td><strong>' + esc(SLOT_LABELS[s] || s) + '</strong></td>' +
            plan.days.map((d) => {
              const meal = d.meals.find((x) => x.slotType === s);
              return meal ? '<td>' + esc(meal.imageEmoji) + ' ' + esc(meal.recipeName) + '<br><small>' + meal.kcalPerPerson + ' kcal</small></td>' : '<td>-</td>';
            }).join('') +
            '</tr>'
          ).join('') +
          '</tbody></table>';
      } else {
        matrix.classList.add('hidden');
      }
    }

    function renderGroceryTab() {
      const { grocery } = appData.state;
      document.getElementById('grocerySubtitle').textContent = 'Unidades comerciales peruanas · Descontando lo que ya tienes';

      document.getElementById('groceryComparisonStrip').innerHTML =
        '<div style="background:var(--surface-sage);padding:10px;border-radius:14px;"><div class="section-sub">Tu canal</div><strong>S/ ' + grocery.totalEstimatedPen.toFixed(2) + '</strong></div>' +
        '<div style="background:var(--surface-soft);padding:10px;border-radius:14px;"><div class="section-sub">Mercado</div><strong>S/ ' + grocery.totalMercadoPen.toFixed(2) + '</strong></div>' +
        '<div style="background:var(--surface-soft);padding:10px;border-radius:14px;"><div class="section-sub">Supermercado</div><strong>S/ ' + grocery.totalSuperPen.toFixed(2) + '</strong></div>';

      const byAisle = {};
      for (const item of grocery.items) {
        if (!byAisle[item.aisle]) byAisle[item.aisle] = [];
        byAisle[item.aisle].push(item);
      }

      document.getElementById('groceryListContainer').innerHTML = Object.entries(byAisle).map(([aisle, items]) =>
        '<div>' +
          '<div class="aisle-title">' + esc(aisle) + ' (' + items.length + ')</div>' +
          items.map((it) =>
            '<div class="grocery-row ' + (it.checked ? 'checked' : '') + '">' +
              '<label class="grocery-left">' +
                '<input type="checkbox" ' + (it.checked ? 'checked' : '') + ' data-action="toggle-grocery" data-id="' + esc(it.ingredientId) + '" />' +
                '<div><strong style="font-size:0.86rem;">' + esc(it.name) + '</strong><div class="section-sub">' + it.totalGramsNeeded + 'g' + (it.pantryGramsCovered > 0 ? ' · Ya tienes ' + it.pantryGramsCovered + 'g' : '') + '</div></div>' +
              '</label>' +
              '<div style="text-align:right;"><strong style="font-size:0.85rem;">' + esc(it.displayQuantity) + '</strong><div class="section-sub">S/ ' + it.estimatedCostPen.toFixed(2) + '</div></div>' +
            '</div>'
          ).join('') +
        '</div>'
      ).join('');
    }

    function renderPantryTab() {
      const pantrySet = new Set(appData.state.pantryIds);
      document.getElementById('pantryChips').innerHTML = appData.catalog.ingredients.map((ing) =>
        '<button type="button" class="toggle-chip ' + (pantrySet.has(ing.id) ? 'selected' : '') + '" data-action="toggle-pantry" data-id="' + esc(ing.id) + '">' +
          (pantrySet.has(ing.id) ? '✓ ' : '') + esc(ing.name) +
        '</button>'
      ).join('');

      const matches = (appData.pantryMatches || []).slice(0, 8);
      document.getElementById('pantryMatchesGrid').innerHTML = matches.map((m) =>
        '<article class="meal-card">' +
          '<div class="meal-row-main">' +
            '<div class="meal-thumb" style="background:' + esc(m.recipe.accentColor) + '">' + esc(m.recipe.imageEmoji) + '</div>' +
            '<div class="meal-info">' +
              '<span class="slot-tag">' + m.coveragePct + '% en tu casa (' + m.matchedCount + '/' + m.totalIngredients + ')</span>' +
              '<div class="meal-name">' + esc(m.recipe.name) + '</div>' +
              '<div class="meal-subline">' + (m.missingIngredients.length === 0 ? 'Tienes todo listo' : 'Falta: ' + esc(m.missingIngredients.slice(0, 3).join(', '))) + '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="detail" data-recipe="' + esc(m.recipe.id) + '" data-mult="1">Ver</button>' +
          '</div>' +
        '</article>'
      ).join('');
    }

    function safeExtUrl(raw) {
      if (!raw || typeof raw !== 'string') return '';
      const trimmed = raw.trim();
      return /^https?:\/\//i.test(trimmed) ? trimmed : '';
    }

    function getRecipeExternalLinks(recipe) {
      const ytDirect = safeExtUrl(recipe.videoUrl);
      const blogDirect = safeExtUrl(recipe.blogUrl) || safeExtUrl(recipe.sourceUrl);
      const ytUrl = ytDirect || ('https://www.youtube.com/results?search_query=' + encodeURIComponent(recipe.name + ' receta peruana'));
      const blogUrl = blogDirect || ('https://www.google.com/search?q=' + encodeURIComponent(recipe.name + ' receta peruana saludable'));
      return {
        ytUrl,
        ytDirect: Boolean(ytDirect),
        blogUrl,
        blogDirect: Boolean(blogDirect),
      };
    }

    function renderRecipesTab() {
      const filterOpts = [
        { id: 'todos', label: 'Todos' },
        { id: 'desayuno', label: 'Desayuno' },
        { id: 'media_manana', label: 'Media mañana' },
        { id: 'almuerzo', label: 'Almuerzo' },
        { id: 'snack', label: 'Lonche / Snack' },
        { id: 'cena', label: 'Cena' }
      ];
      document.getElementById('recipeSlotFilterWrap').innerHTML = filterOpts.map((f) =>
        '<button type="button" class="toggle-chip ' + (recipeSlotFilter === f.id ? 'selected' : '') + '" data-recipe-filter="' + f.id + '">' + esc(f.label) + '</button>'
      ).join('');

      const q = (document.getElementById('recipeSearchInput').value || '').toLowerCase().trim();
      const recipes = appData.catalog.recipes.filter((r) => {
        const matchSlot = recipeSlotFilter === 'todos' || r.slotTypes.includes(recipeSlotFilter);
        const matchQ = !q || r.name.toLowerCase().includes(q) || r.cuisineTag.toLowerCase().includes(q);
        return matchSlot && matchQ;
      });

      document.getElementById('recipesCatalogGrid').innerHTML = recipes.map((r) => {
        const links = getRecipeExternalLinks(r);
        return '<article class="meal-card">' +
          '<div class="meal-row-main">' +
            '<div class="meal-thumb" style="background:' + esc(r.accentColor) + '">' + esc(r.imageEmoji) + '</div>' +
            '<div class="meal-info">' +
              '<span class="slot-tag">' + r.slotTypes.map((s) => SLOT_LABELS[s] || s).join(' · ') + '</span>' +
              '<div class="meal-name">' + esc(r.name) + '</div>' +
              '<div class="meal-subline">' + r.kcal + ' kcal · Prot ' + r.proteinG + 'g · ' + (r.prepMin + r.cookMin) + ' min</div>' +
              '<div style="display:flex;gap:10px;margin-top:4px;font-size:0.75rem;font-weight:700;">' +
                '<a href="' + esc(links.ytUrl) + '" target="_blank" rel="noopener noreferrer" style="color:#B91C1C;text-decoration:none;">▶️ YouTube</a>' +
                '<a href="' + esc(links.blogUrl) + '" target="_blank" rel="noopener noreferrer" style="color:var(--primary-dark);text-decoration:none;">📖 Blog</a>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="detail" data-recipe="' + esc(r.id) + '" data-mult="1">Ver</button>' +
          '</div>' +
        '</article>';
      }).join('');
    }

    function renderDiaryTab() {
      const { config, todayLogs } = appData.state;
      const totals = todayLogs.reduce((acc, l) => ({
        kcal: acc.kcal + l.kcal,
        protein: acc.protein + l.proteinG,
        carbs: acc.carbs + l.carbsG,
        fat: acc.fat + l.fatG,
      }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });

      document.getElementById('diarySummaryText').textContent =
        'Meta: ' + config.targets.targetKcal + ' kcal · P ' + config.targets.proteinG + 'g · C ' + config.targets.carbsG + 'g · G ' + config.targets.fatG + 'g';

      document.getElementById('diaryMacroCards').innerHTML =
        '<div style="background:var(--surface-soft);padding:10px;border-radius:14px;"><div class="section-sub">Calorías</div><strong>' + Math.round(totals.kcal) + ' / ' + config.targets.targetKcal + '</strong></div>' +
        '<div style="background:var(--surface-soft);padding:10px;border-radius:14px;"><div class="section-sub">Proteína</div><strong>' + totals.protein.toFixed(1) + 'g / ' + config.targets.proteinG + 'g</strong></div>' +
        '<div style="background:var(--surface-soft);padding:10px;border-radius:14px;"><div class="section-sub">Carbohidratos</div><strong>' + totals.carbs.toFixed(1) + 'g / ' + config.targets.carbsG + 'g</strong></div>' +
        '<div style="background:var(--surface-soft);padding:10px;border-radius:14px;"><div class="section-sub">Grasas</div><strong>' + totals.fat.toFixed(1) + 'g / ' + config.targets.fatG + 'g</strong></div>';

      const select = document.getElementById('tpcaDishSelect');
      if (select.options.length === 0) {
        appData.catalog.typicalDishesIns.forEach((d) => {
          const opt = document.createElement('option');
          opt.value = d.id;
          opt.textContent = d.name + ' (' + d.kcalPer100g + ' kcal/100g)';
          select.appendChild(opt);
        });
      }
      updateTpcaPreview();

      const container = document.getElementById('todayLogsContainer');
      if (todayLogs.length === 0) {
        container.innerHTML = '<p class="section-sub">Aún no registras comidas hoy. Marca un plato de tu plan o agrega un plato típico arriba.</p>';
      } else {
        container.innerHTML = todayLogs.map((l) =>
          '<div class="grocery-row">' +
            '<div><strong style="font-size:0.86rem;">' + esc(l.foodName) + '</strong> <span class="slot-tag">' + esc(SLOT_LABELS[l.slotType] || l.slotType) + '</span>' +
              '<div class="section-sub">' + l.grams + 'g · P ' + l.proteinG + 'g · C ' + l.carbsG + 'g · G ' + l.fatG + 'g</div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
              '<strong>' + Math.round(l.kcal) + ' kcal</strong>' +
              '<button type="button" class="btn btn-outline btn-sm" data-action="delete-log" data-id="' + esc(l.id) + '">🗑️</button>' +
            '</div>' +
          '</div>'
        ).join('');
      }
    }

    function updateTpcaPreview() {
      const id = document.getElementById('tpcaDishSelect').value;
      const grams = Number(document.getElementById('tpcaGramsInput').value) || 350;
      const dish = appData.catalog.typicalDishesIns.find((d) => d.id === id);
      if (!dish) return;
      const f = grams / 100;
      document.getElementById('tpcaPreviewText').textContent =
        'Estimado: ' + Math.round(dish.kcalPer100g * f) + ' kcal · Prot ' + (dish.proteinPer100g * f).toFixed(1) + 'g (' + dish.source + ')';
    }

    /* ===== MODALS ===== */
    function openRecipeDetail(recipeId, multiplier = 1) {
      const recipe = appData.catalog.recipes.find((r) => r.id === recipeId);
      if (!recipe) return;
      const ingMap = new Map(appData.catalog.ingredients.map((i) => [i.id, i]));
      const links = getRecipeExternalLinks(recipe);
      document.getElementById('modalSheetBody').innerHTML =
        '<div class="card-header">' +
          '<div><span class="slot-tag">' + esc(recipe.cuisineTag) + '</span><div class="section-title">' + esc(recipe.imageEmoji) + ' ' + esc(recipe.name) + '</div></div>' +
          '<button type="button" class="btn btn-outline btn-sm" data-action="close-modal">Cerrar</button>' +
        '</div>' +
        '<p class="section-sub" style="margin-bottom:10px;">' + esc(recipe.description) + '</p>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;font-size:0.8rem;font-weight:700;margin-bottom:12px;">' +
          '<span>🔥 ' + Math.round(recipe.kcal * multiplier) + ' kcal</span>' +
          '<span>🥩 P ' + (recipe.proteinG * multiplier).toFixed(1) + 'g</span>' +
          '<span>🍚 C ' + (recipe.carbsG * multiplier).toFixed(1) + 'g</span>' +
          '<span>🥑 G ' + (recipe.fatG * multiplier).toFixed(1) + 'g</span>' +
          '<span>🩸 Hierro ' + (recipe.ironMg * multiplier).toFixed(1) + 'mg</span>' +
        '</div>' +
        '<h4 style="font-size:0.88rem;margin-bottom:6px;">Ingredientes (porción ' + multiplier + 'x):</h4>' +
        '<ul style="padding-left:18px;margin-bottom:12px;font-size:0.85rem;">' +
          recipe.ingredients.map((i) => {
            const meta = ingMap.get(i.ingredientId);
            return '<li><strong>' + esc(meta ? meta.name : i.ingredientId) + '</strong>: ' + Math.round(i.grams * multiplier) + 'g (' + esc(i.householdMeasure) + ')</li>';
          }).join('') +
        '</ul>' +
        '<h4 style="font-size:0.88rem;margin-bottom:6px;">Preparación:</h4>' +
        '<ol style="padding-left:18px;font-size:0.85rem;display:grid;gap:5px;margin-bottom:14px;">' +
          recipe.steps.map((s) => '<li>' + esc(s) + '</li>').join('') +
        '</ol>' +
        '<div style="background:var(--surface-soft);border:1px solid var(--border);border-radius:14px;padding:12px;">' +
          '<div style="font-size:0.85rem;font-weight:800;margin-bottom:8px;">🎥 Ver video o receta a fondo</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
            '<a class="btn btn-outline btn-sm" href="' + esc(links.ytUrl) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;border-color:#FCA5A5;color:#B91C1C;">' +
              (links.ytDirect ? '▶️ Ver video en YouTube' : '▶️ Buscar video en YouTube') +
            '</a>' +
            '<a class="btn btn-outline btn-sm" href="' + esc(links.blogUrl) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">' +
              (links.blogDirect ? '📖 Ver receta en Blog' : '📖 Buscar receta en Blogs') +
            '</a>' +
          '</div>' +
          '<div class="section-sub" style="font-size:0.75rem;">Nota: Los enlaces externos sirven de guía técnica de cocina. Sigue las cantidades en gramos de arriba para mantener tus calorías y alergias exactas.</div>' +
        '</div>';
      document.getElementById('modalBackdrop').classList.add('open');
    }

    function openSwapModal(dayIndex, slotType) {
      const candidates = appData.catalog.recipes.filter((r) => r.slotTypes.includes(slotType));
      document.getElementById('modalSheetBody').innerHTML =
        '<div class="card-header">' +
          '<div class="section-title">🔁 Cambiar ' + esc(SLOT_LABELS[slotType] || slotType) + '</div>' +
          '<button type="button" class="btn btn-outline btn-sm" data-action="close-modal">Cerrar</button>' +
        '</div>' +
        '<div style="display:grid;gap:8px;">' +
          candidates.map((r) =>
            '<div class="grocery-row">' +
              '<div><strong style="font-size:0.86rem;">' + esc(r.imageEmoji) + ' ' + esc(r.name) + '</strong><div class="section-sub">' + r.kcal + ' kcal · Prot ' + r.proteinG + 'g · ' + esc(r.cuisineTag) + '</div></div>' +
              '<button type="button" class="btn btn-primary btn-sm" data-action="confirm-swap" data-day="' + dayIndex + '" data-slot="' + esc(slotType) + '" data-recipe="' + esc(r.id) + '">Elegir</button>' +
            '</div>'
          ).join('') +
        '</div>';
      document.getElementById('modalBackdrop').classList.add('open');
    }

    function closeModal() {
      document.getElementById('modalBackdrop').classList.remove('open');
    }

    function openSaveConsentModal(onAccepted) {
      persistGuestDraft();
      document.getElementById('modalSheetBody').innerHTML =
        '<div class="card-header">' +
          '<div class="section-title">Términos y condiciones</div>' +
          '<button type="button" class="btn btn-outline btn-sm" data-action="close-modal">Cerrar</button>' +
        '</div>' +
        '<div style="display:grid;gap:10px;margin-bottom:14px;">' +
          '<label class="v3-consent-box">' +
            '<input type="checkbox" id="consentTermsCheckbox" />' +
            '<span>Acepto los Términos de uso y la Política de Privacidad conforme a la Ley N° 29733 (aviso no clínico y precios referenciales en soles).</span>' +
          '</label>' +
        '</div>' +
        '<div id="consentErrorText" style="display:none;color:var(--danger);background:var(--danger-soft);padding:8px 10px;border-radius:10px;font-size:0.78rem;margin-bottom:10px;"></div>' +
        '<button type="button" class="btn btn-primary btn-block" id="btnSubmitConsent">Aceptar y continuar</button>';
      document.getElementById('modalBackdrop').classList.add('open');

      document.getElementById('btnSubmitConsent').addEventListener('click', async () => {
        const termsPrivacyAccepted = Boolean(document.getElementById('consentTermsCheckbox').checked);
        const errBox = document.getElementById('consentErrorText');

        if (!termsPrivacyAccepted) {
          errBox.textContent = 'Debes aceptar los Términos y la Política de Privacidad para continuar.';
          errBox.style.display = 'block';
          return;
        }
        errBox.style.display = 'none';
        try {
          if (guestOnlyMode || !csrfToken) {
            await ensureSession();
            guestOnlyMode = false;
          }
          await api('/api/account/consent', 'POST', {
            termsPrivacyAccepted: true,
          });
          closeModal();
          showToast('Términos aceptados');
          if (typeof onAccepted === 'function') {
            await onAccepted();
          }
        } catch (err) {
          errBox.textContent = err.message || 'No se pudo guardar en este entorno (revisa variables de servidor).';
          errBox.style.display = 'block';
        }
      });
    }

    async function openPlanModal() {
      try {
        if (guestOnlyMode) {
          await ensureSession();
          guestOnlyMode = false;
        }
        const data = await api('/api/account/subscription');
        const sub = data.subscription;
        const statusLabels = {
          active: 'Vigente',
          grace: 'En gracia',
          past_due: 'Vencido · pasa a Free',
          canceled: 'Baja programada',
        };
        const periodLabel = sub.periodEnd
          ? new Date(sub.periodEnd).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
          : 'Sin vencimiento';
        document.getElementById('modalSheetBody').innerHTML =
          '<div class="card-header">' +
            '<div class="section-title">Tu plan (gestión manual Yape/Plin)</div>' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="close-modal">Cerrar</button>' +
          '</div>' +
          '<p class="section-sub">Durante el piloto no hay cobro automático ni panel admin interno. <strong>Coaches v1 ligero</strong> está planificado para v3.1 (plantillas + resumen WhatsApp, sin white-label) y por ahora solo aparece como plan referencial.</p>' +
          '<div class="v3-sub-meta">' +
            '<div><small>plan_tier</small><strong>' + esc(sub.planTier) + '</strong></div>' +
            '<div><small>billing_mode</small><strong>' + esc(sub.billingMode) + '</strong></div>' +
            '<div><small>status</small><strong>' + esc(statusLabels[sub.status] || sub.status) + '</strong></div>' +
            '<div><small>period_end</small><strong>' + esc(periodLabel) + '</strong></div>' +
          '</div>' +
          '<div class="v3-plan-grid">' +
            (data.plans || []).map((p) =>
              '<div class="v3-plan-card ' + (p.tier === data.effectivePlanTier ? 'active' : '') + '">' +
                '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">' +
                  '<strong style="font-size:0.9rem;">' + esc(p.name) + '</strong>' +
                  '<span style="font-weight:800;color:var(--primary-dark);font-size:0.86rem;">S/ ' + esc(p.referentialPricePen) + '</span>' +
                '</div>' +
                '<div class="section-sub" style="margin-top:2px;">' + esc(p.cadence) + '</div>' +
                '<div style="font-size:0.78rem;margin-top:6px;color:var(--text);">' + esc(p.summary) + '</div>' +
              '</div>'
            ).join('') +
          '</div>' +
          '<div style="margin-top:12px;">' +
            '<button type="button" class="btn btn-outline btn-block" id="btnUpdateConsentFromPlan">' +
              (data.consentRegistered ? 'Ver términos aceptados' : 'Aceptar términos y condiciones') +
            '</button>' +
          '</div>';
        document.getElementById('modalBackdrop').classList.add('open');
        document.getElementById('btnUpdateConsentFromPlan').addEventListener('click', () => openSaveConsentModal());
      } catch (err) {
        showToast(err.message || 'No se pudo cargar el estado del plan');
      }
    }

    function openAccountModal(initialMode = 'register') {
      let mode = initialMode === 'login' ? 'login' : 'register';
      const render = () => {
        if (currentAccount) {
          document.getElementById('modalSheetBody').innerHTML =
            '<div class="card-header">' +
              '<div class="section-title">Tu cuenta</div>' +
              '<button type="button" class="btn btn-outline btn-sm" data-action="close-modal">Cerrar</button>' +
            '</div>' +
            '<div class="v3-sub-meta" style="margin-top:0;margin-bottom:12px;">' +
              '<div><small>Correo guardado</small><strong>' + esc(currentAccount.email) + '</strong></div>' +
              '<div><small>Código de hogar</small><strong>' + esc(currentAccount.householdCode) + '</strong></div>' +
            '</div>' +
            '<div class="auth-note">Tu plan queda vinculado a este correo. En esta vista previa local no se envía correo de confirmación; al conectar Supabase Auth en producción podrás activar confirmación y recuperación de clave.</div>' +
            '<div style="display:grid;gap:8px;">' +
              '<button type="button" class="btn btn-primary btn-block" id="btnAccountViewPlans">Ver planes (Free / Plus / Coaches v1)</button>' +
              '<button type="button" class="btn btn-outline btn-block" id="btnAccountLogout">Cerrar sesión</button>' +
            '</div>';
          document.getElementById('modalBackdrop').classList.add('open');
          document.getElementById('btnAccountViewPlans').addEventListener('click', openPlanModal);
          document.getElementById('btnAccountLogout').addEventListener('click', async () => {
            try {
              const headers = { 'Content-Type': 'application/json' };
              if (previewSessionToken) headers['Authorization'] = 'Bearer ' + previewSessionToken;
              await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin', headers, body: '{}' });
            } catch {
              // Ignorar fallo de red en logout local
            }
            csrfToken = '';
            previewSessionToken = '';
            currentAccount = null;
            clearGuestDraft();
            localStorage.removeItem('neateat_pe_household');
            householdCode = '';
            syncAccountUI();
            closeModal();
            showToast('Sesión cerrada');
            await bootstrap();
          });
          return;
        }

        const isReg = mode === 'register';
        document.getElementById('modalSheetBody').innerHTML =
          '<div class="card-header">' +
            '<div class="section-title">Guarda y recupera tu plan</div>' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="close-modal">Cerrar</button>' +
          '</div>' +
          '<div class="auth-tabs">' +
            '<button type="button" class="auth-tab ' + (isReg ? 'active' : '') + '" id="tabAuthRegister">Crear cuenta</button>' +
            '<button type="button" class="auth-tab ' + (!isReg ? 'active' : '') + '" id="tabAuthLogin">Ingresar</button>' +
          '</div>' +
          '<div style="display:grid;gap:10px;margin-bottom:10px;">' +
            '<label class="field">Correo electrónico' +
              '<input type="email" id="authEmailInput" placeholder="tu@correo.com" autocomplete="email" />' +
            '</label>' +
            '<label class="field">Contraseña ' + (isReg ? '(mínimo 8 caracteres)' : '') +
              '<input type="password" id="authPasswordInput" placeholder="••••••••" autocomplete="' + (isReg ? 'new-password' : 'current-password') + '" />' +
            '</label>' +
            (isReg
              ? '<label class="v3-consent-box">' +
                  '<input type="checkbox" id="authTermsCheckbox" />' +
                  '<span>Acepto los Términos y la Política de Privacidad (Ley N° 29733).</span>' +
                '</label>'
              : '') +
          '</div>' +
          (isReg
            ? '<div class="auth-note">Registro rápido sin correo de confirmación en esta vista previa local. Tu plan actual se guarda al instante en tu cuenta.</div>'
            : '<div class="auth-note">Ingresa con el correo y contraseña con los que guardaste tu plan.</div>') +
          '<div id="authErrorText" style="display:none;color:var(--danger);background:var(--danger-soft);padding:8px 10px;border-radius:10px;font-size:0.78rem;margin-bottom:10px;"></div>' +
          '<button type="button" class="btn btn-primary btn-block" id="btnSubmitAuth">' +
            (isReg ? 'Crear cuenta y guardar plan' : 'Ingresar y recuperar mi plan') +
          '</button>' +
          '<button type="button" class="btn btn-outline btn-block" id="btnGuestSeePlans" style="margin-top:8px;">Ver planes (incluye Coaches v1)</button>';

        document.getElementById('modalBackdrop').classList.add('open');
        document.getElementById('tabAuthRegister').addEventListener('click', () => { mode = 'register'; render(); });
        document.getElementById('tabAuthLogin').addEventListener('click', () => { mode = 'login'; render(); });
        document.getElementById('btnGuestSeePlans').addEventListener('click', openPlanModal);

        document.getElementById('btnSubmitAuth').addEventListener('click', async () => {
          const email = document.getElementById('authEmailInput').value.trim();
          const password = document.getElementById('authPasswordInput').value;
          const errBox = document.getElementById('authErrorText');
          const btn = document.getElementById('btnSubmitAuth');

          if (!email) {
            errBox.textContent = 'Ingresa tu correo electrónico.';
            errBox.style.display = 'block';
            return;
          }
          if (!password || (isReg && password.length < 8)) {
            errBox.textContent = isReg
              ? 'La contraseña debe tener al menos 8 caracteres.'
              : 'Ingresa tu contraseña.';
            errBox.style.display = 'block';
            return;
          }
          if (isReg && !Boolean(document.getElementById('authTermsCheckbox').checked)) {
            errBox.textContent = 'Debes aceptar los Términos y la Política de Privacidad.';
            errBox.style.display = 'block';
            return;
          }

          errBox.style.display = 'none';
          btn.disabled = true;
          try {
            const headers = { 'Content-Type': 'application/json' };
            if (previewSessionToken) {
              headers['Authorization'] = 'Bearer ' + previewSessionToken;
            }
            const endpoint = isReg ? '/api/account/register' : '/api/account/login';
            const payload = isReg
              ? { email, password, termsPrivacyAccepted: true }
              : { email, password };
            const res = await fetch(endpoint, {
              method: 'POST',
              credentials: 'same-origin',
              headers,
              body: JSON.stringify(payload),
            });
            const data = await readJsonSafe(res);
            if (!res.ok) {
              throw new Error(data.error || 'No se pudo completar la operación');
            }
            csrfToken = data.csrfToken || '';
            previewSessionToken = data.previewSessionToken || '';
            currentAccount = data.account || null;
            if (data.householdCode) {
              householdCode = data.householdCode;
              localStorage.setItem('neateat_pe_household', householdCode);
            }
            guestOnlyMode = false;
            syncAccountUI();

            if (!isReg) {
              clearGuestDraft();
            }
            const boot = await api('/api/bootstrap');
            appData = boot;
            closeModal();
            syncViewMode();
            showToast(isReg ? '¡Cuenta creada! Tu plan quedó vinculado.' : '¡Bienvenido! Tu plan fue recuperado.');
          } catch (err) {
            errBox.textContent = err.message || 'Ocurrió un error al autenticar.';
            errBox.style.display = 'block';
          } finally {
            btn.disabled = false;
          }
        });
      };
      render();
    }

    function switchTab(target) {
      document.querySelectorAll('[data-tab]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-tab') === target);
      });
      ['plan', 'groceries', 'pantry', 'recipes', 'diary'].forEach((t) => {
        document.getElementById('tab-' + t).classList.toggle('hidden', t !== target);
      });
    }

    /* ===== EVENT LISTENERS (DELEGATED, ZERO INLINE JS) ===== */
    document.addEventListener('click', async (ev) => {
      const t = ev.target;

      // Tabs (desktop & mobile bottom nav)
      const tabBtn = t.closest ? t.closest('[data-tab]') : null;
      if (tabBtn) {
        switchTab(tabBtn.getAttribute('data-tab'));
        return;
      }

      // Day strip
      const dayBtn = t.closest ? t.closest('[data-day-select]') : null;
      if (dayBtn) {
        selectedDayIndex = Number(dayBtn.getAttribute('data-day-select'));
        renderPlanTab();
        return;
      }

      // Recipe filter
      const rfBtn = t.closest ? t.closest('[data-recipe-filter]') : null;
      if (rfBtn) {
        recipeSlotFilter = rfBtn.getAttribute('data-recipe-filter');
        renderRecipesTab();
        return;
      }

      // Wizard cards & chips
      const goalCard = t.closest ? t.closest('[data-goal]') : null;
      if (goalCard) {
        wiz.goal = goalCard.getAttribute('data-goal');
        renderWizardInteractiveControls();
        updateLiveTdeePreview();
        return;
      }

      const slotCard = t.closest ? t.closest('[data-slot]') : null;
      if (slotCard && slotCard.closest('#wSlotsCards')) {
        const s = slotCard.getAttribute('data-slot');
        if (wiz.activeMealSlots.has(s)) wiz.activeMealSlots.delete(s); else wiz.activeMealSlots.add(s);
        renderWizardInteractiveControls();
        return;
      }

      if (t.closest && t.closest('#wMealPrepCard')) {
        wiz.mealPrepMode = !wiz.mealPrepMode;
        renderWizardInteractiveControls();
        return;
      }

      const chCard = t.closest ? t.closest('[data-channel]') : null;
      if (chCard) {
        wiz.channel = chCard.getAttribute('data-channel');
        renderWizardInteractiveControls();
        return;
      }

      const waBtn = t.closest ? t.closest('[data-wiz-allergy]') : null;
      if (waBtn) {
        const id = waBtn.getAttribute('data-wiz-allergy');
        if (wiz.allergies.has(id)) wiz.allergies.delete(id); else wiz.allergies.add(id);
        renderWizardInteractiveControls();
        return;
      }

      const rmForb = t.closest ? t.closest('[data-rm-forbidden]') : null;
      if (rmForb) {
        wiz.forbiddenCustom.delete(rmForb.getAttribute('data-rm-forbidden'));
        renderWizardInteractiveControls();
        return;
      }

      const wdBtn = t.closest ? t.closest('[data-wiz-disliked]') : null;
      if (wdBtn) {
        const item = wdBtn.getAttribute('data-wiz-disliked');
        if (wiz.disliked.has(item)) wiz.disliked.delete(item); else wiz.disliked.add(item);
        renderWizardInteractiveControls();
        return;
      }

      const wApp = t.closest ? t.closest('[data-wiz-app]') : null;
      if (wApp) {
        const id = wApp.getAttribute('data-wiz-app');
        if (wiz.appliances.has(id)) wiz.appliances.delete(id); else wiz.appliances.add(id);
        renderWizardInteractiveControls();
        return;
      }

      const wPan = t.closest ? t.closest('[data-wiz-pantry]') : null;
      if (wPan) {
        const id = wPan.getAttribute('data-wiz-pantry');
        if (wiz.pantryIds.has(id)) wiz.pantryIds.delete(id); else wiz.pantryIds.add(id);
        renderWizardInteractiveControls();
        return;
      }

      // App meal / grocery / pantry / diary actions
      const actBtn = t.closest ? t.closest('[data-action]') : null;
      if (!actBtn) return;
      const action = actBtn.getAttribute('data-action');

      if (action === 'detail') {
        openRecipeDetail(actBtn.getAttribute('data-recipe'), Number(actBtn.getAttribute('data-mult') || 1));
      } else if (action === 'swap') {
        openSwapModal(Number(actBtn.getAttribute('data-day')), actBtn.getAttribute('data-slot'));
      } else if (action === 'confirm-swap') {
        const res = await api('/api/plan/swap', 'POST', {
          dayIndex: Number(actBtn.getAttribute('data-day')),
          slotType: actBtn.getAttribute('data-slot'),
          recipeId: actBtn.getAttribute('data-recipe'),
        });
        appData.state = res.state;
        closeModal();
        renderAllApp();
        showToast('Plato actualizado y lista recalculada');
      } else if (action === 'toggle-eaten') {
        const res = await api('/api/plan/toggle-eaten', 'POST', {
          dayIndex: Number(actBtn.getAttribute('data-day')),
          slotType: actBtn.getAttribute('data-slot'),
        });
        appData.state = res.state;
        renderAllApp();
        showToast('Comida actualizada en tu diario');
      } else if (action === 'toggle-pantry') {
        const id = actBtn.getAttribute('data-id');
        const set = new Set(appData.state.pantryIds);
        if (set.has(id)) set.delete(id); else set.add(id);
        const res = await api('/api/pantry', 'POST', { pantryIds: [...set] });
        appData.state = res.state;
        appData.pantryMatches = res.pantryMatches;
        renderAllApp();
      } else if (action === 'delete-log') {
        const res = await api('/api/diary/delete', 'POST', { logId: actBtn.getAttribute('data-id') });
        appData.state = res.state;
        renderAllApp();
        showToast('Registro eliminado');
      } else if (action === 'close-modal') {
        closeModal();
      }
    });

    document.addEventListener('change', async (ev) => {
      const el = ev.target && ev.target.closest ? ev.target.closest('[data-action="toggle-grocery"]') : null;
      if (el) {
        const res = await api('/api/grocery/toggle', 'POST', { ingredientId: el.getAttribute('data-id') });
        appData.state = res.state;
        renderAllApp();
      }
    });

    // Wizard navigation & controls (persiste borrador efímero en sessionStorage)
    ['wName', 'wSex', 'wAge', 'wWeight', 'wHeight', 'wActivity', 'wDietStyle', 'wPantryTextInput', 'wAdults', 'wChildren'].forEach((id) => {
      document.getElementById(id).addEventListener('input', () => {
        if (['wSex', 'wAge', 'wWeight', 'wHeight', 'wActivity'].includes(id)) {
          updateLiveTdeePreview();
        }
        persistGuestDraft();
      });
    });

    document.getElementById('wBudgetRange').addEventListener('input', (ev) => {
      document.getElementById('wBudgetLabel').textContent = 'S/ ' + ev.target.value + ' / sem';
      persistGuestDraft();
    });

    document.getElementById('btnAddForbidden').addEventListener('click', () => {
      const inp = document.getElementById('wCustomForbiddenInput');
      const val = inp.value.trim();
      if (val) {
        wiz.forbiddenCustom.add(val);
        inp.value = '';
        renderWizardInteractiveControls();
        persistGuestDraft();
      }
    });

    document.getElementById('btnAddDisliked').addEventListener('click', () => {
      const inp = document.getElementById('wCustomDislikedInput');
      const val = inp.value.trim();
      if (val) {
        wiz.disliked.add(val);
        inp.value = '';
        renderWizardInteractiveControls();
        persistGuestDraft();
      }
    });

    document.getElementById('btnClearGuestDraft').addEventListener('click', () => {
      clearGuestDraft();
      initWizardFromConfig(appData.state.config, []);
      currentStep = 1;
      renderWizardStep();
      showToast('Borrador temporal descartado');
    });

    document.getElementById('btnOpenAccountModal').addEventListener('click', () => openAccountModal(currentAccount ? 'login' : 'register'));
    document.getElementById('btnBannerLogin').addEventListener('click', () => openAccountModal('login'));
    document.getElementById('btnOpenConsentModal').addEventListener('click', () => openAccountModal('register'));
    document.getElementById('btnOpenPlanModal').addEventListener('click', openPlanModal);

    document.getElementById('wizBack').addEventListener('click', () => {
      if (currentStep > 1) {
        currentStep -= 1;
        renderWizardStep();
      }
    });

    document.getElementById('wizNextBtn').addEventListener('click', async () => {
      if (currentStep < 5) {
        currentStep += 1;
        renderWizardStep();
      } else {
        try {
          await submitWizard();
        } catch (err) {
          showToast(err.message || 'No se pudo generar tu plan, intenta nuevamente');
        }
      }
    });

    // Main app header & action buttons
    document.getElementById('btnEditPreferences').addEventListener('click', () => {
      currentStep = 1;
      document.getElementById('appMain').classList.add('hidden');
      document.getElementById('desktopNav').classList.add('hidden');
      document.getElementById('bottomNav').classList.add('hidden');
      document.getElementById('btnOpenPlanModal').classList.add('hidden');
      document.getElementById('wizardShell').classList.remove('hidden');
      initWizardFromConfig(appData.state.config, appData.state.pantryIds);
      renderWizardStep();
    });

    document.getElementById('btnSwitchHousehold').addEventListener('click', async () => {
      const next = prompt('Código de perfil/hogar (cámbialo para compartir o crear uno nuevo):', householdCode);
      if (next && next.trim()) {
        householdCode = next.trim().toUpperCase();
        localStorage.setItem('neateat_pe_household', householdCode);
        currentStep = 1;
        await bootstrap();
      }
    });

    document.getElementById('btnRegeneratePlan').addEventListener('click', async () => {
      const res = await api('/api/plan/regenerate', 'POST', {});
      appData.state = res.state;
      renderAllApp();
      showToast('Plan semanal regenerado');
    });

    document.getElementById('btnToggleMatrix').addEventListener('click', () => {
      showMatrix = !showMatrix;
      document.getElementById('btnToggleMatrix').textContent = showMatrix ? 'Ocultar grilla' : 'Grilla 7 días';
      renderPlanTab();
    });

    document.getElementById('btnCopyWhatsapp').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(appData.state.grocery.whatsappText);
        showToast('Lista copiada para WhatsApp');
      } catch {
        showToast('Lista lista para copiar');
      }
    });

    document.getElementById('btnScanPantryText').addEventListener('click', async () => {
      const scanText = document.getElementById('pantryScanInput').value;
      const res = await api('/api/pantry', 'POST', { pantryIds: appData.state.pantryIds, scanText });
      appData.state = res.state;
      appData.pantryMatches = res.pantryMatches;
      document.getElementById('pantryScanInput').value = '';
      renderAllApp();
      showToast('Despensa actualizada');
    });

    document.getElementById('recipeSearchInput').addEventListener('input', renderRecipesTab);

    document.getElementById('btnImportRecipe').addEventListener('click', async () => {
      const title = document.getElementById('impTitle').value;
      const slotType = document.getElementById('impSlot').value;
      const sourceUrl = document.getElementById('impUrl').value;
      const videoUrl = document.getElementById('impVideoUrl').value;
      const rawIngredientsText = document.getElementById('impIngredients').value;
      const rawStepsText = document.getElementById('impSteps').value;
      if (!title.trim()) { showToast('Escribe el nombre del plato'); return; }
      const res = await api('/api/recipes/import', 'POST', { title, slotTypes: [slotType], sourceUrl, videoUrl, rawIngredientsText, rawStepsText });
      appData.state = res.state;
      appData.catalog.recipes.unshift(res.importedRecipe);
      document.getElementById('impTitle').value = '';
      document.getElementById('impUrl').value = '';
      document.getElementById('impVideoUrl').value = '';
      document.getElementById('impIngredients').value = '';
      document.getElementById('impSteps').value = '';
      renderAllApp();
      showToast('Receta agregada al catálogo');
    });

    document.getElementById('tpcaDishSelect').addEventListener('change', () => {
      const dish = appData.catalog.typicalDishesIns.find((d) => d.id === document.getElementById('tpcaDishSelect').value);
      if (dish) document.getElementById('tpcaGramsInput').value = dish.defaultPortionGrams;
      updateTpcaPreview();
    });
    document.getElementById('tpcaGramsInput').addEventListener('input', updateTpcaPreview);

    document.getElementById('btnLogTpcaDish').addEventListener('click', async () => {
      const id = document.getElementById('tpcaDishSelect').value;
      const slotType = document.getElementById('tpcaSlotSelect').value;
      const grams = Number(document.getElementById('tpcaGramsInput').value) || 350;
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
        source: 'tpca_plato',
      });
      appData.state = res.state;
      renderAllApp();
      showToast('Plato TPCA registrado');
    });

    document.getElementById('modalBackdrop').addEventListener('click', (ev) => {
      if (ev.target.id === 'modalBackdrop') closeModal();
    });

    bootstrap().catch((err) => showToast('Error: ' + err.message));
  </script>
</body>
</html>`;
}
