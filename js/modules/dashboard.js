/* ==========================================================================
   HOME DASHBOARD MODULE — Aligned Strictly to Section A Specification:
   1. Personalized Welcome Banner   2. Continue Learning
   3. Daily Learning Activities     4. Quick Access
   5. Today's Priorities            6. Daily Study Goal
   7. Learning Progress             8. Personal Overview
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  let priorityFilter = 'all'; // 'all' | 'Assignment' | 'Examination' | 'Project' | 'Deadline'

  function renderDashboard() {
    const root = document.getElementById('dashboard-root');
    if (!root) return;

    const state = Store.getState();
    const { user, stats, preferences, continueLearning, priorities } = state;
    const activities = state.wsDailyActivities || [];
    const metrics = Store.getComputedMetrics();
    const isBudgetHealthy = metrics.netSavings >= 0;
    const completedSessions = (state.wsPomodoro && state.wsPomodoro.completedSessions) || 0;
    const curPlan = Store.getCurrentPlan();
    const aiQuota = Store.getAiQuota();
    const storageInfo = Store.getStorageInfo();
    const hasProAnalytics = Store.hasAccess('detailed_analytics');
    const hasResearchAccess = Store.hasAccess('research_workspace');
    const hasStudyHubAccess = Store.hasAccess('community_library');

    const filteredPriorities = priorities.filter((item) => {
      if (priorityFilter === 'all') return true;
      return String(item.category || '').toLowerCase() === priorityFilter.toLowerCase();
    });

    /* 4-Color Learning Progress Donut (Dynamically Synced to Active Theme Tokens) */
    const segments = [
      { label: 'Coursework', pct: metrics.courseworkPct, color: 'var(--accent-academics)', dotClass: 'indigo', href: 'pages/planner.html#subjects' },
      { label: 'AI Study Kits', pct: metrics.studyKitPct, color: 'var(--accent-brand)', dotClass: 'violet', href: 'pages/ai-coach.html#study-kit' },
      { label: 'Thesis Milestones', pct: metrics.thesisPct, color: 'var(--accent-milestones)', dotClass: 'teal', href: 'pages/research.html#thesis' },
      { label: 'Study Goal', pct: metrics.focusPct, color: 'var(--accent-focus)', dotClass: 'terracotta', href: 'pages/planner.html#focus' }
    ];

    const r = 45;
    const circ = 2 * Math.PI * r;
    const rawTotal = segments.reduce((sum, s) => sum + s.pct, 0);
    const gapLen = 4;
    let accumOffset = 0;

    const donutCirclesSvg = rawTotal === 0 ? '' : segments.map((seg) => {
      if (seg.pct <= 0) return '';
      const rawLen = (seg.pct / rawTotal) * circ;
      const segLen = Math.max(4, rawLen - gapLen);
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

          <!-- 1. Personalized Welcome Banner + 2. Continue Learning -->
          <section class="welcome-banner surface-card">
            <div class="welcome-copy">
              <span class="welcome-greeting-chip">✦ ${Utils.getGreeting()}</span>
              <h2 class="welcome-heading">Welcome back, <span>${Utils.esc(user.firstName)}</span></h2>
              <p class="welcome-sub">
                You’ve logged <strong>${stats.loggedStudyMinutes} of ${preferences.dailyGoalMinutes} mins</strong> (${completedSessions} sessions) with <strong>${metrics.activeTasksTotal} active priorities</strong> today.
              </p>

              <div class="continue-learning-bar surface-recessed">
                <div class="continue-info">
                  <div class="continue-eyebrow">Continue Learning</div>
                  <div class="continue-course-name">${continueLearning.subject ? Utils.esc(continueLearning.subject) : 'No active study session yet'}</div>
                  <div class="continue-progress-row">
                    <div class="progress-track">
                      <div class="progress-fill" style="width:${continueLearning.progress || 0}%;"></div>
                    </div>
                    <span class="continue-pct">${continueLearning.progress || 0}%</span>
                  </div>
                </div>
                <a href="${continueLearning.subject ? 'pages/ai-coach.html#study-kit' : 'pages/planner.html#subjects'}" id="resume-kit-link" class="btn btn-primary">
                  <span>${continueLearning.subject ? 'Continue' : 'Get Started'}</span>
                  ${Utils.getIcon('arrowRight')}
                </a>
              </div>
            </div>

            <div class="welcome-illustration">${Utils.WELCOME_SCENE_SVG}</div>
          </section>

          <!-- 6. Daily Study Goal + 8. Personal Overview (Academic Averages, Expenses & Savings) -->
          <section class="kpi-grid" aria-label="Daily Study Goal and Personal Overview">
            <a href="pages/planner.html#focus" class="surface-card surface-card-interactive kpi-card">
              <div class="kpi-top">
                <span class="icon-box focus">${Utils.getIcon('flame')}</span>
                <span class="badge badge-focus">${completedSessions} Sessions</span>
              </div>
              <div>
                <div class="kpi-label">Daily Study Goal</div>
                <div class="kpi-value">${metrics.focusPct}%</div>
              </div>
              <div class="kpi-subline">${stats.loggedStudyMinutes} / ${preferences.dailyGoalMinutes} mins &middot; ${stats.streakDays}d streak</div>
            </a>

            <a href="pages/planner.html#subjects" class="surface-card surface-card-interactive kpi-card">
              <div class="kpi-top">
                <span class="icon-box academics">${Utils.getIcon('trophy')}</span>
                <span class="badge badge-academics">GPA</span>
              </div>
              <div>
                <div class="kpi-label">Academic Average</div>
                <div class="kpi-value">${Utils.esc(metrics.computedGpa)}</div>
              </div>
              <div class="kpi-subline">${Utils.esc(stats.gpaScale)}</div>
            </a>

            <a href="pages/finance.html#expenses" class="surface-card surface-card-interactive kpi-card">
              <div class="kpi-top">
                <span class="icon-box expense">${Utils.getIcon('finance')}</span>
                <span class="badge badge-neutral">Outflow</span>
              </div>
              <div>
                <div class="kpi-label">Monthly Expenses</div>
                <div class="kpi-value">${Utils.formatCurrency(metrics.expenses)}</div>
              </div>
              <div class="kpi-subline">Allowance ${Utils.formatCurrency(metrics.allowance)}</div>
            </a>

            <a href="pages/finance.html" class="surface-card surface-card-interactive kpi-card">
              <div class="kpi-top">
                <span class="icon-box ${isBudgetHealthy ? 'savings' : 'expense'}">${Utils.getIcon('finance')}</span>
                <span class="badge ${metrics.allowance === 0 && metrics.expenses === 0 ? 'badge-neutral' : (isBudgetHealthy ? 'badge-savings' : 'badge-expense')}">${metrics.allowance === 0 && metrics.expenses === 0 ? '₱0 Logged' : (isBudgetHealthy ? 'Healthy' : 'Deficit')}</span>
              </div>
              <div>
                <div class="kpi-label">Personal Savings</div>
                <div class="kpi-value ${isBudgetHealthy ? '' : 'is-negative'}">${Utils.formatCurrency(metrics.netSavings)}</div>
              </div>
              <div class="kpi-subline">Net remaining balance</div>
            </a>
          </section>

          <!-- 4. Quick Access — Frequently Used Academic, Research, AI & Studio Tools -->
          <section class="surface-card widget-card workspaces-launcher-card" aria-label="Quick Access Tools">
            <div class="section-header-row" style="margin-bottom:2px;">
              <div>
                <h3 class="section-title">Quick Access</h3>
                <p class="ws-launcher-sub">AI Credits: <strong>${aiQuota.unlimited ? 'Unlimited' : `${aiQuota.remaining}/${aiQuota.limit}`}</strong> · Cloud Storage: <strong>${storageInfo.usedMb} MB / ${storageInfo.limitGb} GB</strong></p>
              </div>
              <button type="button" id="dash-plan-pill-btn" class="badge badge-brand" style="cursor:pointer;">${Utils.esc(curPlan.badgeLabel)}</button>
            </div>

            <div class="workspaces-6-grid">
              <a href="pages/planner.html" class="ws-launch-tile">
                <span class="ws-launch-icon">${Utils.getIcon('productivity')}</span>
                <div class="ws-launch-copy">
                  <strong>Academic Productivity</strong>
                  <span>Planner, Calendar, Notes &amp; Timer</span>
                </div>
              </a>
              <a href="pages/notes.html" class="ws-launch-tile">
                <span class="ws-launch-icon">${Utils.getIcon('video')}</span>
                <div class="ws-launch-copy">
                  <strong>Study Hub ${!hasStudyHubAccess ? '🔒' : ''}</strong>
                  <span>${hasStudyHubAccess ? 'Online rooms & community library' : 'Requires Plus / Pro plan'}</span>
                </div>
              </a>
              <a href="pages/ai-coach.html" class="ws-launch-tile">
                <span class="ws-launch-icon">${Utils.getIcon('aiWorkspace')}</span>
                <div class="ws-launch-copy">
                  <strong>AI Academic Workspace</strong>
                  <span>${aiQuota.unlimited ? 'Unlimited AI + Speech Coach' : `${aiQuota.remaining}/${aiQuota.limit} credits · Assistant & Summary`}</span>
                </div>
              </a>
              <a href="pages/research.html" class="ws-launch-tile">
                <span class="ws-launch-icon">${Utils.getIcon('research')}</span>
                <div class="ws-launch-copy">
                  <strong>Research Workspace ${!hasResearchAccess ? '🔒' : ''}</strong>
                  <span>${hasResearchAccess ? 'Literature, Citations & Thesis' : 'Requires Acadia Plus (₱149/mo)'}</span>
                </div>
              </a>
              <a href="pages/finance.html" class="ws-launch-tile">
                <span class="ws-launch-icon">${Utils.getIcon('finance')}</span>
                <div class="ws-launch-copy">
                  <strong>Financial Management</strong>
                  <span>Allowance, Expenses &amp; Tuition</span>
                </div>
              </a>
              <a href="pages/creative.html" class="ws-launch-tile">
                <span class="ws-launch-icon">${Utils.getIcon('creativeStudio')}</span>
                <div class="ws-launch-copy">
                  <strong>Creative Studio</strong>
                  <span>${curPlan.id === 'pro' ? 'All 9 Tools Unlocked' : curPlan.id === 'plus' ? 'Docs, Slides, Sheets & Diagrams' : 'Basic Docs & Whiteboard'}</span>
                </div>
              </a>
            </div>
          </section>

          <!-- 5. Today's Priorities (Assignments, Examinations, Projects & Deadlines) -->
          <section class="surface-card widget-card priorities-card">
            <div class="section-header-row" style="margin-bottom:0;flex-wrap:wrap;">
              <h3 class="section-title">Today’s Priorities</h3>
              <div class="filter-pills">
                <button type="button" class="filter-pill ${priorityFilter === 'all' ? 'active' : ''}" data-pfilter="all">All</button>
                <button type="button" class="filter-pill ${priorityFilter === 'Assignment' ? 'active' : ''}" data-pfilter="Assignment">Assignments</button>
                <button type="button" class="filter-pill ${priorityFilter === 'Examination' ? 'active' : ''}" data-pfilter="Examination">Exams</button>
                <button type="button" class="filter-pill ${priorityFilter === 'Project' ? 'active' : ''}" data-pfilter="Project">Projects</button>
                <button type="button" class="filter-pill ${priorityFilter === 'Deadline' ? 'active' : ''}" data-pfilter="Deadline">Deadlines</button>
              </div>
            </div>

            <form id="add-priority-form" class="priority-add-form">
              <input id="new-priority-input" type="text" class="form-input" placeholder="Add an assignment, exam, project, or deadline..." required />
              <select id="new-priority-cat" class="form-select" style="width:auto;" aria-label="Priority type">
                <option value="Assignment">Assignment</option>
                <option value="Examination">Examination</option>
                <option value="Project">Project</option>
                <option value="Deadline">Deadline</option>
              </select>
              <button type="submit" class="btn btn-primary">
                ${Utils.getIcon('plus')}
                <span>Add</span>
              </button>
            </form>

            <div class="priority-list">
              ${filteredPriorities.length === 0 ? `
                <div class="priority-empty">All caught up in this category. Add a new deadline or task above.</div>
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
                  <button type="button" class="row-del-btn" data-delete-priority="${item.id}" aria-label="Remove priority">&#10005;</button>
                </div>
              `).join('')}
            </div>
          </section>
        </div>

        <!-- Right Analytics & Activities Rail -->
        <aside class="dashboard-side-col">
          <!-- 7. Learning Progress (Academic Milestones & Study Analytics) -->
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Learning Progress</h3>
              <span class="badge ${metrics.overallMastery > 0 ? 'badge-savings' : 'badge-neutral'}">${metrics.overallMastery > 0 ? 'Active' : 'Fresh Start'}</span>
            </div>

            <div class="progress-chart-box">
              <div class="donut-wrap">
                <svg width="114" height="114" viewBox="0 0 114 114" aria-label="Learning Progress Mastery Donut Chart">
                  <circle cx="57" cy="57" r="${r}" fill="none" style="stroke:var(--track-bg, #EAE7F7)" stroke-width="11.5" />
                  ${donutCirclesSvg}
                </svg>
                <div class="donut-center-label">
                  <span id="donut-center-pct" class="donut-pct">${metrics.overallMastery}%</span>
                  <span id="donut-center-cap" class="donut-caption">Progress</span>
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

            ${hasProAnalytics ? `
              <div style="margin-top:12px;padding:10px 12px;border-radius:var(--radius-sm);background:var(--accent-brand-tint);border:1px solid var(--border-strong);font-size:0.76rem;color:var(--text-primary);">
                <div style="font-weight:750;color:var(--accent-brand-text);margin-bottom:4px;">✦ Pro Productivity &amp; Finance Analytics</div>
                <div>Savings Rate: <strong>${metrics.allowance > 0 ? Math.round((metrics.netSavings / metrics.allowance) * 100) : 0}%</strong> · Subjects Tracked: <strong>${metrics.subjectCount}</strong> · Priority AI Speed Active</div>
              </div>
            ` : `
              <div style="margin-top:12px;padding:9px 11px;border-radius:var(--radius-sm);background:var(--bg-recessed);border:1px solid var(--border-default);display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.74rem;color:var(--text-secondary);">
                <span>🔒 Detailed Analytics (Acadia Pro)</span>
                <button type="button" class="link-btn" data-unlock-plan="pro">Unlock →</button>
              </div>
            `}
          </section>

          <!-- 3. Daily Learning Activities (Personalized Study Recommendations) -->
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <div>
                <h3 class="section-title">Daily Learning Activities</h3>
                <div style="font-size:0.74rem;color:var(--text-muted);margin-top:1px;">Track small study milestones for today</div>
              </div>
              <span class="badge badge-brand">${activities.filter((a) => a.done).length}/${activities.length}</span>
            </div>

            <form id="add-daily-act-form" style="display:flex;gap:6px;margin-top:10px;">
              <input id="new-daily-act-input" type="text" class="form-input" style="font-size:0.79rem;padding:7px 10px;" placeholder="Add a study activity (e.g. Read Ch. 1)..." required />
              <button type="submit" class="btn btn-primary btn-xs">Add</button>
            </form>

            <div class="priority-list" style="margin-top:8px;">
              ${activities.length === 0 ? `
                <div class="priority-empty">Nothing scheduled yet — add a quick study task above.</div>
              ` : activities.map((act) => `
                <div class="list-row-item ${act.done ? 'done' : ''}" style="padding:9px 10px;">
                  <button type="button" class="row-check-btn" data-toggle-activity="${act.id}" aria-label="Mark activity complete">
                    ${act.done ? Utils.getIcon('check') : ''}
                  </button>
                  <div class="list-row-body">
                    <div class="list-row-title" style="font-size:0.8rem;">${Utils.esc(act.title)}</div>
                    <div class="list-row-meta">
                      <span class="badge badge-academics">${Utils.esc(act.tag || 'Study')}</span>
                      <span>${act.mins || 15} mins</span>
                    </div>
                  </div>
                  <button type="button" class="row-del-btn" data-del-activity="${act.id}" aria-label="Remove activity">&#10005;</button>
                </div>
              `).join('')}
            </div>
          </section>
        </aside>
      </div>
    `;

    /* Donut hover & click interactions */
    const centerPct = root.querySelector('#donut-center-pct');
    const centerCap = root.querySelector('#donut-center-cap');
    const restoreCenter = () => {
      centerPct.textContent = `${metrics.overallMastery}%`;
      centerCap.textContent = 'Progress';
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

    Shell.bindLockGateActions(root);

    const planPillBtn = root.querySelector('#dash-plan-pill-btn');
    if (planPillBtn) {
      planPillBtn.addEventListener('click', () => Shell.openUpgradeModal(null));
    }

    /* Daily Learning Activities add / toggle / delete */
    const addActForm = root.querySelector('#add-daily-act-form');
    if (addActForm) {
      addActForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = root.querySelector('#new-daily-act-input');
        const title = (inp && inp.value || '').trim();
        if (!title) return;
        Store.update((s) => {
          s.wsDailyActivities.unshift({ id: `da_${Date.now()}`, title, tag: 'Study', mins: 20, href: 'pages/planner.html', done: false });
        });
        Utils.showToast('Added Daily Learning Activity');
        renderDashboard();
      });
    }

    root.querySelectorAll('[data-toggle-activity]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-toggle-activity');
        Store.update((s) => {
          const hit = (s.wsDailyActivities || []).find((a) => a.id === id);
          if (hit) {
            hit.done = !hit.done;
            if (hit.done) {
              s.stats.loggedStudyMinutes += Number(hit.mins || 15);
              if (s.stats.streakDays === 0) s.stats.streakDays = 1;
            }
          }
        });
        Utils.showToast('Updated Daily Learning Activity!');
        renderDashboard();
      });
    });

    root.querySelectorAll('[data-del-activity]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-activity');
        Store.update((s) => {
          s.wsDailyActivities = (s.wsDailyActivities || []).filter((a) => a.id !== id);
        });
        renderDashboard();
      });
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
      const catSel = root.querySelector('#new-priority-cat');
      const title = input.value.trim();
      if (!title) return;
      Store.update((s) => {
        s.priorities.unshift({
          id: `p_${Date.now()}`,
          title,
          category: catSel ? catSel.value : 'Assignment',
          type: 'priority',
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
  }

  Shell.init({
    basePath: '.',
    activePage: 'dashboard',
    breadcrumb: 'Overview',
    pageTitle: 'Home Dashboard'
  });

  renderDashboard();
  window.addEventListener('acadia:statechange', renderDashboard);
})();
