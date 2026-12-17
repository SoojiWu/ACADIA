/* ==========================================================================
   RESEARCH WORKSPACE MODULE — Strictly Aligned to Spec B.4
   Literature Review Organizer, Citation Generator (APA/MLA/Chicago/IEEE),
   Reference Manager & Thesis and Capstone Tracker
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  Shell.init({
    basePath: '..',
    activePage: 'research',
    breadcrumb: 'Workspaces',
    pageTitle: 'Research Workspace'
  });

  const root = document.getElementById('research-root');
  if (!root) return;

  const THESIS_STATUSES = ['Not Started', 'Drafting', 'For Adviser Review', 'Revision Needed', 'Approved'];
  const SOURCE_STATUSES = ['To Read', 'Annotated', 'Cited'];
  const CITATION_STYLES = ['APA', 'MLA', 'Chicago', 'IEEE'];

  let activeTab = resolveTabFromHash();
  let sourceFilter = 'all';
  let sourceThemeFilter = 'all';
  let sourceQuery = '';
  let refQuery = '';
  let refTagFilter = 'all';
  let citationStyle = 'APA';
  let customEditedCitation = '';
  let builderDraft = {
    type: 'journal',
    authors: 'Santos, C. M., & Reyes, J. L.',
    year: '2026',
    title: 'Unified Academic Workspaces and Cognitive Load Reduction Among Filipino Undergraduates',
    publication: 'Philippine Journal of Educational Technology',
    volume: '18(1)',
    pages: '12–28',
    url: 'https://doi.org/10.1234/pjet.2026.018'
  };

  function resolveTabFromHash() {
    const h = window.location.hash.replace(/^#/, '');
    if (h === 'citations' || h === 'references' || h === 'thesis') return h;
    return 'literature';
  }

  function setTab(tab) {
    activeTab = tab;
    const targetHash = tab === 'literature' ? '' : `#${tab}`;
    if (window.location.hash !== targetHash) {
      history.replaceState(null, '', targetHash || window.location.pathname);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    render();
  }

  window.addEventListener('hashchange', () => {
    const next = resolveTabFromHash();
    if (next !== activeTab) {
      activeTab = next;
      render();
    }
  });

  function formatCitation(src, style, indexNum) {
    const authors = (src.authors || 'Unknown Author').trim();
    const year = (src.year || 'n.d.').trim();
    const title = (src.title || 'Untitled Work').trim();
    const pub = (src.publication || '').trim();
    const vol = (src.volume || '').trim();
    const pages = (src.pages || '').trim();
    const url = (src.url || '').trim();
    const leadSurname = (authors.split(',')[0] || authors).trim();
    const hasMultiple = authors.includes('&') || authors.split(',').length > 3;

    if (style === 'MLA') {
      const inText = `(${leadSurname}${pages ? ' ' + pages.replace(/[^0-9–-]/g, '') : ''})`;
      if (src.type === 'book') {
        return {
          html: `${Utils.esc(authors)}. <em>${Utils.esc(title)}</em>. ${Utils.esc(pub)}, ${Utils.esc(year)}.`,
          plain: `${authors}. ${title}. ${pub}, ${year}.`,
          inText
        };
      }
      const volStr = vol ? `, vol. ${Utils.esc(vol)}` : '';
      const pageStr = pages ? `, pp. ${Utils.esc(pages)}` : '';
      const urlStr = url ? ` ${Utils.esc(url)}.` : '';
      return {
        html: `${Utils.esc(authors)}. &ldquo;${Utils.esc(title)}.&rdquo; <em>${Utils.esc(pub)}</em>${volStr}, ${Utils.esc(year)}${pageStr}.${urlStr}`,
        plain: `${authors}. "${title}." ${pub}${vol ? `, vol. ${vol}` : ''}, ${year}${pages ? `, pp. ${pages}` : ''}.${url ? ' ' + url + '.' : ''}`,
        inText
      };
    }

    if (style === 'Chicago') {
      const inText = `(${leadSurname}${hasMultiple ? ' et al.' : ''} ${year})`;
      if (src.type === 'book') {
        return {
          html: `${Utils.esc(authors)}. <em>${Utils.esc(title)}</em>. ${Utils.esc(pub)}, ${Utils.esc(year)}.`,
          plain: `${authors}. ${title}. ${pub}, ${year}.`,
          inText
        };
      }
      const volPart = vol ? ` ${Utils.esc(vol)}` : '';
      const pagePart = pages ? `: ${Utils.esc(pages)}` : '';
      return {
        html: `${Utils.esc(authors)}. &ldquo;${Utils.esc(title)}.&rdquo; <em>${Utils.esc(pub)}</em>${volPart} (${Utils.esc(year)})${pagePart}.${url ? ' ' + Utils.esc(url) : ''}`,
        plain: `${authors}. "${title}." ${pub}${vol ? ` ${vol}` : ''} (${year})${pages ? `: ${pages}` : ''}.${url ? ' ' + url : ''}`,
        inText
      };
    }

    if (style === 'IEEE') {
      const num = indexNum || 1;
      const inText = `[${num}]`;
      const volPart = vol ? `, vol. ${Utils.esc(vol)}` : '';
      const pagePart = pages ? `, pp. ${Utils.esc(pages)}` : '';
      return {
        html: `[${num}] ${Utils.esc(authors)}, &ldquo;${Utils.esc(title)},&rdquo; <em>${Utils.esc(pub)}</em>${volPart}${pagePart}, ${Utils.esc(year)}.${url ? ' [Online]. Available: ' + Utils.esc(url) : ''}`,
        plain: `[${num}] ${authors}, "${title}," ${pub}${vol ? `, vol. ${vol}` : ''}${pages ? `, pp. ${pages}` : ''}, ${year}.${url ? ' Available: ' + url : ''}`,
        inText
      };
    }

    // APA 7th Edition
    const inText = `(${leadSurname}${hasMultiple ? ' et al.' : ''}, ${year})`;
    if (src.type === 'book') {
      return {
        html: `${Utils.esc(authors)} (${Utils.esc(year)}). <em>${Utils.esc(title)}</em>. ${Utils.esc(pub)}.${url ? ' ' + Utils.esc(url) : ''}`,
        plain: `${authors} (${year}). ${title}. ${pub}.${url ? ' ' + url : ''}`,
        inText
      };
    }
    const volPart = vol ? `, <em>${Utils.esc(vol)}</em>` : '';
    const pagePart = pages ? `, ${Utils.esc(pages)}` : '';
    return {
      html: `${Utils.esc(authors)} (${Utils.esc(year)}). ${Utils.esc(title)}. <em>${Utils.esc(pub)}</em>${volPart}${pagePart}.${url ? ' ' + Utils.esc(url) : ''}`,
      plain: `${authors} (${year}). ${title}. ${pub}${vol ? `, ${vol}` : ''}${pages ? `, ${pages}` : ''}.${url ? ' ' + url : ''}`,
      inText
    };
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => Utils.showToast(label || 'Copied!')).catch(() => Utils.showToast('Copied!'));
    } else {
      Utils.showToast(label || 'Copied!');
    }
  }

  function render() {
    const st = Store.getState();
    const metrics = Store.getComputedMetrics();
    const sources = (st.wsResearch && st.wsResearch.sources) || [];

    root.innerHTML = `
      <div class="view-animate">
        <div class="ws-command-bar">
          <div class="ws-title-block">
            <div class="ws-title-meta">
              <span class="badge badge-milestones">Thesis ${metrics.thesisPct}% Complete</span>
              <span class="badge badge-neutral">${sources.length} Sources Managed</span>
            </div>
            <h2>Academic Sources, Citations &amp; Capstone Hub</h2>
            <p>Categorize related studies, format editable references (APA, MLA, Chicago, IEEE), and monitor chapter requirements and revisions.</p>
          </div>

          <div class="ws-tabs-bar" role="tablist" aria-label="Research Workspace sections">
            <button type="button" class="ws-tab-btn ${activeTab === 'literature' ? 'active' : ''}" data-rtab="literature">Literature Organizer</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'citations' ? 'active' : ''}" data-rtab="citations">Citation Generator</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'references' ? 'active' : ''}" data-rtab="references">Reference Manager</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'thesis' ? 'active' : ''}" data-rtab="thesis">Thesis &amp; Capstone</button>
          </div>
        </div>

        <div id="research-tab-body"></div>
      </div>
    `;

    root.querySelectorAll('[data-rtab]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-rtab')));
    });

    const body = document.getElementById('research-tab-body');
    if (!Store.hasAccess('research_workspace')) {
      body.innerHTML = Shell.renderLockGate({
        featureKey: 'research_workspace',
        title: 'Full Research Workspace & Citation Manager',
        description: 'Organize related studies (RRL), generate editable APA/MLA/Chicago/IEEE references, manage bibliographies, and track thesis & capstone chapters.'
      });
      Shell.bindLockGateActions(body);
      return;
    }

    if (activeTab === 'literature') renderLiteratureTab(body);
    else if (activeTab === 'citations') renderCitationsTab(body);
    else if (activeTab === 'references') renderReferenceManagerTab(body);
    else renderThesisTab(body);
  }

  /* ========================================================================
     TAB 1: LITERATURE REVIEW ORGANIZER
     ======================================================================== */
  function renderLiteratureTab(container) {
    const sources = (Store.getState().wsResearch && Store.getState().wsResearch.sources) || [];
    const themes = Array.from(new Set(sources.map((s) => s.tag || 'General')));

    const filtered = sources.filter((s) => {
      if (sourceFilter !== 'all' && s.status !== sourceFilter) return false;
      if (sourceThemeFilter !== 'all' && (s.tag || 'General') !== sourceThemeFilter) return false;
      if (sourceQuery.trim()) {
        const hay = `${s.title} ${s.authors} ${s.tag} ${s.publication} ${s.notes}`.toLowerCase();
        if (!hay.includes(sourceQuery.trim().toLowerCase())) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="research-grid">
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Add Related Study</h3>
            <span class="badge badge-academics">RRL Categorizer</span>
          </div>
          <form id="add-source-form" class="research-form-stack">
            <div class="research-row-2">
              <div class="form-group">
                <label class="form-label" for="src-type">Study Type</label>
                <select id="src-type" class="form-select">
                  <option value="journal">Journal Article</option>
                  <option value="book">Book / Monograph</option>
                  <option value="website">Conference / Preprint</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="src-year">Year</label>
                <input id="src-year" type="text" class="form-input" value="2026" required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="src-authors">Author(s)</label>
              <input id="src-authors" type="text" class="form-input" placeholder="Dela Cruz, J., &amp; Santos, M." required />
            </div>

            <div class="form-group">
              <label class="form-label" for="src-title">Study Title</label>
              <input id="src-title" type="text" class="form-input" placeholder="Title of paper or thesis study" required />
            </div>

            <div class="form-group">
              <label class="form-label" for="src-pub">Journal / Publisher</label>
              <input id="src-pub" type="text" class="form-input" placeholder="Journal of Student Learning" required />
            </div>

            <div class="research-row-2">
              <div class="form-group">
                <label class="form-label" for="src-tag">Theme / Category</label>
                <input id="src-tag" type="text" class="form-input" placeholder="e.g. AI / UX / Pedagogy" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="src-pages">Pages / Vol.</label>
                <input id="src-pages" type="text" class="form-input" placeholder="pp. 10–24" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="src-notes">Research Findings &amp; Synthesis</label>
              <textarea id="src-notes" class="form-textarea" rows="3" placeholder="Key findings, methodology, sample size, or research gap..."></textarea>
            </div>

            <button type="submit" class="btn btn-cta-gradient">
              ${Utils.getIcon('plus')}
              <span>Add to Literature Review</span>
            </button>
          </form>
        </section>

        <section class="surface-card widget-card">
          <div class="source-filter-bar">
            <div class="filter-pills">
              <button type="button" class="filter-pill ${sourceFilter === 'all' ? 'active' : ''}" data-sfilter="all">All (${sources.length})</button>
              ${SOURCE_STATUSES.map((st) => `
                <button type="button" class="filter-pill ${sourceFilter === st ? 'active' : ''}" data-sfilter="${st}">${st}</button>
              `).join('')}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <select id="theme-filter-sel" class="form-select" style="width:auto;padding:5px 10px;font-size:0.77rem;" aria-label="Filter by literature theme">
                <option value="all" ${sourceThemeFilter === 'all' ? 'selected' : ''}>All Themes</option>
                ${themes.map((t) => `<option value="${Utils.esc(t)}" ${sourceThemeFilter === t ? 'selected' : ''}>${Utils.esc(t)}</option>`).join('')}
              </select>
              <input id="source-search-input" type="search" class="form-input" style="max-width:200px;" placeholder="Search studies..." value="${Utils.esc(sourceQuery)}" />
            </div>
          </div>

          <div class="source-list">
            ${filtered.length === 0 ? `
              <div class="priority-empty">No matching literature studies found. Add a related study on the left.</div>
            ` : filtered.map((src) => `
              <article class="source-card">
                <div class="source-card-head">
                  <div>
                    <div class="source-title">${Utils.esc(src.title)}</div>
                    <div class="source-meta">${Utils.esc(src.authors)} (${Utils.esc(src.year)}) &middot; <em>${Utils.esc(src.publication)}</em></div>
                  </div>
                  <span class="badge ${src.status === 'Cited' ? 'badge-savings' : src.status === 'Annotated' ? 'badge-brand' : 'badge-neutral'}">${Utils.esc(src.status)}</span>
                </div>
                ${src.notes ? `<div class="source-notes"><strong>Findings:</strong> ${Utils.esc(src.notes)}</div>` : ''}
                <div class="source-actions">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                    <span class="badge badge-academics">${Utils.esc(src.tag || 'General')}</span>
                    <button type="button" class="btn btn-secondary btn-xs" data-copy-apa="${src.id}">Copy APA</button>
                    <button type="button" class="btn btn-secondary btn-xs" data-copy-mla="${src.id}">Copy MLA</button>
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <select class="form-select" style="width:auto;padding:4px 8px;font-size:0.76rem;" data-src-status="${src.id}" aria-label="Study status">
                      ${SOURCE_STATUSES.map((st) => `<option value="${st}" ${src.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                    <button type="button" class="row-del-btn" data-del-src="${src.id}" aria-label="Delete study">&#10005;</button>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        </section>
      </div>
    `;

    container.querySelector('#add-source-form').addEventListener('submit', (e) => {
      e.preventDefault();
      Store.update((s) => {
        if (!s.wsResearch) s.wsResearch = { sources: [] };
        s.wsResearch.sources.unshift({
          id: `rs_${Date.now()}`,
          type: container.querySelector('#src-type').value,
          authors: container.querySelector('#src-authors').value.trim(),
          year: container.querySelector('#src-year').value.trim() || '2026',
          title: container.querySelector('#src-title').value.trim(),
          publication: container.querySelector('#src-pub').value.trim(),
          volume: '',
          pages: container.querySelector('#src-pages').value.trim(),
          url: '',
          tag: container.querySelector('#src-tag').value.trim() || 'General',
          status: 'Annotated',
          notes: container.querySelector('#src-notes').value.trim()
        });
      });
      Utils.showToast('Added study to Literature Review Organizer');
      render();
    });

    container.querySelectorAll('[data-sfilter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sourceFilter = btn.getAttribute('data-sfilter');
        renderLiteratureTab(container);
      });
    });

    container.querySelector('#theme-filter-sel').addEventListener('change', (e) => {
      sourceThemeFilter = e.target.value;
      renderLiteratureTab(container);
    });

    container.querySelector('#source-search-input').addEventListener('input', (e) => {
      sourceQuery = e.target.value;
      renderLiteratureTab(container);
    });

    container.querySelectorAll('[data-src-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const id = sel.getAttribute('data-src-status');
        Store.update((s) => {
          const hit = (s.wsResearch.sources || []).find((x) => x.id === id);
          if (hit) hit.status = sel.value;
        });
        Utils.showToast(`Marked as ${sel.value}`);
        renderLiteratureTab(container);
      });
    });

    container.querySelectorAll('[data-copy-apa]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = sources.find((x) => x.id === btn.getAttribute('data-copy-apa'));
        if (hit) copyText(formatCitation(hit, 'APA').plain, 'APA 7th citation copied!');
      });
    });

    container.querySelectorAll('[data-copy-mla]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = sources.find((x) => x.id === btn.getAttribute('data-copy-mla'));
        if (hit) copyText(formatCitation(hit, 'MLA').plain, 'MLA 9th citation copied!');
      });
    });

    container.querySelectorAll('[data-del-src]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-src');
        Store.update((s) => {
          s.wsResearch.sources = (s.wsResearch.sources || []).filter((x) => x.id !== id);
        });
        Utils.showToast('Study removed');
        render();
      });
    });
  }

  /* ========================================================================
     TAB 2: CITATION GENERATOR (EDITABLE APA, MLA, CHICAGO, IEEE)
     ======================================================================== */
  function renderCitationsTab(container) {
    const live = formatCitation(builderDraft, citationStyle, 1);
    if (!customEditedCitation) customEditedCitation = live.plain;

    container.innerHTML = `
      <div class="research-grid">
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Citation Metadata</h3>
            <span class="badge badge-brand">${citationStyle} Format</span>
          </div>

          <form id="citation-builder-form" class="research-form-stack">
            <div class="research-row-2">
              <div class="form-group">
                <label class="form-label" for="cb-type">Source Format</label>
                <select id="cb-type" class="form-select">
                  <option value="journal" ${builderDraft.type === 'journal' ? 'selected' : ''}>Journal Article</option>
                  <option value="book" ${builderDraft.type === 'book' ? 'selected' : ''}>Book / Report</option>
                  <option value="website" ${builderDraft.type === 'website' ? 'selected' : ''}>Website / Online</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="cb-year">Year</label>
                <input id="cb-year" type="text" class="form-input" value="${Utils.esc(builderDraft.year)}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="cb-authors">Author(s)</label>
              <input id="cb-authors" type="text" class="form-input" value="${Utils.esc(builderDraft.authors)}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="cb-title">Title</label>
              <input id="cb-title" type="text" class="form-input" value="${Utils.esc(builderDraft.title)}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="cb-pub">Journal / Publisher</label>
              <input id="cb-pub" type="text" class="form-input" value="${Utils.esc(builderDraft.publication)}" />
            </div>

            <div class="research-row-2">
              <div class="form-group">
                <label class="form-label" for="cb-vol">Volume / Issue</label>
                <input id="cb-vol" type="text" class="form-input" value="${Utils.esc(builderDraft.volume)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="cb-pages">Pages</label>
                <input id="cb-pages" type="text" class="form-input" value="${Utils.esc(builderDraft.pages)}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="cb-url">DOI / URL</label>
              <input id="cb-url" type="text" class="form-input" value="${Utils.esc(builderDraft.url)}" />
            </div>

            <button type="submit" class="btn btn-cta-gradient">Save to Reference Manager →</button>
          </form>
        </section>

        <section class="surface-card widget-card">
          <div class="section-header-row">
            <div>
              <h3 class="section-title">Generated &amp; Editable Reference</h3>
              <span class="optional-tag">Switch styles instantly and fine-tune punctuation before copying</span>
            </div>
            <div class="citation-style-tabs" role="tablist" aria-label="Citation styles">
              ${CITATION_STYLES.map((st) => `
                <button type="button" class="citation-style-btn ${citationStyle === st ? 'active' : ''}" data-cstyle="${st}">${st === 'APA' ? 'APA 7th' : st === 'MLA' ? 'MLA 9th' : st}</button>
              `).join('')}
            </div>
          </div>

          <div class="citation-preview-box" style="margin-bottom:14px;">
            <div id="live-cite-html" class="citation-hanging">${live.html}</div>
            <div class="citation-intext-row">
              <span>In-Text Citation: <strong id="live-cite-intext">${Utils.esc(live.inText)}</strong></span>
              <button type="button" id="copy-intext-btn" class="link-btn">Copy In-Text</button>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" for="editable-cite-textarea">Editable Reference Output (edit freely)</label>
            <textarea id="editable-cite-textarea" class="form-textarea" rows="3" style="font-family:var(--font-serif);font-size:0.88rem;line-height:1.55;">${Utils.esc(customEditedCitation)}</textarea>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="copy-live-cite-btn" class="btn btn-primary btn-sm">Copy Edited Reference</button>
            <button type="button" id="reset-cite-edit-btn" class="btn btn-secondary btn-sm">Reset to Auto-Format</button>
          </div>
        </section>
      </div>
    `;

    const syncLive = () => {
      builderDraft = {
        type: container.querySelector('#cb-type').value,
        authors: container.querySelector('#cb-authors').value,
        year: container.querySelector('#cb-year').value,
        title: container.querySelector('#cb-title').value,
        publication: container.querySelector('#cb-pub').value,
        volume: container.querySelector('#cb-vol').value,
        pages: container.querySelector('#cb-pages').value,
        url: container.querySelector('#cb-url').value
      };
      const updated = formatCitation(builderDraft, citationStyle, 1);
      customEditedCitation = updated.plain;
      container.querySelector('#live-cite-html').innerHTML = updated.html;
      container.querySelector('#live-cite-intext').textContent = updated.inText;
      container.querySelector('#editable-cite-textarea').value = customEditedCitation;
    };

    ['cb-type', 'cb-authors', 'cb-year', 'cb-title', 'cb-pub', 'cb-vol', 'cb-pages', 'cb-url'].forEach((id) => {
      const el = container.querySelector(`#${id}`);
      if (el) el.addEventListener('input', syncLive);
      if (el && el.tagName === 'SELECT') el.addEventListener('change', syncLive);
    });

    container.querySelector('#editable-cite-textarea').addEventListener('input', (e) => {
      customEditedCitation = e.target.value;
    });

    container.querySelectorAll('[data-cstyle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        citationStyle = btn.getAttribute('data-cstyle');
        customEditedCitation = formatCitation(builderDraft, citationStyle, 1).plain;
        renderCitationsTab(container);
      });
    });

    container.querySelector('#copy-live-cite-btn').addEventListener('click', () => {
      copyText(customEditedCitation || formatCitation(builderDraft, citationStyle, 1).plain, `${citationStyle} reference copied!`);
    });

    container.querySelector('#reset-cite-edit-btn').addEventListener('click', () => {
      customEditedCitation = formatCitation(builderDraft, citationStyle, 1).plain;
      container.querySelector('#editable-cite-textarea').value = customEditedCitation;
      Utils.showToast('Reset to automatic format');
    });

    container.querySelector('#copy-intext-btn').addEventListener('click', () => {
      copyText(formatCitation(builderDraft, citationStyle, 1).inText, 'In-text citation copied!');
    });

    container.querySelector('#citation-builder-form').addEventListener('submit', (e) => {
      e.preventDefault();
      Store.update((s) => {
        if (!s.wsResearch) s.wsResearch = { sources: [] };
        s.wsResearch.sources.unshift({
          ...builderDraft,
          id: `rs_${Date.now()}`,
          tag: `${citationStyle} Ref`,
          status: 'Cited',
          notes: ''
        });
      });
      Utils.showToast(`Saved reference to Reference Manager!`);
      setTab('references');
    });
  }

  /* ========================================================================
     TAB 3: REFERENCE MANAGER (STORED BIBLIOGRAPHIES & COLLECTIONS)
     ======================================================================== */
  function renderReferenceManagerTab(container) {
    const sources = (Store.getState().wsResearch && Store.getState().wsResearch.sources) || [];
    const tags = Array.from(new Set(sources.map((s) => s.tag || 'General')));

    const filtered = [...sources]
      .filter((s) => {
        if (refTagFilter !== 'all' && (s.tag || 'General') !== refTagFilter) return false;
        if (refQuery.trim()) {
          const hay = `${s.authors} ${s.title} ${s.publication} ${s.year} ${s.tag}`.toLowerCase();
          if (!hay.includes(refQuery.trim().toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) => (a.authors || '').localeCompare(b.authors || ''));

    container.innerHTML = `
      <section class="surface-card widget-card">
        <div class="section-header-row">
          <div>
            <h3 class="section-title">Reference Manager &amp; Bibliography Vault</h3>
            <span class="optional-tag">Auto-alphabetized bibliography (${filtered.length} sources) • exportable in ${citationStyle}</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <div class="citation-style-tabs" role="tablist">
              ${CITATION_STYLES.map((st) => `
                <button type="button" class="citation-style-btn ${citationStyle === st ? 'active' : ''}" data-ref-style="${st}">${st}</button>
              `).join('')}
            </div>
            <button type="button" id="copy-all-bib-btn" class="btn btn-secondary btn-sm">Copy All</button>
            <button type="button" id="export-bib-btn" class="btn btn-primary btn-sm">Export Bibliography (.TXT)</button>
          </div>
        </div>

        <div class="source-filter-bar" style="margin-top:10px;">
          <div class="filter-pills">
            <button type="button" class="filter-pill ${refTagFilter === 'all' ? 'active' : ''}" data-ref-tag="all">All Collections</button>
            ${tags.map((t) => `
              <button type="button" class="filter-pill ${refTagFilter === t ? 'active' : ''}" data-ref-tag="${Utils.esc(t)}">${Utils.esc(t)}</button>
            `).join('')}
          </div>
          <input id="ref-search-inp" type="search" class="form-input" style="max-width:240px;" placeholder="Filter bibliography..." value="${Utils.esc(refQuery)}" />
        </div>

        <div class="source-list">
          ${filtered.length === 0 ? `
            <div class="priority-empty">No references match your filter. Add sources in Literature Organizer or Citation Generator.</div>
          ` : filtered.map((src, idx) => {
            const formatted = formatCitation(src, citationStyle, idx + 1);
            return `
              <div class="bib-entry">
                <div style="min-width:0;flex:1;">
                  <div class="citation-hanging">${formatted.html}</div>
                  <div style="font-family:var(--font-sans);font-size:0.72rem;color:var(--text-muted);margin-top:5px;display:flex;gap:8px;align-items:center;">
                    <span class="badge badge-academics">${Utils.esc(src.tag || 'General')}</span>
                    <span>In-text: <strong>${Utils.esc(formatted.inText)}</strong></span>
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0;">
                  <button type="button" class="btn btn-secondary btn-xs" data-copy-bib="${src.id}">Copy</button>
                  <button type="button" class="row-del-btn" data-del-ref="${src.id}" aria-label="Remove reference">&#10005;</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;

    container.querySelectorAll('[data-ref-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        citationStyle = btn.getAttribute('data-ref-style');
        renderReferenceManagerTab(container);
      });
    });

    container.querySelectorAll('[data-ref-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        refTagFilter = btn.getAttribute('data-ref-tag');
        renderReferenceManagerTab(container);
      });
    });

    container.querySelector('#ref-search-inp').addEventListener('input', (e) => {
      refQuery = e.target.value;
      renderReferenceManagerTab(container);
    });

    container.querySelectorAll('[data-copy-bib]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = filtered.findIndex((x) => x.id === btn.getAttribute('data-copy-bib'));
        if (idx >= 0) copyText(formatCitation(filtered[idx], citationStyle, idx + 1).plain, `${citationStyle} reference copied!`);
      });
    });

    container.querySelectorAll('[data-del-ref]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-ref');
        Store.update((s) => {
          s.wsResearch.sources = (s.wsResearch.sources || []).filter((x) => x.id !== id);
        });
        Utils.showToast('Removed from Reference Manager');
        render();
      });
    });

    container.querySelector('#copy-all-bib-btn').addEventListener('click', () => {
      const text = filtered.map((s, i) => formatCitation(s, citationStyle, i + 1).plain).join('\n\n');
      copyText(text, `Copied all ${filtered.length} ${citationStyle} references!`);
    });

    container.querySelector('#export-bib-btn').addEventListener('click', () => {
      const header = `BIBLIOGRAPHY (${citationStyle} Format)\n\n`;
      const body = filtered.map((s, i) => formatCitation(s, citationStyle, i + 1).plain).join('\n\n');
      Utils.downloadFile(`acadia-${citationStyle.toLowerCase()}-bibliography.txt`, header + body, 'text/plain;charset=utf-8');
      Utils.showToast(`Exported ${citationStyle} bibliography (.txt)`);
    });
  }

  /* ========================================================================
     TAB 4: THESIS & CAPSTONE TRACKER (CHAPTERS, REQUIREMENTS, DEADLINES & REVISIONS)
     ======================================================================== */
  function renderThesisTab(container) {
    const thesis = Store.getState().wsThesis || { chapters: [], requirements: [] };
    const chapters = thesis.chapters || [];
    const reqs = thesis.requirements || [];
    const metrics = Store.getComputedMetrics();
    const approvedCount = chapters.filter((c) => c.status === 'Approved').length;
    const reqDoneCount = reqs.filter((r) => r.done).length;

    container.innerHTML = `
      <section class="surface-card thesis-summary-banner">
        <div style="flex:1;min-width:220px;">
          <span class="badge badge-milestones">Synced to Dashboard Learning Progress</span>
          <h3 class="section-title" style="margin-top:6px;">Thesis &amp; Capstone Milestone Tracker</h3>
          <p style="font-size:0.82rem;color:var(--text-secondary);margin-top:2px;">
            ${approvedCount} of ${chapters.length} chapters approved &middot; ${reqDoneCount} of ${reqs.length} submission requirements completed.
          </p>
          <div class="progress-track" style="margin-top:10px;max-width:460px;">
            <div class="progress-fill" style="width:${metrics.thesisPct}%;"></div>
          </div>
        </div>
        <div style="text-align:right;">
          <div class="thesis-pct-big">${metrics.thesisPct}%</div>
          <div style="font-size:0.74rem;color:var(--text-muted);font-weight:600;">Overall Milestone Score</div>
        </div>
      </section>

      <div class="thesis-workspace-grid">
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Chapters, Deadlines &amp; Revision Notes</h3>
            <span class="badge badge-brand">${chapters.length} Chapters</span>
          </div>
          <div class="thesis-chapters-list">
            ${chapters.length === 0 ? `
              <div class="priority-empty">No thesis or capstone chapters added yet. Add your first chapter below!</div>
            ` : chapters.map((ch) => `
              <div class="thesis-chapter-row">
                <div class="thesis-chapter-top">
                  <div>
                    <div class="thesis-chapter-title">${Utils.esc(ch.name)}</div>
                    <div class="thesis-chapter-meta">Deadline: ${Utils.esc(ch.due)}</div>
                  </div>
                  <select class="form-select" style="width:auto;" data-ch-status="${ch.id}" aria-label="Status for ${Utils.esc(ch.name)}">
                    ${THESIS_STATUSES.map((st) => `<option value="${st}" ${ch.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                  </select>
                </div>
                <div class="thesis-rev-row">
                  <input type="text" class="form-input" data-ch-note="${ch.id}" value="${Utils.esc(ch.notes || '')}" placeholder="Log adviser feedback or revision checkpoint..." aria-label="Revision note for ${Utils.esc(ch.name)}" />
                </div>
              </div>
            `).join('')}
          </div>

          <form id="add-chapter-form" class="thesis-add-chapter-form">
            <input id="new-ch-name" type="text" class="form-input" placeholder="e.g. Chapter 1: Introduction & Background" required />
            <input id="new-ch-due" type="text" class="form-input" placeholder="Deadline (e.g. Nov 20)" />
            <button type="submit" class="btn btn-primary btn-sm">+ Add Chapter</button>
          </form>
        </section>

        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Defense &amp; Capstone Requirements</h3>
            <span class="badge badge-savings">${reqDoneCount}/${reqs.length}</span>
          </div>

          <div class="req-list">
            ${reqs.map((req) => `
              <div class="req-item ${req.done ? 'done' : ''}">
                <button type="button" class="row-check-btn" data-toggle-req="${req.id}" aria-label="Toggle requirement" style="${req.done ? 'background:var(--accent-finance-pos);border-color:var(--accent-finance-pos);' : ''}">
                  ${req.done ? Utils.getIcon('check') : ''}
                </button>
                <span style="flex:1;">${Utils.esc(req.label)}</span>
                <button type="button" class="row-del-btn" data-del-req="${req.id}" aria-label="Delete requirement">&#10005;</button>
              </div>
            `).join('')}
          </div>

          <form id="add-req-form" style="display:flex;gap:8px;">
            <input id="new-req-inp" type="text" class="form-input" placeholder="Add defense requirement..." required />
            <button type="submit" class="btn btn-primary btn-sm">Add</button>
          </form>
        </section>
      </div>
    `;

    container.querySelectorAll('[data-ch-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const id = sel.getAttribute('data-ch-status');
        Store.update((s) => {
          const hit = (s.wsThesis.chapters || []).find((c) => c.id === id);
          if (hit) hit.status = sel.value;
        });
        Utils.showToast(`Chapter updated to "${sel.value}"`);
        render();
      });
    });

    container.querySelectorAll('[data-ch-note]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const id = inp.getAttribute('data-ch-note');
        Store.update((s) => {
          const hit = (s.wsThesis.chapters || []).find((c) => c.id === id);
          if (hit) hit.notes = inp.value.trim();
        });
        Utils.showToast('Revision note saved');
      });
    });

    container.querySelectorAll('[data-toggle-req]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-toggle-req');
        Store.update((s) => {
          const r = (s.wsThesis.requirements || []).find((x) => x.id === id);
          if (r) r.done = !r.done;
        });
        renderThesisTab(container);
      });
    });

    container.querySelectorAll('[data-del-req]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-req');
        Store.update((s) => {
          s.wsThesis.requirements = (s.wsThesis.requirements || []).filter((x) => x.id !== id);
        });
        renderThesisTab(container);
      });
    });

    const addChForm = container.querySelector('#add-chapter-form');
    if (addChForm) {
      addChForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = container.querySelector('#new-ch-name').value.trim();
        const due = container.querySelector('#new-ch-due').value.trim() || 'TBA';
        if (!name) return;
        Store.update((s) => {
          if (!s.wsThesis.chapters) s.wsThesis.chapters = [];
          s.wsThesis.chapters.push({ id: Utils.uid('ch'), name, status: 'Not Started', due, notes: '' });
        });
        Utils.showToast(`Added "${name}"`);
        render();
      });
    }

    container.querySelector('#add-req-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const label = container.querySelector('#new-req-inp').value.trim();
      if (!label) return;
      Store.update((s) => {
        if (!s.wsThesis.requirements) s.wsThesis.requirements = [];
        s.wsThesis.requirements.push({ id: Utils.uid('rq'), label, done: false });
      });
      Utils.showToast('Requirement added');
      renderThesisTab(container);
    });
  }

  render();
  window.addEventListener('acadia:statechange', render);
})();
