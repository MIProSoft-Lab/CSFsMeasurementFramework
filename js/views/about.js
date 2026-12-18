import { escapeHtml } from '../components/measureTable.js';

export function renderAboutView(container, ctx) {
  const { data, t, copyText } = ctx;

  const objCount = data.factors.reduce(
    (acc, f) => acc + f.informationNeeds.filter((i) => i.methodCategory === 'objective').length,
    0
  );
  const subjCount = data.meta.totalInformationNeeds - objCount;

  const bibtex = `@article{csf_measurement_framework,
  title   = {${data.meta.paperTitle}},
  author  = {Authors},
  journal = {Journal / Venue},
  year    = {2026},
  note    = {Version 2 validated framework: 13 Critical Success Factors and 63 Information Needs}
}`;

  container.innerHTML = `
    <section class="about-hero">
      <div class="eyebrow"><span>${escapeHtml(t.about.eyebrow)}</span></div>
      <h1>${escapeHtml(t.about.title)}</h1>
      <p class="about-lead">${escapeHtml(t.about.lead)}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="#/factors">${escapeHtml(t.about.ctaMap)}</a>
        <a class="btn" href="#/plan">${escapeHtml(t.about.ctaPlan)}</a>
      </div>
    </section>

    <section class="stats-strip" aria-label="Framework summary">
      <div class="stat-cell">
        <div class="stat-num">${data.meta.totalFactors}</div>
        <div class="stat-label">${escapeHtml(t.about.statsFactors)}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-num">${data.meta.totalInformationNeeds}</div>
        <div class="stat-label">${escapeHtml(t.about.statsIns)}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-num">${objCount}</div>
        <div class="stat-label">${escapeHtml(t.about.statsObj)}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-num">${subjCount}</div>
        <div class="stat-label">${escapeHtml(t.about.statsSubj)}</div>
      </div>
    </section>

    <section>
      <div class="section-heading-row">
        <h2 class="section-heading">${escapeHtml(t.about.cardsTitle)}</h2>
      </div>
      <div class="feature-grid">
        ${t.about.cards
          .map(
            (card) => `
          <a class="feature-card" href="${escapeHtml(card.route)}">
            <div class="feature-card-top">
              <span><span class="mono" style="margin-right:8px;color:var(--ink-muted);">${escapeHtml(card.num)}</span>${escapeHtml(card.title)}</span>
              <span class="mono">→</span>
            </div>
            <p>${escapeHtml(card.desc)}</p>
          </a>`
          )
          .join('')}
      </div>
    </section>

    <section>
      <div class="section-heading-row">
        <h2 class="section-heading">${escapeHtml(t.about.methodTitle)}</h2>
      </div>
      <div class="method-grid">
        ${t.about.steps
          .map(
            (st) => `
          <div class="method-card">
            <div class="mono" style="font-size:0.78rem;color:var(--ink-muted);font-weight:700;">${escapeHtml(st.num)}</div>
            <h3>${escapeHtml(st.title)}</h3>
            <p>${escapeHtml(st.desc)}</p>
          </div>`
          )
          .join('')}
      </div>
    </section>

    <section class="bibtex-box">
      <div class="section-heading-row" style="margin-bottom:4px;">
        <h2 class="section-heading" style="font-size:1.05rem;">${escapeHtml(t.about.citeTitle)}</h2>
        <button type="button" class="btn btn-sm" id="btn-copy-bibtex">${escapeHtml(t.about.copyBibtex)}</button>
      </div>
      <pre class="bibtex-pre">${escapeHtml(bibtex)}</pre>
    </section>
  `;

  container.querySelector('#btn-copy-bibtex')?.addEventListener('click', () => {
    copyText(bibtex);
  });
}
