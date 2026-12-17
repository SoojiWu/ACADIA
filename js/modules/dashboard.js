/* ==========================================================================
   HOME DASHBOARD MODULE — Minimal KPIs, 4-Color Mastery Donut & Priorities
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  let priorityFilter = 'all';
  const todayObj = new Date();
  let calYear = todayObj.getFullYear();
  let calMonth = todayObj.getMonth();
  let selectedDateStr = Utils.formatDateISO(todayObj.getFullYear(), todayObj.getMonth(), todayObj.getDate());

  function renderDashboard() {
    const root = document.getElementById('dashboard-root');
    if (!root) return;

    const state = Store.getState();
    const { user, stats, preferences, continueLearning, priorities } = state;
    const metrics = Store.getComputedMetrics();
    const isBudgetHealthy = metrics.netSavings >= 0;

    const filteredPriorities = priorities.filter((item) => {
      if (priorityFilter === 'all') return true;
      return item.type === priorityFilter;
    });

    /* 4-Color Mastery Donut Segments (Indigo, Violet, Teal, Terracotta) */
    const segments = [
      { label: 'Coursework', pct: metrics.courseworkPct, color: '#3B5BDB', dotClass: 'indigo', href: 'pages/notes.html' },
      { label: 'AI Study Kits', pct: metrics.studyKitPct, color: '#7C3AED', dotClass: 'violet', href: 'pages/ai-coach.html#study-kit' },
      { label: 'Thesis Milestones', pct: metrics.thesisPct, color: '#0D9488', dotClass: 'teal', href: 'pages/ai-coach.html' },
      { label: 'Focus Target', pct: metrics.focusPct, color: '#D96B43', dotClass: 'terracotta', href: 'pages/planner.html#focus' }
    ];

    const r = 45;
    const circ = 2 * Math.PI * r;
    const totalVal = Math.max(1, segments.reduce((sum, s) => sum + Math.max(8, s.pct), 0));
    const gapLen = 4;
    let accumOffset = 0;

    const donutCirclesSvg = segments.map((seg) => {
      const rawLen = (Math.max(8, seg.pct) / totalVal) * circ;
      const segLen = Math.max(6, rawLen - gapLen);
      const dashArray = `${segLen} ${circ - segLen}`;
      const dashOffset = -accumOffset;
      accumOffset += rawLen;
      return `
        <circle
          class="donut-segment"
          cx="57"
          cy="57"
          r="${r}"
          fill="none"
          stroke="${seg.color}"
          stroke-width="11.5"
          stroke-linecap="round"
          stroke-dasharray="${dashArray}"
          stroke-dashoffset="${dashOffset}"
          transform="rotate(-90 57 57)"
          data-donut-label="${seg.label}"
          data-donut-pct="${seg.pct}%"
          data-donut-href="${seg.href}"
        />
      `;
    }).join('');

    root.innerHTML = `
      <div class="dashboard-layout view-animate">
        <!-- Main Column -->
        <div class="dashboard-main-col">

          <!-- Clean Welcome Hero Card (No duplicate degree pill, ONE primary action button) -->
          <section class="welcome-banner surface-card">
            <div class="welcome-copy">
              <span class="welcome-greeting-chip">✦ ${Utils.getGreeting()}</span>
              <h2 class="welcome-heading">Welcome back, <span>${Utils.esc(user.firstName)}</span></h2>
              <p class="welcome-sub">
                You’ve completed <strong>${stats.loggedStudyMinutes} of ${preferences.dailyGoalMinutes} mins</strong> today with <strong>${metrics.activeTasksTotal} active tasks</strong> across your schedule.
              </p>

              <div class="continue-learning-bar surface-recessed">
                <div class="continue-info">
                  <div class="continue-eyebrow">Continue Learning</div>
                  <div class="continue-course-name">${Utils.esc(continueLearning.subject)}</div>
                  <div class="continue-progress-row">
                    <div class="progress-track">
                      <div class="progress-fill" style="width:${continueLearning.progress}%;"></div>
                    </div>
                    <span class="continue-pct">${continueLearning.progress}%</span>
                  </div>
                </div>
                <a href="pages/ai-coach.html#study-kit" id="resume-kit-link" class="btn btn-primary">
                  <span>Resume Kit</span>
                  ${Utils.getIcon('arrowRight')}
                </a>
              </div>
            </div>

            <div class="welcome-illustration">${Utils.WELCOME_SCENE_SVG}</div>
          </section>

          <!-- 4 Minimal Clickable Semantic KPI Cards (No extra bottom-right text links) -->
          <section class="kpi-grid" aria-label="Key academic and financial metrics">
            <a href="pages/planner.html#focus" class="surface-card surface-card-interactive kpi-card">
              <div class="kpi-top">
                <span class="icon-box focus">${Utils.getIcon('flame')}</span>
                <span class="badge badge-focus">${stats.streakDays}d Streak</span>
              </div>
              <div>
                <div class="kpi-label">Daily Study Goal</div>
                <div class="kpi-value">${metrics.focusPct}%</div>
              </div>
              <div class="kpi-subline">${stats.loggedStudyMinutes} / ${preferences.dailyGoalMinutes} mins logged</div>
            </a>

            <a href="pages/notes.html" class="surface-card surface-card-interactive kpi-card">
              <div class="kpi-top">
                <span class="icon-box academics">${Utils.getIcon('trophy')}</span>
                <span class="badge badge-academics">Top 5%</span>
              </div>
              <div>
                <div class="kpi-label">Weighted GPA</div>
                <div class="kpi-value">${Utils.esc(metrics.computedGpa)}</div>
              </div>
              <div class="kpi-subline">${Utils.esc(stats.gpaScale)}</div>
            </a>

            <a href="pages/planner.html#kanban" class="surface-card surface-card-interactive kpi-card">
              <div class="kpi-top">
                <span class="icon-box brand">${Utils.getIcon('productivity')}</span>
                <span class="badge badge-brand">This Week</span>
              </div>
              <div>
                <div class="kpi-label">Active Tasks</div>
                <div class="kpi-value">${metrics.activeTasksTotal}</div>
              </div>
              <div class="kpi-subline">${metrics.completedPriorities} completed today</div>
            </a>

            <a href="pages/finance.html" class="surface-card surface-card-interactive kpi-card">
              <div class="kpi-top">
                <span class="icon-box ${isBudgetHealthy ? 'savings' : 'expense'}">${Utils.getIcon('finance')}</span>
                <span class="badge ${isBudgetHealthy ? 'badge-savings' : 'badge-expense'}">${isBudgetHealthy ? 'On Budget' : 'Over Budget'}</span>
              </div>
              <div>
                <div class="kpi-label">Monthly Net Savings</div>
                <div class="kpi-value ${isBudgetHealthy ? '' : 'is-negative'}">${Utils.formatCurrency(metrics.netSavings)}</div>
              </div>
              <div class="kpi-subline">Spent ${Utils.formatCurrency(metrics.expenses)}</div>
            </a>
          </section>

          <!-- Full-Width Spacious Today's Priorities Card -->
          <section class="surface-card widget-card priorities-card">
            <div class="section-header-row" style="margin-bottom:0;flex-wrap:wrap;">
              <h3 class="section-title">Today’s Priorities</h3>
              <div class="filter-pills">
                <button type="button" class="filter-pill ${priorityFilter === 'all' ? 'active' : ''}" data-pfilter="all">All</button>
                <button type="button" class="filter-pill ${priorityFilter === 'priority' ? 'active' : ''}" data-pfilter="priority">Deadlines</button>
                <button type="button" class="filter-pill ${priorityFilter === 'recommended' ? 'active' : ''}" data-pfilter="recommended">Daily Study</button>
              </div>
            </div>

            <form id="add-priority-form" class="priority-add-form">
              <input id="new-priority-input" type="text" class="form-input" placeholder="Add an assignment, exam, or study goal..." required />
              <button type="submit" class="btn btn-primary">
                ${Utils.getIcon('plus')}
                <span>Add</span>
              </button>
            </form>

            <div class="priority-list">
              ${filteredPriorities.length === 0 ? `
                <div class="priority-empty">All caught up in this category. Add a new study goal above.</div>
              ` : filteredPriorities.map((item) => `
                <div class="list-row-item ${item.done ? 'done' : ''}">
                  <button type="button" class="row-check-btn" data-toggle-priority="${item.id}" aria-label="Toggle complete">
                    ${item.done ? Utils.getIcon('check') : ''}
                  </button>
                  <div class="list-row-body">
                    <div class="list-row-title">${Utils.esc(item.title)}</div>
                    <div class="list-row-meta">
                      <span class="badge ${Utils.getCategoryBadgeClass(item.category)}">${Utils.esc(item.category)}</span>
                      <span>${Utils.esc(item.due)}</span>
                    </div>
                  </div>
                  <button type="button" class="row-del-btn" data-delete-priority="${item.id}" aria-label="Remove priority">✕</button>
                </div>
              `).join('')}
            </div>
          </section>
        </div>

        <!-- Clean Right Rail (Learning Progress Donut + Clean Mini Calendar ONLY) -->
        <aside class="dashboard-side-col">
          <!-- 1. Learning Progress (4-Color Mastery Donut) -->
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Learning Progress</h3>
              <span class="badge badge-savings">On Track</span>
            </div>

            <div class="progress-chart-box">
              <div class="donut-wrap">
                <svg width="114" height="114" viewBox="0 0 114 114" aria-label="Learning Progress Mastery Donut Chart">
                  <circle cx="57" cy="57" r="${r}" fill="none" stroke="#F3F1F9" stroke-width="11.5" />
                  ${donutCirclesSvg}
                </svg>
                <div class="donut-center-label">
                  <span id="donut-center-pct" class="donut-pct">${metrics.overallMastery}%</span>
                  <span id="donut-center-cap" class="donut-caption">Mastery</span>
                </div>
              </div>

              <div class="progress-legend">
                ${segments.map((seg) => `
                  <a href="${seg.href}" class="legend-row" data-legend-label="${seg.label}" data-legend-pct="${seg.pct}%">
                    <span class="legend-dot-label">
                      <span class="legend-dot ${seg.dotClass}"></span>
                      <span>${seg.label}</span>
                    </span>
                    <strong>${seg.pct}%</strong>
                  </a>
                `).join('')}
              </div>
            </div>
          </section>

          <!-- 2. Clean Mini Calendar (No inline form clutter) -->
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 id="mini-cal-title" class="section-title">Calendar</h3>
              <div class="cal-nav-btns">
                <button type="button" id="cal-prev-btn" class="cal-nav-btn" aria-label="Previous month">${Utils.getIcon('chevronLeft')}</button>
                <button type="button" id="cal-next-btn" class="cal-nav-btn" aria-label="Next month">${Utils.getIcon('chevronRight')}</button>
              </div>
            </div>

            <div class="mini-cal-weekdays">
              <span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span>
            </div>
            <div id="mini-cal-days" class="mini-cal-days"></div>
            <div id="cal-selected-events" class="cal-selected-events"></div>
          </section>
        </aside>
      </div>
    `;

    paintMiniCalendar(root);

    /* Donut hover & click interactions */
    const centerPct = root.querySelector('#donut-center-pct');
    const centerCap = root.querySelector('#donut-center-cap');
    const restoreCenter = () => {
      centerPct.textContent = `${metrics.overallMastery}%`;
      centerCap.textContent = 'Mastery';
    };

    root.querySelectorAll('[data-donut-label]').forEach((arc) => {
      arc.addEventListener('mouseenter', () => {
        centerPct.textContent = arc.getAttribute('data-donut-pct');
        centerCap.textContent = arc.getAttribute('data-donut-label');
      });
      arc.addEventListener('mouseleave', restoreCenter);
      arc.addEventListener('click', () => {
        window.location.href = arc.getAttribute('data-donut-href');
      });
    });

    root.querySelectorAll('[data-legend-label]').forEach((row) => {
      row.addEventListener('mouseenter', () => {
        centerPct.textContent = row.getAttribute('data-legend-pct');
        centerCap.textContent = row.getAttribute('data-legend-label');
      });
      row.addEventListener('mouseleave', restoreCenter);
    });

    /* Priority CRUD */
    root.querySelectorAll('[data-pfilter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        priorityFilter = btn.getAttribute('data-pfilter');
        renderDashboard();
      });
    });

    root.querySelector('#add-priority-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = root.querySelector('#new-priority-input');
      const title = input.value.trim();
      if (!title) return;
      Store.update((s) => {
        s.priorities.unshift({
          id: `p_${Date.now()}`,
          title,
          category: priorityFilter === 'recommended' ? 'Daily Study' : 'Coursework',
          type: priorityFilter === 'recommended' ? 'recommended' : 'priority',
          due: 'Today',
          done: false
        });
      });
      Utils.showToast('Added to Today’s Priorities');
      renderDashboard();
    });

    root.querySelectorAll('[data-toggle-priority]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-toggle-priority');
        Store.update((s) => {
          const item = s.priorities.find((p) => p.id === id);
          if (item) item.done = !item.done;
        });
        renderDashboard();
      });
    });

    root.querySelectorAll('[data-delete-priority]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-priority');
        Store.update((s) => {
          s.priorities = s.priorities.filter((p) => p.id !== id);
        });
        renderDashboard();
      });
    });

    root.querySelector('#cal-prev-btn').addEventListener('click', () => {
      calMonth--;
      if (calMonth < 0) { calMonth = 11; calYear--; }
      paintMiniCalendar(root);
    });

    root.querySelector('#cal-next-btn').addEventListener('click', () => {
      calMonth++;
      if (calMonth > 11) { calMonth = 0; calYear++; }
      paintMiniCalendar(root);
    });
  }

  function paintMiniCalendar(root) {
    const titleEl = root.querySelector('#mini-cal-title');
    const daysEl = root.querySelector('#mini-cal-days');
    const eventsEl = root.querySelector('#cal-selected-events');
    if (!titleEl || !daysEl || !eventsEl) return;

    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    titleEl.textContent = `${months[calMonth]} ${calYear}`;

    const events = Store.getState().calendarEvents || [];
    const eventDates = new Set(events.map((e) => e.date));
    const firstDayJS = new Date(calYear, calMonth, 1).getDay();
    const mondayOffset = (firstDayJS + 6) % 7;
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const todayStr = Utils.formatDateISO(todayObj.getFullYear(), todayObj.getMonth(), todayObj.getDate());

    let html = '';
    for (let i = 0; i < mondayOffset; i++) {
      html += `<span class="mini-cal-day empty"></span>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = Utils.formatDateISO(calYear, calMonth, d);
      const cls = ['mini-cal-day'];
      if (iso === todayStr) cls.push('today');
      if (iso === selectedDateStr) cls.push('selected');
      if (eventDates.has(iso)) cls.push('has-event');
      html += `<button type="button" class="${cls.join(' ')}" data-cal-date="${iso}">${d}</button>`;
    }
    daysEl.innerHTML = html;

    daysEl.querySelectorAll('[data-cal-date]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedDateStr = btn.getAttribute('data-cal-date');
        paintMiniCalendar(root);
      });
    });

    const dayEvents = events.filter((e) => e.date === selectedDateStr);
    if (dayEvents.length === 0) {
      eventsEl.innerHTML = `
        <div class="cal-empty-note">
          <span>No deadlines on ${selectedDateStr}</span>
          <a href="pages/planner.html?date=${selectedDateStr}" class="link-btn">Open Planner</a>
        </div>
      `;
    } else {
      eventsEl.innerHTML = dayEvents.map((ev) => `
        <a href="pages/planner.html?date=${selectedDateStr}" class="cal-event-pill">
          <span>${Utils.esc(ev.title)}</span>
          <span class="cal-event-time">${Utils.esc(ev.time)}</span>
        </a>
      `).join('');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    Shell.init({
      basePath: '.',
      activePage: 'dashboard',
      breadcrumb: 'Overview',
      pageTitle: 'Home Dashboard'
    });
    renderDashboard();
    window.addEventListener('acadia:statechange', renderDashboard);
  });
})();
