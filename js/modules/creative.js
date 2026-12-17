/* ==========================================================================
   CREATIVE & PRODUCTIVITY STUDIO — Strictly Aligned to Spec B.6 (All 9 Tools)
   My Projects · Document Creator · Presentation Creator · Spreadsheet Creator
   Digital Art Studio (ibisPaint Layers) · Graphic Design Studio (Drag & Drop)
   Whiteboard · Diagram & Flowchart Creator · File Import & Export
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  Shell.init({
    basePath: '..',
    activePage: 'creative',
    breadcrumb: 'Workspaces',
    pageTitle: 'Creative & Productivity Studio'
  });

  const root = document.getElementById('creative-root');
  if (!root) return;

  const VALID_TABS = ['projects', 'docs', 'slides', 'sheets', 'art', 'design', 'whiteboard', 'diagrams'];
  let activeTab = resolveTabFromHash();

  /* Projects Hub state */
  let projFilter = 'all';
  let projQuery = '';

  /* Document Creator state */
  let activeDocId = null;

  /* Presentation Creator state */
  let activeSlideIdx = 0;
  let slideTheme = 'blueprint';
  let presentOpen = false;

  /* Spreadsheet Creator state */
  let activeSheetId = null;
  let selectedCell = { r: 0, c: 0 };
  let showFormulas = false;

  /* Digital Art Studio (Multi-Layer Canvas) state */
  let artTitle = 'Botanical Cell Study Illustration';
  let artTool = 'ink'; // pencil | ink | airbrush | marker | eraser
  let artColor = '#25284A';
  let artSize = 5;
  let artOpacity = 100;
  let artLayers = [
    { id: 'lay-1', name: 'Background Layer', visible: true, opacity: 100, dataUrl: '' },
    { id: 'lay-2', name: 'Sketch Layer', visible: true, opacity: 85, dataUrl: '' },
    { id: 'lay-3', name: 'Lineart & Color', visible: true, opacity: 100, dataUrl: '' }
  ];
  let activeArtLayerId = 'lay-3';
  let artUndoStack = [];
  let artCanvasRefs = {};

  /* Graphic Design Studio state */
  let activeDesignId = null;
  let selectedDesignElId = null;

  /* Whiteboard state */
  let wbTool = 'pen'; // pen | highlighter | eraser
  let wbColor = '#25284A';
  let wbWidth = 3;
  let wbMathGrid = false;
  let wbSnapshot = '';
  let wbUndoStack = [];
  let wbStickies = [
    { id: 'st1', x: 32, y: 26, text: 'Brainstorm: Map thesis chapters into 3 visual slides!' }
  ];

  /* Diagram Creator state */
  let activeDiagramId = null;
  let selectedDiagNodeId = null;

  function resolveTabFromHash() {
    const h = window.location.hash.replace(/^#/, '');
    if (VALID_TABS.includes(h)) return h;
    return 'projects';
  }

  function ensureCreativeData() {
    const st = Store.getState();
    const cr = st.wsCreative || {};
    if (!Array.isArray(cr.docs) || !Array.isArray(cr.slides) || !Array.isArray(cr.spreadsheets) || !Array.isArray(cr.designs) || !Array.isArray(cr.diagrams) || !Array.isArray(cr.artworks)) {
      Store.update((s) => {
        s.wsCreative = s.wsCreative || {};
        if (!Array.isArray(s.wsCreative.docs)) s.wsCreative.docs = [];
        if (!Array.isArray(s.wsCreative.slides)) s.wsCreative.slides = [];
        if (!Array.isArray(s.wsCreative.spreadsheets)) s.wsCreative.spreadsheets = [];
        if (!Array.isArray(s.wsCreative.designs)) s.wsCreative.designs = [];
        if (!Array.isArray(s.wsCreative.diagrams)) s.wsCreative.diagrams = [];
        if (!Array.isArray(s.wsCreative.artworks)) s.wsCreative.artworks = [];
      });
    }
    return Store.getState().wsCreative;
  }

  function snapshotArtLayersBeforeLeave() {
    if (activeTab !== 'art') return;
    artLayers.forEach((lay) => {
      const cv = artCanvasRefs[lay.id];
      if (cv) {
        try { lay.dataUrl = cv.toDataURL('image/png'); } catch (e) { /* noop */ }
      }
    });
  }

  function snapshotWhiteboardBeforeLeave() {
    if (activeTab !== 'whiteboard') return;
    const cv = document.getElementById('acadia-whiteboard-canvas');
    if (cv) {
      try { wbSnapshot = cv.toDataURL('image/png'); } catch (e) { /* noop */ }
    }
  }

  function setTab(tab) {
    if (!VALID_TABS.includes(tab)) tab = 'projects';
    snapshotArtLayersBeforeLeave();
    snapshotWhiteboardBeforeLeave();
    activeTab = tab;
    const targetHash = tab === 'projects' ? '' : `#${tab}`;
    if (window.location.hash !== targetHash) {
      history.replaceState(null, '', targetHash || window.location.pathname);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    render();
  }

  window.addEventListener('hashchange', () => {
    const next = resolveTabFromHash();
    if (next !== activeTab) {
      snapshotArtLayersBeforeLeave();
      snapshotWhiteboardBeforeLeave();
      activeTab = next;
      render();
    }
  });

  /* Universal File Import Handler */
  function handleUniversalImport(file) {
    if (!file) return;
    const name = file.name || 'Imported File';
    const baseName = name.replace(/\.[^/.]+$/, '');
    const ext = (name.split('.').pop() || '').toLowerCase();

    if (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp') {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        Store.update((s) => {
          s.wsCreative.artworks.unshift({ id: Utils.uid('art'), title: baseName, updated: 'Imported Image', previewDataUrl: dataUrl });
        });
        artTitle = baseName;
        artLayers[0].dataUrl = dataUrl;
        Utils.showToast(`Imported "${name}" into Digital Art Studio & My Projects`);
        setTab('art');
      };
      reader.readAsDataURL(file);
      return;
    }

    if (ext === 'csv') {
      const reader = new FileReader();
      reader.onload = () => {
        const lines = String(reader.result || '').trim().split(/\r?\n/).filter(Boolean);
        if (lines.length === 0) return;
        const parsed = lines.map((line) => line.split(',').map((c) => c.replace(/^"|"$/g, '').trim()));
        const cols = parsed[0];
        const rows = parsed.slice(1).length > 0 ? parsed.slice(1) : [cols.map(() => '')];
        const newId = Utils.uid('sh');
        Store.update((s) => {
          s.wsCreative.spreadsheets.unshift({ id: newId, title: baseName, updated: 'Imported CSV', cols, rows });
        });
        activeSheetId = newId;
        Utils.showToast(`Imported "${name}" into Spreadsheet Creator`);
        setTab('sheets');
      };
      reader.readAsText(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const htmlBody = ext === 'html' || ext === 'htm' || ext === 'doc'
        ? raw
        : raw.split(/\n{2,}/).map((p) => `<p>${Utils.esc(p.trim())}</p>`).join('');
      const newId = Utils.uid('doc');
      Store.update((s) => {
        s.wsCreative.docs.unshift({ id: newId, title: baseName, template: 'Imported File', updated: 'Imported Just Now', body: htmlBody || '<p></p>' });
      });
      activeDocId = newId;
      Utils.showToast(`Imported "${name}" into Document Creator`);
      setTab('docs');
    };
    reader.readAsText(file);
  }

  const TAB_FEATURE_MAP = {
    projects: 'creative_docs',
    docs: 'creative_docs',
    whiteboard: 'creative_whiteboard',
    slides: 'creative_slides',
    sheets: 'creative_sheets',
    diagrams: 'creative_diagrams',
    art: 'creative_art',
    design: 'creative_design'
  };

  function render() {
    ensureCreativeData();
    const storage = Store.getStorageInfo();
    const curPlan = Store.getCurrentPlan();

    root.innerHTML = `
      <div class="view-animate">
        <div class="ws-command-bar">
          <div class="ws-title-block">
            <div class="ws-title-meta">
              <span class="badge badge-academics">${storage.usedMb} MB / ${storage.limitGb} GB Cloud Storage</span>
              <span class="badge badge-neutral">${Utils.esc(curPlan.name)}</span>
            </div>
            <h2>All-in-One Creation &amp; File Hub</h2>
            <p>Draft papers, design presentations and graphics, analyze spreadsheets, draw with layers, and export all outputs in one place.</p>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              ${Utils.icon('upload', 15)} Import File
              <input id="studio-universal-import" type="file" accept=".txt,.md,.html,.doc,.docx,.csv,.png,.jpg,.jpeg" class="hidden" />
            </label>
            <button type="button" id="studio-quick-new-doc" class="btn btn-cta-gradient btn-sm">+ New Output</button>
          </div>
        </div>

        <nav class="studio-tool-strip" role="tablist" aria-label="Creative Studio Tools">
          <button type="button" class="studio-tool-btn ${activeTab === 'projects' ? 'active' : ''}" data-ctab="projects">${Utils.icon('folder', 15)} My Projects</button>
          <button type="button" class="studio-tool-btn ${activeTab === 'docs' ? 'active' : ''}" data-ctab="docs">${Utils.icon('document', 15)} Documents</button>
          <button type="button" class="studio-tool-btn ${activeTab === 'slides' ? 'active' : ''}" data-ctab="slides">${Utils.icon('creativeStudio', 15)} Presentations ${!Store.hasAccess('creative_slides') ? '<span class="tab-lock-pill">🔒 Plus</span>' : ''}</button>
          <button type="button" class="studio-tool-btn ${activeTab === 'sheets' ? 'active' : ''}" data-ctab="sheets">${Utils.icon('table', 15)} Spreadsheets ${!Store.hasAccess('creative_sheets') ? '<span class="tab-lock-pill">🔒 Plus</span>' : ''}</button>
          <button type="button" class="studio-tool-btn ${activeTab === 'art' ? 'active' : ''}" data-ctab="art">${Utils.icon('brush', 15)} Digital Art ${!Store.hasAccess('creative_art') ? '<span class="tab-lock-pill">🔒 Pro</span>' : ''}</button>
          <button type="button" class="studio-tool-btn ${activeTab === 'design' ? 'active' : ''}" data-ctab="design">${Utils.icon('sparkle', 15)} Graphic Design ${!Store.hasAccess('creative_design') ? '<span class="tab-lock-pill">🔒 Pro</span>' : ''}</button>
          <button type="button" class="studio-tool-btn ${activeTab === 'whiteboard' ? 'active' : ''}" data-ctab="whiteboard">${Utils.icon('edit', 15)} Whiteboard</button>
          <button type="button" class="studio-tool-btn ${activeTab === 'diagrams' ? 'active' : ''}" data-ctab="diagrams">${Utils.icon('chart', 15)} Diagrams ${!Store.hasAccess('creative_diagrams') ? '<span class="tab-lock-pill">🔒 Plus</span>' : ''}</button>
        </nav>

        <div id="creative-tab-body"></div>
      </div>
    `;

    root.querySelectorAll('[data-ctab]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-ctab')));
    });

    const impInput = document.getElementById('studio-universal-import');
    if (impInput) {
      impInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) handleUniversalImport(e.target.files[0]);
      });
    }

    document.getElementById('studio-quick-new-doc').addEventListener('click', () => setTab('projects'));

    const body = document.getElementById('creative-tab-body');
    const reqFeat = TAB_FEATURE_MAP[activeTab] || 'creative_docs';
    if (!Store.hasAccess(reqFeat)) {
      const titles = {
        slides: 'Presentation Creator (Templates, Layouts & Transitions)',
        sheets: 'Spreadsheet Creator (Live Formulas & Auto Charts)',
        diagrams: 'Diagram & Flowchart Creator',
        art: 'Digital Art Studio (ibisPaint-Style Multi-Layer Canvas)',
        design: 'Graphic Design Studio & Premium Templates'
      };
      body.innerHTML = Shell.renderLockGate({
        featureKey: reqFeat,
        title: titles[activeTab] || 'Upgrade Creative Studio',
        description: 'Unlock this studio tool and expand your cloud storage capacity by upgrading your Acadia Student Plan.'
      });
      Shell.bindLockGateActions(body);
      return;
    }

    if (activeTab === 'projects') renderProjectsHub(body);
    else if (activeTab === 'docs') renderDocsTab(body);
    else if (activeTab === 'slides') renderSlidesTab(body);
    else if (activeTab === 'sheets') renderSheetsTab(body);
    else if (activeTab === 'art') renderDigitalArtTab(body);
    else if (activeTab === 'design') renderGraphicDesignTab(body);
    else if (activeTab === 'whiteboard') renderWhiteboardTab(body);
    else renderDiagramsTab(body);
  }

  /* ========================================================================
     TOOL 1: MY PROJECTS (CENTRALIZED PERSONAL WORKSPACE)
     ======================================================================== */
  function renderProjectsHub(container) {
    const cr = ensureCreativeData();
    const allItems = [
      ...(cr.docs || []).map((d) => ({ id: d.id, type: 'Document', tab: 'docs', badge: 'DOCX / PDF', title: d.title, meta: `${d.template || 'Document'} · ${d.updated}`, previewText: (d.body || '').replace(/<[^>]+>/g, ' ').slice(0, 88) })),
      ...((cr.slides || []).length > 0 ? [{ id: 'deck-main', type: 'Presentation', tab: 'slides', badge: 'PPTX / PDF', title: `Acadia Slide Deck (${cr.slides.length} slides)`, meta: 'Customizable Slides & Transitions', previewText: cr.slides[0].title }] : []),
      ...(cr.spreadsheets || []).map((sh) => ({ id: sh.id, type: 'Spreadsheet', tab: 'sheets', badge: 'XLSX / CSV', title: sh.title, meta: `${(sh.rows || []).length} rows · ${sh.updated}`, previewText: `Columns: ${(sh.cols || []).join(', ')}` })),
      ...(cr.artworks || []).map((a) => ({ id: a.id, type: 'Digital Art', tab: 'art', badge: 'PNG / JPG', title: a.title, meta: a.updated || 'Layered Canvas', previewImg: a.previewDataUrl || '', previewText: 'Multi-layer ibisPaint-style illustration canvas' })),
      ...(cr.designs || []).map((ds) => ({ id: ds.id, type: 'Graphic Design', tab: 'design', badge: 'PNG / JPG / PDF', title: ds.title, meta: `${ds.format || 'Poster'} · ${ds.updated}`, previewText: `${(ds.elements || []).length} editable drag-and-drop elements` })),
      ...(cr.diagrams || []).map((dg) => ({ id: dg.id, type: 'Diagram', tab: 'diagrams', badge: 'PNG / PDF', title: dg.title, meta: `${dg.kind || 'Flowchart'} · ${dg.updated}`, previewText: `${(dg.nodes || []).length} nodes & ${(dg.edges || []).length} connections` }))
    ];

    const filtered = allItems.filter((item) => {
      if (projFilter !== 'all' && item.type !== projFilter) return false;
      if (projQuery.trim() && !`${item.title} ${item.type} ${item.meta}`.toLowerCase().includes(projQuery.trim().toLowerCase())) return false;
      return true;
    });

    container.innerHTML = `
      <div class="proj-create-grid">
        <button type="button" class="proj-create-tile" data-new-tool="docs">${Utils.icon('document', 20)}<strong>+ Document</strong></button>
        <button type="button" class="proj-create-tile" data-new-tool="slides">${Utils.icon('creativeStudio', 20)}<strong>+ Presentation</strong></button>
        <button type="button" class="proj-create-tile" data-new-tool="sheets">${Utils.icon('table', 20)}<strong>+ Spreadsheet</strong></button>
        <button type="button" class="proj-create-tile" data-new-tool="art">${Utils.icon('brush', 20)}<strong>+ Digital Art</strong></button>
        <button type="button" class="proj-create-tile" data-new-tool="design">${Utils.icon('sparkle', 20)}<strong>+ Graphic Design</strong></button>
        <button type="button" class="proj-create-tile" data-new-tool="whiteboard">${Utils.icon('edit', 20)}<strong>+ Whiteboard</strong></button>
        <button type="button" class="proj-create-tile" data-new-tool="diagrams">${Utils.icon('chart', 20)}<strong>+ Diagram</strong></button>
      </div>

      <section class="surface-card widget-card">
        <div class="section-header-row" style="flex-wrap:wrap;gap:10px;">
          <div>
            <h3 class="section-title">My Projects (${filtered.length})</h3>
            <span class="optional-tag">All created academic and creative outputs stored in your workspace</span>
          </div>
          <div class="proj-filter-controls">
            <div class="filter-pills">
              ${['all', 'Document', 'Presentation', 'Spreadsheet', 'Digital Art', 'Graphic Design', 'Diagram'].map((f) => `
                <button type="button" class="filter-pill ${projFilter === f ? 'active' : ''}" data-pfilter="${f}">${f === 'all' ? 'All' : f}</button>
              `).join('')}
            </div>
            <input id="proj-search-inp" type="search" class="form-input" style="max-width:210px;" placeholder="Search projects..." value="${Utils.esc(projQuery)}" />
          </div>
        </div>

        <div class="proj-gallery-grid" style="margin-top:var(--space-gap);">
          ${filtered.length === 0 ? `
            <div class="priority-empty" style="grid-column:1 / -1;">No projects match your filter. Click any tool above to create a new output.</div>
          ` : filtered.map((item) => `
            <article class="proj-card">
              <div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;">
                  <span class="badge badge-brand">${Utils.esc(item.type)}</span>
                  <span class="badge badge-neutral">${Utils.esc(item.badge)}</span>
                </div>
                <div class="proj-card-preview">
                  ${item.previewImg ? `<img src="${item.previewImg}" alt="${Utils.esc(item.title)}" />` : `<span>${Utils.esc(item.previewText)}</span>`}
                </div>
                <h4 style="font-size:0.88rem;font-weight:700;color:var(--text-primary);margin-top:9px;">${Utils.esc(item.title)}</h4>
                <div class="optional-tag" style="margin-top:2px;">${Utils.esc(item.meta)}</div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:8px;border-top:1px solid var(--border-subtle);">
                <button type="button" class="btn btn-primary btn-xs" data-open-proj="${item.tab}|${item.id}">Open in Studio →</button>
                ${item.id !== 'deck-main' ? `<button type="button" class="row-del-btn" data-del-proj="${item.type}|${item.id}" aria-label="Delete project">✕</button>` : ''}
              </div>
            </article>
          `).join('')}
        </div>
      </section>
    `;

    container.querySelectorAll('[data-new-tool]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-new-tool')));
    });

    container.querySelectorAll('[data-pfilter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        projFilter = btn.getAttribute('data-pfilter');
        renderProjectsHub(container);
      });
    });

    document.getElementById('proj-search-inp').addEventListener('input', (e) => {
      projQuery = e.target.value;
      renderProjectsHub(container);
    });

    container.querySelectorAll('[data-open-proj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [tab, id] = btn.getAttribute('data-open-proj').split('|');
        if (tab === 'docs') activeDocId = id;
        else if (tab === 'sheets') activeSheetId = id;
        else if (tab === 'design') activeDesignId = id;
        else if (tab === 'diagrams') activeDiagramId = id;
        setTab(tab);
      });
    });

    container.querySelectorAll('[data-del-proj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [type, id] = btn.getAttribute('data-del-proj').split('|');
        Store.update((s) => {
          if (type === 'Document') s.wsCreative.docs = s.wsCreative.docs.filter((x) => x.id !== id);
          else if (type === 'Spreadsheet') s.wsCreative.spreadsheets = s.wsCreative.spreadsheets.filter((x) => x.id !== id);
          else if (type === 'Digital Art') s.wsCreative.artworks = s.wsCreative.artworks.filter((x) => x.id !== id);
          else if (type === 'Graphic Design') s.wsCreative.designs = s.wsCreative.designs.filter((x) => x.id !== id);
          else if (type === 'Diagram') s.wsCreative.diagrams = s.wsCreative.diagrams.filter((x) => x.id !== id);
        });
        Utils.showToast('Project removed from My Projects');
        renderProjectsHub(container);
      });
    });
  }

  /* ========================================================================
     TOOL 2: DOCUMENT CREATOR (DOCX / PDF EXPORT + FORMATTING)
     ======================================================================== */
  function renderDocsTab(container) {
    const docs = ensureCreativeData().docs || [];
    if (!activeDocId || !docs.some((d) => d.id === activeDocId)) {
      activeDocId = docs[0] ? docs[0].id : null;
    }
    const activeDoc = docs.find((d) => d.id === activeDocId);

    container.innerHTML = `
      <div class="studio-docs-layout">
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Documents</h3>
            <button type="button" id="new-doc-btn" class="btn btn-primary btn-xs">+ New</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
            <button type="button" class="tool-chip-btn" data-doc-tpl="paper">Research Paper</button>
            <button type="button" class="tool-chip-btn" data-doc-tpl="lab">Lab Report</button>
            <button type="button" class="tool-chip-btn" data-doc-tpl="essay">Essay</button>
          </div>
          <div class="studio-list">
            ${docs.map((d) => `
              <button type="button" class="studio-doc-item ${d.id === activeDocId ? 'active' : ''}" data-pick-doc="${d.id}">
                <strong>${Utils.esc(d.title)}</strong>
                <span>${Utils.esc(d.template || 'Draft')} · ${Utils.esc(d.updated)}</span>
              </button>
            `).join('')}
          </div>
        </section>

        <section class="surface-card widget-card">
          ${activeDoc ? `
            <div class="doc-toolbar">
              <div class="doc-fmt-group">
                <button type="button" class="doc-fmt-btn" data-dcmd="bold">B</button>
                <button type="button" class="doc-fmt-btn" data-dcmd="italic"><em>I</em></button>
                <button type="button" class="doc-fmt-btn" data-dcmd="underline"><u>U</u></button>
                <button type="button" class="doc-fmt-btn" data-dcmd="formatBlock|H2">H2</button>
                <button type="button" class="doc-fmt-btn" data-dcmd="formatBlock|H3">H3</button>
                <button type="button" class="doc-fmt-btn" data-dcmd="insertUnorderedList">&bull; List</button>
                <button type="button" class="doc-fmt-btn" data-dcmd="insertOrderedList">1. List</button>
                <button type="button" class="doc-fmt-btn" data-dcmd="formatBlock|BLOCKQUOTE">Quote</button>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <span id="doc-wc-badge" class="badge badge-neutral">0 words</span>
                <button type="button" id="export-docx-btn" class="btn btn-primary btn-xs">Export DOCX</button>
                <button type="button" id="export-doc-pdf-btn" class="btn btn-secondary btn-xs">Print / PDF</button>
              </div>
            </div>

            <div class="form-group" style="margin-bottom:10px;">
              <input id="doc-title-input" type="text" class="form-input" value="${Utils.esc(activeDoc.title)}" aria-label="Document title" />
            </div>

            <div id="doc-editor-sheet" class="doc-editor-sheet" contenteditable="true" aria-label="Document editor">${activeDoc.body}</div>
          ` : `<div class="priority-empty">Click + New to create a document.</div>`}
        </section>
      </div>
    `;

    const createFromTemplate = (tpl) => {
      const map = {
        paper: { title: 'Research Paper Draft', template: 'Research Paper', body: '<h2>Title &amp; Abstract</h2><p>State your core research objective and methodology clearly.</p><h3>1. Introduction</h3><p>Background and problem statement...</p>' },
        lab: { title: 'Laboratory Experiment Report', template: 'Lab Report', body: '<h2>Objective</h2><p>Outline the experiment goal and apparatus.</p><h3>Results &amp; Discussion</h3><ul><li>Observation 1</li><li>Observation 2</li></ul>' },
        essay: { title: 'Academic Essay', template: 'Essay', body: '<h2>Thesis Statement</h2><p>Introduce your main argument...</p><h3>Supporting Evidence</h3><p>Elaborate with citations from Research Workspace.</p>' }
      };
      const cfg = map[tpl] || map.essay;
      const newId = Utils.uid('doc');
      Store.update((s) => { s.wsCreative.docs.unshift({ id: newId, ...cfg, updated: 'Just now' }); });
      activeDocId = newId;
      Utils.showToast(`Created ${cfg.template}`);
      renderDocsTab(container);
    };

    document.getElementById('new-doc-btn').addEventListener('click', () => createFromTemplate('essay'));
    container.querySelectorAll('[data-doc-tpl]').forEach((b) => b.addEventListener('click', () => createFromTemplate(b.getAttribute('data-doc-tpl'))));
    container.querySelectorAll('[data-pick-doc]').forEach((b) => b.addEventListener('click', () => { activeDocId = b.getAttribute('data-pick-doc'); renderDocsTab(container); }));

    const sheet = document.getElementById('doc-editor-sheet');
    const titleInp = document.getElementById('doc-title-input');
    const wcBadge = document.getElementById('doc-wc-badge');
    if (sheet && activeDoc) {
      const updateWC = () => {
        const words = (sheet.textContent || '').trim().split(/\s+/).filter(Boolean).length;
        if (wcBadge) wcBadge.textContent = `${words} words`;
      };
      updateWC();

      const persist = () => {
        Store.update((s) => {
          const hit = s.wsCreative.docs.find((d) => d.id === activeDoc.id);
          if (hit) {
            hit.title = (titleInp ? titleInp.value.trim() : '') || 'Untitled Document';
            hit.body = sheet.innerHTML;
            hit.updated = 'Saved just now';
          }
        });
        updateWC();
      };

      sheet.addEventListener('input', persist);
      if (titleInp) titleInp.addEventListener('change', () => { persist(); renderDocsTab(container); });

      container.querySelectorAll('[data-dcmd]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [cmd, val] = btn.getAttribute('data-dcmd').split('|');
          sheet.focus();
          document.execCommand(cmd, false, val || null);
          persist();
        });
      });

      document.getElementById('export-docx-btn').addEventListener('click', () => {
        const docHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'><head><meta charset='utf-8'><title>${Utils.esc(activeDoc.title)}</title></head><body><h1>${Utils.esc(activeDoc.title)}</h1>${sheet.innerHTML}</body></html>`;
        Utils.downloadFile(`${activeDoc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.doc`, docHtml, 'application/msword');
        Utils.showToast('Exported Word-compatible DOCX (.doc)');
      });

      document.getElementById('export-doc-pdf-btn').addEventListener('click', () => window.print());
    }
  }

  /* ========================================================================
     TOOL 3: PRESENTATION CREATOR (TEMPLATES, LAYOUTS, TRANSITIONS, IMAGES, PLAY)
     ======================================================================== */
  function buildSlideStageHtml(slide, idx, total, theme) {
    const animCls = slide.transition === 'slide' ? 'slide-anim-slide' : slide.transition === 'zoom' ? 'slide-anim-zoom' : 'slide-anim-fade';
    const layout = slide.layout || 'standard';
    const bulletsHtml = `<ul class="slide-stage-bullets">${(slide.bullets || []).map((b) => `<li>${Utils.esc(b)}</li>`).join('')}</ul>`;

    return `
      <div class="slide-stage-card theme-${theme} ${animCls}">
        <div>
          <span class="slide-stage-pill">${Utils.esc(slide.badge || 'ACADIA DECK')}</span>
          <div class="slide-stage-title">${Utils.esc(slide.title)}</div>
          <div class="slide-stage-sub">${Utils.esc(slide.subtitle || '')}</div>
          ${layout === 'two-col' ? `
            <div class="slide-stage-content-two">
              ${bulletsHtml}
              <div class="slide-stage-media">
                ${slide.imageUrl ? `<img src="${slide.imageUrl}" alt="Slide graphic" />` : '<span style="font-size:0.76rem;opacity:0.75;">Visual / Image Slot<br/>Upload an image in inspector →</span>'}
              </div>
            </div>
          ` : layout === 'stat' ? `
            <div style="display:flex;align-items:center;gap:18px;margin-top:12px;flex-wrap:wrap;">
              <div style="padding:14px 20px;border-radius:12px;background:rgba(107,69,176,0.16);border:1px solid rgba(107,69,176,0.35);">
                <div style="font-size:1.8rem;font-weight:850;line-height:1;">100%</div>
                <div style="font-size:0.72rem;opacity:0.8;margin-top:4px;">Unified Student Flow</div>
              </div>
              <div style="flex:1;min-width:200px;">${bulletsHtml}</div>
            </div>
          ` : bulletsHtml}
        </div>
        <div class="slide-stage-footer">
          <span>Acadia Presentation Studio · Transition: ${Utils.esc(slide.transition || 'fade')}</span>
          <span>Slide ${idx + 1} / ${total}</span>
        </div>
      </div>
    `;
  }

  function renderSlidesTab(container) {
    const slides = ensureCreativeData().slides || [];
    if (activeSlideIdx >= slides.length) activeSlideIdx = Math.max(0, slides.length - 1);
    const active = slides[activeSlideIdx];

    container.innerHTML = `
      <div class="slides-studio-layout">
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Slides (${slides.length})</h3>
            <button type="button" id="add-slide-btn" class="btn btn-primary btn-xs">+ Add</button>
          </div>
          <div class="studio-list">
            ${slides.map((sl, idx) => `
              <button type="button" class="slide-thumb-btn ${idx === activeSlideIdx ? 'active' : ''}" data-pick-slide="${idx}">
                <strong style="font-size:0.78rem;">${idx + 1}. ${Utils.esc(sl.title.slice(0, 26))}</strong>
                <span style="font-size:0.69rem;color:var(--text-muted);">${Utils.esc(sl.layout || 'standard')} · ${Utils.esc(sl.transition || 'fade')}</span>
              </button>
            `).join('')}
          </div>
        </section>

        <section class="surface-card widget-card">
          <div class="section-header-row" style="flex-wrap:wrap;gap:8px;">
            <div class="filter-pills">
              ${[['blueprint', 'Blueprint'], ['indigo', 'Indigo Night'], ['minimal', 'Minimal']].map(([k, lbl]) => `
                <button type="button" class="filter-pill ${slideTheme === k ? 'active' : ''}" data-sl-theme="${k}">${lbl}</button>
              `).join('')}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" id="play-slides-btn" class="btn btn-cta-gradient btn-xs">▶ Play Slideshow</button>
              <button type="button" id="export-pptx-btn" class="btn btn-primary btn-xs">Export PPTX Deck</button>
              <button type="button" id="export-slides-pdf" class="btn btn-secondary btn-xs">Print / PDF</button>
            </div>
          </div>

          <div style="margin-top:12px;">
            ${active ? buildSlideStageHtml(active, activeSlideIdx, slides.length, slideTheme) : '<div class="priority-empty">Add a slide to start building.</div>'}
          </div>
        </section>

        <section class="surface-card widget-card">
          <h3 class="section-title" style="margin-bottom:10px;">Slide Inspector</h3>
          ${active ? `
            <div style="display:flex;flex-direction:column;gap:9px;">
              <div class="form-group">
                <label class="form-label" for="sl-badge">Eyebrow Badge</label>
                <input id="sl-badge" type="text" class="form-input" value="${Utils.esc(active.badge || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sl-title">Slide Headline</label>
                <input id="sl-title" type="text" class="form-input" value="${Utils.esc(active.title || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sl-sub">Subtitle</label>
                <input id="sl-sub" type="text" class="form-input" value="${Utils.esc(active.subtitle || '')}" />
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <div class="form-group">
                  <label class="form-label" for="sl-layout">Layout</label>
                  <select id="sl-layout" class="form-select">
                    <option value="standard" ${(active.layout || 'standard') === 'standard' ? 'selected' : ''}>Standard</option>
                    <option value="two-col" ${active.layout === 'two-col' ? 'selected' : ''}>Two Column + Media</option>
                    <option value="stat" ${active.layout === 'stat' ? 'selected' : ''}>Highlight Metric</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="sl-trans">Transition</label>
                  <select id="sl-trans" class="form-select">
                    <option value="fade" ${(active.transition || 'fade') === 'fade' ? 'selected' : ''}>Fade</option>
                    <option value="slide" ${active.transition === 'slide' ? 'selected' : ''}>Slide</option>
                    <option value="zoom" ${active.transition === 'zoom' ? 'selected' : ''}>Zoom</option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label" for="sl-bullets">Bullet Points (1 per line)</label>
                <textarea id="sl-bullets" class="form-textarea" rows="3">${Utils.esc((active.bullets || []).join('\n'))}</textarea>
              </div>
              <label class="btn btn-secondary btn-xs" style="cursor:pointer;justify-content:center;">
                ${Utils.icon('upload', 13)} Insert Slide Image
                <input id="sl-img-upload" type="file" accept="image/*" class="hidden" />
              </label>
              <button type="button" id="del-slide-btn" class="btn btn-ghost btn-xs" style="color:var(--accent-finance-neg-text);">Delete Slide</button>
            </div>
          ` : ''}
        </section>
      </div>

      ${presentOpen && active ? `
        <div class="present-overlay" id="present-overlay">
          ${buildSlideStageHtml(active, activeSlideIdx, slides.length, slideTheme)}
          <div style="display:flex;gap:10px;">
            <button type="button" id="pres-prev" class="btn btn-secondary btn-sm">← Prev</button>
            <button type="button" id="pres-next" class="btn btn-primary btn-sm">Next →</button>
            <button type="button" id="pres-exit" class="btn btn-danger btn-sm">Exit Presentation</button>
          </div>
        </div>
      ` : ''}
    `;

    document.getElementById('add-slide-btn').addEventListener('click', () => {
      Store.update((s) => {
        s.wsCreative.slides.push({
          id: Utils.uid('sl'),
          badge: 'NEW SLIDE',
          title: 'Key Academic Takeaway',
          subtitle: 'Summarize findings clearly for your audience.',
          layout: 'two-col',
          transition: 'slide',
          bullets: ['Primary insight or data point', 'Supporting academic reference']
        });
      });
      activeSlideIdx = Store.getState().wsCreative.slides.length - 1;
      renderSlidesTab(container);
    });

    container.querySelectorAll('[data-pick-slide]').forEach((b) => b.addEventListener('click', () => { activeSlideIdx = Number(b.getAttribute('data-pick-slide')); renderSlidesTab(container); }));
    container.querySelectorAll('[data-sl-theme]').forEach((b) => b.addEventListener('click', () => { slideTheme = b.getAttribute('data-sl-theme'); renderSlidesTab(container); }));

    document.getElementById('play-slides-btn').addEventListener('click', () => { presentOpen = true; renderSlidesTab(container); });
    document.getElementById('export-slides-pdf').addEventListener('click', () => window.print());
    document.getElementById('export-pptx-btn').addEventListener('click', () => {
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Acadia Presentation Deck</title><style>body{font-family:sans-serif;background:#1e2142;color:#fff;padding:24px;}section{background:#2d3262;padding:32px;border-radius:16px;margin-bottom:24px;page-break-after:always;}</style></head><body>${slides.map((sl, i) => `<section><small>${Utils.esc(sl.badge)} · Slide ${i + 1}</small><h1>${Utils.esc(sl.title)}</h1><p>${Utils.esc(sl.subtitle)}</p><ul>${(sl.bullets || []).map((b) => `<li>${Utils.esc(b)}</li>`).join('')}</ul></section>`).join('')}</body></html>`;
      Utils.downloadFile('acadia-presentation-deck.pptx.html', html, 'text/html;charset=utf-8');
      Utils.showToast('Exported portable presentation deck');
    });

    if (active) {
      const saveSlide = () => {
        Store.update((s) => {
          const t = s.wsCreative.slides[activeSlideIdx];
          if (!t) return;
          t.badge = document.getElementById('sl-badge').value;
          t.title = document.getElementById('sl-title').value;
          t.subtitle = document.getElementById('sl-sub').value;
          t.layout = document.getElementById('sl-layout').value;
          t.transition = document.getElementById('sl-trans').value;
          t.bullets = document.getElementById('sl-bullets').value.split('\n').map((x) => x.trim()).filter(Boolean);
        });
        renderSlidesTab(container);
      };
      ['sl-badge', 'sl-title', 'sl-sub', 'sl-layout', 'sl-trans', 'sl-bullets'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', saveSlide);
      });

      const imgUp = document.getElementById('sl-img-upload');
      if (imgUp) {
        imgUp.addEventListener('change', (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            Store.update((s) => {
              const t = s.wsCreative.slides[activeSlideIdx];
              if (t) { t.imageUrl = String(r.result || ''); t.layout = 'two-col'; }
            });
            Utils.showToast('Image inserted onto slide');
            renderSlidesTab(container);
          };
          r.readAsDataURL(f);
        });
      }

      document.getElementById('del-slide-btn').addEventListener('click', () => {
        if (slides.length <= 1) { Utils.showToast('Keep at least one slide in the deck'); return; }
        Store.update((s) => { s.wsCreative.slides.splice(activeSlideIdx, 1); });
        activeSlideIdx = Math.max(0, activeSlideIdx - 1);
        renderSlidesTab(container);
      });
    }

    if (presentOpen) {
      document.getElementById('pres-prev').addEventListener('click', () => { activeSlideIdx = (activeSlideIdx - 1 + slides.length) % slides.length; renderSlidesTab(container); });
      document.getElementById('pres-next').addEventListener('click', () => { activeSlideIdx = (activeSlideIdx + 1) % slides.length; renderSlidesTab(container); });
      document.getElementById('pres-exit').addEventListener('click', () => { presentOpen = false; renderSlidesTab(container); });
    }
  }

  /* ========================================================================
     TOOL 4: SPREADSHEET CREATOR (FORMULAS + LIVE SVG BAR CHART + XLSX EXPORT)
     ======================================================================== */
  function colIndexToLetter(idx) {
    return String.fromCharCode(65 + (idx % 26));
  }

  function evalSheetCell(sheet, r, c, depth) {
    if ((depth || 0) > 6) return 'ERR';
    const raw = (sheet.rows[r] && sheet.rows[r][c] !== undefined) ? String(sheet.rows[r][c]).trim() : '';
    if (!raw.startsWith('=')) return raw;

    const expr = raw.slice(1).trim().toUpperCase();
    const getCellNum = (ref) => {
      const m = /^([A-Z])(\d+)$/.exec(ref);
      if (!m) return 0;
      const cc = m[1].charCodeAt(0) - 65;
      const rr = Number(m[2]) - 1;
      const v = evalSheetCell(sheet, rr, cc, (depth || 0) + 1);
      const n = parseFloat(v);
      return Number.isFinite(n) ? n : 0;
    };

    const getRangeNums = (rangeStr) => {
      const parts = rangeStr.split(':');
      if (parts.length !== 2) return [getCellNum(rangeStr)];
      const m1 = /^([A-Z])(\d+)$/.exec(parts[0].trim());
      const m2 = /^([A-Z])(\d+)$/.exec(parts[1].trim());
      if (!m1 || !m2) return [];
      const c1 = m1[1].charCodeAt(0) - 65;
      const r1 = Number(m1[2]) - 1;
      const c2 = m2[1].charCodeAt(0) - 65;
      const r2 = Number(m2[2]) - 1;
      const out = [];
      for (let rr = Math.min(r1, r2); rr <= Math.max(r1, r2); rr += 1) {
        for (let cc = Math.min(c1, c2); cc <= Math.max(c1, c2); cc += 1) {
          const val = evalSheetCell(sheet, rr, cc, (depth || 0) + 1);
          const num = parseFloat(val);
          if (Number.isFinite(num)) out.push(num);
        }
      }
      return out;
    };

    const fnMatch = /^(SUM|AVERAGE|AVG|MIN|MAX)\(([^)]+)\)$/.exec(expr);
    if (fnMatch) {
      const fn = fnMatch[1];
      const nums = getRangeNums(fnMatch[2]);
      if (nums.length === 0) return '0';
      let res = 0;
      if (fn === 'SUM') res = nums.reduce((a, b) => a + b, 0);
      else if (fn === 'AVERAGE' || fn === 'AVG') res = nums.reduce((a, b) => a + b, 0) / nums.length;
      else if (fn === 'MIN') res = Math.min(...nums);
      else if (fn === 'MAX') res = Math.max(...nums);
      return Number.isInteger(res) ? String(res) : res.toFixed(2);
    }

    try {
      const replaced = expr.replace(/[A-Z]\d+/g, (tok) => String(getCellNum(tok)));
      if (!/^[0-9+\-*/().\s]+$/.test(replaced)) return '#ERR';
      const val = Function(`"use strict"; return (${replaced});`)();
      if (!Number.isFinite(val)) return '#ERR';
      return Number.isInteger(val) ? String(val) : val.toFixed(2);
    } catch (e) {
      return '#ERR';
    }
  }

  function renderSheetsTab(container) {
    const sheets = ensureCreativeData().spreadsheets || [];
    if (!activeSheetId || !sheets.some((sh) => sh.id === activeSheetId)) {
      activeSheetId = sheets[0] ? sheets[0].id : null;
    }
    const sheet = sheets.find((sh) => sh.id === activeSheetId);
    if (!sheet) {
      container.innerHTML = `<section class="surface-card widget-card"><button type="button" id="init-sheet-btn" class="btn btn-primary">+ Create First Spreadsheet</button></section>`;
      document.getElementById('init-sheet-btn').addEventListener('click', () => {
        const nid = Utils.uid('sh');
        Store.update((s) => { s.wsCreative.spreadsheets.push({ id: nid, title: 'New Data Sheet', updated: 'Just now', cols: ['Item', 'Q1', 'Q2', 'Total'], rows: [['Sample A', '10', '20', '=SUM(B1:C1)']] }); });
        activeSheetId = nid;
        renderSheetsTab(container);
      });
      return;
    }

    const rIdx = Math.min(selectedCell.r, sheet.rows.length - 1);
    const cIdx = Math.min(selectedCell.c, sheet.cols.length - 1);
    const activeRaw = (sheet.rows[rIdx] && sheet.rows[rIdx][cIdx]) || '';

    /* Compute chart bars from last numeric column */
    const chartData = [];
    const lastCol = sheet.cols.length - 1;
    sheet.rows.forEach((row, idx) => {
      const label = String(row[0] || `Row ${idx + 1}`);
      if (/total|mean|sum/i.test(label)) return;
      const num = parseFloat(evalSheetCell(sheet, idx, lastCol, 0));
      if (Number.isFinite(num)) chartData.push({ label: label.slice(0, 14), value: num });
    });
    const maxChartVal = Math.max(1, ...chartData.map((d) => d.value));

    container.innerHTML = `
      <div class="sheet-grid-layout">
        <section class="surface-card widget-card">
          <div class="section-header-row" style="flex-wrap:wrap;gap:8px;">
            <input id="sheet-title-inp" type="text" class="form-input" style="max-width:300px;font-weight:700;" value="${Utils.esc(sheet.title)}" aria-label="Spreadsheet title" />
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" id="sh-add-row" class="btn btn-secondary btn-xs">+ Row</button>
              <button type="button" id="sh-add-col" class="btn btn-secondary btn-xs">+ Column</button>
              <button type="button" id="sh-toggle-fx" class="btn btn-secondary btn-xs">${showFormulas ? 'Show Values' : 'Show Formulas'}</button>
              <button type="button" id="sh-export-xls" class="btn btn-primary btn-xs">Export XLSX (.xls)</button>
              <button type="button" id="sh-export-csv" class="btn btn-secondary btn-xs">Export CSV</button>
            </div>
          </div>

          <div class="sheet-formula-bar" style="margin-top:10px;">
            <span class="sheet-cell-ref">${colIndexToLetter(cIdx)}${rIdx + 1}</span>
            <span style="font-family:var(--font-mono);font-weight:700;color:var(--text-muted);">fx</span>
            <input id="sheet-fx-input" type="text" class="form-input" value="${Utils.esc(activeRaw)}" placeholder="Enter value or formula: =SUM(B1:B4), =AVERAGE(C1:D1), =MAX(...)" />
            <button type="button" id="sheet-fx-apply" class="btn btn-primary btn-xs">Apply</button>
          </div>

          <div class="sheet-table-wrap">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th class="sheet-row-hdr">#</th>
                  ${sheet.cols.map((col, ci) => `<th>${colIndexToLetter(ci)} · ${Utils.esc(col)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${sheet.rows.map((row, ri) => `
                  <tr>
                    <td class="sheet-row-hdr">${ri + 1}</td>
                    ${sheet.cols.map((_, ci) => {
                      const raw = row[ci] || '';
                      const isFx = String(raw).trim().startsWith('=');
                      const display = (showFormulas || !isFx) ? raw : evalSheetCell(sheet, ri, ci, 0);
                      return `<td><input type="text" class="sheet-cell-input ${isFx ? 'is-formula' : ''}" data-sr="${ri}" data-sc="${ci}" value="${Utils.esc(display)}" /></td>`;
                    }).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Auto-Generated Chart</h3>
            <span class="badge badge-brand">${Utils.esc(sheet.cols[lastCol] || 'Values')}</span>
          </div>
          <p class="optional-tag" style="margin-bottom:12px;">Live column chart computed directly from your spreadsheet formulas.</p>

          <svg viewBox="0 0 280 210" style="width:100%;height:auto;display:block;background:var(--bg-recessed);border-radius:10px;border:1px solid var(--border-default);" aria-label="Spreadsheet Bar Chart">
            ${chartData.length === 0 ? `<text x="140" y="108" text-anchor="middle" fill="#646985" font-size="11">Add numeric values in last column</text>` : chartData.map((d, i) => {
              const barW = Math.min(40, Math.floor(220 / Math.max(1, chartData.length)) - 10);
              const gap = (240 - chartData.length * barW) / (chartData.length + 1);
              const x = 20 + gap + i * (barW + gap);
              const barH = Math.max(8, Math.round((d.value / maxChartVal) * 130));
              const y = 165 - barH;
              return `
                <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="5" fill="${i % 2 === 0 ? '#6B45B0' : '#454B80'}" />
                <text x="${x + barW / 2}" y="${y - 5}" text-anchor="middle" fill="#25284A" font-size="10" font-weight="700">${d.value}</text>
                <text x="${x + barW / 2}" y="185" text-anchor="middle" fill="#525674" font-size="8.5">${Utils.esc(d.label.slice(0, 9))}</text>
              `;
            }).join('')}
          </svg>

          <div style="margin-top:12px;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg-recessed);font-size:0.76rem;color:var(--text-secondary);">
            <strong>Supported Formulas:</strong> <code>=SUM(B1:B4)</code>, <code>=AVERAGE(C1:D1)</code>, <code>=MIN(...)</code>, <code>=MAX(...)</code>, <code>=B1*C1</code>
          </div>
        </section>
      </div>
    `;

    document.getElementById('sheet-title-inp').addEventListener('change', (e) => {
      Store.update((s) => {
        const hit = s.wsCreative.spreadsheets.find((x) => x.id === sheet.id);
        if (hit) hit.title = e.target.value.trim() || 'Untitled Sheet';
      });
    });

    document.getElementById('sh-add-row').addEventListener('click', () => {
      Store.update((s) => {
        const hit = s.wsCreative.spreadsheets.find((x) => x.id === sheet.id);
        if (hit) hit.rows.push(hit.cols.map(() => ''));
      });
      renderSheetsTab(container);
    });

    document.getElementById('sh-add-col').addEventListener('click', () => {
      Store.update((s) => {
        const hit = s.wsCreative.spreadsheets.find((x) => x.id === sheet.id);
        if (hit) {
          hit.cols.push(`Col ${hit.cols.length + 1}`);
          hit.rows.forEach((r) => r.push('0'));
        }
      });
      renderSheetsTab(container);
    });

    document.getElementById('sh-toggle-fx').addEventListener('click', () => {
      showFormulas = !showFormulas;
      renderSheetsTab(container);
    });

    const applyFxValue = (r, c, val) => {
      Store.update((s) => {
        const hit = s.wsCreative.spreadsheets.find((x) => x.id === sheet.id);
        if (hit && hit.rows[r]) {
          hit.rows[r][c] = val;
          hit.updated = 'Updated just now';
        }
      });
      renderSheetsTab(container);
    };

    document.getElementById('sheet-fx-apply').addEventListener('click', () => {
      applyFxValue(rIdx, cIdx, document.getElementById('sheet-fx-input').value);
    });

    container.querySelectorAll('.sheet-cell-input').forEach((inp) => {
      inp.addEventListener('focus', () => {
        selectedCell = { r: Number(inp.getAttribute('data-sr')), c: Number(inp.getAttribute('data-sc')) };
        const raw = sheet.rows[selectedCell.r][selectedCell.c] || '';
        inp.value = raw;
        const fx = document.getElementById('sheet-fx-input');
        const refEl = container.querySelector('.sheet-cell-ref');
        if (fx) fx.value = raw;
        if (refEl) refEl.textContent = `${colIndexToLetter(selectedCell.c)}${selectedCell.r + 1}`;
      });
      inp.addEventListener('change', () => {
        applyFxValue(Number(inp.getAttribute('data-sr')), Number(inp.getAttribute('data-sc')), inp.value);
      });
    });

    document.getElementById('sh-export-csv').addEventListener('click', () => {
      const lines = [
        sheet.cols.join(','),
        ...sheet.rows.map((r, ri) => sheet.cols.map((_, ci) => `"${evalSheetCell(sheet, ri, ci, 0)}"`).join(','))
      ];
      Utils.downloadFile(`${sheet.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
      Utils.showToast('Exported CSV spreadsheet');
    });

    document.getElementById('sh-export-xls').addEventListener('click', () => {
      const tableHtml = `<html><head><meta charset="utf-8"></head><body><table><thead><tr>${sheet.cols.map((c) => `<th>${Utils.esc(c)}</th>`).join('')}</tr></thead><tbody>${sheet.rows.map((r, ri) => `<tr>${sheet.cols.map((_, ci) => `<td>${Utils.esc(evalSheetCell(sheet, ri, ci, 0))}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
      Utils.downloadFile(`${sheet.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.xls`, tableHtml, 'application/vnd.ms-excel');
      Utils.showToast('Exported Excel-compatible XLSX (.xls)');
    });
  }

  /* ========================================================================
     TOOL 5: DIGITAL ART STUDIO (ibisPaint-STYLE LAYERS, BRUSHES & PALETTES)
     ======================================================================== */
  function compositeArtCanvas(fillWhite) {
    const out = document.createElement('canvas');
    out.width = 960;
    out.height = 540;
    const octx = out.getContext('2d');
    if (fillWhite) {
      octx.fillStyle = '#FFFFFF';
      octx.fillRect(0, 0, out.width, out.height);
    }
    artLayers.forEach((lay) => {
      const src = artCanvasRefs[lay.id];
      if (!lay.visible || !src) return;
      octx.save();
      octx.globalAlpha = (lay.opacity || 100) / 100;
      octx.drawImage(src, 0, 0, out.width, out.height);
      octx.restore();
    });
    return out;
  }

  function renderDigitalArtTab(container) {
    const palette = ['#25284A', '#454B80', '#6B45B0', '#A78BFA', '#16A34A', '#0EA5E9', '#E11D48', '#F59E0B', '#111827', '#FFFFFF'];

    container.innerHTML = `
      <div class="art-studio-layout">
        <section class="surface-card widget-card">
          <div class="whiteboard-toolbar">
            <div class="wb-tool-group">
              ${[['pencil', 'Pencil'], ['ink', 'Ink Pen'], ['airbrush', 'Airbrush'], ['marker', 'Marker'], ['eraser', 'Eraser']].map(([id, lbl]) => `
                <button type="button" class="wb-tool-btn ${artTool === id ? 'active' : ''}" data-art-tool="${id}">${lbl}</button>
              `).join('')}
            </div>

            <div class="wb-tool-group">
              <input id="art-color-pick" type="color" value="${artColor}" aria-label="Custom brush color" style="width:28px;height:28px;border:none;border-radius:6px;cursor:pointer;" />
              ${palette.map((c) => `<button type="button" class="wb-swatch ${artColor === c ? 'active' : ''}" data-art-swatch="${c}" style="background:${c};border:1px solid #CBD5E1;" aria-label="Color ${c}"></button>`).join('')}
            </div>

            <div class="wb-tool-group">
              <label class="optional-tag">Size <input id="art-size" type="range" min="1" max="42" value="${artSize}" style="width:72px;" /></label>
              <label class="optional-tag">Alpha <input id="art-alpha" type="range" min="15" max="100" value="${artOpacity}" style="width:68px;" /></label>
              <button type="button" id="art-undo-btn" class="btn btn-secondary btn-xs">Undo</button>
              <button type="button" id="art-export-png" class="btn btn-primary btn-xs">PNG</button>
              <button type="button" id="art-export-jpg" class="btn btn-secondary btn-xs">JPG</button>
            </div>
          </div>

          <div id="art-canvas-stage" class="art-canvas-stage">
            ${artLayers.map((lay) => `
              <canvas id="art-cv-${lay.id}" class="art-layer-canvas" width="960" height="540" style="opacity:${lay.visible ? (lay.opacity / 100) : 0};"></canvas>
            `).join('')}
          </div>
        </section>

        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Layers Panel</h3>
            <button type="button" id="art-add-layer" class="btn btn-primary btn-xs">+ Layer</button>
          </div>
          <div class="form-group" style="margin-top:8px;">
            <label class="form-label" for="art-title-inp">Artwork Title</label>
            <input id="art-title-inp" type="text" class="form-input" value="${Utils.esc(artTitle)}" />
          </div>

          <div class="art-layer-list">
            ${[...artLayers].reverse().map((lay) => `
              <div class="art-layer-item ${lay.id === activeArtLayerId ? 'active' : ''}" data-sel-layer="${lay.id}">
                <div class="art-layer-head">
                  <span>${Utils.esc(lay.name)}</span>
                  <div style="display:flex;gap:5px;">
                    <button type="button" class="btn btn-ghost btn-xs" data-vis-layer="${lay.id}">${lay.visible ? '👁' : '🚫'}</button>
                    <button type="button" class="btn btn-ghost btn-xs" data-clr-layer="${lay.id}">Clear</button>
                  </div>
                </div>
                <label class="optional-tag" style="display:flex;align-items:center;gap:6px;">
                  Opacity ${lay.opacity}%
                  <input type="range" min="10" max="100" value="${lay.opacity}" data-op-layer="${lay.id}" style="flex:1;" />
                </label>
              </div>
            `).join('')}
          </div>

          <button type="button" id="art-save-project" class="btn btn-cta-gradient btn-sm" style="width:100%;">Save Artwork to My Projects</button>
        </section>
      </div>
    `;

    /* Hydrate stacked canvases */
    artCanvasRefs = {};
    artLayers.forEach((lay) => {
      const cv = document.getElementById(`art-cv-${lay.id}`);
      if (!cv) return;
      artCanvasRefs[lay.id] = cv;
      if (lay.dataUrl) {
        const img = new Image();
        img.onload = () => {
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, cv.width, cv.height);
        };
        img.src = lay.dataUrl;
      }
    });

    /* Interactive drawing on active layer */
    const stage = document.getElementById('art-canvas-stage');
    let drawing = false;
    let lastPt = null;

    const getPt = (e) => {
      const rect = stage.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * 960,
        y: ((e.clientY - rect.top) / rect.height) * 540
      };
    };

    stage.addEventListener('pointerdown', (e) => {
      const activeCv = artCanvasRefs[activeArtLayerId];
      if (!activeCv) return;
      try { artUndoStack.push({ id: activeArtLayerId, data: activeCv.toDataURL('image/png') }); if (artUndoStack.length > 12) artUndoStack.shift(); } catch (err) { /* noop */ }
      drawing = true;
      lastPt = getPt(e);
      stage.setPointerCapture(e.pointerId);
    });

    stage.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const activeCv = artCanvasRefs[activeArtLayerId];
      if (!activeCv) return;
      const ctx = activeCv.getContext('2d');
      const pt = getPt(e);
      ctx.save();
      if (artTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = artSize * 2.4;
      } else if (artTool === 'airbrush') {
        ctx.globalAlpha = (artOpacity / 100) * 0.22;
        ctx.fillStyle = artColor;
        for (let k = 0; k < 10; k += 1) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * artSize * 1.8;
          ctx.beginPath();
          ctx.arc(pt.x + Math.cos(ang) * rad, pt.y + Math.sin(ang) * rad, Math.max(1.2, artSize * 0.25), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        lastPt = pt;
        return;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = artColor;
        ctx.globalAlpha = artTool === 'marker' ? (artOpacity / 100) * 0.38 : (artTool === 'pencil' ? (artOpacity / 100) * 0.72 : (artOpacity / 100));
        ctx.lineWidth = artTool === 'marker' ? artSize * 2.2 : (artTool === 'pencil' ? Math.max(1.5, artSize * 0.7) : artSize);
      }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
      lastPt = pt;
    });

    const endDraw = () => {
      if (!drawing) return;
      drawing = false;
      snapshotArtLayersBeforeLeave();
    };
    stage.addEventListener('pointerup', endDraw);
    stage.addEventListener('pointercancel', endDraw);

    /* Controls */
    container.querySelectorAll('[data-art-tool]').forEach((b) => b.addEventListener('click', () => { snapshotArtLayersBeforeLeave(); artTool = b.getAttribute('data-art-tool'); renderDigitalArtTab(container); }));
    container.querySelectorAll('[data-art-swatch]').forEach((b) => b.addEventListener('click', () => { artColor = b.getAttribute('data-art-swatch'); document.getElementById('art-color-pick').value = artColor; container.querySelectorAll('[data-art-swatch]').forEach((x) => x.classList.toggle('active', x === b)); }));
    document.getElementById('art-color-pick').addEventListener('input', (e) => { artColor = e.target.value; });
    document.getElementById('art-size').addEventListener('input', (e) => { artSize = Number(e.target.value); });
    document.getElementById('art-alpha').addEventListener('input', (e) => { artOpacity = Number(e.target.value); });
    document.getElementById('art-title-inp').addEventListener('change', (e) => { artTitle = e.target.value.trim() || 'Untitled Artwork'; });

    document.getElementById('art-undo-btn').addEventListener('click', () => {
      const snap = artUndoStack.pop();
      if (!snap) return;
      const cv = artCanvasRefs[snap.id];
      if (!cv) return;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      const img = new Image();
      img.onload = () => { ctx.drawImage(img, 0, 0); snapshotArtLayersBeforeLeave(); };
      img.src = snap.data;
    });

    document.getElementById('art-add-layer').addEventListener('click', () => {
      snapshotArtLayersBeforeLeave();
      const id = Utils.uid('lay');
      artLayers.push({ id, name: `Layer ${artLayers.length + 1}`, visible: true, opacity: 100, dataUrl: '' });
      activeArtLayerId = id;
      renderDigitalArtTab(container);
    });

    container.querySelectorAll('[data-sel-layer]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('button') || e.target.tagName === 'INPUT') return;
        snapshotArtLayersBeforeLeave();
        activeArtLayerId = el.getAttribute('data-sel-layer');
        renderDigitalArtTab(container);
      });
    });

    container.querySelectorAll('[data-vis-layer]').forEach((b) => {
      b.addEventListener('click', () => {
        snapshotArtLayersBeforeLeave();
        const lay = artLayers.find((l) => l.id === b.getAttribute('data-vis-layer'));
        if (lay) lay.visible = !lay.visible;
        renderDigitalArtTab(container);
      });
    });

    container.querySelectorAll('[data-clr-layer]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-clr-layer');
        const cv = artCanvasRefs[id];
        if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
        const lay = artLayers.find((l) => l.id === id);
        if (lay) lay.dataUrl = '';
        Utils.showToast('Cleared active layer');
      });
    });

    container.querySelectorAll('[data-op-layer]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const id = inp.getAttribute('data-op-layer');
        const lay = artLayers.find((l) => l.id === id);
        if (!lay) return;
        lay.opacity = Number(inp.value);
        const cv = artCanvasRefs[id];
        if (cv && lay.visible) cv.style.opacity = String(lay.opacity / 100);
      });
    });

    document.getElementById('art-save-project').addEventListener('click', () => {
      snapshotArtLayersBeforeLeave();
      const dataUrl = compositeArtCanvas(true).toDataURL('image/png');
      Store.update((s) => {
        const hit = s.wsCreative.artworks.find((a) => a.title === artTitle);
        if (hit) { hit.previewDataUrl = dataUrl; hit.updated = 'Saved just now'; }
        else s.wsCreative.artworks.unshift({ id: Utils.uid('art'), title: artTitle, updated: 'Saved just now', previewDataUrl: dataUrl });
      });
      Utils.showToast(`Saved "${artTitle}" to My Projects!`);
    });

    document.getElementById('art-export-png').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = compositeArtCanvas(false).toDataURL('image/png');
      a.download = `${artTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.click();
      Utils.showToast('Exported PNG artwork');
    });

    document.getElementById('art-export-jpg').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = compositeArtCanvas(true).toDataURL('image/jpeg', 0.92);
      a.download = `${artTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`;
      a.click();
      Utils.showToast('Exported JPG artwork');
    });
  }

  /* ========================================================================
     TOOL 6: GRAPHIC DESIGN STUDIO (TEMPLATES + DRAG & DROP ELEMENTS)
     ======================================================================== */
  function exportGraphicDesignCanvas(design, format) {
    const cv = document.createElement('canvas');
    cv.width = 920;
    cv.height = 520;
    const ctx = cv.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, cv.width, cv.height);
    if ((design.bg || '').includes('#F2F1FA')) {
      grad.addColorStop(0, '#F2F1FA'); grad.addColorStop(1, '#CFCDEF');
    } else if ((design.bg || '').includes('#0F766E')) {
      grad.addColorStop(0, '#134E4A'); grad.addColorStop(1, '#0F766E');
    } else {
      grad.addColorStop(0, '#25284A'); grad.addColorStop(0.6, '#484E85'); grad.addColorStop(1, '#6B45B0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cv.width, cv.height);

    (design.elements || []).forEach((el) => {
      const sx = (el.x || 20) * 1.15;
      const sy = (el.y || 20) * 1.15;
      ctx.save();
      if (el.kind === 'pill') {
        ctx.fillStyle = '#EAE9FC';
        ctx.fillRect(sx, sy, Math.max(180, el.text.length * 8.5), 34);
        ctx.fillStyle = '#25284A';
        ctx.font = `700 ${Math.round((el.size || 13) * 1.1)}px Inter, sans-serif`;
        ctx.fillText(el.text, sx + 14, sy + 22);
      } else {
        ctx.fillStyle = el.color || '#FFFFFF';
        ctx.font = `${el.kind === 'heading' ? '800' : '600'} ${Math.round((el.size || 16) * 1.15)}px Inter, sans-serif`;
        ctx.fillText(el.text, sx, sy + (el.size || 16));
      }
      ctx.restore();
    });

    const a = document.createElement('a');
    const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
    a.href = cv.toDataURL(mime, 0.92);
    a.download = `${(design.title || 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${format}`;
    a.click();
    Utils.showToast(`Exported Graphic Design (${format.toUpperCase()})`);
  }

  function renderGraphicDesignTab(container) {
    const designs = ensureCreativeData().designs || [];
    if (!activeDesignId || !designs.some((d) => d.id === activeDesignId)) {
      activeDesignId = designs[0] ? designs[0].id : null;
    }
    const design = designs.find((d) => d.id === activeDesignId);
    if (!design) {
      container.innerHTML = `<section class="surface-card widget-card" style="text-align:center;padding:36px 20px;"><h3 class="section-title">No Graphic Designs Yet</h3><p class="optional-tag" style="margin:6px 0 14px;">Start a new Campus Poster, Infographic, or Brochure from scratch.</p><button type="button" id="init-design-btn" class="btn btn-cta-gradient">+ Create First Graphic Design</button></section>`;
      document.getElementById('init-design-btn').addEventListener('click', () => {
        const nid = Utils.uid('des');
        Store.update((s) => {
          s.wsCreative.designs.unshift({
            id: nid,
            title: 'Untitled Campus Poster',
            format: 'Poster',
            bg: 'linear-gradient(145deg, #25284A 0%, #484E85 55%, #6B45B0 100%)',
            textColor: '#FFFFFF',
            updated: 'Just now',
            elements: [
              { id: Utils.uid('el'), kind: 'badge', text: 'STUDENT EVENT', x: 40, y: 34, size: 12, color: '#EAE9FC' },
              { id: Utils.uid('el'), kind: 'heading', text: 'YOUR HEADLINE HERE', x: 40, y: 76, size: 30, color: '#FFFFFF' },
              { id: Utils.uid('el'), kind: 'pill', text: 'DATE • LOCATION', x: 40, y: 210, size: 13, color: '#25284A' }
            ]
          });
        });
        activeDesignId = nid;
        renderGraphicDesignTab(container);
      });
      return;
    }

    const selEl = (design.elements || []).find((e) => e.id === selectedDesignElId) || design.elements[0] || null;
    if (selEl) selectedDesignElId = selEl.id;

    container.innerHTML = `
      <div class="design-studio-layout">
        <section class="surface-card widget-card">
          <div class="section-header-row" style="flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="tool-chip-btn" data-des-tpl="poster">Campus Poster</button>
              <button type="button" class="tool-chip-btn" data-des-tpl="infographic">Infographic</button>
              <button type="button" class="tool-chip-btn" data-des-tpl="brochure">Brochure</button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" id="des-add-head" class="btn btn-secondary btn-xs">+ Heading</button>
              <button type="button" id="des-add-pill" class="btn btn-secondary btn-xs">+ Pill Badge</button>
              <button type="button" id="des-add-box" class="btn btn-secondary btn-xs">+ Info Card</button>
              <button type="button" id="des-exp-png" class="btn btn-primary btn-xs">PNG</button>
              <button type="button" id="des-exp-jpg" class="btn btn-secondary btn-xs">JPG</button>
            </div>
          </div>

          <div id="design-canvas-board" class="design-canvas-board" style="background:${Utils.esc(design.bg)};">
            ${(design.elements || []).map((el) => `
              <div class="design-el-node kind-${Utils.esc(el.kind)} ${el.id === selectedDesignElId ? 'selected' : ''}" data-des-el="${el.id}" style="left:${el.x}px;top:${el.y}px;font-size:${el.size}px;color:${Utils.esc(el.color)};">
                ${Utils.esc(el.text)}
              </div>
            `).join('')}
          </div>
          <p class="optional-tag" style="margin-top:8px;">Drag any text, badge, or card directly on the canvas to reposition it.</p>
        </section>

        <section class="surface-card widget-card">
          <h3 class="section-title" style="margin-bottom:10px;">Design Inspector</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="form-group">
              <label class="form-label" for="des-title">Design Title</label>
              <input id="des-title" type="text" class="form-input" value="${Utils.esc(design.title)}" />
            </div>

            <div class="form-group">
              <span class="form-label">Canvas Theme</span>
              <div style="display:flex;gap:7px;">
                <button type="button" class="btn btn-secondary btn-xs" data-des-bg="linear-gradient(145deg, #25284A 0%, #484E85 55%, #6B45B0 100%)">Indigo Royal</button>
                <button type="button" class="btn btn-secondary btn-xs" data-des-bg="linear-gradient(145deg, #F2F1FA 0%, #DFDEF5 55%, #CFCDEF 100%)">Lavender Soft</button>
                <button type="button" class="btn btn-secondary btn-xs" data-des-bg="linear-gradient(145deg, #134E4A 0%, #0F766E 100%)">Academic Teal</button>
              </div>
            </div>

            ${selEl ? `
              <hr style="border:none;border-top:1px solid var(--border-subtle);" />
              <div class="form-group">
                <label class="form-label" for="des-el-text">Selected Element Copy</label>
                <textarea id="des-el-text" class="form-textarea" rows="3">${Utils.esc(selEl.text)}</textarea>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <div class="form-group">
                  <label class="form-label" for="des-el-size">Font Size (px)</label>
                  <input id="des-el-size" type="number" min="10" max="54" class="form-input" value="${selEl.size}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="des-el-color">Text Color</label>
                  <input id="des-el-color" type="color" class="form-input" style="height:38px;padding:4px;" value="${selEl.color}" />
                </div>
              </div>
              <button type="button" id="des-del-el" class="btn btn-ghost btn-xs" style="color:var(--accent-finance-neg-text);">Remove Selected Element</button>
            ` : ''}
          </div>
        </section>
      </div>
    `;

    /* Drag & Drop Elements */
    const board = document.getElementById('design-canvas-board');
    board.querySelectorAll('[data-des-el]').forEach((node) => {
      node.addEventListener('pointerdown', (e) => {
        const elId = node.getAttribute('data-des-el');
        selectedDesignElId = elId;
        const startX = e.clientX;
        const startY = e.clientY;
        const origLeft = parseFloat(node.style.left) || 0;
        const origTop = parseFloat(node.style.top) || 0;
        node.setPointerCapture(e.pointerId);

        const onMove = (mv) => {
          const nx = Math.max(8, Math.min(board.clientWidth - 60, origLeft + (mv.clientX - startX)));
          const ny = Math.max(8, Math.min(board.clientHeight - 30, origTop + (mv.clientY - startY)));
          node.style.left = `${Math.round(nx)}px`;
          node.style.top = `${Math.round(ny)}px`;
        };
        const onUp = () => {
          node.removeEventListener('pointermove', onMove);
          node.removeEventListener('pointerup', onUp);
          Store.update((s) => {
            const d = s.wsCreative.designs.find((x) => x.id === design.id);
            const item = d && d.elements.find((x) => x.id === elId);
            if (item) { item.x = Math.round(parseFloat(node.style.left) || 0); item.y = Math.round(parseFloat(node.style.top) || 0); }
          });
          renderGraphicDesignTab(container);
        };
        node.addEventListener('pointermove', onMove);
        node.addEventListener('pointerup', onUp);
      });
    });

    /* Templates & Actions */
    container.querySelectorAll('[data-des-tpl]').forEach((b) => {
      b.addEventListener('click', () => {
        const t = b.getAttribute('data-des-tpl');
        Store.update((s) => {
          const d = s.wsCreative.designs.find((x) => x.id === design.id);
          if (!d) return;
          if (t === 'infographic') {
            d.title = 'Student Research Infographic'; d.format = 'Infographic';
            d.bg = 'linear-gradient(145deg, #F2F1FA 0%, #DFDEF5 55%, #CFCDEF 100%)';
            d.elements = [
              { id: Utils.uid('el'), kind: 'badge', text: 'INFOGRAPHIC · 2026 REPORT', x: 36, y: 28, size: 12, color: '#454B80' },
              { id: Utils.uid('el'), kind: 'heading', text: '75% PREFER ONE WORKSPACE', x: 36, y: 64, size: 28, color: '#25284A' },
              { id: Utils.uid('el'), kind: 'box', text: '01 · Replace 5+ scattered student tools with unified Academic & AI hubs.', x: 36, y: 140, size: 14, color: '#25284A' },
              { id: Utils.uid('el'), kind: 'pill', text: 'SAVES ₱2,450+ PER MONTH', x: 36, y: 230, size: 13, color: '#25284A' }
            ];
          } else if (t === 'brochure') {
            d.title = 'Campus Club Brochure Cover'; d.format = 'Brochure';
            d.bg = 'linear-gradient(145deg, #134E4A 0%, #0F766E 100%)';
            d.elements = [
              { id: Utils.uid('el'), kind: 'badge', text: 'STUDENT GUIDE BROCHURE', x: 38, y: 34, size: 12, color: '#CCFBF1' },
              { id: Utils.uid('el'), kind: 'heading', text: 'JOIN ACADIA STUDY HUB', x: 38, y: 74, size: 30, color: '#FFFFFF' },
              { id: Utils.uid('el'), kind: 'body', text: 'Peer study meets, shared reviewers, and thesis clinics every Friday.', x: 38, y: 146, size: 15, color: '#E6FFFA' }
            ];
          } else {
            d.title = 'Campus Tech Symposium Poster'; d.format = 'Poster';
            d.bg = 'linear-gradient(145deg, #25284A 0%, #484E85 55%, #6B45B0 100%)';
            d.elements = [
              { id: Utils.uid('el'), kind: 'badge', text: 'ACADIA STUDENT ORG PRESENTS', x: 40, y: 34, size: 12, color: '#EAE9FC' },
              { id: Utils.uid('el'), kind: 'heading', text: 'FUTURE OF STUDENT AI 2026', x: 40, y: 76, size: 30, color: '#FFFFFF' },
              { id: Utils.uid('el'), kind: 'pill', text: 'DEC 20 • MAIN AUDITORIUM', x: 40, y: 220, size: 13, color: '#25284A' }
            ];
          }
        });
        selectedDesignElId = null;
        Utils.showToast(`Loaded ${t} template`);
        renderGraphicDesignTab(container);
      });
    });

    const addEl = (kind, text, size, color) => {
      const nid = Utils.uid('el');
      Store.update((s) => {
        const d = s.wsCreative.designs.find((x) => x.id === design.id);
        if (d) d.elements.push({ id: nid, kind, text, x: 50, y: 290, size, color });
      });
      selectedDesignElId = nid;
      renderGraphicDesignTab(container);
    };
    document.getElementById('des-add-head').addEventListener('click', () => addEl('heading', 'New Headline', 24, '#FFFFFF'));
    document.getElementById('des-add-pill').addEventListener('click', () => addEl('pill', 'HIGHLIGHT CALLOUT', 13, '#25284A'));
    document.getElementById('des-add-box').addEventListener('click', () => addEl('box', 'Key statistic or event schedule detail', 14, '#FFFFFF'));

    document.getElementById('des-title').addEventListener('change', (e) => {
      Store.update((s) => { const d = s.wsCreative.designs.find((x) => x.id === design.id); if (d) d.title = e.target.value.trim() || 'Design'; });
    });

    container.querySelectorAll('[data-des-bg]').forEach((b) => {
      b.addEventListener('click', () => {
        Store.update((s) => { const d = s.wsCreative.designs.find((x) => x.id === design.id); if (d) d.bg = b.getAttribute('data-des-bg'); });
        renderGraphicDesignTab(container);
      });
    });

    if (selEl) {
      const updateSel = () => {
        Store.update((s) => {
          const d = s.wsCreative.designs.find((x) => x.id === design.id);
          const item = d && d.elements.find((x) => x.id === selEl.id);
          if (!item) return;
          item.text = document.getElementById('des-el-text').value;
          item.size = Number(document.getElementById('des-el-size').value) || 16;
          item.color = document.getElementById('des-el-color').value;
        });
        renderGraphicDesignTab(container);
      };
      ['des-el-text', 'des-el-size', 'des-el-color'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', updateSel);
      });
      document.getElementById('des-del-el').addEventListener('click', () => {
        Store.update((s) => { const d = s.wsCreative.designs.find((x) => x.id === design.id); if (d) d.elements = d.elements.filter((x) => x.id !== selEl.id); });
        selectedDesignElId = null;
        renderGraphicDesignTab(container);
      });
    }

    document.getElementById('des-exp-png').addEventListener('click', () => exportGraphicDesignCanvas(design, 'png'));
    document.getElementById('des-exp-jpg').addEventListener('click', () => exportGraphicDesignCanvas(design, 'jpg'));
  }

  /* ========================================================================
     TOOL 7: INTERACTIVE WHITEBOARD (HANDWRITTEN NOTES, MATH GRID & STICKIES)
     ======================================================================== */
  function renderWhiteboardTab(container) {
    const swatches = ['#25284A', '#6B45B0', '#2563EB', '#0F766E', '#DC2626', '#D97706'];

    container.innerHTML = `
      <section class="surface-card widget-card">
        <div class="whiteboard-toolbar">
          <div class="wb-tool-group">
            <button type="button" class="wb-tool-btn ${wbTool === 'pen' ? 'active' : ''}" data-wbt="pen">Pen</button>
            <button type="button" class="wb-tool-btn ${wbTool === 'highlighter' ? 'active' : ''}" data-wbt="highlighter">Highlighter</button>
            <button type="button" class="wb-tool-btn ${wbTool === 'eraser' ? 'active' : ''}" data-wbt="eraser">Eraser</button>
            <button type="button" id="wb-grid-toggle" class="wb-tool-btn ${wbMathGrid ? 'active' : ''}">Math Grid</button>
            <button type="button" id="wb-add-sticky" class="btn btn-secondary btn-xs">+ Sticky Note</button>
          </div>

          <div class="wb-tool-group">
            ${swatches.map((c) => `<button type="button" class="wb-swatch ${wbColor === c ? 'active' : ''}" data-wbc="${c}" style="background:${c};" aria-label="Color ${c}"></button>`).join('')}
            <input id="wb-width" type="range" min="2" max="18" value="${wbWidth}" style="width:76px;" aria-label="Stroke width" />
          </div>

          <div class="wb-tool-group">
            <button type="button" id="wb-undo" class="btn btn-secondary btn-xs">Undo</button>
            <button type="button" id="wb-clear" class="btn btn-secondary btn-xs">Clear</button>
            <button type="button" id="wb-exp-png" class="btn btn-primary btn-xs">Export PNG</button>
            <button type="button" id="wb-exp-jpg" class="btn btn-secondary btn-xs">Export JPG</button>
          </div>
        </div>

        <div id="wb-wrap" class="whiteboard-canvas-wrap ${wbMathGrid ? 'math-grid' : ''}">
          <canvas id="acadia-whiteboard-canvas" width="1100" height="460"></canvas>
          ${wbStickies.map((st) => `
            <div class="wb-sticky-note" data-sticky-id="${st.id}" style="left:${st.x}px;top:${st.y}px;">
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.68rem;font-weight:700;color:#92400E;">
                <span>Sticky Note</span>
                <button type="button" data-del-sticky="${st.id}" style="font-weight:800;color:#92400E;">✕</button>
              </div>
              <textarea rows="3" data-sticky-txt="${st.id}">${Utils.esc(st.text)}</textarea>
            </div>
          `).join('')}
        </div>
      </section>
    `;

    const cv = document.getElementById('acadia-whiteboard-canvas');
    const ctx = cv.getContext('2d');
    if (wbSnapshot) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = wbSnapshot;
    }

    let drawing = false;
    let last = null;
    const getPos = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * cv.width, y: ((e.clientY - r.top) / r.height) * cv.height };
    };

    cv.addEventListener('pointerdown', (e) => {
      try { wbUndoStack.push(cv.toDataURL('image/png')); if (wbUndoStack.length > 10) wbUndoStack.shift(); } catch (err) { /* noop */ }
      drawing = true;
      last = getPos(e);
      cv.setPointerCapture(e.pointerId);
    });

    cv.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const p = getPos(e);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (wbTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = wbWidth * 3;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = wbColor;
        ctx.globalAlpha = wbTool === 'highlighter' ? 0.3 : 1;
        ctx.lineWidth = wbTool === 'highlighter' ? wbWidth * 3.2 : wbWidth;
      }
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.restore();
      last = p;
    });

    const stopWb = () => {
      if (!drawing) return;
      drawing = false;
      try { wbSnapshot = cv.toDataURL('image/png'); } catch (err) { /* noop */ }
    };
    cv.addEventListener('pointerup', stopWb);
    cv.addEventListener('pointercancel', stopWb);

    /* Sticky notes drag & edit */
    const wrap = document.getElementById('wb-wrap');
    wrap.querySelectorAll('[data-sticky-id]').forEach((card) => {
      const sid = card.getAttribute('data-sticky-id');
      card.addEventListener('pointerdown', (e) => {
        if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON') return;
        const sx = e.clientX;
        const sy = e.clientY;
        const ox = parseFloat(card.style.left) || 0;
        const oy = parseFloat(card.style.top) || 0;
        card.setPointerCapture(e.pointerId);
        const mv = (ev) => {
          card.style.left = `${Math.max(8, ox + (ev.clientX - sx))}px`;
          card.style.top = `${Math.max(8, oy + (ev.clientY - sy))}px`;
        };
        const up = () => {
          card.removeEventListener('pointermove', mv);
          card.removeEventListener('pointerup', up);
          const hit = wbStickies.find((x) => x.id === sid);
          if (hit) { hit.x = parseFloat(card.style.left) || 0; hit.y = parseFloat(card.style.top) || 0; }
        };
        card.addEventListener('pointermove', mv);
        card.addEventListener('pointerup', up);
      });
    });

    wrap.querySelectorAll('[data-sticky-txt]').forEach((ta) => {
      ta.addEventListener('input', () => {
        const hit = wbStickies.find((x) => x.id === ta.getAttribute('data-sticky-txt'));
        if (hit) hit.text = ta.value;
      });
    });

    wrap.querySelectorAll('[data-del-sticky]').forEach((btn) => {
      btn.addEventListener('click', () => {
        snapshotWhiteboardBeforeLeave();
        wbStickies = wbStickies.filter((x) => x.id !== btn.getAttribute('data-del-sticky'));
        renderWhiteboardTab(container);
      });
    });

    container.querySelectorAll('[data-wbt]').forEach((b) => b.addEventListener('click', () => { snapshotWhiteboardBeforeLeave(); wbTool = b.getAttribute('data-wbt'); renderWhiteboardTab(container); }));
    container.querySelectorAll('[data-wbc]').forEach((b) => b.addEventListener('click', () => { wbColor = b.getAttribute('data-wbc'); container.querySelectorAll('[data-wbc]').forEach((x) => x.classList.toggle('active', x === b)); }));
    document.getElementById('wb-width').addEventListener('input', (e) => { wbWidth = Number(e.target.value); });
    document.getElementById('wb-grid-toggle').addEventListener('click', () => { snapshotWhiteboardBeforeLeave(); wbMathGrid = !wbMathGrid; renderWhiteboardTab(container); });
    document.getElementById('wb-add-sticky').addEventListener('click', () => { snapshotWhiteboardBeforeLeave(); wbStickies.push({ id: Utils.uid('st'), x: 60 + wbStickies.length * 24, y: 40 + wbStickies.length * 20, text: 'New idea / formula note...' }); renderWhiteboardTab(container); });

    document.getElementById('wb-undo').addEventListener('click', () => {
      const prev = wbUndoStack.pop();
      if (!prev) return;
      ctx.clearRect(0, 0, cv.width, cv.height);
      const img = new Image();
      img.onload = () => { ctx.drawImage(img, 0, 0); wbSnapshot = prev; };
      img.src = prev;
    });

    document.getElementById('wb-clear').addEventListener('click', () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      wbSnapshot = '';
      Utils.showToast('Whiteboard cleared');
    });

    const expWb = (fmt) => {
      const out = document.createElement('canvas');
      out.width = cv.width; out.height = cv.height;
      const octx = out.getContext('2d');
      octx.fillStyle = '#FFFFFF';
      octx.fillRect(0, 0, out.width, out.height);
      octx.drawImage(cv, 0, 0);
      const a = document.createElement('a');
      a.href = out.toDataURL(fmt === 'jpg' ? 'image/jpeg' : 'image/png', 0.92);
      a.download = `acadia-whiteboard.${fmt}`;
      a.click();
      Utils.showToast(`Exported Whiteboard (${fmt.toUpperCase()})`);
    };
    document.getElementById('wb-exp-png').addEventListener('click', () => expWb('png'));
    document.getElementById('wb-exp-jpg').addEventListener('click', () => expWb('jpg'));
  }

  /* ========================================================================
     TOOL 8: DIAGRAM & FLOWCHART CREATOR (FLOWCHART, ORG CHART, CONCEPT MAP)
     ======================================================================== */
  function exportDiagramCanvas(diagram, fmt) {
    const cv = document.createElement('canvas');
    cv.width = 960;
    cv.height = 460;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cv.width, cv.height);

    ctx.strokeStyle = '#6B45B0';
    ctx.lineWidth = 2.5;
    (diagram.edges || []).forEach((ed) => {
      const a = diagram.nodes.find((n) => n.id === ed.from);
      const b = diagram.nodes.find((n) => n.id === ed.to);
      if (!a || !b) return;
      ctx.beginPath();
      ctx.moveTo(a.x + 70, a.y + 22);
      ctx.lineTo(b.x + 70, b.y + 22);
      ctx.stroke();
    });

    (diagram.nodes || []).forEach((n) => {
      ctx.fillStyle = n.fill || '#EAEBF8';
      ctx.strokeStyle = n.stroke || '#464B80';
      ctx.lineWidth = 2;
      ctx.fillRect(n.x, n.y, 140, 44);
      ctx.strokeRect(n.x, n.y, 140, 44);
      ctx.fillStyle = '#25284A';
      ctx.font = '700 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(n.label, n.x + 70, n.y + 27);
    });

    const a = document.createElement('a');
    a.href = cv.toDataURL(fmt === 'jpg' ? 'image/jpeg' : 'image/png', 0.92);
    a.download = `${(diagram.title || 'diagram').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${fmt}`;
    a.click();
    Utils.showToast(`Exported Diagram (${fmt.toUpperCase()})`);
  }

  function renderDiagramsTab(container) {
    const diagrams = ensureCreativeData().diagrams || [];
    if (!activeDiagramId || !diagrams.some((d) => d.id === activeDiagramId)) {
      activeDiagramId = diagrams[0] ? diagrams[0].id : null;
    }
    const diag = diagrams.find((d) => d.id === activeDiagramId);
    if (!diag) {
      container.innerHTML = `<section class="surface-card widget-card" style="text-align:center;padding:36px 20px;"><h3 class="section-title">No Diagrams Yet</h3><p class="optional-tag" style="margin:6px 0 14px;">Build your first Flowchart, Organizational Chart, or Concept Map.</p><button type="button" id="init-diag-btn" class="btn btn-cta-gradient">+ Create First Diagram</button></section>`;
      document.getElementById('init-diag-btn').addEventListener('click', () => {
        const nid = Utils.uid('dg');
        Store.update((s) => {
          s.wsCreative.diagrams.unshift({
            id: nid,
            title: 'My Flowchart',
            kind: 'Flowchart',
            updated: 'Just now',
            nodes: [
              { id: 'n1', shape: 'oval', label: 'Start', x: 36, y: 150, fill: '#EAEBF8', stroke: '#464B80' },
              { id: 'n2', shape: 'rect', label: 'First Step', x: 210, y: 150, fill: '#EFEBF9', stroke: '#6B45B0' }
            ],
            edges: [{ from: 'n1', to: 'n2' }]
          });
        });
        activeDiagramId = nid;
        renderDiagramsTab(container);
      });
      return;
    }

    const selNode = (diag.nodes || []).find((n) => n.id === selectedDiagNodeId) || diag.nodes[0] || null;
    if (selNode) selectedDiagNodeId = selNode.id;

    container.innerHTML = `
      <div class="diagram-layout">
        <section class="surface-card widget-card">
          <div class="section-header-row" style="flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="tool-chip-btn" data-dg-tpl="flowchart">Flowchart</button>
              <button type="button" class="tool-chip-btn" data-dg-tpl="org">Org Chart</button>
              <button type="button" class="tool-chip-btn" data-dg-tpl="concept">Concept Map</button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-xs" data-add-node="oval">+ Oval</button>
              <button type="button" class="btn btn-secondary btn-xs" data-add-node="rect">+ Process</button>
              <button type="button" class="btn btn-secondary btn-xs" data-add-node="diamond">+ Decision</button>
              <button type="button" id="dg-exp-png" class="btn btn-primary btn-xs">PNG</button>
              <button type="button" id="dg-exp-jpg" class="btn btn-secondary btn-xs">JPG</button>
            </div>
          </div>

          <div id="diagram-board" class="diagram-board">
            <svg class="diagram-svg-layer" aria-hidden="true">
              <defs>
                <marker id="dg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#6B45B0" />
                </marker>
              </defs>
              ${(diag.edges || []).map((ed) => {
                const from = diag.nodes.find((n) => n.id === ed.from);
                const to = diag.nodes.find((n) => n.id === ed.to);
                if (!from || !to) return '';
                return `<line x1="${from.x + 70}" y1="${from.y + 22}" x2="${to.x + 70}" y2="${to.y + 22}" stroke="#6B45B0" stroke-width="2.2" marker-end="url(#dg-arrow)" />`;
              }).join('')}
            </svg>

            ${(diag.nodes || []).map((n) => `
              <div class="diagram-node shape-${Utils.esc(n.shape || 'rect')} ${n.id === selectedDiagNodeId ? 'selected' : ''}" data-dg-node="${n.id}" style="left:${n.x}px;top:${n.y}px;background:${Utils.esc(n.fill || '#EAEBF8')};border-color:${Utils.esc(n.stroke || '#464B80')};">
                ${Utils.esc(n.label)}
              </div>
            `).join('')}
          </div>
          <p class="optional-tag" style="margin-top:8px;">Drag nodes anywhere to rearrange; arrows update live automatically.</p>
        </section>

        <section class="surface-card widget-card">
          <h3 class="section-title" style="margin-bottom:10px;">Node &amp; Connection Editor</h3>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="form-group">
              <label class="form-label" for="dg-title">Diagram Title</label>
              <input id="dg-title" type="text" class="form-input" value="${Utils.esc(diag.title)}" />
            </div>

            ${selNode ? `
              <div class="form-group">
                <label class="form-label" for="dg-node-label">Selected Node Label</label>
                <input id="dg-node-label" type="text" class="form-input" value="${Utils.esc(selNode.label)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="dg-connect-to">Connect Arrow To</label>
                <div style="display:flex;gap:6px;">
                  <select id="dg-connect-to" class="form-select">
                    ${diag.nodes.filter((x) => x.id !== selNode.id).map((x) => `<option value="${x.id}">${Utils.esc(x.label)}</option>`).join('')}
                  </select>
                  <button type="button" id="dg-add-edge" class="btn btn-primary btn-xs">Link</button>
                </div>
              </div>
              <button type="button" id="dg-del-node" class="btn btn-ghost btn-xs" style="color:var(--accent-finance-neg-text);">Delete Node</button>
            ` : ''}
          </div>
        </section>
      </div>
    `;

    /* Drag Diagram Nodes */
    const board = document.getElementById('diagram-board');
    board.querySelectorAll('[data-dg-node]').forEach((nodeEl) => {
      nodeEl.addEventListener('pointerdown', (e) => {
        const nid = nodeEl.getAttribute('data-dg-node');
        selectedDiagNodeId = nid;
        const sx = e.clientX;
        const sy = e.clientY;
        const ox = parseFloat(nodeEl.style.left) || 0;
        const oy = parseFloat(nodeEl.style.top) || 0;
        nodeEl.setPointerCapture(e.pointerId);

        const mv = (ev) => {
          nodeEl.style.left = `${Math.max(8, Math.min(board.clientWidth - 135, ox + (ev.clientX - sx)))}px`;
          nodeEl.style.top = `${Math.max(8, Math.min(board.clientHeight - 48, oy + (ev.clientY - sy)))}px`;
        };
        const up = () => {
          nodeEl.removeEventListener('pointermove', mv);
          nodeEl.removeEventListener('pointerup', up);
          Store.update((s) => {
            const d = s.wsCreative.diagrams.find((x) => x.id === diag.id);
            const hit = d && d.nodes.find((x) => x.id === nid);
            if (hit) { hit.x = Math.round(parseFloat(nodeEl.style.left) || 0); hit.y = Math.round(parseFloat(nodeEl.style.top) || 0); }
          });
          renderDiagramsTab(container);
        };
        nodeEl.addEventListener('pointermove', mv);
        nodeEl.addEventListener('pointerup', up);
      });
    });

    container.querySelectorAll('[data-dg-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.getAttribute('data-dg-tpl');
        Store.update((s) => {
          const d = s.wsCreative.diagrams.find((x) => x.id === diag.id);
          if (!d) return;
          if (t === 'org') {
            d.title = 'Capstone Team Org Chart'; d.kind = 'Org Chart';
            d.nodes = [
              { id: 'o1', shape: 'rect', label: 'Project Lead', x: 260, y: 36, fill: '#EAEBF8', stroke: '#464B80' },
              { id: 'o2', shape: 'rect', label: 'Research Lead', x: 70, y: 165, fill: '#EFEBF9', stroke: '#6B45B0' },
              { id: 'o3', shape: 'rect', label: 'Lead Developer', x: 260, y: 165, fill: '#EFEBF9', stroke: '#6B45B0' },
              { id: 'o4', shape: 'rect', label: 'UI/UX Designer', x: 450, y: 165, fill: '#EFEBF9', stroke: '#6B45B0' }
            ];
            d.edges = [{ from: 'o1', to: 'o2' }, { from: 'o1', to: 'o3' }, { from: 'o1', to: 'o4' }];
          } else if (t === 'concept') {
            d.title = 'Neural Networks Concept Map'; d.kind = 'Concept Map';
            d.nodes = [
              { id: 'c1', shape: 'oval', label: 'Transformers', x: 250, y: 145, fill: '#EFEBF9', stroke: '#6B45B0' },
              { id: 'c2', shape: 'oval', label: 'Self-Attention', x: 60, y: 50, fill: '#EAEBF8', stroke: '#464B80' },
              { id: 'c3', shape: 'oval', label: 'Positional Enc.', x: 440, y: 50, fill: '#EAEBF8', stroke: '#464B80' },
              { id: 'c4', shape: 'oval', label: 'Parallel Train', x: 250, y: 270, fill: '#E6F7F5', stroke: '#0D9488' }
            ];
            d.edges = [{ from: 'c1', to: 'c2' }, { from: 'c1', to: 'c3' }, { from: 'c1', to: 'c4' }];
          } else {
            d.title = 'Acadia Capstone Workflow Flowchart'; d.kind = 'Flowchart';
            d.nodes = [
              { id: 'n1', shape: 'oval', label: 'Start Research', x: 24, y: 152, fill: '#EAEBF8', stroke: '#464B80' },
              { id: 'n2', shape: 'rect', label: 'Literature Review', x: 174, y: 152, fill: '#EFEBF9', stroke: '#6B45B0' },
              { id: 'n3', shape: 'diamond', label: 'Adviser OK?', x: 334, y: 152, fill: '#E6F7F5', stroke: '#0D9488' },
              { id: 'n4', shape: 'oval', label: 'Oral Defense', x: 484, y: 152, fill: '#EAEBF8', stroke: '#464B80' }
            ];
            d.edges = [{ from: 'n1', to: 'n2' }, { from: 'n2', to: 'n3' }, { from: 'n3', to: 'n4' }];
          }
        });
        selectedDiagNodeId = null;
        Utils.showToast(`Loaded ${t} template`);
        renderDiagramsTab(container);
      });
    });

    container.querySelectorAll('[data-add-node]').forEach((b) => {
      b.addEventListener('click', () => {
        const shape = b.getAttribute('data-add-node');
        const nid = Utils.uid('nd');
        Store.update((s) => {
          const d = s.wsCreative.diagrams.find((x) => x.id === diag.id);
          if (d) d.nodes.push({ id: nid, shape, label: shape === 'diamond' ? 'Decision?' : (shape === 'oval' ? 'Milestone' : 'Process Step'), x: 90 + (d.nodes.length % 4) * 90, y: 260, fill: '#EFEBF9', stroke: '#6B45B0' });
        });
        selectedDiagNodeId = nid;
        renderDiagramsTab(container);
      });
    });

    document.getElementById('dg-title').addEventListener('change', (e) => {
      Store.update((s) => { const d = s.wsCreative.diagrams.find((x) => x.id === diag.id); if (d) d.title = e.target.value.trim() || 'Diagram'; });
    });

    if (selNode) {
      document.getElementById('dg-node-label').addEventListener('change', (e) => {
        Store.update((s) => {
          const d = s.wsCreative.diagrams.find((x) => x.id === diag.id);
          const hit = d && d.nodes.find((x) => x.id === selNode.id);
          if (hit) hit.label = e.target.value.trim() || 'Node';
        });
        renderDiagramsTab(container);
      });

      const addEdgeBtn = document.getElementById('dg-add-edge');
      if (addEdgeBtn) {
        addEdgeBtn.addEventListener('click', () => {
          const toId = document.getElementById('dg-connect-to').value;
          if (!toId) return;
          Store.update((s) => {
            const d = s.wsCreative.diagrams.find((x) => x.id === diag.id);
            if (d && !d.edges.some((e) => e.from === selNode.id && e.to === toId)) {
              d.edges.push({ from: selNode.id, to: toId });
            }
          });
          Utils.showToast('Nodes connected!');
          renderDiagramsTab(container);
        });
      }

      document.getElementById('dg-del-node').addEventListener('click', () => {
        Store.update((s) => {
          const d = s.wsCreative.diagrams.find((x) => x.id === diag.id);
          if (!d) return;
          d.nodes = d.nodes.filter((x) => x.id !== selNode.id);
          d.edges = d.edges.filter((e) => e.from !== selNode.id && e.to !== selNode.id);
        });
        selectedDiagNodeId = null;
        renderDiagramsTab(container);
      });
    }

    document.getElementById('dg-exp-png').addEventListener('click', () => exportDiagramCanvas(diag, 'png'));
    document.getElementById('dg-exp-jpg').addEventListener('click', () => exportDiagramCanvas(diag, 'jpg'));
  }

  render();
  window.addEventListener('acadia:statechange', render);
})();
