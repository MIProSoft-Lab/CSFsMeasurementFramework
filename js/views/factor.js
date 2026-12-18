import { factorDisplayName } from '../../data/i18n.js';
import { escapeHtml, renderDetailedMeasure, renderMethodBadges } from '../components/measureTable.js';

export function renderFactorView(container, ctx, factorId, activeInId = null) {
  const { data, state, t, navigate, copyText, togglePlanId } = ctx;
  const lang = state.lang;

  const idx = data.factors.findIndex((f) => f.id.toLowerCase() === factorId.toLowerCase());
  const factor = data.factors[idx >= 0 ? idx : 0];
  const prevFactor = idx > 0 ? data.factors[idx - 1] : null;
  const nextFactor = idx >= 0 && idx < data.factors.length - 1 ? data.factors[idx + 1] : null;

  // Keep per-factor expanded set in state
  if (!state.expandedByFactor[factor.id]) {
    state.expandedByFactor[factor.id] = new Set();
  }
  const expandedSet = state.expandedByFactor[factor.id];
  if (activeInId) {
    const matched = factor.informationNeeds.find((i) => i.id === activeInId);
    if (matched) expandedSet.add(matched.id);
  }

  const displayTitle = factorDisplayName(factor, lang);
  const sheetNum = String(factor.number).padStart(2, '0');
  const objCount = factor.informationNeeds.filter((i) => i.methodCategory === 'objective').length;
  const subjCount = factor.informationNeeds.length - objCount;

  container.innerHTML = `
    <div class="eyebrow">
      <a href="#/factors">CSFsMeasuringFramework</a>
      <span>/</span>
      <a href="#/factors">v2</a>
      <span>/</span>
      <span>${escapeHtml(factor.code)}</span>
    </div>

    <div class="page-header">
      <div>
        <h1>${escapeHtml(displayTitle)}</h1>
        ${
          lang !== 'en' && displayTitle !== factor.name
            ? `<p class="page-subtitle" style="font-size:0.9rem;">${escapeHtml(t.factor.originalName)}: <strong>${escapeHtml(factor.name)}</strong></p>`
            : ''
        }
      </div>
      <div class="header-actions">
        <button type="button" class="btn" id="btn-print-factor">⎙ ${escapeHtml(t.common.printPdf)}</button>
      </div>
    </div>

    <section class="datasheet-meta" aria-label="Factor metadata">
      <div class="datasheet-meta-row">
        <div class="datasheet-meta-cell">
          <div class="meta-label">${escapeHtml(t.factor.metaFactor)}</div>
          <div class="meta-value mono">${escapeHtml(factor.code)}</div>
        </div>
        <div class="datasheet-meta-cell">
          <div class="meta-label">${escapeHtml(t.factor.metaVersion)}</div>
          <div class="meta-value">${escapeHtml(t.factor.metaVersionVal)}</div>
        </div>
        <div class="datasheet-meta-cell">
          <div class="meta-label">${escapeHtml(t.factor.metaCategory)}</div>
          <div class="meta-value">
            <span class="cat-pill cat-${factor.category}">${escapeHtml(t.categories[factor.category].label)}</span>
          </div>
        </div>
        <div class="datasheet-meta-cell">
          <div class="meta-label">${escapeHtml(t.factor.metaSheet)}</div>
          <div class="meta-value mono">${sheetNum} / ${String(data.factors.length).padStart(2, '0')}</div>
        </div>
      </div>

      <div class="datasheet-nav-row">
        ${
          prevFactor
            ? `<a class="datasheet-nav-link prev" href="#/factors/${escapeHtml(prevFactor.id)}">
                <span class="datasheet-nav-label">${escapeHtml(t.factor.prevFactor)}</span>
                <span class="datasheet-nav-name"><span class="mono">${escapeHtml(prevFactor.code)}</span> ${escapeHtml(factorDisplayName(prevFactor, lang))}</span>
              </a>`
            : `<div class="datasheet-nav-link prev"></div>`
        }
        ${
          nextFactor
            ? `<a class="datasheet-nav-link next" href="#/factors/${escapeHtml(nextFactor.id)}">
                <span class="datasheet-nav-label">${escapeHtml(t.factor.nextFactor)}</span>
                <span class="datasheet-nav-name"><span class="mono">${escapeHtml(nextFactor.code)}</span> ${escapeHtml(factorDisplayName(nextFactor, lang))}</span>
              </a>`
            : `<div class="datasheet-nav-link next"></div>`
        }
      </div>
    </section>

    <div class="datasheet-layout">
      <aside class="datasheet-toc" aria-label="Factor contents">
        <div class="toc-heading">${escapeHtml(t.factor.tocOverview)}</div>
        <ul class="toc-list">
          <li>
            <button type="button" class="toc-item-btn" data-scroll-target="sec-overview">
              <span>${escapeHtml(t.factor.sectionOverview)}</span>
            </button>
          </li>
        </ul>
        <div class="toc-heading">${escapeHtml(t.factor.tocNeeds)} (${factor.informationNeeds.length})</div>
        <ul class="toc-list">
          ${factor.informationNeeds
            .map(
              (item) => `
            <li>
              <button
                type="button"
                class="toc-item-btn ${expandedSet.has(item.id) ? 'active' : ''}"
                data-toc-in="${escapeHtml(item.id)}"
              >
                <span class="toc-code">${escapeHtml(item.id)}</span>
                <span>${escapeHtml(item.title)}</span>
              </button>
            </li>`
            )
            .join('')}
        </ul>
      </aside>

      <div>
        <section id="sec-overview">
          <div class="section-heading-row">
            <h2 class="section-heading">
              <span class="section-num">01</span>
              <span>${escapeHtml(t.factor.sectionOverview)}</span>
            </h2>
          </div>
          <div class="overview-box">
            <p>${escapeHtml(factor.description)}</p>
            <div class="in-badges">
              <span class="pill">${escapeHtml(t.common.inCount(factor.informationNeeds.length))}</span>
              ${objCount > 0 ? `<span class="pill pill-obj">${objCount} ${escapeHtml(t.common.objective)}</span>` : ''}
              ${subjCount > 0 ? `<span class="pill pill-subj">${subjCount} ${escapeHtml(t.common.subjective)}</span>` : ''}
            </div>
          </div>
        </section>

        <section id="sec-needs">
          <div class="section-heading-row">
            <h2 class="section-heading">
              <span class="section-num">02</span>
              <span>${escapeHtml(t.factor.sectionNeeds)}</span>
            </h2>
            <div class="detail-actions">
              <button type="button" class="btn btn-sm" id="btn-expand-all">${escapeHtml(t.common.expandAll)}</button>
              <button type="button" class="btn btn-sm" id="btn-collapse-all">${escapeHtml(t.common.collapseAll)}</button>
            </div>
          </div>

          <p style="margin:0 0 14px;color:var(--ink-secondary);font-size:0.9rem;">
            ${escapeHtml(t.factor.clickHint)}
          </p>

          <div class="in-list">
            ${factor.informationNeeds
              .map((item) => {
                const isOpen = expandedSet.has(item.id);
                return `
                  <article class="in-card ${isOpen ? 'expanded' : ''}" id="in-${escapeHtml(item.id.replace('.', '-'))}">
                    <button
                      type="button"
                      class="in-summary-btn"
                      data-toggle-in="${escapeHtml(item.id)}"
                      aria-expanded="${isOpen ? 'true' : 'false'}"
                    >
                      <span class="in-code-box">${escapeHtml(item.id)}</span>
                      <div>
                        <div class="in-title">${escapeHtml(item.title)}</div>
                        <div class="in-indicator-preview">
                          <strong>${escapeHtml(t.factor.summaryIndicatorLabel)}:</strong> ${escapeHtml(item.summaryIndicator)}
                        </div>
                        <div class="in-badges">${renderMethodBadges(item, t)}</div>
                      </div>
                      <span class="in-chevron" aria-hidden="true">⌄</span>
                    </button>

                    <div class="in-detail-panel" ${isOpen ? '' : 'hidden'}>
                      ${isOpen ? renderDetailedMeasure(factor, item, state, t) : ''}
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        </section>
      </div>
    </div>
  `;

  // Bindings
  container.querySelector('#btn-print-factor')?.addEventListener('click', () => {
    // Expand all temporarily before printing so every detail table renders
    factor.informationNeeds.forEach((i) => expandedSet.add(i.id));
    renderFactorView(container, ctx, factor.id);
    setTimeout(() => window.print(), 60);
  });

  container.querySelector('#btn-expand-all')?.addEventListener('click', () => {
    factor.informationNeeds.forEach((i) => expandedSet.add(i.id));
    renderFactorView(container, ctx, factor.id);
  });

  container.querySelector('#btn-collapse-all')?.addEventListener('click', () => {
    expandedSet.clear();
    renderFactorView(container, ctx, factor.id);
  });

  container.querySelector('[data-scroll-target="sec-overview"]')?.addEventListener('click', () => {
    container.querySelector('#sec-overview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  container.querySelectorAll('[data-toc-in]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toc-in');
      expandedSet.add(id);
      renderFactorView(container, ctx, factor.id);
      const target = container.querySelector(`#in-${id.replace('.', '-')}`);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  container.querySelectorAll('[data-toggle-in]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-in');
      if (expandedSet.has(id)) {
        expandedSet.delete(id);
      } else {
        expandedSet.add(id);
      }
      renderFactorView(container, ctx, factor.id);
    });
  });

  container.querySelectorAll('[data-copy-link]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.getAttribute('data-copy-link')));
  });

  container.querySelectorAll('[data-toggle-plan]').forEach((btn) => {
    btn.addEventListener('click', () => {
      togglePlanId(btn.getAttribute('data-toggle-plan'));
      renderFactorView(container, ctx, factor.id);
    });
  });

  if (activeInId) {
    const target = container.querySelector(`#in-${activeInId.replace('.', '-')}`);
    if (target) {
      setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
    }
  }
}
