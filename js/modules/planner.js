/* ==========================================================================
   PLANNER MODULE — Monthly Calendar, Drag-Drop Kanban & Pomodoro Focus Timer
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  let activeTab = 'calendar'; // 'calendar' | 'kanban' | 'subjects' | 'focus'
  let calViewMode = 'monthly'; // 'daily' | 'weekly' | 'monthly'
  let activeSubId = 'sub1';
  let activeNoteId = 'nt1';
  let noteSearch = '';
  let semFilter = 'all';
  const nowD = new Date();
  let pCalYear = nowD.getFullYear();
  let pCalMonth = nowD.getMonth();
  let pSelectedDate = Utils.formatDateISO(pCalYear, pCalMonth, nowD.getDate());

  /* Pomodoro State */
  let pomoMode = 'focus';
  let pomoRemainingSec = 25 * 60;
  let pomoTotalSec = 25 * 60;
  let pomoRunning = false;
  let pomoCustomAdjusted = false;
  let pomoInterval = null;
  let audioCtx = null;
  let ambientNode = null;
  let ambientGain = null;
  let ambientMode = 'off';

  function resolveTabFromUrl() {
    const h = window.location.hash.replace(/^#/, '');
    if (h === 'kanban' || h === 'focus' || h === 'calendar' || h === 'subjects') {
      activeTab = h;
    } else {
      activeTab = 'calendar';
    }
    const params = new URLSearchParams(window.location.search);
    const d = params.get('date');
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      pSelectedDate = d;
      const parts = d.split('-').map(Number);
      pCalYear = parts[0];
      pCalMonth = parts[1] - 1;
    }
  }

  function stopAmbientSound() {
    if (ambientNode) {
      try { ambientNode.stop(); ambientNode.disconnect(); } catch (err) {}
      ambientNode = null;
    }
    ambientMode = 'off';
  }

  function startAmbientSound(type) {
    stopAmbientSound();
    if (type === 'off') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      ambientGain = audioCtx.createGain();
      ambientGain.gain.value = 0.06;
      ambientGain.connect(audioCtx.destination);

      if (type === 'rain' || type === 'brown') {
        const bufSize = audioCtx.sampleRate * 2;
        const noiseBuf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        const out = noiseBuf.getChannelData(0);
        let lastOut = 0.0;
        const coeff = type === 'brown' ? 0.018 : 0.045;
        for (let i = 0; i < bufSize; i++) {
          const white = Math.random() * 2 - 1;
          out[i] = (lastOut + coeff * white) / (1 + coeff);
          lastOut = out[i];
          out[i] *= 2.5;
        }
        const src = audioCtx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        src.connect(ambientGain);
        src.start(0);
        ambientNode = src;
      } else if (type === 'drone') {
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 174;
        osc.connect(ambientGain);
        osc.start();
        ambientNode = osc;
      }
      ambientMode = type;
    } catch (err) {
      console.warn('Web Audio unavailable:', err);
    }
  }

  function render() {
    const root = document.getElementById('planner-root');
    if (!root) return;

    const st = Store.getState();
    const metrics = Store.getComputedMetrics();

    root.innerHTML = `
      <div class="view-animate">
        <div class="ws-command-bar">
          <div class="ws-title-block">
            <div class="ws-title-meta">
              <span class="badge badge-focus">${metrics.pendingKanban} Active Tasks</span>
              <span class="badge badge-neutral">${st.stats.loggedStudyMinutes}m Focused Today</span>
            </div>
            <h2>Schedules, Deadlines &amp; Deep Focus</h2>
          </div>

          <div class="ws-tabs-bar" role="tablist">
            <button type="button" class="ws-tab-btn ${activeTab === 'calendar' ? 'active' : ''}" data-ptab="calendar">Planner &amp; Calendar</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'kanban' ? 'active' : ''}" data-ptab="kanban">Task Manager</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'subjects' ? 'active' : ''}" data-ptab="subjects">Subjects &amp; Notes</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'focus' ? 'active' : ''}" data-ptab="focus">Focus Timer</button>
          </div>
        </div>

        ${activeTab === 'calendar' ? renderCalendarMarkup(st) : ''}
        ${activeTab === 'kanban' ? renderKanbanMarkup(st) : ''}
        ${activeTab === 'subjects' ? renderSubjectsNotesMarkup(st, metrics) : ''}
        ${activeTab === 'focus' ? renderFocusMarkup(st, metrics) : ''}
      </div>
    `;

    root.querySelectorAll('[data-ptab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-ptab');
        window.location.hash = activeTab === 'calendar' ? '' : `#${activeTab}`;
        render();
      });
    });

    if (activeTab === 'calendar') bindCalendarEvents(root);
    if (activeTab === 'kanban') bindKanbanEvents(root);
    if (activeTab === 'subjects') bindSubjectsNotesEvents(root);
    if (activeTab === 'focus') bindFocusEvents(root);
  }

  function renderCalendarMarkup(st) {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const events = st.calendarEvents || [];
    const firstDay = (new Date(pCalYear, pCalMonth, 1).getDay() + 6) % 7;
    const daysCount = new Date(pCalYear, pCalMonth + 1, 0).getDate();

    let scheduleViewHtml = '';

    if (calViewMode === 'monthly') {
      let cells = '';
      for (let i = 0; i < firstDay; i++) cells += `<div class="full-cal-cell empty"></div>`;
      for (let d = 1; d <= daysCount; d++) {
        const iso = Utils.formatDateISO(pCalYear, pCalMonth, d);
        const dayEvs = events.filter((e) => e.date === iso);
        cells += `
          <div class="full-cal-cell ${iso === pSelectedDate ? 'selected' : ''}" data-fcal-date="${iso}">
            <span class="cal-day-num">${d}</span>
            ${dayEvs.slice(0, 2).map((ev) => `<span class="cal-chip">${Utils.esc(ev.title)}</span>`).join('')}
          </div>
        `;
      }
      scheduleViewHtml = `
        <div class="full-cal-grid">
          <div class="full-cal-head">Mon</div><div class="full-cal-head">Tue</div><div class="full-cal-head">Wed</div>
          <div class="full-cal-head">Thu</div><div class="full-cal-head">Fri</div><div class="full-cal-head">Sat</div><div class="full-cal-head">Sun</div>
          ${cells}
        </div>
      `;
    } else if (calViewMode === 'weekly') {
      const selParts = pSelectedDate.split('-').map(Number);
      const selObj = new Date(selParts[0], selParts[1] - 1, selParts[2]);
      const dayOfWeek = (selObj.getDay() + 6) % 7;
      const monday = new Date(selObj);
      monday.setDate(selObj.getDate() - dayOfWeek);
      const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      let weekCards = '';
      for (let i = 0; i < 7; i++) {
        const cur = new Date(monday);
        cur.setDate(monday.getDate() + i);
        const iso = Utils.formatDateISO(cur.getFullYear(), cur.getMonth(), cur.getDate());
        const dayEvs = events.filter((e) => e.date === iso);
        weekCards += `
          <div class="full-cal-cell ${iso === pSelectedDate ? 'selected' : ''}" style="min-height:132px;" data-fcal-date="${iso}">
            <span class="cal-day-num">${dayLabels[i]} ${cur.getDate()}</span>
            ${dayEvs.length === 0
              ? `<span style="font-size:0.7rem;color:var(--text-subtle);">Open</span>`
              : dayEvs.map((ev) => `<span class="cal-chip" title="${Utils.esc(ev.time)}">${Utils.esc(ev.time)} · ${Utils.esc(ev.title)}</span>`).join('')}
          </div>
        `;
      }
      scheduleViewHtml = `<div class="full-cal-grid">${weekCards}</div>`;
    } else {
      const dayEvs = events.filter((e) => e.date === pSelectedDate);
      const slots = ['8:00 AM', '10:30 AM', '1:00 PM', '2:00 PM', '5:00 PM', '8:00 PM'];
      scheduleViewHtml = `
        <div style="display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:0.82rem;font-weight:700;color:var(--accent-brand-text);">Daily Academic Timeline &mdash; ${pSelectedDate}</div>
          ${slots.map((slot) => {
            const matched = dayEvs.filter((e) => String(e.time || '').toLowerCase().includes(slot.split(':')[0]));
            return `
              <div class="surface-recessed" style="display:grid;grid-template-columns:84px minmax(0,1fr);gap:10px;padding:10px 12px;border-radius:10px;align-items:center;">
                <span style="font-size:0.76rem;font-weight:700;color:var(--text-muted);">${slot}</span>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${matched.length > 0
                    ? matched.map((m) => `<span class="badge badge-brand">${Utils.esc(m.tag)}: ${Utils.esc(m.title)}</span>`).join('')
                    : `<span style="font-size:0.76rem;color:var(--text-subtle);">Available study block</span>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    const selectedEvs = events.filter((e) => e.date === pSelectedDate);

    return `
      <div class="planner-cal-layout">
        <section class="surface-card widget-card">
          <div class="section-header-row" style="flex-wrap:wrap;">
            <h3 class="section-title">${months[pCalMonth]} ${pCalYear}</h3>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <div class="filter-pills" role="group" aria-label="Calendar schedule mode">
                <button type="button" class="filter-pill ${calViewMode === 'daily' ? 'active' : ''}" data-calmode="daily">Daily</button>
                <button type="button" class="filter-pill ${calViewMode === 'weekly' ? 'active' : ''}" data-calmode="weekly">Weekly</button>
                <button type="button" class="filter-pill ${calViewMode === 'monthly' ? 'active' : ''}" data-calmode="monthly">Monthly</button>
              </div>
              <button type="button" id="fcal-prev" class="btn btn-secondary btn-sm">&larr;</button>
              <button type="button" id="fcal-next" class="btn btn-secondary btn-sm">&rarr;</button>
            </div>
          </div>
          ${scheduleViewHtml}
        </section>

        <aside class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Academic Planner &bull; ${pSelectedDate}</h3>
            <span class="badge badge-academics">${selectedEvs.length}</span>
          </div>

          <div class="agenda-stack">
            ${selectedEvs.length === 0 ? `
              <div class="empty-state-box">No assignments, exams, or deadlines on this date.</div>
            ` : selectedEvs.map((ev) => `
              <div class="cal-event-pill">
                <div>
                  <div>${Utils.esc(ev.title)}</div>
                  <div style="font-size:0.71rem;color:var(--text-muted);">${Utils.esc(ev.tag)} &bull; ${Utils.esc(ev.time)}</div>
                </div>
                <button type="button" class="row-del-btn" data-del-ev="${ev.id}" aria-label="Remove event">&#10005;</button>
              </div>
            `).join('')}
          </div>

          <form id="add-cal-ev-form" class="agenda-form">
            <span class="form-label">+ Plan Item for ${pSelectedDate}</span>
            <input id="cev-title" type="text" class="form-input" placeholder="Assignment, exam, project, deadline..." required />
            <div class="agenda-row-2">
              <input id="cev-time" type="text" class="form-input" value="10:30 AM" placeholder="Time" />
              <select id="cev-tag" class="form-select">
                <option value="Assignment">Assignment</option>
                <option value="Examination">Examination</option>
                <option value="Project">Project</option>
                <option value="Deadline">Deadline</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Add to Planner</button>
          </form>
        </aside>
      </div>
    `;
  }

  function bindCalendarEvents(root) {
    root.querySelectorAll('[data-calmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        calViewMode = btn.getAttribute('data-calmode');
        render();
      });
    });
    root.querySelector('#fcal-prev').addEventListener('click', () => {
      pCalMonth--;
      if (pCalMonth < 0) { pCalMonth = 11; pCalYear--; }
      render();
    });
    root.querySelector('#fcal-next').addEventListener('click', () => {
      pCalMonth++;
      if (pCalMonth > 11) { pCalMonth = 0; pCalYear++; }
      render();
    });
    root.querySelectorAll('[data-fcal-date]').forEach((cell) => {
      cell.addEventListener('click', () => {
        pSelectedDate = cell.getAttribute('data-fcal-date');
        render();
      });
    });
    root.querySelector('#add-cal-ev-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = root.querySelector('#cev-title').value.trim();
      const time = root.querySelector('#cev-time').value.trim() || '10:30 AM';
      const tag = root.querySelector('#cev-tag').value;
      if (!title) return;
      Store.update((s) => {
        s.calendarEvents.push({ id: `ev_${Date.now()}`, date: pSelectedDate, title, time, tag });
      });
      Utils.showToast(`Planned "${title}" on ${pSelectedDate}!`);
      render();
    });
    root.querySelectorAll('[data-del-ev]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-ev');
        Store.update((s) => { s.calendarEvents = s.calendarEvents.filter((x) => x.id !== id); });
        render();
      });
    });
  }

  /* ========================================================================
     TAB 3: SUBJECT ORGANIZER & PERSONAL NOTES (Moved from Study Hub per Spec)
     ======================================================================== */
  function renderSubjectsNotesMarkup(st, metrics) {
    const allSubjects = st.wsSubjects || [];
    const semesters = Array.from(new Set(allSubjects.map((s) => s.semester || '1st Sem 2026')));
    const subjects = semFilter === 'all' ? allSubjects : allSubjects.filter((s) => s.semester === semFilter);
    const curSub = subjects.find((s) => s.id === activeSubId) || subjects[0];
    if (curSub) activeSubId = curSub.id;

    const visibleNotes = curSub
      ? (curSub.notes || []).filter((n) => !noteSearch.trim() || n.title.toLowerCase().includes(noteSearch.toLowerCase()))
      : [];
    const curNote = (curSub && (curSub.notes || []).find((n) => n.id === activeNoteId)) || visibleNotes[0] || (curSub && curSub.notes && curSub.notes[0]);
    if (curNote) activeNoteId = curNote.id;

    return `
      <div class="notebook-3pane">
        <!-- Pane 1: Subject Organizer (by subject, course, or semester) -->
        <section class="surface-card widget-card notebook-pane">
          <div>
            <div class="section-header-row">
              <div>
                <h3 class="section-title">Subject Organizer</h3>
                <div class="gpa-caption">Avg GPA: ${Utils.esc(metrics.computedGpa)}</div>
              </div>
              <span class="badge badge-academics">${subjects.length}</span>
            </div>

            <select id="sem-filter-select" class="form-select" style="margin-bottom:10px;font-size:0.78rem;" aria-label="Filter by semester">
              <option value="all" ${semFilter === 'all' ? 'selected' : ''}>All Semesters</option>
              ${semesters.map((sm) => `<option value="${Utils.esc(sm)}" ${semFilter === sm ? 'selected' : ''}>${Utils.esc(sm)}</option>`).join('')}
            </select>

            <div>
              ${subjects.map((sub) => `
                <button type="button" class="subject-folder-item ${curSub && sub.id === curSub.id ? 'active' : ''}" data-pick-sub="${sub.id}">
                  <div style="min-width:0;">
                    <div class="subject-code">${Utils.esc(sub.code)} &middot; ${Utils.esc(sub.semester || '')}</div>
                    <div class="subject-name">${Utils.esc(sub.name)}</div>
                  </div>
                  <span class="subject-grade-tag">${Number(sub.grade || 0).toFixed(2)}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <form id="add-subject-form" class="add-sub-form">
            <span class="form-label">+ Add Subject / Course</span>
            <input id="new-sub-code" type="text" class="form-input" placeholder="Code (e.g. CS 315)" required />
            <input id="new-sub-name" type="text" class="form-input" placeholder="Course Title" required />
            <div style="display:grid;grid-template-columns:1fr 78px;gap:6px;">
              <input id="new-sub-sem" type="text" class="form-input" value="2nd Sem 2026" placeholder="Semester" />
              <input id="new-sub-grade" type="number" step="0.01" min="1" max="4" value="3.85" class="form-input" title="GPA" />
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Add Subject</button>
          </form>
        </section>

        <!-- Pane 2: Notes List under Subject -->
        <section class="surface-card widget-card notebook-pane">
          <div style="display:flex;flex-direction:column;flex:1;">
            <div class="section-header-row">
              <h3 class="section-title">${curSub ? Utils.esc(curSub.code) : 'Notes'}</h3>
              <button type="button" id="new-note-btn" class="btn btn-primary btn-xs">+ Note</button>
            </div>
            <input id="note-search-input" type="search" class="form-input" style="margin-bottom:12px;" placeholder="Filter personal notes..." value="${Utils.esc(noteSearch)}" />
            <div style="display:flex;flex-direction:column;flex:1;">
              ${visibleNotes.length === 0 ? `
                <div class="empty-state-box">No notes under this subject yet.</div>
              ` : visibleNotes.map((nt) => `
                <button type="button" class="note-list-item ${curNote && nt.id === curNote.id ? 'active' : ''}" data-pick-note="${nt.id}">
                  <div class="note-list-title">${Utils.esc(nt.title)}</div>
                  <div class="note-list-meta">${Utils.esc(nt.updated)}</div>
                </button>
              `).join('')}
            </div>
          </div>
        </section>

        <!-- Pane 3: Structured Personal Notes Editor -->
        <section class="surface-card widget-card note-editor-pane">
          ${curNote ? `
            <div class="note-editor-head">
              <input id="note-title-input" type="text" class="note-title-input" value="${Utils.esc(curNote.title)}" aria-label="Note title" />
              <div style="display:flex;gap:6px;">
                <button type="button" id="send-note-ai-btn" class="btn btn-secondary btn-xs">Send to AI</button>
                <button type="button" id="del-note-btn" class="btn btn-ghost btn-xs" style="color:var(--accent-finance-neg-text);">Delete</button>
              </div>
            </div>
            <div class="editor-toolbar">
              <button type="button" class="editor-tool-btn" data-ncmd="bold"><strong>B</strong></button>
              <button type="button" class="editor-tool-btn" data-ncmd="italic"><em>I</em></button>
              <button type="button" class="editor-tool-btn" data-ncmd="formatBlock" data-nval="H3">H3</button>
              <button type="button" class="editor-tool-btn" data-ncmd="insertUnorderedList">&bull; List</button>
              <button type="button" class="editor-tool-btn" data-ncmd="formatBlock" data-nval="BLOCKQUOTE">Quote</button>
            </div>
            <div id="personal-note-body" class="note-editor-canvas" contenteditable="true">${curNote.html}</div>
          ` : `<div class="priority-empty">Select or create a personal note to begin editing.</div>`}
        </section>
      </div>
    `;
  }

  function bindSubjectsNotesEvents(root) {
    const semSel = root.querySelector('#sem-filter-select');
    if (semSel) {
      semSel.addEventListener('change', () => { semFilter = semSel.value; render(); });
    }
    root.querySelectorAll('[data-pick-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSubId = btn.getAttribute('data-pick-sub');
        activeNoteId = null;
        render();
      });
    });
    root.querySelectorAll('[data-pick-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeNoteId = btn.getAttribute('data-pick-note');
        render();
      });
    });
    const searchInp = root.querySelector('#note-search-input');
    if (searchInp) {
      searchInp.addEventListener('input', () => { noteSearch = searchInp.value; render(); });
    }
    root.querySelector('#add-subject-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = root.querySelector('#new-sub-code').value.trim();
      const name = root.querySelector('#new-sub-name').value.trim();
      const semester = root.querySelector('#new-sub-sem').value.trim() || '2nd Sem 2026';
      const grade = Number(root.querySelector('#new-sub-grade').value) || 3.85;
      if (!code || !name) return;
      const id = `sub_${Date.now()}`;
      Store.update((s) => {
        s.wsSubjects.push({
          id,
          code,
          name,
          semester,
          units: 3,
          grade,
          notes: [{ id: `nt_${Date.now()}`, title: `${code} Course Overview`, updated: 'Just now', html: `<p>Structured notes for <strong>${Utils.esc(name)}</strong>.</p>` }]
        });
      });
      activeSubId = id;
      Utils.showToast(`Added ${code} to Subject Organizer`);
      render();
    });
    const newNoteBtn = root.querySelector('#new-note-btn');
    if (newNoteBtn) {
      newNoteBtn.addEventListener('click', () => {
        const nid = `nt_${Date.now()}`;
        Store.update((s) => {
          const sub = (s.wsSubjects || []).find((x) => x.id === activeSubId);
          if (sub) sub.notes.unshift({ id: nid, title: 'Untitled Lecture Note', updated: 'Just now', html: '<p>Start writing structured lecture notes...</p>' });
        });
        activeNoteId = nid;
        render();
      });
    }
    const titleInp = root.querySelector('#note-title-input');
    const bodyEl = root.querySelector('#personal-note-body');
    const saveNote = () => {
      if (!titleInp || !bodyEl) return;
      Store.update((s) => {
        const sub = (s.wsSubjects || []).find((x) => x.id === activeSubId);
        const nt = sub && sub.notes.find((x) => x.id === activeNoteId);
        if (nt) {
          nt.title = titleInp.value.trim() || 'Untitled Note';
          nt.html = bodyEl.innerHTML;
          nt.updated = 'Saved just now';
        }
      });
    };
    if (titleInp) titleInp.addEventListener('input', saveNote);
    if (bodyEl) bodyEl.addEventListener('input', saveNote);
    root.querySelectorAll('[data-ncmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!bodyEl) return;
        bodyEl.focus();
        document.execCommand(btn.getAttribute('data-ncmd'), false, btn.getAttribute('data-nval') || null);
        saveNote();
      });
    });
    const sendAi = root.querySelector('#send-note-ai-btn');
    if (sendAi && bodyEl && titleInp) {
      sendAi.addEventListener('click', () => {
        Store.update((s) => {
          s.wsAiDoc.docTitle = titleInp.value.trim() || 'Personal Note';
          s.wsAiDoc.docText = bodyEl.innerText.trim();
        });
        Utils.showToast('Synced note to AI Academic Workspace!');
        window.location.href = 'ai-coach.html';
      });
    }
    const delBtn = root.querySelector('#del-note-btn');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        Store.update((s) => {
          const sub = (s.wsSubjects || []).find((x) => x.id === activeSubId);
          if (sub) sub.notes = sub.notes.filter((x) => x.id !== activeNoteId);
        });
        activeNoteId = null;
        Utils.showToast('Note deleted');
        render();
      });
    }
  }

  function renderKanbanMarkup(st) {
    const tasks = st.wsKanbanTasks || [];
    const cols = [
      { key: 'todo', label: 'To-Do Queue', badge: 'badge-academics' },
      { key: 'inprogress', label: 'In Progress', badge: 'badge-focus' },
      { key: 'done', label: 'Completed', badge: 'badge-savings' }
    ];

    return `
      <form id="add-kanban-form" class="surface-card widget-card kanban-add-form">
        <div class="form-group">
          <label class="form-label" for="kb-title">New Task / Assignment</label>
          <input id="kb-title" type="text" class="form-input" placeholder="e.g. Implement AVL Tree Lab" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="kb-subject">Course</label>
          <input id="kb-subject" type="text" class="form-input" placeholder="CS 302" />
        </div>
        <div class="form-group">
          <label class="form-label" for="kb-priority">Priority</label>
          <select id="kb-priority" class="form-select">
            <option value="High">High</option>
            <option value="Medium" selected>Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="kb-due">Due</label>
          <input id="kb-due" type="text" class="form-input" placeholder="Fri • 5 PM" />
        </div>
        <button type="submit" class="btn btn-primary">+ Add Task</button>
      </form>

      <div class="kanban-board">
        ${cols.map((col) => {
          const items = tasks.filter((t) => t.status === col.key);
          return `
            <section class="kanban-col" data-col-status="${col.key}">
              <div class="section-header-row" style="margin-bottom:4px;">
                <h3 class="section-title">${col.label}</h3>
                <span class="badge ${col.badge}">${items.length}</span>
              </div>
              ${items.map((t) => `
                <article class="kanban-task-card" draggable="true" data-drag-id="${t.id}">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span class="badge ${t.priority === 'High' ? 'badge-expense' : t.priority === 'Medium' ? 'badge-focus' : 'badge-academics'}">${Utils.esc(t.priority)}</span>
                    <button type="button" class="row-del-btn" data-kb-del="${t.id}" aria-label="Delete task">✕</button>
                  </div>
                  <strong style="font-size:0.88rem;">${Utils.esc(t.title)}</strong>
                  <div style="font-size:0.74rem;color:var(--text-muted);display:flex;justify-content:space-between;">
                    <span>${Utils.esc(t.subject)}</span><span>${Utils.esc(t.due)}</span>
                  </div>
                  <div class="kanban-card-actions">
                    ${col.key !== 'todo' ? `<button type="button" class="btn btn-ghost btn-xs" data-kb-id="${t.id}" data-kb-move="todo">← To-Do</button>` : ''}
                    ${col.key !== 'inprogress' ? `<button type="button" class="btn btn-secondary btn-xs" data-kb-id="${t.id}" data-kb-move="inprogress">In Progress</button>` : ''}
                    ${col.key !== 'done' ? `<button type="button" class="btn btn-primary btn-xs" data-kb-id="${t.id}" data-kb-move="done">✓ Done</button>` : ''}
                    ${col.key !== 'done' ? `<button type="button" class="btn btn-ghost btn-xs" data-kb-focus="${Utils.esc(t.title)}">Focus →</button>` : ''}
                  </div>
                </article>
              `).join('')}
            </section>
          `;
        }).join('')}
      </div>
    `;
  }

  function bindKanbanEvents(root) {
    root.querySelector('#add-kanban-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = root.querySelector('#kb-title').value.trim();
      const subject = root.querySelector('#kb-subject').value.trim() || 'General';
      const priority = root.querySelector('#kb-priority').value;
      const due = root.querySelector('#kb-due').value.trim() || 'This Week';
      if (!title) return;
      Store.update((s) => {
        s.wsKanbanTasks.unshift({ id: `kt_${Date.now()}`, title, subject, priority, due, status: 'todo' });
      });
      Utils.showToast('Added task — synced with Dashboard KPIs!');
      render();
    });

    root.querySelectorAll('[data-kb-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-kb-id');
        const next = btn.getAttribute('data-kb-move');
        Store.update((s) => {
          const t = s.wsKanbanTasks.find((x) => x.id === id);
          if (t) t.status = next;
        });
        render();
      });
    });

    root.querySelectorAll('[data-kb-focus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.update((s) => { s.wsPomodoro.boundTask = btn.getAttribute('data-kb-focus'); });
        activeTab = 'focus';
        window.location.hash = '#focus';
        render();
      });
    });

    root.querySelectorAll('[data-kb-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-kb-del');
        Store.update((s) => { s.wsKanbanTasks = s.wsKanbanTasks.filter((x) => x.id !== id); });
        render();
      });
    });

    let draggedId = null;
    root.querySelectorAll('[data-drag-id]').forEach((card) => {
      card.addEventListener('dragstart', () => { draggedId = card.getAttribute('data-drag-id'); });
    });
    root.querySelectorAll('[data-col-status]').forEach((col) => {
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', () => { col.classList.remove('drag-over'); });
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        const next = col.getAttribute('data-col-status');
        if (!draggedId || !next) return;
        Store.update((s) => {
          const t = s.wsKanbanTasks.find((x) => x.id === draggedId);
          if (t) t.status = next;
        });
        draggedId = null;
        render();
      });
    });
  }

  function renderFocusMarkup(st, metrics) {
    const cfg = st.wsPomodoro;
    if (!pomoRunning && !pomoCustomAdjusted && pomoRemainingSec === pomoTotalSec) {
      const m = pomoMode === 'focus' ? cfg.focusMins : pomoMode === 'short' ? cfg.shortMins : cfg.longMins;
      pomoTotalSec = m * 60;
      pomoRemainingSec = pomoTotalSec;
    }

    const r = 92;
    const circ = 2 * Math.PI * r;
    const pct = pomoTotalSec > 0 ? (pomoTotalSec - pomoRemainingSec) / pomoTotalSec : 0;
    const dashOffset = circ - pct * circ;
    const ringColor = pomoMode === 'focus' ? '#D96B43' : '#0D9488';

    const openTasks = [
      ...st.priorities.filter((p) => !p.done).map((p) => p.title),
      ...st.wsKanbanTasks.filter((k) => k.status !== 'done').map((k) => k.title)
    ];

    return `
      <div class="pomo-cockpit-grid">
        <section class="surface-card widget-card pomo-stage">
          <div>
            <div class="ws-tabs-bar">
              <button type="button" class="ws-tab-btn ${pomoMode === 'focus' ? 'active' : ''}" data-pmode="focus">Focus (${cfg.focusMins}m)</button>
              <button type="button" class="ws-tab-btn ${pomoMode === 'short' ? 'active' : ''}" data-pmode="short">Short Break (${cfg.shortMins}m)</button>
              <button type="button" class="ws-tab-btn ${pomoMode === 'long' ? 'active' : ''}" data-pmode="long">Long Break (${cfg.longMins}m)</button>
            </div>
          </div>

          <select id="pomo-task-bind" class="form-select" aria-label="Target study task">
            <option value="General Deep Study">Focusing on: General Deep Study</option>
            ${openTasks.map((t) => `<option value="${Utils.esc(t)}" ${cfg.boundTask === t ? 'selected' : ''}>🎯 ${Utils.esc(t)}</option>`).join('')}
          </select>

          <div class="pomo-ring-box">
            <svg width="216" height="216" viewBox="0 0 216 216">
              <circle cx="108" cy="108" r="${r}" fill="none" stroke="#F3F1F9" stroke-width="13" />
              <circle id="pomo-ring-progress" cx="108" cy="108" r="${r}" fill="none" stroke="${ringColor}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 108 108)" />
            </svg>
            <div class="pomo-time-display">
              <div id="pomo-digits" class="pomo-clock-digits">${Utils.formatMMSS(pomoRemainingSec)}</div>
              <span class="badge ${pomoMode === 'focus' ? 'badge-focus' : 'badge-milestones'}" style="margin-top:6px;">
                Session #${cfg.completedSessions + 1}
              </span>
            </div>
          </div>

          <div class="pomo-controls-row">
            <button type="button" id="pomo-start-btn" class="btn ${pomoRunning ? 'btn-secondary' : 'btn-primary'} btn-lg">
              ${pomoRunning ? 'Pause' : 'Start Session'}
            </button>
            <button type="button" id="pomo-plus5-btn" class="btn btn-secondary">+5m</button>
            <button type="button" id="pomo-reset-btn" class="btn btn-secondary">Reset</button>
            <button type="button" id="pomo-log-btn" class="btn btn-ghost">✓ Complete &amp; Log</button>
          </div>

          <div class="pomo-settings-grid">
            <div class="form-group">
              <label class="form-label" for="pomo-ambient-select">Study Soundscape</label>
              <select id="pomo-ambient-select" class="form-select">
                <option value="off" ${ambientMode === 'off' ? 'selected' : ''}>Silent Mode</option>
                <option value="rain" ${ambientMode === 'rain' ? 'selected' : ''}>Soft Study Rain</option>
                <option value="brown" ${ambientMode === 'brown' ? 'selected' : ''}>Library Warm Noise</option>
                <option value="drone" ${ambientMode === 'drone' ? 'selected' : ''}>174Hz Calm Focus</option>
              </select>
            </div>
            <div>
              <span class="form-label">Durations (mins)</span>
              <div class="pomo-dur-inputs">
                <input id="cfg-focus" type="number" min="1" max="120" class="form-input" value="${cfg.focusMins}" aria-label="Focus minutes" />
                <input id="cfg-short" type="number" min="1" max="30" class="form-input" value="${cfg.shortMins}" aria-label="Short break minutes" />
                <input id="cfg-long" type="number" min="5" max="60" class="form-input" value="${cfg.longMins}" aria-label="Long break minutes" />
              </div>
            </div>
          </div>
        </section>

        <aside class="pomo-side-col">
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Daily Goal Sync</h3>
              <span class="badge badge-focus">${st.stats.streakDays}-Day Streak</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:600;margin-bottom:6px;">
              <span>${st.stats.loggedStudyMinutes} mins logged</span>
              <span>Target ${st.preferences.dailyGoalMinutes} mins (${metrics.focusPct}%)</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill focus" style="width:${metrics.focusPct}%;"></div>
            </div>
          </section>

          <section class="surface-card widget-card" style="flex:1;">
            <div class="section-header-row">
              <h3 class="section-title">Completed Focus Blocks</h3>
              <span class="badge badge-neutral">${(cfg.history || []).length}</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${(cfg.history || []).slice(0, 6).map((h) => `
                <div class="pomo-history-item">
                  <span>✓ ${Utils.esc(h.task)}</span>
                  <strong>+${h.mins}m • ${Utils.esc(h.time)}</strong>
                </div>
              `).join('')}
            </div>
          </section>
        </aside>
      </div>
    `;
  }

  function completeSession() {
    const cfg = Store.getState().wsPomodoro;
    const earned = pomoMode === 'focus' ? cfg.focusMins : 5;
    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    Store.update((s) => {
      if (pomoMode === 'focus') {
        s.wsPomodoro.completedSessions += 1;
        s.stats.loggedStudyMinutes += earned;
        s.wsPomodoro.history.unshift({ id: `ph_${Date.now()}`, task: s.wsPomodoro.boundTask || 'Deep Focus', mins: earned, time: stamp });
      }
    });
    Utils.showToast(`Logged +${earned} study mins — Dashboard goal updated!`);
  }

  function bindFocusEvents(root) {
    const r = 92;
    const circ = 2 * Math.PI * r;

    const switchMode = (next) => {
      if (pomoInterval) clearInterval(pomoInterval);
      pomoRunning = false;
      pomoCustomAdjusted = false;
      pomoMode = next;
      const c = Store.getState().wsPomodoro;
      const m = next === 'focus' ? c.focusMins : next === 'short' ? c.shortMins : c.longMins;
      pomoTotalSec = m * 60;
      pomoRemainingSec = pomoTotalSec;
      render();
    };

    root.querySelectorAll('[data-pmode]').forEach((btn) => {
      btn.addEventListener('click', () => switchMode(btn.getAttribute('data-pmode')));
    });

    root.querySelector('#pomo-task-bind').addEventListener('change', (e) => {
      Store.update((s) => { s.wsPomodoro.boundTask = e.target.value; });
    });

    root.querySelector('#pomo-start-btn').addEventListener('click', () => {
      if (pomoRunning) {
        clearInterval(pomoInterval);
        pomoRunning = false;
        render();
      } else {
        if (pomoInterval) clearInterval(pomoInterval);
        pomoRunning = true;
        render();
        pomoInterval = setInterval(() => {
          if (pomoRemainingSec > 0) {
            pomoRemainingSec--;
            const dEl = document.getElementById('pomo-digits');
            const rEl = document.getElementById('pomo-ring-progress');
            if (dEl) dEl.textContent = Utils.formatMMSS(pomoRemainingSec);
            if (rEl) rEl.setAttribute('stroke-dashoffset', String(circ - ((pomoTotalSec - pomoRemainingSec) / pomoTotalSec) * circ));
          } else {
            clearInterval(pomoInterval);
            pomoRunning = false;
            completeSession();
            render();
          }
        }, 1000);
      }
    });

    root.querySelector('#pomo-plus5-btn').addEventListener('click', () => {
      pomoCustomAdjusted = true;
      pomoRemainingSec += 300;
      pomoTotalSec += 300;
      render();
    });

    root.querySelector('#pomo-reset-btn').addEventListener('click', () => switchMode(pomoMode));

    root.querySelector('#pomo-log-btn').addEventListener('click', () => {
      if (pomoInterval) clearInterval(pomoInterval);
      pomoRunning = false;
      completeSession();
      switchMode(pomoMode);
    });

    root.querySelector('#pomo-ambient-select').addEventListener('change', (e) => {
      startAmbientSound(e.target.value);
      Utils.showToast(e.target.value === 'off' ? 'Ambient audio muted' : 'Ambient study soundscape playing');
    });

    ['#cfg-focus', '#cfg-short', '#cfg-long'].forEach((sel) => {
      root.querySelector(sel).addEventListener('change', () => {
        Store.update((s) => {
          s.wsPomodoro.focusMins = Math.max(1, Number(root.querySelector('#cfg-focus').value) || 25);
          s.wsPomodoro.shortMins = Math.max(1, Number(root.querySelector('#cfg-short').value) || 5);
          s.wsPomodoro.longMins = Math.max(5, Number(root.querySelector('#cfg-long').value) || 15);
        });
        switchMode(pomoMode);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    resolveTabFromUrl();
    Shell.init({
      basePath: '..',
      activePage: 'planner',
      breadcrumb: 'Workspaces',
      pageTitle: 'Academic Productivity'
    });
    render();
    window.addEventListener('hashchange', () => { resolveTabFromUrl(); render(); });
    window.addEventListener('acadia:statechange', render);
  });
})();
