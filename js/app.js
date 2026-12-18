import { I18N } from '../data/i18n.js';
import { escapeHtml } from './components/measureTable.js';
import { renderMapView } from './views/map.js';
import { renderFactorView } from './views/factor.js';
import { renderIndicatorsView } from './views/indicators.js';
import { renderPlanView } from './views/plan.js';
import { renderAboutView } from './views/about.js';

const STORAGE_LANG = 'csf-lang';
const STORAGE_THEME = 'csf-theme';
const STORAGE_PLAN = 'csf-plan-v2';

const state = {
  lang: localStorage.getItem(STORAGE_LANG) || 'ca',
  mapQuery: '',
  mapCategory: 'all',
  indQuery: '',
  indMethod: 'all',
  indFactor: 'all',
  indSource: 'all',
  expandedByFactor: {},
  planName: '',
  planPreset: '',
  planIds: new Set(),
  planExpandedFactors: new Set(),
  mobileNavOpen: false,
};

let FRAMEWORK = null;
let toastTimer = null;

function getT() {
  return I18N[state.lang] || I18N.en;
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), 2000);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(getT().common.copied);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(getT().common.copied);
  }
}

function savePlanToStorage() {
  try {
    localStorage.setItem(
      STORAGE_PLAN,
      JSON.stringify({
        name: state.planName,
        ids: Array.from(state.planIds),
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

function initPlanState(data) {
  try {
    const raw = localStorage.getItem(STORAGE_PLAN);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.name === 'string') state.planName = parsed.name;
      if (Array.isArray(parsed.ids)) {
        state.planIds = new Set(parsed.ids);
        return;
      }
    }
  } catch {
    // fall through
  }
  // Default: all 63 selected
  data.factors.forEach((f) => f.informationNeeds.forEach((i) => state.planIds.add(i.id)));
}

function togglePlanId(id) {
  if (state.planIds.has(id)) state.planIds.delete(id);
  else state.planIds.add(id);
  savePlanToStorage();
}

function parseHash() {
  const raw = window.location.hash || '#/factors';
  const cleaned = raw.startsWith('#') ? raw.slice(1) : raw;
  const [pathPart, queryPart] = cleaned.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const query = new URLSearchParams(queryPart || '');
  return { segments, query };
}

function navigate(hash) {
  if (window.location.hash === hash) {
    renderRoute();
  } else {
    window.location.hash = hash;
  }
}

function openModal({ eyebrow, title, bodyHtml, footerHtml = '', onMount }) {
  const backdrop = document.getElementById('modal-backdrop');
  const panel = document.getElementById('modal-panel');
  const t = getT();

  panel.innerHTML = `
    <div class="modal-head">
      <div>
        ${eyebrow ? `<div class="mono" style="font-size:0.74rem;color:var(--ink-muted);">${escapeHtml(eyebrow)}</div>` : ''}
        <h2 id="modal-title">${escapeHtml(title)}</h2>
      </div>
      <button type="button" class="modal-close" id="modal-close-btn" aria-label="${escapeHtml(t.common.close)}">×</button>
    </div>
    <div class="modal-body">${bodyHtml}</div>
    ${footerHtml ? `<div class="modal-foot">${footerHtml}</div>` : ''}
  `;

  backdrop.hidden = false;
  document.body.style.overflow = 'hidden';

  panel.querySelector('#modal-close-btn')?.addEventListener('click', closeModal);
  panel.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', () => closeModal());
  });

  if (onMount) onMount(panel);
  panel.querySelector('#modal-close-btn')?.focus();
}

function closeModal() {
  const backdrop = document.getElementById('modal-backdrop');
  if (backdrop.hidden) return;
  backdrop.hidden = true;
  document.body.style.overflow = '';
}

function renderHeader(activeTab) {
  const header = document.getElementById('site-header');
  const t = getT();
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

  const navItems = [
    { key: 'factors', href: '#/factors', label: t.nav.map },
    { key: 'indicators', href: '#/indicators', label: t.nav.indicators },
    { key: 'plan', href: '#/plan', label: t.nav.plan },
    { key: 'about', href: '#/about', label: t.nav.about },
  ];

  const activeItem = navItems.find((n) => n.key === activeTab) || navItems[0];

  header.innerHTML = `
    <div class="header-inner">
      <div class="header-top">
        <a class="brand" href="#/factors">
          <span class="brand-pill">${escapeHtml(FRAMEWORK.meta.shortName)}</span>
          <span class="brand-title">${escapeHtml(t.brandFullTitle)}</span>
        </a>

        <div class="header-controls">
          <span class="control-badge">${escapeHtml(t.common.versionBadge)}</span>
          <button type="button" class="icon-btn" id="btn-theme-toggle" title="${escapeHtml(t.common.themeToggle)}" aria-label="${escapeHtml(t.common.themeToggle)}">
            ${isDark ? '☀' : '☾'}
          </button>
          <details class="lang-menu" id="lang-menu">
            <summary class="icon-btn">${state.lang.toUpperCase()} ▾</summary>
            <div class="lang-dropdown">
              ${[
                ['ca', 'Català'],
                ['es', 'Español'],
                ['en', 'English'],
              ]
                .map(
                  ([code, label]) => `
                <button type="button" class="lang-option ${state.lang === code ? 'active' : ''}" data-set-lang="${code}">
                  <span>${label}</span>
                  <span class="mono" style="font-size:0.74rem;">${code.toUpperCase()}</span>
                </button>`
                )
                .join('')}
            </div>
          </details>
        </div>
      </div>

      <button type="button" class="mobile-nav-trigger" id="mobile-nav-trigger" aria-expanded="${state.mobileNavOpen ? 'true' : 'false'}">
        <span>≡ ${escapeHtml(activeItem.label)}</span>
        <span>${state.mobileNavOpen ? '▴' : '▾'}</span>
      </button>

      <nav class="main-nav ${state.mobileNavOpen ? 'open' : ''}" aria-label="Main navigation">
        ${navItems
          .map(
            (item) => `
          <a class="nav-link ${activeTab === item.key ? 'active' : ''}" href="${item.href}">
            ${escapeHtml(item.label)}
          </a>`
          )
          .join('')}
      </nav>
    </div>
  `;

  header.querySelector('#btn-theme-toggle')?.addEventListener('click', () => {
    const darkNow = document.documentElement.getAttribute('data-theme') === 'dark';
    if (darkNow) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem(STORAGE_THEME, 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem(STORAGE_THEME, 'dark');
    }
    renderHeader(activeTab);
  });

  header.querySelectorAll('[data-set-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lang = btn.getAttribute('data-set-lang');
      localStorage.setItem(STORAGE_LANG, state.lang);
      document.documentElement.lang = state.lang;
      renderRoute();
    });
  });

  header.querySelector('#mobile-nav-trigger')?.addEventListener('click', () => {
    state.mobileNavOpen = !state.mobileNavOpen;
    renderHeader(activeTab);
  });
}

