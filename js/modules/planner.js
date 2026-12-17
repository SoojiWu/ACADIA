/* ==========================================================================
   PLANNER MODULE — Monthly Calendar, Drag-Drop Kanban & Pomodoro Focus Timer
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  let activeTab = 'calendar'; // 'calendar' | 'kanban' | 'focus'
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
    if (h === 'kanban' || h === 'focus' || h === 'calendar') {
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
              <span class="badge badge-focus">Academic Productivity</span>
              <span class="badge badge-neutral">${metrics.pendingKanban} board tasks • ${st.stats.loggedStudyMinutes}m focused</span>
            </div>
            <h2>Planner, Tasks &amp; Focus Timer</h2>
          </div>

          <div class="ws-tabs-bar" role="tablist">
            <button type="button" class="ws-tab-btn ${activeTab === 'calendar' ? 'active' : ''}" data-ptab="calendar">Calendar &amp; Agenda</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'kanban' ? 'active' : ''}" data-ptab="kanban">Kanban Board</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'focus' ? 'active' : ''}" data-ptab="focus">Focus Timer</button>
          </div>
        </div>

        ${activeTab === 'calendar' ? renderCalendarMarkup(st) : ''}
        ${activeTab === 'kanban' ? renderKanbanMarkup(st) : ''}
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
    if (activeTab === 'focus') bindFocusEvents(root);
  }

  function renderCalendarMarkup(st) {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const events = st.calendarEvents || [];
    const firstDay = (new Date(pCalYear, pCalMonth, 1).getDay() + 6) % 7;
    const daysCount = new Date(pCalYear, pCalMonth + 1, 0).getDate();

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

    const selectedEvs = events.filter((e) => e.date === pSelectedDate);

    return `
      <div class="planner-cal-layout">
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">${months[pCalMonth]} ${pCalYear}</h3>
            <div style="display:flex;gap:6px;">
              <button type="button" id="fcal-prev" class="btn btn-secondary btn-sm">← Prev</button>
              <button type="button" id="fcal-next" class="btn btn-secondary btn-sm">Next →</button>
            </div>
          </div>
          <div class="full-cal-grid">
            <div class="full-cal-head">Mon</div><div class="full-cal-head">Tue</div><div class="full-cal-head">Wed</div>
            <div class="full-cal-head">Thu</div><div class="full-cal-head">Fri</div><div class="full-cal-head">Sat</div><div class="full-cal-head">Sun</div>
            ${cells}
          </div>
        </section>

        <aside class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Agenda • ${pSelectedDate}</h3>
            <span class="badge badge-academics">${selectedEvs.length}</span>
          </div>

          <div class="agenda-stack">
            ${selectedEvs.length === 0 ? `
              <div class="surface-recessed" style="padding:12px;font-size:0.8rem;color:var(--text-muted);">No deadlines scheduled for this date.</div>
            ` : selectedEvs.map((ev) => `
              <div class="cal-event-pill">
                <div>
                  <div>${Utils.esc(ev.title)}</div>
                  <div style="font-size:0.71rem;color:var(--text-muted);">${Utils.esc(ev.tag)} • ${Utils.esc(ev.time)}</div>
                </div>
                <button type="button" class="row-del-btn" data-del-ev="${ev.id}" aria-label="Remove event">✕</button>
              </div>
            `).join('')}
          </div>

          <form id="add-cal-ev-form" class="agenda-form">
            <span class="form-label">+ Schedule on ${pSelectedDate}</span>
            <input id="cev-title" type="text" class="form-input" placeholder="Exam, defense, submission..." required />
            <div class="agenda-row-2">
              <input id="cev-time" type="text" class="form-input" value="10:00 AM" placeholder="Time" />
              <select id="cev-tag" class="form-select">
                <option value="Exam">Exam</option>
                <option value="Assignment">Assignment</option>
                <option value="Project">Project</option>
                <option value="Research">Research</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Add to Calendar</button>
          </form>
        </aside>
      </div>
    `;
  }

  function bindCalendarEvents(root) {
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
      const time = root.querySelector('#cev-time').value.trim() || '10:00 AM';
      const tag = root.querySelector('#cev-tag').value;
      if (!title) return;
      Store.update((s) => {
        s.calendarEvents.push({ id: `ev_${Date.now()}`, date: pSelectedDate, title, time, tag });
      });
      Utils.showToast(`Scheduled "${title}" — synced with Dashboard calendar!`);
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
      breadcrumb: 'Academic Productivity',
      pageTitle: 'Planner, Tasks & Focus Timer'
    });
    render();
    window.addEventListener('hashchange', () => { resolveTabFromUrl(); render(); });
    window.addEventListener('acadia:statechange', render);
  });
})();
