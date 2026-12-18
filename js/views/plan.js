import { factorDisplayName } from '../../data/i18n.js';
import { escapeHtml, renderDetailedMeasure, renderMethodBadges } from '../components/measureTable.js';

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function slugify(str) {
  return (str || 'csf-measurement-plan')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'csf-measurement-plan';
}

export function renderPlanView(container, ctx) {
  const { data, state, t, copyText, openModal, togglePlanId, savePlanToStorage } = ctx;
  const lang = state.lang;

  // Calculate stats & aggregated data sources
  const selectedFactors = new Set();
  const selectedItems = [];
  const sourceCounts = new Map();

  for (const factor of data.factors) {
    for (const item of factor.informationNeeds) {
      if (state.planIds.has(item.id)) {
        selectedFactors.add(factor.id);
        selectedItems.push({ factor, item });
        for (const src of item.sourceGroups || []) {
          sourceCounts.set(src, (sourceCounts.get(src) || 0) + 1);
        }
      }
    }
  }

  const sortedSources = Array.from(sourceCounts.entries()).sort((a, b) => b[1] - a[1]);

  const buildShareUrl = () => {
    const ids = Array.from(state.planIds).join(',');
    const params = new URLSearchParams();
    if (state.planName) params.set('name', state.planName);
    params.set('ids', ids);
    return `${window.location.origin}${window.location.pathname}#/plan?${params.toString()}`;
  };

  container.innerHTML = `
    <div class="eyebrow"><span>${escapeHtml(t.plan.eyebrow)}</span></div>

    <div class="page-header">
      <div>
        <h1>${escapeHtml(t.plan.title)}</h1>
        <p class="page-subtitle">${escapeHtml(t.plan.subtitle)}</p>
      </div>
    </div>

    <div class="plan-config-bar">
      <div class="field-group">
        <label for="plan-name-input">${escapeHtml(t.plan.planNameLabel)}</label>
        <input
          type="text"
          id="plan-name-input"
          value="${escapeHtml(state.planName || '')}"
          placeholder="${escapeHtml(t.plan.planNamePlaceholder)}"
        />
      </div>

      <div class="field-group">
        <label for="plan-preset-select">${escapeHtml(t.plan.presetLabel)}</label>
        <select id="plan-preset-select">
          <option value="" ${!state.planPreset ? 'selected' : ''}>— ${escapeHtml(t.plan.presetCustom)} —</option>
          <option value="all" ${state.planPreset === 'all' ? 'selected' : ''}>${escapeHtml(t.plan.presetAll)}</option>
          <option value="objective" ${state.planPreset === 'objective' ? 'selected' : ''}>${escapeHtml(t.plan.presetObjective)}</option>
          <option value="survey" ${state.planPreset === 'survey' ? 'selected' : ''}>${escapeHtml(t.plan.presetSurvey)}</option>
          <option value="core" ${state.planPreset === 'core' ? 'selected' : ''}>${escapeHtml(t.plan.presetCore)}</option>
        </select>
      </div>
    </div>

    <div class="plan-layout">
      <div>
        <div class="plan-actions-row">
          <button type="button" class="btn btn-sm" id="plan-select-all">${escapeHtml(t.plan.selectAll)}</button>
          <button type="button" class="btn btn-sm" id="plan-select-none">${escapeHtml(t.plan.selectNone)}</button>
        </div>

        <div class="plan-factor-list">
          ${data.factors
            .map((factor) => {
              const total = factor.informationNeeds.length;
              const chosen = factor.informationNeeds.filter((i) => state.planIds.has(i.id)).length;
              const allChecked = chosen === total;
              const isOpen = state.planExpandedFactors.has(factor.id);

              return `
                <div class="plan-factor-item">
                  <div class="plan-factor-head">
                    <div class="plan-factor-left">
                      <input
                        type="checkbox"
                        data-plan-factor="${escapeHtml(factor.id)}"
                        ${allChecked ? 'checked' : ''}
                        aria-label="${escapeHtml(factor.code)}"
                      />
                      <span class="swatch swatch-${factor.category}"></span>
                      <div style="min-width:0;">
                        <div style="font-weight:700;font-size:0.93rem;">
                          <span class="mono" style="margin-right:6px;">${escapeHtml(factor.code)}</span>
                          ${escapeHtml(factorDisplayName(factor, lang))}
                        </div>
                        <button
                          type="button"
                          data-toggle-plan-drawer="${escapeHtml(factor.id)}"
                          style="border:0;background:transparent;padding:2px 0;font-family:var(--font-mono);font-size:0.76rem;color:var(--ink-secondary);"
                        >
                          ${isOpen ? '▾' : '▸'} ${escapeHtml(t.common.inCount(total))} (${chosen}/${total})
                        </button>
                      </div>
                    </div>

                    <a
                      class="card-preview-btn"
                      href="#/factors/${escapeHtml(factor.id)}"
                      title="${escapeHtml(t.common.openFactor)}"
                    >→</a>
                  </div>

                  ${
                    isOpen
                      ? `<div class="plan-in-drawer">
                          ${factor.informationNeeds
                            .map(
                              (item) => `
                            <div class="plan-in-row">
                              <label>
                                <input
                                  type="checkbox"
                                  data-plan-in="${escapeHtml(item.id)}"
                                  ${state.planIds.has(item.id) ? 'checked' : ''}
                                />
                                <span>
                                  <strong class="mono">${escapeHtml(item.id)}</strong>
                                  ${escapeHtml(item.title)}
                                </span>
                              </label>
                              <button
                                type="button"
                                class="card-preview-btn"
                                data-inspect-in="${escapeHtml(factor.id)}::${escapeHtml(item.id)}"
                                title="Info"
                              >i</button>
                            </div>`
                            )
                            .join('')}
                        </div>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')}
        </div>
      </div>

      <aside class="plan-sidebar">
        <p class="plan-sidebar-title">
          ${escapeHtml(t.plan.summaryCount(selectedFactors.size, selectedItems.length))}
        </p>

        <div class="plan-sidebar-section">
          <h3>${escapeHtml(t.plan.sourcesTitle)}</h3>
          ${
            sortedSources.length === 0
              ? `<p style="margin:0;font-size:0.84rem;color:var(--ink-muted);">${escapeHtml(t.plan.sourcesEmpty)}</p>`
              : `<ul class="source-agg-list">
                  ${sortedSources
                    .map(
                      ([src, count]) => `
                    <li class="source-agg-item">
                      <span>${escapeHtml(src)}</span>
                      <span class="mono" style="font-weight:700;">${count}</span>
                    </li>`
                    )
                    .join('')}
                </ul>`
          }
        </div>

        <div class="plan-sidebar-section">
          <h3>${escapeHtml(t.plan.shareTitle)}</h3>
          <p style="margin:0 0 10px;font-size:0.82rem;color:var(--ink-secondary);">${escapeHtml(t.plan.shareDesc)}</p>
          <button type="button" class="btn btn-primary btn-sm" id="plan-copy-link">${escapeHtml(t.common.copyLink)}</button>
        </div>

        <div class="plan-sidebar-section">
          <h3>${escapeHtml(t.plan.exportTitle)}</h3>
          <div class="export-grid">
            <button type="button" class="btn btn-sm" id="export-md">${escapeHtml(t.plan.exportMd)}</button>
            <button type="button" class="btn btn-sm" id="export-json">${escapeHtml(t.plan.exportJson)}</button>
            <button type="button" class="btn btn-sm" id="export-csv">${escapeHtml(t.plan.exportCsv)}</button>
            <button type="button" class="btn btn-sm" id="export-print">⎙ ${escapeHtml(t.common.printPdf)}</button>
          </div>
        </div>
      </aside>
    </div>
  `;

  // Indeterminate state for partially checked factors
  data.factors.forEach((factor) => {
    const cb = container.querySelector(`[data-plan-factor="${factor.id}"]`);
    if (!cb) return;
    const chosen = factor.informationNeeds.filter((i) => state.planIds.has(i.id)).length;
    cb.indeterminate = chosen > 0 && chosen < factor.informationNeeds.length;
  });

  // Bindings
  container.querySelector('#plan-name-input')?.addEventListener('input', (e) => {
    state.planName = e.target.value;
    savePlanToStorage();
  });

  container.querySelector('#plan-preset-select')?.addEventListener('change', (e) => {
    const val = e.target.value;
    state.planPreset = val;
    if (!val) return;
    state.planIds.clear();
    for (const f of data.factors) {
      for (const item of f.informationNeeds) {
        if (val === 'all') state.planIds.add(item.id);
        else if (val === 'objective' && item.methodCategory === 'objective') state.planIds.add(item.id);
        else if (val === 'survey' && item.methodCategory === 'subjective') state.planIds.add(item.id);
        else if (val === 'core' && [2, 3, 5, 8, 9].includes(f.number)) state.planIds.add(item.id);
      }
    }
    savePlanToStorage();
    renderPlanView(container, ctx);
  });

  container.querySelector('#plan-select-all')?.addEventListener('click', () => {
    state.planPreset = 'all';
    data.factors.forEach((f) => f.informationNeeds.forEach((i) => state.planIds.add(i.id)));
    savePlanToStorage();
    renderPlanView(container, ctx);
  });

  container.querySelector('#plan-select-none')?.addEventListener('click', () => {
    state.planPreset = '';
    state.planIds.clear();
    savePlanToStorage();
    renderPlanView(container, ctx);
  });

  container.querySelectorAll('[data-plan-factor]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const fid = cb.getAttribute('data-plan-factor');
      const factor = data.factors.find((f) => f.id === fid);
      if (!factor) return;
      state.planPreset = '';
      if (cb.checked) {
        factor.informationNeeds.forEach((i) => state.planIds.add(i.id));
      } else {
        factor.informationNeeds.forEach((i) => state.planIds.delete(i.id));
      }
      savePlanToStorage();
      renderPlanView(container, ctx);
    });
  });

  container.querySelectorAll('[data-toggle-plan-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fid = btn.getAttribute('data-toggle-plan-drawer');
      if (state.planExpandedFactors.has(fid)) state.planExpandedFactors.delete(fid);
      else state.planExpandedFactors.add(fid);
      renderPlanView(container, ctx);
    });
  });

  container.querySelectorAll('[data-plan-in]').forEach((cb) => {
    cb.addEventListener('change', () => {
      state.planPreset = '';
      togglePlanId(cb.getAttribute('data-plan-in'));
      renderPlanView(container, ctx);
    });
  });

  container.querySelectorAll('[data-inspect-in]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [fid, inId] = btn.getAttribute('data-inspect-in').split('::');
      const factor = data.factors.find((f) => f.id === fid);
      const item = factor?.informationNeeds.find((i) => i.id === inId);
      if (!factor || !item) return;
      openModal({
        eyebrow: `${factor.code} · IN ${item.id}`,
        title: item.title,
        bodyHtml: renderDetailedMeasure(factor, item, state, t, { showOpenFactor: true }),
        footerHtml: `<div class="in-badges">${renderMethodBadges(item, t)}</div>`,
        onMount: (panel) => {
          panel.querySelectorAll('[data-copy-link]').forEach((b) =>
            b.addEventListener('click', () => copyText(b.getAttribute('data-copy-link')))
          );
          panel.querySelectorAll('[data-toggle-plan]').forEach((b) =>
            b.addEventListener('click', () => {
              togglePlanId(b.getAttribute('data-toggle-plan'));
              renderPlanView(container, ctx);
            })
          );
        },
      });
    });
  });

  container.querySelector('#plan-copy-link')?.addEventListener('click', () => {
    copyText(buildShareUrl());
  });

  container.querySelector('#export-md')?.addEventListener('click', () => {
    const title = state.planName || 'Software Project CSF Measurement Plan (v2)';
    const lines = [
      `# ${title}`,
      '',
      `- Framework: ${data.meta.paperTitle} (${data.meta.version})`,
      `- Selected Factors: ${selectedFactors.size} / ${data.factors.length}`,
      `- Selected Information Needs: ${selectedItems.length} / ${data.meta.totalInformationNeeds}`,
      '',
      '## Required Data Sources',
      ...sortedSources.map(([src, count]) => `- ${src} (${count} indicators)`),
      '',
    ];

    for (const factor of data.factors) {
      const chosen = factor.informationNeeds.filter((i) => state.planIds.has(i.id));
      if (chosen.length === 0) continue;
      lines.push(`## ${factor.code}: ${factor.name}`);
      lines.push('');
      for (const item of chosen) {
        lines.push(`### ${item.id}. ${item.title}`);
        lines.push(`- **Measurable concept:** ${item.table.measurableConcept}`);
        lines.push(`- **Relevant entities:** ${item.table.relevantEntities.join('; ')}`);
        lines.push(`- **Base measures:** ${item.table.baseMeasures.join('; ')}`);
        lines.push(`- **Derived measure:** ${item.table.derivedMeasure.join('; ')}`);
        lines.push(`- **Measurement function:** ${item.table.measurementFunction.join('; ')}`);
        lines.push(`- **Indicator:** ${item.table.indicator.join('; ')}`);
        lines.push(`- **Model:** ${item.table.model.join('; ')}`);
        lines.push('');
      }
    }

    downloadFile(`${slugify(state.planName)}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
  });

  container.querySelector('#export-json')?.addEventListener('click', () => {
    const payload = {
      planName: state.planName || 'CSF Measurement Plan',
      frameworkVersion: data.meta.version,
      exportedAt: new Date().toISOString(),
      requiredSources: Object.fromEntries(sortedSources),
      factors: data.factors
        .map((f) => ({
          id: f.id,
          code: f.code,
          name: f.name,
          informationNeeds: f.informationNeeds.filter((i) => state.planIds.has(i.id)),
        }))
        .filter((f) => f.informationNeeds.length > 0),
    };
    downloadFile(`${slugify(state.planName)}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  });

  container.querySelector('#export-csv')?.addEventListener('click', () => {
    const escCsv = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const header = [
      'Factor Code',
      'Factor Name',
      'IN ID',
      'Information Need',
      'Measurable Concept',
      'Method Type',
      'Relevant Entities',
      'Base Measures',
      'Derived Measure',
      'Indicator',
    ];
    const rows = selectedItems.map(({ factor, item }) => [
      factor.code,
      factor.name,
      item.id,
      item.table.informationNeed,
      item.table.measurableConcept,
      item.methodCategory,
      item.table.relevantEntities.join(' | '),
      item.table.baseMeasures.join(' | '),
      item.table.derivedMeasure.join(' | '),
      item.table.indicator.join(' | '),
    ]);
    const csv = [header.map(escCsv).join(','), ...rows.map((r) => r.map(escCsv).join(','))].join('\n');
    downloadFile(`${slugify(state.planName)}.csv`, csv, 'text/csv;charset=utf-8');
  });

  container.querySelector('#export-print')?.addEventListener('click', () => window.print());
}