function renderFooter() {
  const footer = document.getElementById('site-footer');
  const t = getT();
  footer.innerHTML = `
    <div class="footer-inner">
      <div class="footer-col">
        <strong>${escapeHtml(t.footer.framework)}</strong>
        <span>${escapeHtml(t.footer.basedOn)}</span>
      </div>
      <div class="footer-col">
        <strong>ISO/IEC/IEEE 15939</strong>
        <span>${escapeHtml(t.footer.standard)}</span>
      </div>
      <div class="footer-col">
        <strong>GitHub Pages</strong>
        <span>${escapeHtml(t.footer.hosting)}</span>
      </div>
    </div>
  `;
}

function renderRoute() {
  if (!FRAMEWORK) return;
  closeModal();

  const { segments, query } = parseHash();
  const root = segments[0] || 'factors';
  const app = document.getElementById('app');
  const t = getT();
  document.title = `${FRAMEWORK.meta.shortName} — ${t.brandFullTitle}`;

  const ctx = {
    data: FRAMEWORK,
    state,
    t,
    navigate,
    openModal,
    closeModal,
    copyText,
    togglePlanId,
    savePlanToStorage,
  };

  let activeTab = 'factors';

  if (root === 'factors' && segments[1]) {
    activeTab = 'factors';
    renderHeader(activeTab);
    renderFooter();
    renderFactorView(app, ctx, segments[1], segments[2] ? decodeURIComponent(segments[2]) : null);
    if (!segments[2]) window.scrollTo(0, 0);
    return;
  }

  if (root === 'indicators') {
    activeTab = 'indicators';
    renderHeader(activeTab);
    renderFooter();
    renderIndicatorsView(app, ctx);
    window.scrollTo(0, 0);
    return;
  }

  if (root === 'plan') {
    activeTab = 'plan';
    // Apply shared URL params if present
    if (query.has('ids')) {
      const ids = query
        .get('ids')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      state.planIds = new Set(ids);
      if (query.has('name')) state.planName = query.get('name');
      savePlanToStorage();
    }
    renderHeader(activeTab);
    renderFooter();
    renderPlanView(app, ctx);
    window.scrollTo(0, 0);
    return;
  }

  if (root === 'about') {
    activeTab = 'about';
    renderHeader(activeTab);
    renderFooter();
    renderAboutView(app, ctx);
    window.scrollTo(0, 0);
    return;
  }

  // Default: Factor Map
  activeTab = 'factors';
  renderHeader(activeTab);
  renderFooter();
  renderMapView(app, ctx);
  window.scrollTo(0, 0);
}

async function bootstrap() {
  document.documentElement.lang = state.lang;

  // Global modal close handlers
  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  // Close language dropdown when clicking outside
  document.addEventListener('click', (e) => {
    const langMenu = document.getElementById('lang-menu');
    if (langMenu && langMenu.open && !langMenu.contains(e.target)) {
      langMenu.open = false;
    }
  });

  try {
    const resp = await fetch('./data/framework-v2.json');
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    FRAMEWORK = await resp.json();
    initPlanState(FRAMEWORK);

    window.addEventListener('hashchange', () => {
      state.mobileNavOpen = false;
      renderRoute();
    });

    renderRoute();
  } catch (err) {
    document.getElementById('app').innerHTML = `
      <div class="empty-state">
        <p><strong>Error loading framework-v2.json</strong></p>
        <p class="mono" style="font-size:0.82rem;">${escapeHtml(err.message)}</p>
        <p style="font-size:0.85rem;">Serve this folder over HTTP (e.g. <code>python3 -m http.server</code>) or publish to GitHub Pages.</p>
      </div>
    `;
  }
}

bootstrap();
