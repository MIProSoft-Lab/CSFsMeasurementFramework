import { factorDisplayName } from '../../data/i18n.js';
import { escapeHtml, renderDetailedMeasure, renderMethodBadges } from '../components/measureTable.js';

export function renderIndicatorsView(container, ctx) {
  const { data, state, t, openModal, copyText, togglePlanId } = ctx;
  const lang = state.lang;

  const allRows = [];
  const sourceSet = new Set();
  for (const factor of data.factors) {
    for (const item of factor.informationNeeds) {
      (item.sourceGroups || []).forEach((s) => sourceSet.add(s));
      allRows.push({ factor, item });
    }
  }
  const allSources = Array.from(sourceSet).sort();

  const q = (state.indQuery || '').trim().toLowerCase();
  const methodFilter = state.indMethod || 'all';
  const factorFilter = state.indFactor || 'all';
  const sourceFilter = state.indSource || 'all';

  const filtered = allRows.filter(({ factor, item }) => {
    if (methodFilter !== 'all' && item.methodCategory !== methodFilter) return false;
    if (factorFilter !== 'all' && factor.id !== factorFilter) return false;
    if (sourceFilter !== 'all' && !(item.sourceGroups || []).includes(sourceFilter)) return false;
    if (!q) return true;
    const hay = [
      factor.code,
      factor.name,
      factor.name_ca || '',
      factor.name_es || '',
      item.id,
      item.title,
      item.summaryIndicator,
      item.table.measurableConcept,
      ...(item.table.relevantEntities || []),
      ...(item.table.baseMeasures || []),
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  const objTotal = allRows.filter((r) => r.item.methodCategory === 'objective').length;
  const subjTotal = allRows.length - objTotal;

  container.innerHTML = `
    <div class="eyebrow"><span>${escapeHtml(t.indicators.eyebrow)}</span></div>

    <div class="page-header">
      <div>
        <h1>${escapeHtml(t.indicators.title)}</h1>
        <p class="page-subtitle">${escapeHtml(t.indicators.subtitle)}</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn" id="btn-print-ind">⎙ ${escapeHtml(t.common.printPdf)}</button>
      </div>
    </div>

    <div class="filter-panel">
      <div class="search-wrap">
        <input
          type="search"
          class="search-input"
          id="ind-search-input"
          value="${escapeHtml(state.indQuery || '')}"
          placeholder="${escapeHtml(t.indicators.searchPlaceholder)}"
        />
      </div>

      <div class="segmented" role="group" aria-label="${escapeHtml(t.indicators.filterMethod)}">
        <button type="button" class="${methodFilter === 'all' ? 'active' : ''}" data-ind-method="all">
          ${escapeHtml(t.common.all)} (${allRows.length})
        </button>
        <button type="button" class="${methodFilter === 'objective' ? 'active' : ''}" data-ind-method="objective">
          ${escapeHtml(t.common.objective)} (${objTotal})
        </button>
        <button type="button" class="${methodFilter === 'subjective' ? 'active' : ''}" data-ind-method="subjective">
          ${escapeHtml(t.common.subjShort)} (${subjTotal})
        </button>
      </div>

      <select class="filter-select" id="ind-factor-select" aria-label="${escapeHtml(t.indicators.filterFactor)}">
        <option value="all">${escapeHtml(t.indicators.allFactors)}</option>
        ${data.factors
          .map(
            (f) =>
              `<option value="${escapeHtml(f.id)}" ${factorFilter === f.id ? 'selected' : ''}>${escapeHtml(f.code)} · ${escapeHtml(factorDisplayName(f, lang))}</option>`
          )
          .join('')}
      </select>

      <select class="filter-select" id="ind-source-select" aria-label="${escapeHtml(t.indicators.filterSource)}">
        <option value="all">${escapeHtml(t.indicators.allSources)}</option>
        ${allSources
          .map((src) => `<option value="${escapeHtml(src)}" ${sourceFilter === src ? 'selected' : ''}>${escapeHtml(src)}</option>`)
          .join('')}
      </select>
    </div>

    <div class="search-status" style="margin-bottom:10px;">
      ${escapeHtml(t.indicators.showing(filtered.length, allRows.length))}
    </div>

    ${
      filtered.length === 0
        ? `<div class="empty-state">
            <p>${escapeHtml(t.common.noResults)}</p>
            <button type="button" class="btn btn-sm" id="ind-reset">${escapeHtml(t.common.resetFilters)}</button>
          </div>`
        : `<div class="dir-table-wrap">
            <table class="dir-table">
              <thead>
                <tr>
                  <th style="width:90px;">${escapeHtml(t.indicators.colId)}</th>
                  <th>${escapeHtml(t.indicators.colIn)}</th>
                  <th>${escapeHtml(t.indicators.colIndicator)}</th>
                  <th style="width:170px;">${escapeHtml(t.indicators.colMethod)}</th>
                  <th style="width:190px;">${escapeHtml(t.indicators.colSources)}</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    ({ factor, item }) => `
                  <tr data-open-in="${escapeHtml(factor.id)}::${escapeHtml(item.id)}" tabindex="0">
                    <td>
                      <div class="mono" style="font-weight:700;">${escapeHtml(item.id)}</div>
                      <span class="cat-pill cat-${factor.category}" style="margin-top:4px;font-size:0.65rem;">${escapeHtml(factor.code)}</span>
                    </td>
                    <td>
                      <div style="font-weight:600;margin-bottom:2px;">${escapeHtml(item.title)}</div>
                      <div style="font-size:0.78rem;color:var(--ink-muted);">${escapeHtml(factorDisplayName(factor, lang))}</div>
                    </td>
                    <td>${escapeHtml(item.summaryIndicator)}</td>
                    <td><div class="in-badges">${renderMethodBadges(item, t)}</div></td>
                    <td>
                      <div class="in-badges">
                        ${(item.sourceGroups || []).map((s) => `<span class="pill">${escapeHtml(s)}</span>`).join('')}
                      </div>
                    </td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>`
    }
  `;

  // Bindings
  const sInput = container.querySelector('#ind-search-input');
  sInput?.addEventListener('input', (e) => {
    state.indQuery = e.target.value;
    renderIndicatorsView(container, ctx);
    const next = container.querySelector('#ind-search-input');
    if (next) {
      next.focus();
      next.setSelectionRange(next.value.length, next.value.length);
    }
  });

  container.querySelectorAll('[data-ind-method]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.indMethod = btn.getAttribute('data-ind-method');
      renderIndicatorsView(container, ctx);
    });
  });

  container.querySelector('#ind-factor-select')?.addEventListener('change', (e) => {
    state.indFactor = e.target.value;
    renderIndicatorsView(container, ctx);
  });

  container.querySelector('#ind-source-select')?.addEventListener('change', (e) => {
    state.indSource = e.target.value;
    renderIndicatorsView(container, ctx);
  });

  container.querySelector('#ind-reset')?.addEventListener('click', () => {
    state.indQuery = '';
    state.indMethod = 'all';
    state.indFactor = 'all';
    state.indSource = 'all';
    renderIndicatorsView(container, ctx);
  });

  container.querySelector('#btn-print-ind')?.addEventListener('click', () => window.print());

  const openDetailModal = (fid, inId) => {
    const factor = data.factors.find((f) => f.id === fid);
    const item = factor?.informationNeeds.find((i) => i.id === inId);
    if (!factor || !item) return;

    const renderModalBody = () => renderDetailedMeasure(factor, item, state, t, { showOpenFactor: true });

    openModal({
      eyebrow: `${factor.code} · ${factorDisplayName(factor, lang)} · IN ${item.id}`,
      title: item.title,
      bodyHtml: renderModalBody(),
      footerHtml: `<div class="in-badges">${renderMethodBadges(item, t)}</div>`,
      onMount: (panel) => {
        const bindModalActions = () => {
          panel.querySelectorAll('[data-copy-link]').forEach((b) => {
            b.addEventListener('click', () => copyText(b.getAttribute('data-copy-link')));
          });
          panel.querySelectorAll('[data-toggle-plan]').forEach((b) => {
            b.addEventListener('click', () => {
              togglePlanId(b.getAttribute('data-toggle-plan'));
              panel.querySelector('.modal-body').innerHTML = renderModalBody();
              bindModalActions();
            });
          });
        };
        bindModalActions();
      },
    });
  };

  container.querySelectorAll('[data-open-in]').forEach((row) => {
    const [fid, inId] = row.getAttribute('data-open-in').split('::');
    row.addEventListener('click', () => openDetailModal(fid, inId));
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDetailModal(fid, inId);
      }
    });
  });
}
