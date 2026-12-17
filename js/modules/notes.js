/* ==========================================================================
   NOTES, 3D FLASHCARDS & STUDY HUB MODULE
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  let activeTab = 'notes'; // 'notes' | 'flashcards' | 'study-hub'
  let activeSubId = 'sub1';
  let activeNoteId = 'nt1';
  let noteSearch = '';
  let autoSaveTimer = null;

  let fcIndex = 0;
  let fcFlipped = false;
  let showAddCard = false;

  function resolveTabFromHash() {
    const h = window.location.hash.replace(/^#/, '');
    if (h === 'flashcards' || h === 'study-hub' || h === 'notes') {
      activeTab = h;
    } else {
      activeTab = 'notes';
    }
  }

  function render() {
    const root = document.getElementById('notes-root');
    if (!root) return;

    const st = Store.getState();
    const metrics = Store.getComputedMetrics();

    root.innerHTML = `
      <div class="view-animate">
        <div class="ws-command-bar">
          <div class="ws-title-block">
            <div class="ws-title-meta">
              <span class="badge badge-academics">Study Hub &amp; Notes</span>
              <span class="badge badge-neutral">Weighted GPA: ${Utils.esc(metrics.computedGpa)}</span>
            </div>
            <h2>Subjects, 3D Flashcards &amp; Peer Study Hub</h2>
          </div>

          <div class="ws-tabs-bar" role="tablist">
            <button type="button" class="ws-tab-btn ${activeTab === 'notes' ? 'active' : ''}" data-ntab="notes">Subjects &amp; Notes</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'flashcards' ? 'active' : ''}" data-ntab="flashcards">3D Flashcards</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'study-hub' ? 'active' : ''}" data-ntab="study-hub">Study Hub &amp; Peers</button>
          </div>
        </div>

        ${activeTab === 'notes' ? renderNotesMarkup(st, metrics) : ''}
        ${activeTab === 'flashcards' ? renderFlashcardsMarkup(st) : ''}
        ${activeTab === 'study-hub' ? renderStudyHubMarkup(st) : ''}
      </div>
    `;

    root.querySelectorAll('[data-ntab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-ntab');
        window.location.hash = activeTab === 'notes' ? '' : `#${activeTab}`;
        render();
      });
    });

    if (activeTab === 'notes') bindNotesEvents(root);
    if (activeTab === 'flashcards') bindFlashcardsEvents(root);
    if (activeTab === 'study-hub') bindStudyHubEvents(root);
  }

  function renderNotesMarkup(st, metrics) {
    const subjects = st.wsSubjects || [];
    const curSub = subjects.find((s) => s.id === activeSubId) || subjects[0];
    if (curSub) activeSubId = curSub.id;

    const visibleNotes = curSub
      ? curSub.notes.filter((n) => !noteSearch.trim() || n.title.toLowerCase().includes(noteSearch.toLowerCase()))
      : [];
    const curNote = (curSub && curSub.notes.find((n) => n.id === activeNoteId)) || visibleNotes[0] || (curSub && curSub.notes[0]);
    if (curNote) activeNoteId = curNote.id;

    return `
      <div class="notebook-3pane">
        <!-- Pane 1: Subjects -->
        <section class="surface-card widget-card notebook-pane">
          <div>
            <div class="section-header-row">
              <div>
                <h3 class="section-title">Courses</h3>
                <div class="gpa-caption">Live GPA: ${Utils.esc(metrics.computedGpa)}</div>
              </div>
              <span class="badge badge-academics">${subjects.length}</span>
            </div>

            <div>
              ${subjects.map((sub) => `
                <button type="button" class="subject-folder-item ${curSub && sub.id === curSub.id ? 'active' : ''}" data-pick-sub="${sub.id}">
                  <div style="min-width:0;">
                    <div class="sub-meta-line">${Utils.esc(sub.code)} • ${sub.units || 3}u • ${Number(sub.grade || 3.88).toFixed(2)}</div>
                    <div class="sub-name-line">${Utils.esc(sub.name)}</div>
                  </div>
                  <span class="badge badge-neutral">${sub.notes.length}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <form id="add-course-form" class="add-course-form">
            <span class="form-label">+ Add Course</span>
            <div class="add-course-row">
              <input id="nc-code" type="text" class="form-input" placeholder="CS 320" required />
              <input id="nc-grade" type="number" step="0.01" min="1" max="4" class="form-input" value="3.90" aria-label="Course grade" />
            </div>
            <input id="nc-name" type="text" class="form-input" placeholder="Course Title" required />
            <button type="submit" class="btn btn-secondary btn-sm">Create Folder</button>
          </form>
        </section>

        <!-- Pane 2: Course Grade Props + Lecture Notes -->
        <section class="surface-card widget-card notebook-pane">
          ${!curSub ? `<p>Add a course to begin.</p>` : `
            <div style="display:flex;flex-direction:column;gap:10px;flex:1;">
              <div class="section-header-row" style="margin-bottom:0;">
                <span class="badge badge-academics">${Utils.esc(curSub.code)}</span>
                <button type="button" id="new-note-btn" class="btn btn-primary btn-xs">+ New Note</button>
              </div>

              <div class="surface-recessed course-props-grid">
                <div class="form-group">
                  <label class="form-label" for="sub-units-in">Units</label>
                  <input id="sub-units-in" type="number" min="1" max="6" class="form-input" value="${curSub.units || 3}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="sub-grade-in">Grade (4.0)</label>
                  <input id="sub-grade-in" type="number" step="0.01" min="1" max="4" class="form-input" value="${curSub.grade || 3.88}" />
                </div>
              </div>

              <input id="note-search-in" type="text" class="form-input" placeholder="Search notes..." value="${Utils.esc(noteSearch)}" />

              <div class="note-list-scroll">
                ${visibleNotes.map((n) => `
                  <button type="button" class="note-list-item ${curNote && n.id === curNote.id ? 'active' : ''}" data-pick-note="${n.id}">
                    <strong style="font-size:0.82rem;">${Utils.esc(n.title)}</strong>
                    <span style="font-size:0.71rem;color:var(--text-muted);">${Utils.esc(n.updated)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          `}
        </section>

        <!-- Pane 3: Auto-Saving Rich Note Editor -->
        <section class="surface-card widget-card">
          ${!curSub || !curNote ? `<p>Select or create a lecture note.</p>` : `
            <div class="section-header-row" style="flex-wrap:wrap;">
              <span id="note-save-badge" class="badge badge-savings">✓ Auto-saved</span>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" id="note-to-cards-btn" class="btn btn-primary btn-sm">Generate 3D Flashcards →</button>
                <button type="button" id="export-note-btn" class="btn btn-secondary btn-sm">Export .MD</button>
                <button type="button" id="delete-note-btn" class="btn btn-ghost btn-sm">Delete</button>
              </div>
            </div>

            <div class="form-group" style="margin-bottom:8px;">
              <input id="note-title-in" type="text" class="form-input" value="${Utils.esc(curNote.title)}" aria-label="Note title" />
            </div>

            <div class="editor-toolbar">
              <button type="button" class="tool-chip-btn" data-cmd="bold"><strong>B</strong></button>
              <button type="button" class="tool-chip-btn" data-cmd="italic"><em>I</em></button>
              <button type="button" class="tool-chip-btn" data-cmd="underline"><u>U</u></button>
              <button type="button" class="tool-chip-btn" data-cmd="formatBlock" data-val="H3">H3</button>
              <button type="button" class="tool-chip-btn" data-cmd="insertUnorderedList">• List</button>
              <button type="button" class="tool-chip-btn" data-cmd="formatBlock" data-val="BLOCKQUOTE">❝ Callout</button>
            </div>

            <div id="rich-note-editor" class="rich-note-surface" contenteditable="true">${curNote.html}</div>

            <div class="note-footer-bar">
              <span>${Utils.esc(curSub.instructor)} • Updated ${Utils.esc(curNote.updated)}</span>
              <span id="note-wc">0 words</span>
            </div>
          `}
        </section>
      </div>
    `;
  }

  function bindNotesEvents(root) {
    const editor = root.querySelector('#rich-note-editor');
    const titleIn = root.querySelector('#note-title-in');

    const updateWords = () => {
      const wc = root.querySelector('#note-wc');
      if (editor && wc) {
        const w = editor.innerText.trim().split(/\s+/).filter(Boolean).length;
        wc.textContent = `${w} words`;
      }
    };
    updateWords();

    const saveNow = () => {
      if (!editor || !titleIn) return;
      Store.update((s) => {
        const sub = s.wsSubjects.find((x) => x.id === activeSubId);
        const nt = sub && sub.notes.find((n) => n.id === activeNoteId);
        if (nt) {
          nt.title = titleIn.value.trim() || 'Untitled Note';
          nt.html = editor.innerHTML;
          nt.updated = 'Just now';
        }
      });
      const b = root.querySelector('#note-save-badge');
      if (b) { b.textContent = '✓ Auto-saved'; b.className = 'badge badge-savings'; }
    };

    const scheduleSave = () => {
      const b = root.querySelector('#note-save-badge');
      if (b) { b.textContent = 'Saving...'; b.className = 'badge badge-focus'; }
      if (autoSaveTimer) clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(saveNow, 360);
    };

    if (editor && titleIn) {
      editor.addEventListener('input', () => { updateWords(); scheduleSave(); });
      titleIn.addEventListener('input', scheduleSave);

      root.querySelectorAll('[data-cmd]').forEach((btn) => {
        btn.addEventListener('click', () => {
          editor.focus();
          document.execCommand(btn.getAttribute('data-cmd'), false, btn.getAttribute('data-val') || null);
          updateWords();
          scheduleSave();
        });
      });

      root.querySelector('#note-to-cards-btn').addEventListener('click', () => {
        saveNow();
        const sub = Store.getState().wsSubjects.find((x) => x.id === activeSubId);
        const label = `${sub ? sub.code + ': ' : ''}${titleIn.value.trim()}`;
        Store.update((s) => {
          s.wsStudyKit = Store.buildStudyKitFromText(label, editor.innerText.trim(), 'Standard');
          s.continueLearning.subject = label;
        });
        activeTab = 'flashcards';
        fcIndex = 0;
        fcFlipped = false;
        window.location.hash = '#flashcards';
        Utils.showToast('Generated 3D Flashcards from your lecture note!');
        render();
      });

      root.querySelector('#export-note-btn').addEventListener('click', () => {
        saveNow();
        const title = titleIn.value.trim() || 'Acadia_Note';
        Utils.downloadFile(`${title.replace(/\s+/g, '_')}.md`, `# ${title}\n\n${editor.innerText}`);
        Utils.showToast('Exported lecture note (.MD)');
      });

      root.querySelector('#delete-note-btn').addEventListener('click', () => {
        Store.update((s) => {
          const sub = s.wsSubjects.find((x) => x.id === activeSubId);
          if (sub) sub.notes = sub.notes.filter((n) => n.id !== activeNoteId);
        });
        activeNoteId = '';
        render();
      });
    }

    root.querySelectorAll('[data-pick-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        saveNow();
        activeSubId = btn.getAttribute('data-pick-sub');
        const sub = Store.getState().wsSubjects.find((x) => x.id === activeSubId);
        activeNoteId = sub && sub.notes[0] ? sub.notes[0].id : '';
        render();
      });
    });

    root.querySelectorAll('[data-pick-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        saveNow();
        activeNoteId = btn.getAttribute('data-pick-note');
        render();
      });
    });

    const nSearch = root.querySelector('#note-search-in');
    if (nSearch) {
      nSearch.addEventListener('input', () => {
        saveNow();
        noteSearch = nSearch.value;
        render();
        const ref = root.querySelector('#note-search-in');
        if (ref) { ref.focus(); ref.setSelectionRange(ref.value.length, ref.value.length); }
      });
    }

    ['#sub-units-in', '#sub-grade-in'].forEach((sel) => {
      const el = root.querySelector(sel);
      if (el) {
        el.addEventListener('change', () => {
          const u = Math.max(1, Math.min(6, Number(root.querySelector('#sub-units-in').value) || 3));
          const g = Math.max(1, Math.min(4, Number(root.querySelector('#sub-grade-in').value) || 3.88));
          Store.update((s) => {
            const sub = s.wsSubjects.find((x) => x.id === activeSubId);
            if (sub) { sub.units = u; sub.grade = g; }
          });
          Utils.showToast(`Course grade saved — Weighted GPA is now ${Store.getComputedMetrics().computedGpa}`);
          render();
        });
      }
    });

    const newNoteBtn = root.querySelector('#new-note-btn');
    if (newNoteBtn) {
      newNoteBtn.addEventListener('click', () => {
        saveNow();
        const nid = `nt_${Date.now()}`;
        Store.update((s) => {
          const sub = s.wsSubjects.find((x) => x.id === activeSubId);
          if (sub) {
            sub.notes.unshift({
              id: nid,
              title: `Lecture ${sub.notes.length + 1} Notes`,
              updated: 'Just now',
              html: '<p>Write key concepts, equations, and exam notes here...</p>'
            });
          }
        });
        activeNoteId = nid;
        render();
      });
    }

    root.querySelector('#add-course-form').addEventListener('submit', (e) => {
      e.preventDefault();
      saveNow();
      const code = root.querySelector('#nc-code').value.trim();
      const name = root.querySelector('#nc-name').value.trim();
      const grade = Math.max(1, Math.min(4, Number(root.querySelector('#nc-grade').value) || 3.9));
      if (!code || !name) return;
      const sid = `sub_${Date.now()}`;
      const nid = `nt_${Date.now()}`;
      Store.update((s) => {
        s.wsSubjects.push({
          id: sid,
          code,
          name,
          semester: '1st Sem 2026',
          instructor: 'Course Instructor',
          units: 3,
          grade,
          notes: [{ id: nid, title: `${name} — Lecture 1`, updated: 'Just now', html: `<p>Course overview for <strong>${Utils.esc(name)}</strong>.</p>` }]
        });
      });
      activeSubId = sid;
      activeNoteId = nid;
      Utils.showToast(`Created ${code} (${name}) — GPA synced!`);
      render();
    });
  }

  function renderFlashcardsMarkup(st) {
    const kit = st.wsStudyKit;
    const cards = kit.flashcards || [];
    if (fcIndex >= cards.length) fcIndex = 0;
    const cur = cards[fcIndex];
    const masteredCount = cards.filter((c) => c.mastered).length;

    return `
      <div class="flashcards-grid">
        <section class="surface-card widget-card flashcards-stage-card">
          <div class="section-header-row">
            <span class="badge badge-brand">${Utils.esc(kit.title)}</span>
            <div style="display:flex;gap:6px;">
              <button type="button" id="fc-shuffle-btn" class="tool-chip-btn">Shuffle</button>
              <button type="button" id="fc-toggle-add" class="tool-chip-btn">+ Add Card</button>
            </div>
          </div>

          ${showAddCard ? `
            <form id="fc-add-form" class="surface-recessed" style="padding:12px;margin-bottom:10px;display:flex;flex-direction:column;gap:8px;text-align:left;">
              <input id="fc-in-front" type="text" class="form-input" placeholder="Prompt / question..." required />
              <input id="fc-in-back" type="text" class="form-input" placeholder="Verified answer..." required />
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-primary btn-xs">Save Flashcard</button>
              </div>
            </form>
          ` : ''}

          ${cur ? `
            <div id="flashcard-3d" class="flashcard-scene ${fcFlipped ? 'flipped' : ''}" tabindex="0" role="button" aria-label="Flip flashcard">
              <div class="flashcard-inner">
                <div class="flashcard-face flashcard-front">
                  <span class="badge badge-brand" style="margin-bottom:10px;">Card ${fcIndex + 1} of ${cards.length} • Click to Flip</span>
                  <h3 style="font-size:1.12rem;max-width:480px;">${Utils.esc(cur.front)}</h3>
                </div>
                <div class="flashcard-face flashcard-back">
                  <span class="badge" style="background:rgba(255,255,255,0.18);color:#FFFFFF;margin-bottom:10px;">ANSWER</span>
                  <p style="font-size:0.95rem;line-height:1.55;max-width:490px;">${Utils.esc(cur.back)}</p>
                </div>
              </div>
            </div>

            <div class="flashcard-actions-row">
              <button type="button" id="fc-prev" class="btn btn-secondary btn-sm">← Prev</button>
              <button type="button" id="fc-flip" class="btn btn-secondary btn-sm">Flip</button>
              <button type="button" id="fc-review" class="btn btn-ghost btn-sm">Review Again</button>
              <button type="button" id="fc-master" class="btn btn-primary btn-sm">${cur.mastered ? '★ Mastered' : '✓ Mark Mastered'}</button>
              <button type="button" id="fc-next" class="btn btn-secondary btn-sm">Next →</button>
            </div>
          ` : `<p>No flashcards yet.</p>`}
        </section>

        <aside class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Deck Mastery</h3>
            <span class="badge badge-savings">${masteredCount}/${cards.length}</span>
          </div>
          <div class="deck-queue-list">
            ${cards.map((c, idx) => `
              <button type="button" class="deck-queue-item ${idx === fcIndex ? 'active' : ''}" data-jump-fc="${idx}">
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${idx + 1}. ${Utils.esc(c.front)}</span>
                <span class="badge ${c.mastered ? 'badge-savings' : 'badge-neutral'}">${c.mastered ? '★' : '•'}</span>
              </button>
            `).join('')}
          </div>
        </aside>
      </div>
    `;
  }

  function bindFlashcardsEvents(root) {
    const cards = Store.getState().wsStudyKit.flashcards || [];
    const card3d = root.querySelector('#flashcard-3d');
    if (card3d) {
      const flip = () => {
        fcFlipped = !fcFlipped;
        card3d.classList.toggle('flipped', fcFlipped);
      };
      card3d.addEventListener('click', flip);
      card3d.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
      });
      root.querySelector('#fc-flip').addEventListener('click', flip);
      root.querySelector('#fc-prev').addEventListener('click', () => {
        fcFlipped = false;
        fcIndex = (fcIndex - 1 + cards.length) % cards.length;
        render();
      });
      root.querySelector('#fc-next').addEventListener('click', () => {
        fcFlipped = false;
        fcIndex = (fcIndex + 1) % cards.length;
        render();
      });
      root.querySelector('#fc-review').addEventListener('click', () => {
        Store.update((s) => { if (s.wsStudyKit.flashcards[fcIndex]) s.wsStudyKit.flashcards[fcIndex].mastered = false; });
        fcFlipped = false;
        fcIndex = (fcIndex + 1) % cards.length;
        render();
      });
      root.querySelector('#fc-master').addEventListener('click', () => {
        Store.update((s) => { if (s.wsStudyKit.flashcards[fcIndex]) s.wsStudyKit.flashcards[fcIndex].mastered = true; });
        fcFlipped = false;
        fcIndex = (fcIndex + 1) % cards.length;
        Utils.showToast('Marked mastered — Dashboard Mastery chart updated!');
        render();
      });
    }

    const shuf = root.querySelector('#fc-shuffle-btn');
    if (shuf) {
      shuf.addEventListener('click', () => {
        Store.update((s) => { s.wsStudyKit.flashcards.sort(() => Math.random() - 0.5); });
        fcIndex = 0;
        fcFlipped = false;
        render();
      });
    }

    const toggleAdd = root.querySelector('#fc-toggle-add');
    if (toggleAdd) {
      toggleAdd.addEventListener('click', () => { showAddCard = !showAddCard; render(); });
    }

    const addForm = root.querySelector('#fc-add-form');
    if (addForm) {
      addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const front = root.querySelector('#fc-in-front').value.trim();
        const back = root.querySelector('#fc-in-back').value.trim();
        if (!front || !back) return;
        Store.update((s) => { s.wsStudyKit.flashcards.push({ id: `fc_${Date.now()}`, front, back, mastered: false }); });
        showAddCard = false;
        fcIndex = Store.getState().wsStudyKit.flashcards.length - 1;
        render();
      });
    }

    root.querySelectorAll('[data-jump-fc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        fcIndex = Number(btn.getAttribute('data-jump-fc'));
        fcFlipped = false;
        render();
      });
    });
  }

  function renderStudyHubMarkup(st) {
    const peers = st.wsStudyPeers || [];
    const guides = st.wsCommunityNotes || [];

    return `
      <div class="study-hub-grid">
        <!-- Active Study Peers (Moved cleanly from Dashboard right rail) -->
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Active Study Peers</h3>
            <span class="badge badge-savings">${peers.length} Online</span>
          </div>
          <div class="peers-list">
            ${peers.map((p) => `
              <div class="peer-row">
                <span class="peer-avatar">
                  ${Utils.esc(p.initials)}
                  <span class="peer-status-dot"></span>
                </span>
                <div class="peer-info">
                  <div class="peer-name">${Utils.esc(p.name)}</div>
                  <div class="peer-topic">${Utils.esc(p.topic)}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-xs" data-wave-peer="${Utils.esc(p.name)}">Invite</button>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Peer Community Library Guides -->
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Community Study Guides</h3>
            <span class="badge badge-milestones">${guides.length} Verified</span>
          </div>

          <div class="community-guides-stack">
            ${guides.map((g) => `
              <article class="surface-recessed" style="padding:14px 16px;">
                <div class="section-header-row" style="margin-bottom:6px;">
                  <span class="badge badge-academics">${Utils.esc(g.subject)}</span>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="tool-chip-btn ${g.likedByMe ? 'active' : ''}" data-like-guide="${g.id}">♥ ${g.likes}</button>
                    <button type="button" class="btn btn-primary btn-xs" data-import-guide="${g.id}">+ Save to My Notes</button>
                  </div>
                </div>
                <h4 style="font-size:0.95rem;margin-bottom:4px;">${Utils.esc(g.title)}</h4>
                <p style="font-size:0.8rem;color:var(--text-secondary);">By <strong>${Utils.esc(g.author)}</strong> — ${Utils.esc(g.summary)}</p>
                <pre class="guide-preview-pre">${Utils.esc(g.content)}</pre>
              </article>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function bindStudyHubEvents(root) {
    root.querySelectorAll('[data-wave-peer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Utils.showToast(`Sent study session invite to ${btn.getAttribute('data-wave-peer')}!`);
      });
    });

    root.querySelectorAll('[data-like-guide]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-like-guide');
        Store.update((s) => {
          const g = s.wsCommunityNotes.find((x) => x.id === id);
          if (g) {
            g.likedByMe = !g.likedByMe;
            g.likes += g.likedByMe ? 1 : -1;
          }
        });
        render();
      });
    });

    root.querySelectorAll('[data-import-guide]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-import-guide');
        const g = Store.getState().wsCommunityNotes.find((x) => x.id === id);
        if (!g) return;
        const nid = `nt_${Date.now()}`;
        Store.update((s) => {
          if (s.wsSubjects[0]) {
            s.wsSubjects[0].notes.unshift({
              id: nid,
              title: `[Peer Guide] ${g.title}`,
              updated: 'Imported just now',
              html: `<p><em>By ${Utils.esc(g.author)}</em></p><pre>${Utils.esc(g.content)}</pre>`
            });
          }
        });
        activeNoteId = nid;
        activeTab = 'notes';
        window.location.hash = '';
        Utils.showToast(`Imported "${g.title}" into your Notebooks!`);
        render();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    resolveTabFromHash();
    Shell.init({
      basePath: '..',
      activePage: 'notes',
      breadcrumb: 'Study Hub & Notes',
      pageTitle: 'Subjects, Notes & Flashcards'
    });
    render();
    window.addEventListener('hashchange', () => { resolveTabFromHash(); render(); });
    window.addEventListener('acadia:statechange', render);
  });
})();
