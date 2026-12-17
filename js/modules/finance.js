/* ==========================================================================
   STUDENT LIFE & FINANCIAL MANAGEMENT — Strictly Aligned to Spec B.5
   1. Allowance Tracker (Daily, Weekly & Monthly)
   2. Expense Tracker (Transportation, Food, School Supplies, Personal)
   3. Tuition Payment Tracker (Balances, Schedules & Manual Completed Payments)
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  Shell.init({
    basePath: '..',
    activePage: 'finance',
    breadcrumb: 'Workspaces',
    pageTitle: 'Student Life & Financial Management'
  });

  const root = document.getElementById('finance-root');
  if (!root) return;

  const EXPENSE_CATEGORIES = ['Transportation', 'Food', 'School Supplies', 'Personal'];
  const ALLOWANCE_CADENCES = ['Daily', 'Weekly', 'Monthly'];

  let activeTab = resolveTabFromHash();
  let allowanceCadenceFilter = 'all';
  let expenseCatFilter = 'all';

  function resolveTabFromHash() {
    const h = window.location.hash.replace(/^#/, '');
    if (h === 'expenses' || h === 'tuition') return h;
    return 'allowance';
  }

  function setTab(tab) {
    activeTab = tab;
    const targetHash = tab === 'allowance' ? '' : `#${tab}`;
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

  function inferCadence(tx) {
    if (tx.cadence && ALLOWANCE_CADENCES.includes(tx.cadence)) return tx.cadence;
    const hay = `${tx.title || ''}`.toLowerCase();
    if (hay.includes('daily')) return 'Daily';
    if (hay.includes('weekly')) return 'Weekly';
    return 'Monthly';
  }

  function render() {
    const metrics = Store.getComputedMetrics();
    root.innerHTML = `
      <div class="view-animate">
        <div class="ws-command-bar">
          <div class="ws-title-block">
            <div class="ws-title-meta">
              <span class="badge badge-savings">Net Savings: ${Utils.formatCurrency(metrics.savings)}</span>
              <span class="badge badge-neutral">Allowance: ${Utils.formatCurrency(metrics.allowance)}</span>
            </div>
            <h2>Student Budget &amp; Tuition Ledger</h2>
            <p>Log daily, weekly, or monthly allowances, categorize everyday spending, and track semester tuition balances and receipts.</p>
          </div>

          <div class="ws-tabs-bar" role="tablist" aria-label="Financial Management sections">
            <button type="button" class="ws-tab-btn ${activeTab === 'allowance' ? 'active' : ''}" data-fin-tab="allowance" role="tab" aria-selected="${activeTab === 'allowance'}">Allowance Tracker</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'expenses' ? 'active' : ''}" data-fin-tab="expenses" role="tab" aria-selected="${activeTab === 'expenses'}">Expense Tracker</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'tuition' ? 'active' : ''}" data-fin-tab="tuition" role="tab" aria-selected="${activeTab === 'tuition'}">Tuition Payment Tracker</button>
          </div>
        </div>

        <div id="finance-tab-body"></div>
      </div>
    `;

    root.querySelectorAll('[data-fin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-fin-tab')));
    });

    const body = document.getElementById('finance-tab-body');
    if (activeTab === 'allowance') renderAllowanceTab(body);
    else if (activeTab === 'expenses') renderExpenseTab(body);
    else renderTuitionTab(body);
  }

  /* ========================================================================
     TAB 1: ALLOWANCE TRACKER (DAILY, WEEKLY & MONTHLY)
     ======================================================================== */
  function renderAllowanceTab(container) {
    const fin = Store.getState().wsFinance;
    const metrics = Store.getComputedMetrics();
    const inflows = (fin.ledger || []).filter((tx) => tx.kind === 'allowance');

    const byCadence = { Daily: 0, Weekly: 0, Monthly: 0 };
    inflows.forEach((tx) => {
      const c = inferCadence(tx);
      byCadence[c] += Number(tx.amount || 0);
    });

    const filtered = inflows.filter((tx) => allowanceCadenceFilter === 'all' || inferCadence(tx) === allowanceCadenceFilter);

    container.innerHTML = `
      <div class="fin-kpi-grid">
        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box savings">${Utils.getIcon('finance')}</span>
            <span class="badge badge-savings">Total Inflow</span>
          </div>
          <div class="kpi-label">Total Recorded Allowance</div>
          <div class="fin-kpi-val pos">${Utils.formatCurrency(metrics.allowance)}</div>
          <div class="fin-kpi-sub"><span>${inflows.length} recorded entries</span></div>
        </div>

        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box academics">${Utils.getIcon('clock')}</span>
            <span class="badge badge-academics">Daily</span>
          </div>
          <div class="kpi-label">Daily Allowances</div>
          <div class="fin-kpi-val">${Utils.formatCurrency(byCadence.Daily)}</div>
          <div class="fin-kpi-sub"><span>Daily pocket money logged</span></div>
        </div>

        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box brand">${Utils.getIcon('calendar')}</span>
            <span class="badge badge-brand">Weekly</span>
          </div>
          <div class="kpi-label">Weekly Allowances</div>
          <div class="fin-kpi-val">${Utils.formatCurrency(byCadence.Weekly)}</div>
          <div class="fin-kpi-sub"><span>Weekly stipends &amp; baon</span></div>
        </div>

        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box ${metrics.savings >= 0 ? 'savings' : 'expense'}">${Utils.getIcon('trophy')}</span>
            <span class="badge ${metrics.savings >= 0 ? 'badge-savings' : 'badge-expense'}">Monthly &amp; Net</span>
          </div>
          <div class="kpi-label">Monthly Allowance / Net Savings</div>
          <div class="fin-kpi-val ${metrics.savings >= 0 ? 'pos' : 'neg'}">${Utils.formatCurrency(metrics.savings)}</div>
          <div class="fin-kpi-sub"><span>Monthly logged: ${Utils.formatCurrency(byCadence.Monthly)}</span></div>
        </div>
      </div>

      <div class="surface-card quick-tap-bar">
        <div class="quick-tap-chips">
          <span class="quick-tap-label">Quick Record Allowance:</span>
          <button type="button" class="tool-chip-btn quick-chip-pos" data-quick-allow="Daily Baon|Daily|300">+₱300 Daily</button>
          <button type="button" class="tool-chip-btn quick-chip-pos" data-quick-allow="Weekly Student Allowance|Weekly|2000">+₱2,000 Weekly</button>
          <button type="button" class="tool-chip-btn quick-chip-pos" data-quick-allow="Monthly Scholarship Stipend|Monthly|5000">+₱5,000 Monthly</button>
        </div>
        <div class="filter-pills" aria-label="Filter allowance cadence">
          <button type="button" class="filter-pill ${allowanceCadenceFilter === 'all' ? 'active' : ''}" data-cad-filter="all">All</button>
          ${ALLOWANCE_CADENCES.map((c) => `
            <button type="button" class="filter-pill ${allowanceCadenceFilter === c ? 'active' : ''}" data-cad-filter="${c}">${c}</button>
          `).join('')}
        </div>
      </div>

      <div class="fin-budget-grid">
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Record Allowance</h3>
            <span class="badge badge-savings">Daily / Weekly / Monthly</span>
          </div>
          <form id="allow-entry-form" class="fin-entry-form">
            <div class="form-group">
              <label class="form-label" for="allow-cadence">Allowance Period</label>
              <select id="allow-cadence" class="form-select">
                ${ALLOWANCE_CADENCES.map((c) => `<option value="${c}">${c} Allowance</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="allow-amount">Amount (₱)</label>
              <input id="allow-amount" type="number" min="1" step="1" class="form-input" placeholder="e.g. 2500" required />
            </div>
            <div class="form-group span-2">
              <label class="form-label" for="allow-title">Source / Description</label>
              <input id="allow-title" type="text" class="form-input" placeholder="e.g. Weekly Family Allowance or Merit Stipend" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="allow-date">Date Received</label>
              <input id="allow-date" type="text" class="form-input" value="Today" />
            </div>
            <div class="form-group" style="justify-content:flex-end;">
              <button type="submit" class="btn btn-cta-gradient" style="width:100%;">Save Allowance</button>
            </div>
          </form>
        </section>

        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Allowance History</h3>
            <span class="badge badge-neutral">${filtered.length} entries</span>
          </div>
          <div class="ledger-list">
            ${filtered.length === 0 ? `
              <div class="empty-state-box">No allowances recorded for this period yet. Add one on the left or tap a quick preset above.</div>
            ` : filtered.map((tx) => `
              <div class="ledger-row">
                <div class="ledger-row-main">
                  <div class="ledger-row-title">${Utils.esc(tx.title)}</div>
                  <div class="ledger-row-meta">
                    <span class="badge badge-savings">${Utils.esc(inferCadence(tx))}</span>
                    <span>${Utils.esc(tx.date || 'Today')}</span>
                  </div>
                </div>
                <div class="ledger-row-right">
                  <span class="ledger-amt allowance">+${Utils.formatCurrency(tx.amount)}</span>
                  <button type="button" class="row-del-btn" data-del-tx="${tx.id}" aria-label="Delete allowance">✕</button>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;

    container.querySelectorAll('[data-cad-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        allowanceCadenceFilter = btn.getAttribute('data-cad-filter');
        renderAllowanceTab(container);
      });
    });

    container.querySelectorAll('[data-quick-allow]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [title, cadence, amt] = btn.getAttribute('data-quick-allow').split('|');
        Store.update((s) => {
          s.wsFinance.ledger.unshift({
            id: `tx_${Date.now()}`,
            kind: 'allowance',
            title,
            category: 'Allowance',
            cadence,
            amount: Number(amt),
            date: 'Today'
          });
        });
        Utils.showToast(`Recorded ${cadence} allowance (${Utils.formatCurrency(Number(amt))})`);
        render();
      });
    });

    document.getElementById('allow-entry-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const cadence = document.getElementById('allow-cadence').value;
      const amount = Number(document.getElementById('allow-amount').value);
      const title = document.getElementById('allow-title').value.trim();
      const date = document.getElementById('allow-date').value.trim() || 'Today';
      if (!title || !(amount > 0)) return;
      Store.update((s) => {
        s.wsFinance.ledger.unshift({
          id: `tx_${Date.now()}`,
          kind: 'allowance',
          title,
          category: 'Allowance',
          cadence,
          amount,
          date
        });
      });
      Utils.showToast(`Saved ${cadence} allowance: ${Utils.formatCurrency(amount)}`);
      render();
    });

    container.querySelectorAll('[data-del-tx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-tx');
        Store.update((s) => {
          s.wsFinance.ledger = s.wsFinance.ledger.filter((t) => t.id !== id);
        });
        Utils.showToast('Allowance entry removed');
        render();
      });
    });
  }

  /* ========================================================================
     TAB 2: EXPENSE TRACKER (TRANSPORTATION, FOOD, SCHOOL SUPPLIES, PERSONAL)
     ======================================================================== */
  function renderExpenseTab(container) {
    const fin = Store.getState().wsFinance;
    const metrics = Store.getComputedMetrics();
    const cap = Math.max(0, Number(fin.monthlyBudgetCap) || 0);
    const usagePct = cap > 0 ? Math.min(100, Math.round((metrics.expenses / cap) * 100)) : 0;
    const overBudget = cap > 0 && metrics.expenses > cap;

    const expenses = (fin.ledger || []).filter((tx) => tx.kind === 'expense');
    const categoryTotals = {};
    EXPENSE_CATEGORIES.forEach((c) => { categoryTotals[c] = 0; });
    expenses.forEach((tx) => {
      const key = EXPENSE_CATEGORIES.includes(tx.category) ? tx.category : 'Personal';
      categoryTotals[key] += Number(tx.amount || 0);
    });

    const filtered = expenses.filter((tx) => {
      if (expenseCatFilter === 'all') return true;
      const key = EXPENSE_CATEGORIES.includes(tx.category) ? tx.category : 'Personal';
      return key === expenseCatFilter;
    });

    container.innerHTML = `
      <div class="fin-kpi-grid">
        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box expense">${Utils.getIcon('clock')}</span>
            <span class="badge ${overBudget ? 'badge-expense' : 'badge-academics'}">${usagePct}% of Cap</span>
          </div>
          <div class="kpi-label">Total Student Expenses</div>
          <div class="fin-kpi-val neg">${Utils.formatCurrency(metrics.expenses)}</div>
          <div class="progress-track">
            <div class="progress-fill ${overBudget ? 'expense' : 'savings'}" style="width:${usagePct}%;"></div>
          </div>
        </div>

        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box academics">${Utils.getIcon('productivity')}</span>
            <span class="badge badge-academics">Category</span>
          </div>
          <div class="kpi-label">Transportation &amp; Food</div>
          <div class="fin-kpi-val">${Utils.formatCurrency(categoryTotals['Transportation'] + categoryTotals['Food'])}</div>
          <div class="fin-kpi-sub"><span>Transpo ${Utils.formatCurrency(categoryTotals['Transportation'])} · Food ${Utils.formatCurrency(categoryTotals['Food'])}</span></div>
        </div>

        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box brand">${Utils.getIcon('bookOpen')}</span>
            <span class="badge badge-brand">Academics</span>
          </div>
          <div class="kpi-label">School Supplies</div>
          <div class="fin-kpi-val">${Utils.formatCurrency(categoryTotals['School Supplies'])}</div>
          <div class="fin-kpi-sub"><span>Books, printing &amp; materials</span></div>
        </div>

        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box ${metrics.savings >= 0 ? 'savings' : 'expense'}">${Utils.getIcon('finance')}</span>
            <span class="badge badge-neutral">Personal</span>
          </div>
          <div class="kpi-label">Personal Expenses</div>
          <div class="fin-kpi-val">${Utils.formatCurrency(categoryTotals['Personal'])}</div>
          <div class="fin-kpi-sub"><span>Synced to Dashboard Overview</span></div>
        </div>
      </div>

      <div class="surface-card quick-tap-bar">
        <div class="quick-tap-chips">
          <span class="quick-tap-label">1-Tap Expense:</span>
          <button type="button" class="tool-chip-btn" data-quick-exp="Commute / LRT Fare|Transportation|60">Commute −₱60</button>
          <button type="button" class="tool-chip-btn" data-quick-exp="Campus Lunch|Food|150">Lunch −₱150</button>
          <button type="button" class="tool-chip-btn" data-quick-exp="Photocopy &amp; Printing|School Supplies|55">Printing −₱55</button>
          <button type="button" class="tool-chip-btn" data-quick-exp="Personal Essentials|Personal|120">Personal −₱120</button>
        </div>
        <div class="fin-cap-inline">
          <label class="optional-tag" for="fin-cap-input">Monthly Spending Cap (₱)</label>
          <input id="fin-cap-input" type="number" class="form-input" min="500" step="500" value="${cap}" />
        </div>
      </div>

      <div class="fin-budget-grid">
        <div class="fin-left-stack">
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Record Student Expense</h3>
              <span class="badge badge-expense">4 Categories</span>
            </div>

            <form id="exp-entry-form" class="fin-entry-form">
              <div class="form-group">
                <label class="form-label" for="exp-cat">Category</label>
                <select id="exp-cat" class="form-select">
                  ${EXPENSE_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="exp-amount">Amount (₱)</label>
                <input id="exp-amount" type="number" min="1" step="1" class="form-input" placeholder="e.g. 180" required />
              </div>
              <div class="form-group span-2">
                <label class="form-label" for="exp-title">Expense Description</label>
                <input id="exp-title" type="text" class="form-input" placeholder="e.g. Jeepney fare, cafeteria meal, bond paper..." required />
              </div>
              <div class="form-group span-2">
                <button type="submit" class="btn btn-primary" style="width:100%;">Save Expense</button>
              </div>
            </form>
          </section>

          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Category Breakdown</h3>
              <span class="badge badge-neutral">${Utils.formatCurrency(metrics.expenses)}</span>
            </div>
            <div class="cat-breakdown-list">
              ${EXPENSE_CATEGORIES.map((cat) => {
                const amt = categoryTotals[cat] || 0;
                const pct = metrics.expenses > 0 ? Math.round((amt / metrics.expenses) * 100) : 0;
                const barClass = cat === 'Food' ? 'focus' : cat === 'Transportation' ? 'academics' : cat === 'School Supplies' ? 'milestones' : 'brand';
                return `
                  <div>
                    <div class="cat-row-top">
                      <span class="cat-row-name">${Utils.esc(cat)}</span>
                      <span class="cat-row-amt">${Utils.formatCurrency(amt)} (${pct}%)</span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill ${barClass}" style="width:${pct}%;"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            ${Store.hasAccess('detailed_analytics') ? `
              <div style="margin-top:14px;padding:12px 14px;border-radius:var(--radius-sm);background:var(--accent-brand-tint);border:1px solid var(--border-strong);font-size:0.78rem;">
                <strong style="color:var(--accent-brand-text);display:block;margin-bottom:4px;">✦ Acadia Pro Financial Analytics</strong>
                <div>Savings Rate: <strong>${metrics.allowance > 0 ? Math.round((metrics.netSavings / metrics.allowance) * 100) : 0}%</strong> · Top Category: <strong>${EXPENSE_CATEGORIES.reduce((top, c) => (categoryTotals[c] > (categoryTotals[top] || 0) ? c : top), 'None')}</strong> · Avg Expense: <strong>${expenses.length > 0 ? Utils.formatCurrency(metrics.expenses / expenses.length) : '₱0'}</strong></div>
              </div>
            ` : `
              <div style="margin-top:14px;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg-recessed);border:1px solid var(--border-default);display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.76rem;color:var(--text-secondary);">
                <span>🔒 Detailed Financial Analytics (Acadia Pro · ₱299/mo)</span>
                <button type="button" class="link-btn" data-unlock-plan="pro">Unlock →</button>
              </div>
            `}
          </section>
        </div>

        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Expense Ledger</h3>
            <div class="filter-pills">
              <button type="button" class="filter-pill ${expenseCatFilter === 'all' ? 'active' : ''}" data-exp-filter="all">All</button>
              ${EXPENSE_CATEGORIES.map((c) => `
                <button type="button" class="filter-pill ${expenseCatFilter === c ? 'active' : ''}" data-exp-filter="${c}">${c}</button>
              `).join('')}
            </div>
          </div>

          <div class="ledger-list">
            ${filtered.length === 0 ? `
              <div class="empty-state-box">No expenses logged in this category yet. Record a student expense on the left or tap a quick preset above.</div>
            ` : filtered.map((tx) => `
              <div class="ledger-row">
                <div class="ledger-row-main">
                  <div class="ledger-row-title">${Utils.esc(tx.title)}</div>
                  <div class="ledger-row-meta">
                    <span class="badge badge-neutral">${Utils.esc(EXPENSE_CATEGORIES.includes(tx.category) ? tx.category : 'Personal')}</span>
                    <span>${Utils.esc(tx.date || 'Today')}</span>
                  </div>
                </div>
                <div class="ledger-row-right">
                  <span class="ledger-amt expense">−${Utils.formatCurrency(tx.amount)}</span>
                  <button type="button" class="row-del-btn" data-del-tx="${tx.id}" aria-label="Delete expense">✕</button>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;

    Shell.bindLockGateActions(container);

    document.getElementById('fin-cap-input').addEventListener('change', (e) => {
      const val = Math.max(500, Number(e.target.value) || 11000);
      Store.update((s) => { s.wsFinance.monthlyBudgetCap = val; });
      Utils.showToast(`Spending cap updated to ${Utils.formatCurrency(val)}`);
      renderExpenseTab(container);
    });

    container.querySelectorAll('[data-quick-exp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [title, category, amt] = btn.getAttribute('data-quick-exp').split('|');
        Store.update((s) => {
          s.wsFinance.ledger.unshift({
            id: `tx_${Date.now()}`,
            kind: 'expense',
            title,
            category,
            amount: Number(amt),
            date: 'Today'
          });
        });
        Utils.showToast(`Logged ${category} expense (${Utils.formatCurrency(Number(amt))})`);
        render();
      });
    });

    document.getElementById('exp-entry-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const category = document.getElementById('exp-cat').value;
      const amount = Number(document.getElementById('exp-amount').value);
      const title = document.getElementById('exp-title').value.trim();
      if (!title || !(amount > 0)) return;
      Store.update((s) => {
        s.wsFinance.ledger.unshift({
          id: `tx_${Date.now()}`,
          kind: 'expense',
          title,
          category,
          amount,
          date: 'Today'
        });
      });
      Utils.showToast(`Saved ${category} expense: ${Utils.formatCurrency(amount)}`);
      render();
    });

    container.querySelectorAll('[data-exp-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        expenseCatFilter = btn.getAttribute('data-exp-filter');
        renderExpenseTab(container);
      });
    });

    container.querySelectorAll('[data-del-tx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-tx');
        Store.update((s) => {
          s.wsFinance.ledger = s.wsFinance.ledger.filter((t) => t.id !== id);
        });
        Utils.showToast('Expense removed');
        render();
      });
    });
  }

  /* ========================================================================
     TAB 3: TUITION PAYMENT TRACKER (MANUAL BALANCES, SCHEDULES & PAYMENTS)
     ======================================================================== */
  function renderTuitionTab(container) {
    const fin = Store.getState().wsFinance;
    const installments = fin.installments || [];
    const totalDue = Math.max(0, Number(fin.tuitionTotal) || 0);
    const totalPaid = installments.filter((i) => i.paid).reduce((a, b) => a + Number(b.amount || 0), 0);
    const balance = Math.max(0, totalDue - totalPaid);
    const paidPct = totalDue > 0 ? Math.min(100, Math.round((totalPaid / totalDue) * 100)) : 0;

    container.innerHTML = `
      <div class="tuition-grid">
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Tuition Balance &amp; Payment Schedule</h3>
            <button type="button" id="export-tuition-btn" class="btn btn-secondary btn-xs">Export Statement (.CSV)</button>
          </div>
          <p class="optional-tag" style="margin-bottom:14px;">Set your semester tuition total and check off scheduled installments once settled at the cashier.</p>

          <div class="tuition-total-bar">
            <label class="form-label" for="tuition-total-input" style="margin:0;">Total Semester Tuition (₱)</label>
            <input id="tuition-total-input" type="number" class="form-input" style="width:140px;padding:6px 10px;font-weight:700;" min="0" step="500" value="${totalDue}" />
          </div>

          <div class="tuition-summary-strip">
            <div class="tuition-stat-box">
              <div class="tuition-stat-label">Completed Payments</div>
              <div class="tuition-stat-val" style="color:var(--accent-finance-pos-text);">${Utils.formatCurrency(totalPaid)}</div>
            </div>
            <div class="tuition-stat-box">
              <div class="tuition-stat-label">Remaining Balance</div>
              <div class="tuition-stat-val" style="color:var(--accent-academics-text);">${Utils.formatCurrency(balance)}</div>
            </div>
            <div class="tuition-stat-box">
              <div class="tuition-stat-label">Clearance Progress</div>
              <div class="tuition-stat-val">${paidPct}%</div>
            </div>
          </div>

          <div class="progress-track">
            <div class="progress-fill academics" style="width:${paidPct}%;"></div>
          </div>

          <div class="installment-list">
            ${installments.length === 0 ? `
              <div class="empty-state-box">No tuition schedule entries yet. Record an installment or completed payment on the right.</div>
            ` : installments.map((inst) => `
              <div class="installment-row ${inst.paid ? 'paid' : ''}">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  <button type="button" class="row-check-btn" data-toggle-inst="${inst.id}" aria-label="Toggle payment completed" style="${inst.paid ? 'background:var(--accent-finance-pos);border-color:var(--accent-finance-pos);' : ''}">
                    ${inst.paid ? Utils.getIcon('check') : ''}
                  </button>
                  <div style="min-width:0;">
                    <div class="list-row-title">${Utils.esc(inst.label)}</div>
                    <div class="list-row-meta">
                      <span>Schedule: ${Utils.esc(inst.due)}</span>
                      ${inst.paid
                        ? `<span class="badge badge-savings">Paid${inst.ref ? ` · ${Utils.esc(inst.ref)}` : ''}</span>`
                        : '<span class="badge badge-focus">Scheduled / Unpaid</span>'}
                    </div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                  <strong style="font-size:0.92rem;font-variant-numeric:tabular-nums;">${Utils.formatCurrency(inst.amount)}</strong>
                  <button type="button" class="row-del-btn" data-del-inst="${inst.id}" aria-label="Remove entry">✕</button>
                </div>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Manual Payment &amp; Schedule Entry</h3>
            <span class="badge badge-academics">Manual Tracking</span>
          </div>
          <p class="optional-tag" style="margin-bottom:14px;">Add an upcoming tuition installment due date or record an already completed manual payment with its official receipt number.</p>

          <form id="tuition-add-form" class="fin-entry-form">
            <div class="form-group span-2">
              <label class="form-label" for="inst-label">Installment / Tuition Item</label>
              <input id="inst-label" type="text" class="form-input" placeholder="e.g. Midterm Assessment or Final Exam Permit" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="inst-amt">Amount (₱)</label>
              <input id="inst-amt" type="number" min="1" class="form-input" placeholder="12000" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="inst-due">Due / Payment Date</label>
              <input id="inst-due" type="text" class="form-input" placeholder="e.g. Nov 15" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="inst-status">Payment Status</label>
              <select id="inst-status" class="form-select">
                <option value="scheduled">Scheduled (Pending)</option>
                <option value="paid">Completed Payment</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="inst-ref">Receipt / OR No. (optional)</label>
              <input id="inst-ref" type="text" class="form-input" placeholder="e.g. OR-49201" />
            </div>
            <div class="form-group span-2">
              <button type="submit" class="btn btn-cta-gradient" style="width:100%;">Record Tuition Entry</button>
            </div>
          </form>
        </section>
      </div>
    `;

    document.getElementById('tuition-total-input').addEventListener('change', (e) => {
      Store.update((s) => { s.wsFinance.tuitionTotal = Math.max(0, Number(e.target.value) || 0); });
      Utils.showToast('Updated total semester tuition');
      renderTuitionTab(container);
    });

    container.querySelectorAll('[data-toggle-inst]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-toggle-inst');
        Store.update((s) => {
          const item = s.wsFinance.installments.find((i) => i.id === id);
          if (!item) return;
          item.paid = !item.paid;
          if (item.paid && !item.ref) {
            item.ref = `OR-${Math.floor(10000 + Math.random() * 89999)}`;
          }
        });
        Utils.showToast('Tuition payment status updated');
        renderTuitionTab(container);
      });
    });

    container.querySelectorAll('[data-del-inst]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-inst');
        Store.update((s) => {
          s.wsFinance.installments = s.wsFinance.installments.filter((i) => i.id !== id);
        });
        Utils.showToast('Tuition entry removed');
        renderTuitionTab(container);
      });
    });

    document.getElementById('tuition-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const label = document.getElementById('inst-label').value.trim();
      const amount = Number(document.getElementById('inst-amt').value);
      const due = document.getElementById('inst-due').value.trim();
      const isPaid = document.getElementById('inst-status').value === 'paid';
      const ref = document.getElementById('inst-ref').value.trim();
      if (!label || !(amount > 0)) return;
      Store.update((s) => {
        s.wsFinance.installments.push({
          id: `tu_${Date.now()}`,
          label,
          due: due || 'TBA',
          amount,
          paid: isPaid,
          ref: ref || (isPaid ? `OR-${Math.floor(10000 + Math.random() * 89999)}` : '')
        });
      });
      Utils.showToast(`Recorded "${label}"`);
      renderTuitionTab(container);
    });

    document.getElementById('export-tuition-btn').addEventListener('click', () => {
      const rows = [
        'Item,Schedule / Date,Status,Receipt Reference,Amount (PHP)',
        ...installments.map((i) => `"${i.label}","${i.due}",${i.paid ? 'Completed' : 'Scheduled'},"${i.ref || ''}",${i.amount}`),
        `"Total Paid","","","",${totalPaid}`,
        `"Remaining Balance","","","",${balance}`
      ];
      Utils.downloadFile('acadia-tuition-statement.csv', rows.join('\n'), 'text/csv;charset=utf-8');
      Utils.showToast('Exported tuition statement CSV');
    });
  }

  render();
  window.addEventListener('acadia:statechange', render);
})();
