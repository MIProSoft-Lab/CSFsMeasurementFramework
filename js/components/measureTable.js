export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderCellValue(val) {
  if (Array.isArray(val)) {
    if (val.length === 1) {
      return escapeHtml(val[0]);
    }
    return `<ol>${val.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ol>`;
  }
  return escapeHtml(val);
}

function summarizePipelineList(val) {
  if (!val) return '—';
  if (Array.isArray(val)) {
    if (val.length === 1) return escapeHtml(val[0]);
    if (val.length <= 2) return val.map((v, idx) => `${idx + 1}. ${escapeHtml(v)}`).join('<br>');
    return `${val.length} items (${escapeHtml(val[0])} …)`;
  }
  return escapeHtml(val);
}

export function renderMethodBadges(inItem, t) {
  const methodBadge =
    inItem.methodCategory === 'subjective'
      ? `<span class="pill pill-subj">${escapeHtml(t.common.subjective)}</span>`
      : `<span class="pill pill-obj">${escapeHtml(t.common.objective)}</span>`;

  const directBadge = `<span class="pill">${escapeHtml(inItem.isDirect ? t.common.direct : t.common.derived)}</span>`;
  const scaleBadges = (inItem.scaleTypes || [])
    .map((sc) => `<span class="pill">${escapeHtml(sc)}</span>`)
    .join('');

  return `${methodBadge}${directBadge}${scaleBadges}`;
}

export function renderDetailedMeasure(factor, inItem, state, t, { showOpenFactor = false } = {}) {
  const tbl = inItem.table;
  const isSelected = state.planIds.has(inItem.id);
  const permalink = `${window.location.origin}${window.location.pathname}#/factors/${factor.id}/${encodeURIComponent(inItem.id)}`;

  const rows = [
    ['informationNeed', tbl.informationNeed, ''],
    ['measurableConcept', tbl.measurableConcept, ''],
    ['relevantEntities', tbl.relevantEntities, ''],
    ['attributes', tbl.attributes, ''],
    ['baseMeasures', tbl.baseMeasures, ''],
    ['measurementMethod', tbl.measurementMethod, ''],
    ['typeOfMeasurementMethod', tbl.typeOfMeasurementMethod, ''],
    ['scale', tbl.scale, ''],
    ['typeOfScale', tbl.typeOfScale, ''],
    ['unitOfMeasurement', tbl.unitOfMeasurement, ''],
    ['derivedMeasure', tbl.derivedMeasure, ''],
    ['measurementFunction', tbl.measurementFunction, ''],
    ['indicator', tbl.indicator, 'row-indicator'],
    ['model', tbl.model, ''],
    ['decisionCriteria', tbl.decisionCriteria, 'row-decision'],
  ];

  const derivedSummary = inItem.isDirect
    ? escapeHtml(t.common.direct)
    : summarizePipelineList(tbl.derivedMeasure);

  const fnOrModel = !inItem.isDirect && tbl.measurementFunction && tbl.measurementFunction[0] !== '-'
    ? summarizePipelineList(tbl.measurementFunction)
    : summarizePipelineList(tbl.model);

  return `
    <div class="detail-toolbar">
      <div class="detail-note">
        ${t.common.originalEnNote ? escapeHtml(t.common.originalEnNote) : `ISO/IEC/IEEE 15939 · ${escapeHtml(factor.code)} / ${escapeHtml(inItem.id)}`}
      </div>
      <div class="detail-actions">
        <button type="button" class="btn btn-sm" data-copy-link="${escapeHtml(permalink)}">
          ${escapeHtml(t.common.copyLink)}
        </button>
        <button type="button" class="btn btn-sm ${isSelected ? 'btn-primary' : ''}" data-toggle-plan="${escapeHtml(inItem.id)}">
          ${escapeHtml(isSelected ? t.common.inPlan : t.common.addToPlan)}
        </button>
        ${
          showOpenFactor
            ? `<a class="btn btn-sm btn-primary" href="#/factors/${escapeHtml(factor.id)}/${encodeURIComponent(inItem.id)}" data-close-modal="1">${escapeHtml(t.common.openFactor)}</a>`
            : ''
        }
      </div>
    </div>

    <div class="pipeline-box">
      <div class="pipeline-label">${escapeHtml(t.factor.pipelineTitle)}</div>
      <div class="pipeline-steps">
        <div class="pipeline-step">
          <div class="pipeline-step-head">1 · ${escapeHtml(t.factor.pipeBase)}</div>
          <div class="pipeline-step-body">${summarizePipelineList(tbl.baseMeasures)}</div>
        </div>
        <div class="pipeline-step">
          <div class="pipeline-step-head">2 · ${escapeHtml(inItem.isDirect ? t.factor.pipeFn : t.factor.pipeDerived)}</div>
          <div class="pipeline-step-body">${derivedSummary}${!inItem.isDirect && fnOrModel !== '—' ? `<div style="margin-top:4px;color:var(--ink-secondary);font-size:0.78rem;">→ ${fnOrModel}</div>` : ''}</div>
        </div>
        <div class="pipeline-step highlight-step">
          <div class="pipeline-step-head">3 · ${escapeHtml(t.factor.pipeIndicator)}</div>
          <div class="pipeline-step-body"><strong>${summarizePipelineList(tbl.indicator)}</strong></div>
        </div>
      </div>
    </div>

    <table class="measure-table">
      <tbody>
        ${rows
          .map(
            ([key, val, cls]) => `
          <tr class="${cls}">
            <th scope="row">${escapeHtml(t.table[key])}</th>
            <td>${renderCellValue(val)}</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>
  `;
}
