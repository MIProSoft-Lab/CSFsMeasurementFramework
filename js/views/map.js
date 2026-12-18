import { factorDisplayName } from '../../data/i18n.js';
import { escapeHtml, renderMethodBadges } from '../components/measureTable.js';

function highlightText(text, query) {
  const safe = escapeHtml(text);
  if (!query) return safe;
  const escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(${escapedQ})`, 'gi');
  return safe.replace(re, '<mark>$1</mark>');
}

function searchFactor(factor, query, lang) {
  const q = query.trim().toLowerCase();
  if (!q) return { matches: true, snippets: [] };

  const factorText = [
    factor.code,
    factor.id,
    factor.name,
    factor.name_ca || '',
    factor.name_es || '',
    factor.description || '',
  ]
    .join(' ')
    .toLowerCase();

  const factorSelfMatch = factorText.includes(q);
  const snippets = [];

  for (const item of factor.informationNeeds) {
    const tbl = item.table;
    const haystack = [
      item.id,
      item.title,
      item.summaryIndicator,
      item.methodCategory === 'subjective' ? 'likert subjective survey' : 'objective',
      tbl.informationNeed,
      tbl.measurableConcept,
      ...(tbl.relevantEntities || []),
      ...(tbl.baseMeasures || []),
      ...(tbl.measurementMethod || []),
      ...(tbl.indicator || []),
      ...(tbl.derivedMeasure || []),
    ]
      .join(' ')
      .toLowerCase();

    if (haystack.includes(q)) {
      let snippetText = item.summaryIndicator;
      if (item.title.toLowerCase().includes(q)) {
        snippetText = item.title;
      } else if ((tbl.measurementMethod || []).join(' ').toLowerCase().includes(q)) {
        snippetText = tbl.measurementMethod[0];
      }
      snippets.push({
        id: item.id,
        text: snippetText,
      });
    }
  }

  return {
    matches: factorSelfMatch || snippets.length > 0,
    snippets: snippets.slice(0, 3),
    totalSnippets: snippets.length,
  };
}

export function renderMapView(container, ctx) {
  const { data, state, t, navigate, openModal, closeModal } = ctx;
  const lang = state.lang;
  const query = state.mapQuery || '';
  const activeCat = state.mapCategory || 'all';

  const catKeys = ['people', 'management', 'technical', 'organization'];

  const filtered = data.factors
    .map((factor) => {
      const catOk = activeCat === 'all' || factor.category === activeCat;
      const res = searchFactor(factor, query, lang);
      return { factor, visible: catOk && res.matches, ...res };
    });

  const visibleCount = filtered.filter((x) => x.visible).length;

  container.innerHTML = `
    <div class="eyebrow">
      <span>${escapeHtml(t.map.eyebrow)}</span>
    </div>

    <div class="page-header">
      <div>
        <h1>${escapeHtml(t.map.title)}</h1>
        <p class="page-subtitle">${escapeHtml(t.map.subtitle)}</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn" id="btn-print-map">⎙ ${escapeHtml(t.common.printPdf)}</button>
      </div>
    </div>

    <div class="map-controls">
      <div class="search-wrap">
        <input
          type="search"
          class="search-input"
          id="map-search-input"
          value="${escapeHtml(query)}"
          placeholder="${escapeHtml(t.common.searchPlaceholder)}"
          aria-label="${escapeHtml(t.common.searchPlaceholder)}"
        />
        ${query ? `<button type="button" class="search-clear" id="map-search-clear" title="${escapeHtml(t.common.clearSearch)}">×</button>` : ''}
      </div>

      <div class="legend-bar" role="group" aria-label="Dimension filter">
        <button type="button" class="legend-chip ${activeCat === 'all' ? 'active' : ''}" data-cat="all">
          ${escapeHtml(t.common.all)} <span class="mono">(${data.factors.length})</span>
        </button>
        ${catKeys
          .map((cat) => {
            const count = data.factors.filter((f) => f.category === cat).length;
            return `
              <button type="button" class="legend-chip ${activeCat === cat ? 'active' : ''}" data-cat="${cat}">
                <span class="swatch swatch-${cat}"></span>
                ${escapeHtml(t.categories[cat].label)}
                <span class="mono">(${count})</span>
              </button>`;
          })
          .join('')}
      </div>
    </div>

    <details class="legend-details">
      <summary>${escapeHtml(t.map.legendToggle)}</summary>
      <div class="legend-grid">
        ${catKeys
          .map(
            (cat) => `
          <div class="legend-grid-item">
            <span class="swatch swatch-${cat}" style="margin-top:3px;"></span>
            <div>
              <strong>${escapeHtml(t.categories[cat].label)}</strong><br />
              <span>${escapeHtml(t.categories[cat].desc)}</span>
            </div>
          </div>`
          )
          .join('')}
      </div>
    </details>

    ${
      query || activeCat !== 'all'
        ? `<div class="search-status">${escapeHtml(t.map.matchesCount(visibleCount, data.factors.length))}</div>`
        : ''
    }

    <div class="blueprint-frame">
      <div class="blueprint-tab">${escapeHtml(t.map.frameTab)}</div>

      ${
        visibleCount === 0
          ? `<div class="empty-state" style="margin-top:12px;">
              <p>${escapeHtml(t.common.noResults)}</p>
              <button type="button" class="btn btn-sm" id="map-reset-filters">${escapeHtml(t.common.resetFilters)}</button>
            </div>`
          : `<div class="factor-grid">
              ${filtered
                .filter((x) => x.visible)
                .map(({ factor, snippets, totalSnippets }) => {
                  const objCount = factor.informationNeeds.filter((i) => i.methodCategory === 'objective').length;
                  const subjCount = factor.informationNeeds.length - objCount;
                  const displayTitle = factorDisplayName(factor, lang);
                  const showSubEn = lang !== 'en' && displayTitle !== factor.name;

                  return `
                    <article class="factor-card" data-factor-id="${escapeHtml(factor.id)}" tabindex="0" role="link" aria-label="${escapeHtml(factor.code)} ${escapeHtml(displayTitle)}">
                      <div class="factor-card-head cat-${factor.category}">
                        <span>${escapeHtml(factor.code)}</span>
                        <span>${escapeHtml(t.common.inCount(factor.informationNeeds.length))}</span>
                      </div>
                      <div class="factor-card-body">
                        <h2 class="factor-card-title">${highlightText(displayTitle, query)}</h2>
                        ${showSubEn ? `<p class="factor-card-sub">${highlightText(factor.name, query)}</p>` : ''}
                        ${
                          snippets.length > 0
                            ? `<div class="match-snippets">
                                ${snippets
                                  .map(
                                    (sn) => `
                                  <div class="match-snippet">
                                    <code>${escapeHtml(sn.id)}</code>${highlightText(sn.text, query)}
                                  </div>`
                                  )
                                  .join('')}
                                ${
                                  totalSnippets > snippets.length
                                    ? `<div class="match-snippet mono">+${totalSnippets - snippets.length} …</div>`
                                    : ''
                                }
                              </div>`
                            : ''
                        }
                      </div>
                      <div class="factor-card-foot">
                        <span>
                          ${objCount > 0 ? `${objCount} ${escapeHtml(t.common.objShort)}` : ''}${objCount > 0 && subjCount > 0 ? ' · ' : ''}${subjCount > 0 ? `${subjCount} ${escapeHtml(t.common.subjShort)}` : ''}
                        </span>
                        <button
                          type="button"
                          class="card-preview-btn"
                          data-preview-factor="${escapeHtml(factor.id)}"
                          title="${escapeHtml(t.map.quickPreview)}"
                          aria-label="${escapeHtml(t.map.quickPreview)} ${escapeHtml(factor.code)}"
                        >i</button>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>`
      }
    </div>
  `;

  // Event bindings
  const searchInput = container.querySelector('#map-search-input');
  searchInput?.addEventListener('input', (e) => {
    state.mapQuery = e.target.value;
    renderMapView(container, ctx);
    const nextInput = container.querySelector('#map-search-input');
    if (nextInput) {
      nextInput.focus();
      const len = nextInput.value.length;
      nextInput.setSelectionRange(len, len);
    }
  });

  container.querySelector('#map-search-clear')?.addEventListener('click', () => {
    state.mapQuery = '';
    renderMapView(container, ctx);
  });

  container.querySelector('#map-reset-filters')?.addEventListener('click', () => {
    state.mapQuery = '';
    state.mapCategory = 'all';
    renderMapView(container, ctx);
  });

  container.querySelector('#btn-print-map')?.addEventListener('click', () => window.print());

  container.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mapCategory = btn.getAttribute('data-cat');
      renderMapView(container, ctx);
    });
  });

  container.querySelectorAll('.factor-card').forEach((card) => {
    const fid = card.getAttribute('data-factor-id');
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-preview-factor]')) return;
      navigate(`#/factors/${fid}`);
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        navigate(`#/factors/${fid}`);
      }
    });
  });

  container.querySelectorAll('[data-preview-factor]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const fid = btn.getAttribute('data-preview-factor');
      const factor = data.factors.find((f) => f.id === fid);
      if (!factor) return;
      const displayTitle = factorDisplayName(factor, lang);

      openModal({
        eyebrow: `${factor.code} · ${t.categories[factor.category].label}`,
        title: displayTitle,
        bodyHtml: `
          ${lang !== 'en' && displayTitle !== factor.name ? `<p style="margin:0 0 10px;color:var(--ink-muted);font-size:0.86rem;">${escapeHtml(factor.name)}</p>` : ''}
          <p style="margin:0 0 14px;color:var(--ink-secondary);font-size:0.9rem;">${escapeHtml(t.map.previewHint)}</p>
          <div class="modal-in-list">
            ${factor.informationNeeds
              .map(
                (item) => `
              <button type="button" class="modal-in-item" data-jump-in="${escapeHtml(factor.id)}/${encodeURIComponent(item.id)}">
                <span class="in-code-box">${escapeHtml(item.id)}</span>
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:600;font-size:0.92rem;margin-bottom:3px;">${escapeHtml(item.title)}</div>
                  <div style="font-size:0.82rem;color:var(--ink-secondary);margin-bottom:6px;">${escapeHtml(item.summaryIndicator)}</div>
                  <div class="in-badges">${renderMethodBadges(item, t)}</div>
                </div>
              </button>
            `
              )
              .join('')}
          </div>
        `,
        footerHtml: `
          <span class="mono" style="font-size:0.78rem;color:var(--ink-muted);">${escapeHtml(t.common.inCount(factor.informationNeeds.length))}</span>
          <a class="btn btn-primary btn-sm" href="#/factors/${escapeHtml(factor.id)}" data-close-modal="1">${escapeHtml(t.common.openFactor)}</a>
        `,
        onMount: (panel) => {
          panel.querySelectorAll('[data-jump-in]').forEach((jumpBtn) => {
            jumpBtn.addEventListener('click', () => {
              closeModal();
              navigate(`#/factors/${jumpBtn.getAttribute('data-jump-in')}`);
            });
          });
        },
      });
    });
  });
}
