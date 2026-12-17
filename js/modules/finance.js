/* ==========================================================================
   STUDENT LIFE & FINANCE MODULE — Budget Ledger, Tuition & Calculator
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  Shell.init({
    basePath: '..',
    activePage: 'finance',
    breadcrumb: 'Student Life & Finance',
    pageTitle: 'Budget, Tuition & Calculator'
  });

  const root = document.getElementById('finance-root');
  if (!root) return;

  const CATEGORIES = ['Food', 'Transportation', 'School Supplies', 'Personal', 'Other'];
  const PERIOD_DIVISORS = { Monthly: 1, Weekly: 4, Daily: 30 };

  let activeTab = resolveTabFromHash();
  let ledgerKindFilter = 'all';
  let ledgerCatFilter = 'all';
  let calcMode = 'scientific';
  let calcExpr = '';
  let calcDisplay = '0';
  let gradeRows = [
    { label: 'Quizzes & Labs', weight: 30, score: 92 },
    { label: 'Midterm Exam', weight: 30, score: 89 },
    { label: 'Final Project', weight: 40, score: 95 }
  ];
  let splitState = { total: 1480, people: 4, tipPct: 5 };

  function resolveTabFromHash() {
    const h = window.location.hash;
    if (h === '#tuition') return 'tuition';
    if (h === '#calculator') return 'calculator';
    return 'budget';
  }

  function setTab(tab) {
    activeTab = tab;
    const targetHash = tab === 'budget' ? '' : `#${tab}`;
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

  function render() {
    root.innerHTML = `
      <div class="ws-command-bar">
        <div class="ws-title-block">
          <div class="ws-title-meta">
            <span class="badge badge-savings">Student Finance</span>
            <span class="badge badge-neutral">Live Sync to Dashboard</span>
          </div>
          <h2>Student Life &amp; Financial Control</h2>
          <p>Manage monthly allowance, tuition installments, class treasury, and grade calculations in one workspace.</p>
        </div>

        <div class="ws-tabs-bar" role="tablist" aria-label="Finance sections">
          <button type="button" class="ws-tab-btn ${activeTab === 'budget' ? 'active' : ''}" data-fin-tab="budget" role="tab" aria-selected="${activeTab === 'budget'}">Budget &amp; Expenses</button>
          <button type="button" class="ws-tab-btn ${activeTab === 'tuition' ? 'active' : ''}" data-fin-tab="tuition" role="tab" aria-selected="${activeTab === 'tuition'}">Tuition &amp; Class Funds</button>
          <button type="button" class="ws-tab-btn ${activeTab === 'calculator' ? 'active' : ''}" data-fin-tab="calculator" role="tab" aria-selected="${activeTab === 'calculator'}">Student Calculator</button>
        </div>
      </div>

      <div id="finance-tab-body"></div>
    `;

    root.querySelectorAll('[data-fin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-fin-tab')));
    });

    const body = document.getElementById('finance-tab-body');
    if (activeTab === 'budget') renderBudgetTab(body);
    else if (activeTab === 'tuition') renderTuitionTab(body);
    else renderCalculatorTab(body);
  }

  /* ========================================================================
     TAB 1: BUDGET & EXPENSE LEDGER
     ======================================================================== */
  function renderBudgetTab(container) {
    const fin = Store.getState().wsFinance;
    const metrics = Store.getComputedMetrics();
    const period = fin.periodView || 'Monthly';
    const div = PERIOD_DIVISORS[period] || 1;
    const cap = Math.max(500, Number(fin.monthlyBudgetCap) || 11000);
    const scaledCap = Math.round(cap / div);
    const scaledAllowance = Math.round(metrics.allowance / div);
    const scaledExpenses = Math.round(metrics.expenses / div);
    const scaledNet = scaledAllowance - scaledExpenses;
    const usagePct = cap > 0 ? Math.min(100, Math.round((metrics.expenses / cap) * 100)) : 0;
    const overBudget = metrics.expenses > cap;

    const categoryTotals = {};
    CATEGORIES.forEach((c) => { categoryTotals[c] = 0; });
    (fin.ledger || []).forEach((tx) => {
      if (tx.kind === 'expense') {
        const key = CATEGORIES.includes(tx.category) ? tx.category : 'Other';
        categoryTotals[key] += Number(tx.amount || 0);
      }
    });

    const filteredLedger = (fin.ledger || []).filter((tx) => {
      if (ledgerKindFilter !== 'all' && tx.kind !== ledgerKindFilter) return false;
      if (ledgerCatFilter !== 'all' && tx.category !== ledgerCatFilter) return false;
      return true;
    });

    container.innerHTML = `
      <div class="fin-kpi-grid">
        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box savings">${Utils.getIcon('finance')}</span>
            <span class="badge badge-savings">${period} Inflow</span>
          </div>
          <div class="kpi-label">Allowance &amp; Stipend</div>
          <div class="fin-kpi-val pos">${Utils.formatCurrency(scaledAllowance)}</div>
          <div class="fin-kpi-sub"><span>Total monthly: ${Utils.formatCurrency(metrics.allowance)}</span></div>
        </div>

        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box expense">${Utils.getIcon('clock')}</span>
            <span class="badge badge-expense">${period} Outflow</span>
          </div>
          <div class="kpi-label">Total Spent</div>
          <div class="fin-kpi-val neg">${Utils.formatCurrency(scaledExpenses)}</div>
          <div class="fin-kpi-sub"><span>${(fin.ledger || []).filter((t) => t.kind === 'expense').length} logged expenses</span></div>
        </div>

        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box ${scaledNet >= 0 ? 'savings' : 'expense'}">${Utils.getIcon('trophy')}</span>
            <span class="badge ${scaledNet >= 0 ? 'badge-savings' : 'badge-expense'}">${scaledNet >= 0 ? 'Positive' : 'Deficit'}</span>
          </div>
          <div class="kpi-label">Net Savings (${period})</div>
          <div class="fin-kpi-val ${scaledNet >= 0 ? 'pos' : 'neg'}">${Utils.formatCurrency(scaledNet)}</div>
          <div class="fin-kpi-sub"><span>Synced to Dashboard KPI</span></div>
        </div>

        <div class="surface-card fin-kpi-card">
          <div class="fin-kpi-top">
            <span class="icon-box ${overBudget ? 'expense' : 'academics'}">${Utils.getIcon('productivity')}</span>
            <span class="badge ${overBudget ? 'badge-expense' : 'badge-academics'}">${overBudget ? 'Over Cap' : `${usagePct}% Used`}</span>
          </div>
          <div class="kpi-label">${period} Spending Cap</div>
          <div class="fin-kpi-val">${Utils.formatCurrency(scaledCap)}</div>
          <div class="progress-track">
            <div class="progress-fill ${overBudget ? 'expense' : 'savings'}" style="width:${usagePct}%;"></div>
          </div>
        </div>
      </div>

      <!-- 1-Tap Quick-Expense & Period Toggle Bar -->
      <div class="surface-card quick-tap-bar">
        <div class="quick-tap-chips">
          <span class="quick-tap-label">1-Tap Log:</span>
          <button type="button" class="tool-chip-btn" data-quick-tx="expense|Campus Coffee|Food|95">Coffee −₱95</button>
          <button type="button" class="tool-chip-btn" data-quick-tx="expense|Cafeteria Lunch|Food|150">Lunch −₱150</button>
          <button type="button" class="tool-chip-btn" data-quick-tx="expense|Commute / LRT Fare|Transportation|60">Fare −₱60</button>
          <button type="button" class="tool-chip-btn" data-quick-tx="expense|Lab Printing|School Supplies|45">Print −₱45</button>
          <button type="button" class="tool-chip-btn quick-chip-pos" data-quick-tx="allowance|Part-time / Stipend Top-up|Allowance|1000">+₱1,000 Inflow</button>
        </div>

        <div class="filter-pills" aria-label="Budget view period">
          ${['Daily', 'Weekly', 'Monthly'].map((p) => `
            <button type="button" class="filter-pill ${period === p ? 'active' : ''}" data-fin-period="${p}">${p}</button>
          `).join('')}
        </div>
      </div>

      <div class="fin-budget-grid">
        <!-- Left: Add Transaction & Category Breakdown -->
        <div class="fin-left-stack">
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Log Income or Expense</h3>
              <div class="fin-cap-inline">
                <label class="optional-tag" for="fin-cap-input">Monthly Cap (₱)</label>
                <input id="fin-cap-input" type="number" class="form-input" min="500" step="500" value="${cap}" />
              </div>
            </div>

            <form id="fin-entry-form" class="fin-entry-form">
              <div class="form-group">
                <label class="form-label" for="tx-kind">Entry Type</label>
                <select id="tx-kind" class="form-select">
                  <option value="expense">Expense (−)</option>
                  <option value="allowance">Allowance / Income (+)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="tx-amount">Amount (₱)</label>
                <input id="tx-amount" type="number" min="1" step="1" class="form-input" placeholder="e.g. 240" required />
              </div>
              <div class="form-group span-2">
                <label class="form-label" for="tx-title">Description</label>
                <input id="tx-title" type="text" class="form-input" placeholder="e.g. Textbook photocopy or weekly allowance" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="tx-cat">Category</label>
                <select id="tx-cat" class="form-select">
                  ${CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
                  <option value="Allowance">Allowance</option>
                </select>
              </div>
              <div class="form-group" style="justify-content:flex-end;">
                <button type="submit" class="btn btn-primary" style="width:100%;">Save Entry</button>
              </div>
            </form>
          </section>

          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Spending by Category</h3>
              <span class="badge badge-neutral">${Utils.formatCurrency(metrics.expenses)} total</span>
            </div>
            <div class="cat-breakdown-list">
              ${CATEGORIES.map((cat) => {
                const amt = categoryTotals[cat] || 0;
                const pct = metrics.expenses > 0 ? Math.round((amt / metrics.expenses) * 100) : 0;
                const barClass = cat === 'Food' ? 'focus' : cat === 'Transportation' ? 'academics' : cat === 'School Supplies' ? 'milestones' : '';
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
          </section>
        </div>

        <!-- Right: Filterable Ledger -->
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Transaction Ledger</h3>
            <div class="ledger-filters">
              <div class="filter-pills">
                <button type="button" class="filter-pill ${ledgerKindFilter === 'all' ? 'active' : ''}" data-ledger-kind="all">All</button>
                <button type="button" class="filter-pill ${ledgerKindFilter === 'expense' ? 'active' : ''}" data-ledger-kind="expense">Expenses</button>
                <button type="button" class="filter-pill ${ledgerKindFilter === 'allowance' ? 'active' : ''}" data-ledger-kind="allowance">Inflow</button>
              </div>
              <select id="ledger-cat-select" class="form-select" style="width:auto;padding:5px 10px;font-size:0.77rem;" aria-label="Filter by category">
                <option value="all" ${ledgerCatFilter === 'all' ? 'selected' : ''}>All Categories</option>
                <option value="Allowance" ${ledgerCatFilter === 'Allowance' ? 'selected' : ''}>Allowance</option>
                ${CATEGORIES.map((c) => `<option value="${c}" ${ledgerCatFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="ledger-list">
            ${filteredLedger.length === 0 ? `
              <div style="text-align:center;padding:28px 12px;color:var(--text-muted);font-size:0.84rem;">
                No matching transactions yet. Use 1-Tap Log or add an entry on the left.
              </div>
            ` : filteredLedger.map((tx) => `
              <div class="ledger-row">
                <div class="ledger-row-main">
                  <div class="ledger-row-title">${Utils.esc(tx.title)}</div>
                  <div class="ledger-row-meta">
                    <span class="badge ${tx.kind === 'allowance' ? 'badge-savings' : 'badge-neutral'}">${Utils.esc(tx.category)}</span>
                    <span>${Utils.esc(tx.date || 'Today')}</span>
                  </div>
                </div>
                <div class="ledger-row-right">
                  <span class="ledger-amt ${tx.kind}">${tx.kind === 'allowance' ? '+' : '−'}${Utils.formatCurrency(tx.amount)}</span>
                  <button type="button" class="row-del-btn" data-del-tx="${tx.id}" aria-label="Delete transaction">✕</button>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;

    /* Period switch */
    container.querySelectorAll('[data-fin-period]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.update((s) => { s.wsFinance.periodView = btn.getAttribute('data-fin-period'); });
        renderBudgetTab(container);
      });
    });

    /* Cap update */
    const capInput = document.getElementById('fin-cap-input');
    if (capInput) {
      capInput.addEventListener('change', () => {
        const val = Math.max(500, Number(capInput.value) || 11000);
        Store.update((s) => { s.wsFinance.monthlyBudgetCap = val; });
        Utils.showToast(`Monthly budget cap set to ${Utils.formatCurrency(val)}`);
        renderBudgetTab(container);
      });
    }

    /* 1-tap quick chips */
    container.querySelectorAll('[data-quick-tx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [kind, title, category, amountStr] = btn.getAttribute('data-quick-tx').split('|');
        const amount = Number(amountStr);
        Store.update((s) => {
          s.wsFinance.ledger.unshift({
            id: `tx_${Date.now()}`,
            kind,
            title,
            category,
            amount,
            date: 'Just now'
          });
        });
        Utils.showToast(`${kind === 'allowance' ? 'Added' : 'Logged'} ${title} (${Utils.formatCurrency(amount)})`);
        renderBudgetTab(container);
      });
    });

    /* Kind auto-selects Allowance category */
    const kindSel = document.getElementById('tx-kind');
    const catSel = document.getElementById('tx-cat');
    if (kindSel && catSel) {
      kindSel.addEventListener('change', () => {
        catSel.value = kindSel.value === 'allowance' ? 'Allowance' : 'Food';
      });
    }

    /* Form submit */
    const form = document.getElementById('fin-entry-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const kind = document.getElementById('tx-kind').value;
        const amount = Number(document.getElementById('tx-amount').value);
        const title = document.getElementById('tx-title').value.trim();
        const category = document.getElementById('tx-cat').value;
        if (!title || !(amount > 0)) return;
        Store.update((s) => {
          s.wsFinance.ledger.unshift({
            id: `tx_${Date.now()}`,
            kind,
            title,
            category,
            amount,
            date: 'Today'
          });
        });
        Utils.showToast(`Saved ${title} (${Utils.formatCurrency(amount)})`);
        renderBudgetTab(container);
      });
    }

    /* Filters & delete */
    container.querySelectorAll('[data-ledger-kind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ledgerKindFilter = btn.getAttribute('data-ledger-kind');
        renderBudgetTab(container);
      });
    });

    const catFilterEl = document.getElementById('ledger-cat-select');
    if (catFilterEl) {
      catFilterEl.addEventListener('change', () => {
        ledgerCatFilter = catFilterEl.value;
        renderBudgetTab(container);
      });
    }

    container.querySelectorAll('[data-del-tx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-tx');
        Store.update((s) => {
          s.wsFinance.ledger = s.wsFinance.ledger.filter((t) => t.id !== id);
        });
        Utils.showToast('Transaction removed');
        renderBudgetTab(container);
      });
    });
  }

  /* ========================================================================
     TAB 2: TUITION & CLASS TREASURY FUNDS
     ======================================================================== */
  function renderTuitionTab(container) {
    const fin = Store.getState().wsFinance;
    const installments = fin.installments || [];
    const totalDue = Math.max(1, Number(fin.tuitionTotal) || 48000);
    const totalPaid = installments.filter((i) => i.paid).reduce((a, b) => a + Number(b.amount || 0), 0);
    const balance = Math.max(0, totalDue - totalPaid);
    const paidPct = Math.min(100, Math.round((totalPaid / totalDue) * 100));

    const gf = fin.groupFunds || { groupName: 'Class Treasury', targetPerHead: 300, members: [], expenses: [] };
    const collected = (gf.members || []).filter((m) => m.paid).length * Number(gf.targetPerHead || 0);
    const spent = (gf.expenses || []).reduce((a, b) => a + Number(b.cost || 0), 0);
    const cashOnHand = collected - spent;

    container.innerHTML = `
      <div class="tuition-grid">
        <!-- Left: Semester Tuition Tracker -->
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Semester Tuition Schedule</h3>
            <div class="fin-cap-inline">
              <label class="optional-tag" for="tuition-total-input">Total Tuition (₱)</label>
              <input id="tuition-total-input" type="number" class="form-input" min="1000" step="1000" value="${totalDue}" />
            </div>
          </div>

          <div class="tuition-summary-strip">
            <div class="tuition-stat-box">
              <div class="tuition-stat-label">Paid to Date</div>
              <div class="tuition-stat-val" style="color:var(--accent-finance-pos-text);">${Utils.formatCurrency(totalPaid)}</div>
            </div>
            <div class="tuition-stat-box">
              <div class="tuition-stat-label">Remaining Balance</div>
              <div class="tuition-stat-val" style="color:var(--accent-academics-text);">${Utils.formatCurrency(balance)}</div>
            </div>
            <div class="tuition-stat-box">
              <div class="tuition-stat-label">Clearance Status</div>
              <div class="tuition-stat-val">${paidPct}%</div>
            </div>
          </div>

          <div class="progress-track">
            <div class="progress-fill academics" style="width:${paidPct}%;"></div>
          </div>

          <div class="installment-list">
            ${installments.map((inst) => `
              <div class="installment-row ${inst.paid ? 'paid' : ''}">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  <button type="button" class="row-check-btn" data-toggle-inst="${inst.id}" aria-label="Toggle paid status" style="${inst.paid ? 'background:var(--accent-finance-pos);border-color:var(--accent-finance-pos);' : ''}">
                    ${inst.paid ? Utils.getIcon('check') : ''}
                  </button>
                  <div style="min-width:0;">
                    <div class="list-row-title">${Utils.esc(inst.label)}</div>
                    <div class="list-row-meta">
                      <span>Due ${Utils.esc(inst.due)}</span>
                      ${inst.ref ? `<span class="badge badge-savings">${Utils.esc(inst.ref)}</span>` : '<span class="badge badge-focus">Pending</span>'}
                    </div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                  <strong style="font-size:0.9rem;">${Utils.formatCurrency(inst.amount)}</strong>
                  <button type="button" class="row-del-btn" data-del-inst="${inst.id}" aria-label="Remove installment">✕</button>
                </div>
              </div>
            `).join('')}
          </div>

          <form id="tuition-add-form" class="tuition-add-form">
            <div class="form-group">
              <label class="form-label" for="inst-label">Installment / Fee</label>
              <input id="inst-label" type="text" class="form-input" placeholder="e.g. Lab Fee" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="inst-due">Due Date</label>
              <input id="inst-due" type="text" class="form-input" placeholder="Dec 20" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="inst-amt">Amount (₱)</label>
              <input id="inst-amt" type="number" min="1" class="form-input" placeholder="2500" required />
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Add</button>
          </form>
        </section>

        <!-- Right: Class / Capstone Treasury -->
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <div>
              <h3 class="section-title">${Utils.esc(gf.groupName)}</h3>
              <span class="optional-tag">Target: ${Utils.formatCurrency(gf.targetPerHead)} per member</span>
            </div>
            <button type="button" id="export-treasury-btn" class="btn btn-secondary btn-xs">Export CSV</button>
          </div>

          <div class="tuition-summary-strip">
            <div class="tuition-stat-box">
              <div class="tuition-stat-label">Collected</div>
              <div class="tuition-stat-val" style="color:var(--accent-finance-pos-text);">${Utils.formatCurrency(collected)}</div>
            </div>
            <div class="tuition-stat-box">
              <div class="tuition-stat-label">Disbursed</div>
              <div class="tuition-stat-val" style="color:var(--accent-finance-neg-text);">${Utils.formatCurrency(spent)}</div>
            </div>
            <div class="tuition-stat-box">
              <div class="tuition-stat-label">Cash on Hand</div>
              <div class="tuition-stat-val" style="color:var(--accent-milestones-text);">${Utils.formatCurrency(cashOnHand)}</div>
            </div>
          </div>

          <div class="member-list">
            ${(gf.members || []).map((m) => `
              <div class="list-row-item ${m.paid ? '' : ''}" style="padding:8px 11px;">
                <button type="button" class="row-check-btn" data-toggle-member="${m.id}" aria-label="Toggle dues paid" style="${m.paid ? 'background:var(--accent-milestones);border-color:var(--accent-milestones);' : ''}">
                  ${m.paid ? Utils.getIcon('check') : ''}
                </button>
                <div class="list-row-body">
                  <div class="list-row-title">${Utils.esc(m.name)}</div>
                </div>
                <span class="badge ${m.paid ? 'badge-milestones' : 'badge-focus'}">${m.paid ? 'Paid' : 'Unpaid'}</span>
              </div>
            `).join('')}
          </div>

          <form id="add-member-form" class="treasury-inline-form">
            <input id="new-member-name" type="text" class="form-input" placeholder="Add classmate to treasury..." required />
            <button type="submit" class="btn btn-secondary btn-sm">Add Member</button>
          </form>

          <hr class="treasury-divider" />

          <div class="section-header-row" style="margin-bottom:8px;">
            <h4 class="section-title" style="font-size:0.86rem;">Shared Group Expenses</h4>
            <span class="badge badge-neutral">${(gf.expenses || []).length} items</span>
          </div>

          <div class="group-exp-list" style="margin-top:0;">
            ${(gf.expenses || []).map((ex) => `
              <div class="ledger-row" style="padding:8px 11px;">
                <span style="font-size:0.83rem;font-weight:600;">${Utils.esc(ex.item)}</span>
                <div class="ledger-row-right">
                  <span class="ledger-amt expense">−${Utils.formatCurrency(ex.cost)}</span>
                  <button type="button" class="row-del-btn" data-del-gexp="${ex.id}" aria-label="Delete group expense">✕</button>
                </div>
              </div>
            `).join('')}
          </div>

          <form id="add-gexp-form" class="treasury-inline-form">
            <input id="gexp-item" type="text" class="form-input" placeholder="Shared expense item..." required />
            <input id="gexp-cost" type="number" min="1" class="form-input" style="max-width:110px;" placeholder="₱ Cost" required />
            <button type="submit" class="btn btn-primary btn-sm">Log</button>
          </form>
        </section>
      </div>
    `;

    /* Tuition total change */
    const totalInput = document.getElementById('tuition-total-input');
    if (totalInput) {
      totalInput.addEventListener('change', () => {
        Store.update((s) => { s.wsFinance.tuitionTotal = Math.max(1000, Number(totalInput.value) || 48000); });
        renderTuitionTab(container);
      });
    }

    /* Toggle installment paid */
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
        Utils.showToast('Tuition installment status updated');
        renderTuitionTab(container);
      });
    });

    container.querySelectorAll('[data-del-inst]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-inst');
        Store.update((s) => {
          s.wsFinance.installments = s.wsFinance.installments.filter((i) => i.id !== id);
        });
        renderTuitionTab(container);
      });
    });

    const instForm = document.getElementById('tuition-add-form');
    if (instForm) {
      instForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const label = document.getElementById('inst-label').value.trim();
        const due = document.getElementById('inst-due').value.trim();
        const amount = Number(document.getElementById('inst-amt').value);
        if (!label || !(amount > 0)) return;
        Store.update((s) => {
          s.wsFinance.installments.push({ id: `tu_${Date.now()}`, label, due: due || 'TBA', amount, paid: false, ref: '' });
        });
        Utils.showToast(`Added installment "${label}"`);
        renderTuitionTab(container);
      });
    }

    /* Treasury members & expenses */
    container.querySelectorAll('[data-toggle-member]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-toggle-member');
        Store.update((s) => {
          const mem = s.wsFinance.groupFunds.members.find((m) => m.id === id);
          if (mem) mem.paid = !mem.paid;
        });
        renderTuitionTab(container);
      });
    });

    const memForm = document.getElementById('add-member-form');
    if (memForm) {
      memForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('new-member-name').value.trim();
        if (!name) return;
        Store.update((s) => {
          s.wsFinance.groupFunds.members.push({ id: `gm_${Date.now()}`, name, paid: false });
        });
        renderTuitionTab(container);
      });
    }

    container.querySelectorAll('[data-del-gexp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-gexp');
        Store.update((s) => {
          s.wsFinance.groupFunds.expenses = s.wsFinance.groupFunds.expenses.filter((x) => x.id !== id);
        });
        renderTuitionTab(container);
      });
    });

    const gexpForm = document.getElementById('add-gexp-form');
    if (gexpForm) {
      gexpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const item = document.getElementById('gexp-item').value.trim();
        const cost = Number(document.getElementById('gexp-cost').value);
        if (!item || !(cost > 0)) return;
        Store.update((s) => {
          s.wsFinance.groupFunds.expenses.push({ id: `ge_${Date.now()}`, item, cost });
        });
        Utils.showToast(`Logged group expense "${item}"`);
        renderTuitionTab(container);
      });
    }

    const expBtn = document.getElementById('export-treasury-btn');
    if (expBtn) {
      expBtn.addEventListener('click', () => {
        const lines = [
          'Section,Name / Item,Status,Amount',
          ...(gf.members || []).map((m) => `Member,"${m.name}",${m.paid ? 'Paid' : 'Unpaid'},${m.paid ? gf.targetPerHead : 0}`),
          ...(gf.expenses || []).map((ex) => `Expense,"${ex.item}",Disbursed,-${ex.cost}`),
          `Summary,Cash on Hand,Net,${cashOnHand}`
        ];
        Utils.downloadFile('acadia-class-treasury.csv', lines.join('\n'), 'text/csv;charset=utf-8');
        Utils.showToast('Exported class treasury CSV');
      });
    }
  }

  /* ========================================================================
     TAB 3: SCIENTIFIC CALCULATOR, WEIGHTED GRADE & BILL SPLITTER
     ======================================================================== */
  function safeEvaluateMath(raw) {
    const cleaned = String(raw || '')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/π/g, 'Math.PI')
      .replace(/√\(/g, 'Math.sqrt(')
      .replace(/\bsin\(/g, 'Math.sin(')
      .replace(/\bcos\(/g, 'Math.cos(')
      .replace(/\btan\(/g, 'Math.tan(')
      .replace(/\blog\(/g, 'Math.log10(')
      .replace(/\bln\(/g, 'Math.log(')
      .replace(/\^/g, '**');
    if (!/^[0-9+\-*/().,%\sA-Za-z_]+$/.test(cleaned)) {
      throw new Error('Invalid expression');
    }
    const fn = new Function(`"use strict"; return (${cleaned});`);
    const result = fn();
    if (typeof result !== 'number' || !Number.isFinite(result)) {
      throw new Error('Math error');
    }
    return Number(result.toFixed(8)).toString();
  }

  function renderCalculatorTab(container) {
    const historyList = Store.getState().wsCalcHistory || [];

    const totalWeight = gradeRows.reduce((a, r) => a + (Number(r.weight) || 0), 0);
    const weightedAvg = totalWeight > 0
      ? gradeRows.reduce((a, r) => a + (Number(r.score) || 0) * (Number(r.weight) || 0), 0) / totalWeight
      : 0;
    const gpaEquiv = Math.max(1.0, Math.min(4.0, (weightedAvg / 100) * 4.0)).toFixed(2);

    const totalWithTip = (Number(splitState.total) || 0) * (1 + (Number(splitState.tipPct) || 0) / 100);
    const perHead = Math.round(totalWithTip / Math.max(1, Number(splitState.people) || 1));

    container.innerHTML = `
      <div class="calc-workspace-grid">
        <!-- Left: Scientific / Standard Calculator -->
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Academic Calculator</h3>
            <div class="filter-pills">
              <button type="button" class="filter-pill ${calcMode === 'standard' ? 'active' : ''}" data-calc-mode="standard">Standard</button>
              <button type="button" class="filter-pill ${calcMode === 'scientific' ? 'active' : ''}" data-calc-mode="scientific">Scientific</button>
            </div>
          </div>

          <div class="calc-display-box">
            <div id="calc-expr-line" class="calc-expr-line">${Utils.esc(calcExpr || 'Ready')}</div>
            <div id="calc-result-line" class="calc-result-line">${Utils.esc(calcDisplay)}</div>
          </div>

          ${calcMode === 'scientific' ? `
            <div class="calc-sci-row">
              <button type="button" class="calc-key sci" data-calc-ins="sin(">sin</button>
              <button type="button" class="calc-key sci" data-calc-ins="cos(">cos</button>
              <button type="button" class="calc-key sci" data-calc-ins="tan(">tan</button>
              <button type="button" class="calc-key sci" data-calc-ins="√(">√</button>
              <button type="button" class="calc-key sci" data-calc-ins="^2">x²</button>
              <button type="button" class="calc-key sci" data-calc-ins="log(">log</button>
              <button type="button" class="calc-key sci" data-calc-ins="ln(">ln</button>
              <button type="button" class="calc-key sci" data-calc-ins="π">π</button>
              <button type="button" class="calc-key sci" data-calc-ins="(">(</button>
              <button type="button" class="calc-key sci" data-calc-ins=")">)</button>
            </div>
          ` : ''}

          <div class="calc-keys-grid">
            <button type="button" class="calc-key clear" data-calc-act="clear">AC</button>
            <button type="button" class="calc-key op" data-calc-act="back">⌫</button>
            <button type="button" class="calc-key op" data-calc-ins="/100">%</button>
            <button type="button" class="calc-key op" data-calc-ins="÷">÷</button>

            <button type="button" class="calc-key" data-calc-ins="7">7</button>
            <button type="button" class="calc-key" data-calc-ins="8">8</button>
            <button type="button" class="calc-key" data-calc-ins="9">9</button>
            <button type="button" class="calc-key op" data-calc-ins="×">×</button>

            <button type="button" class="calc-key" data-calc-ins="4">4</button>
            <button type="button" class="calc-key" data-calc-ins="5">5</button>
            <button type="button" class="calc-key" data-calc-ins="6">6</button>
            <button type="button" class="calc-key op" data-calc-ins="-">−</button>

            <button type="button" class="calc-key" data-calc-ins="1">1</button>
            <button type="button" class="calc-key" data-calc-ins="2">2</button>
            <button type="button" class="calc-key" data-calc-ins="3">3</button>
            <button type="button" class="calc-key op" data-calc-ins="+">+</button>

            <button type="button" class="calc-key" data-calc-ins="0" style="grid-column:span 2;">0</button>
            <button type="button" class="calc-key" data-calc-ins=".">.</button>
            <button type="button" class="calc-key eq" data-calc-act="eval">=</button>
          </div>

          <div class="calc-history-box">
            <div class="section-header-row" style="margin-bottom:0;">
              <span class="form-label">Calculation Tape</span>
              <button type="button" id="clear-calc-hist" class="link-btn">Clear</button>
            </div>
            <div class="calc-history-list">
              ${historyList.length === 0
                ? '<div style="font-size:0.78rem;color:var(--text-muted);padding:6px 0;">No recent calculations.</div>'
                : historyList.map((h) => `
                  <button type="button" class="calc-history-item" data-recall-res="${Utils.esc(h.res)}">
                    <span>${Utils.esc(h.expr)}</span>
                    <strong>= ${Utils.esc(h.res)}</strong>
                  </button>
                `).join('')}
            </div>
          </div>
        </section>

        <!-- Right: Weighted Grade Calculator & Bill Splitter -->
        <div class="calc-tools-col">
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Weighted Course Grade Estimator</h3>
              <button type="button" id="add-grade-row-btn" class="btn btn-secondary btn-xs">+ Component</button>
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              ${gradeRows.map((row, idx) => `
                <div class="grade-row-item">
                  <input type="text" class="form-input" data-grade-field="label" data-grade-idx="${idx}" value="${Utils.esc(row.label)}" aria-label="Component name" />
                  <input type="number" class="form-input" data-grade-field="weight" data-grade-idx="${idx}" value="${row.weight}" min="0" max="100" placeholder="Wt %" aria-label="Weight percentage" />
                  <input type="number" class="form-input" data-grade-field="score" data-grade-idx="${idx}" value="${row.score}" min="0" max="100" placeholder="Score" aria-label="Score" />
                  <button type="button" class="row-del-btn" data-del-grade="${idx}" aria-label="Remove component">✕</button>
                </div>
              `).join('')}
            </div>

            <div class="grade-result-banner">
              <div>
                <div class="optional-tag">Weighted Average (Total Weight: ${totalWeight}%)</div>
                <strong style="font-size:1.25rem;color:var(--accent-academics-text);">${weightedAvg.toFixed(1)}%</strong>
              </div>
              <span class="badge badge-academics">Est. GPA ${gpaEquiv}</span>
            </div>
          </section>

          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Group Bill Splitter</h3>
              <span class="badge badge-milestones">Study Outings</span>
            </div>

            <div class="split-form-grid">
              <div class="form-group">
                <label class="form-label" for="split-total">Total Bill (₱)</label>
                <input id="split-total" type="number" min="1" class="form-input" value="${splitState.total}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="split-people">People</label>
                <input id="split-people" type="number" min="1" max="40" class="form-input" value="${splitState.people}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="split-tip">Service / Tip (%)</label>
                <input id="split-tip" type="number" min="0" max="50" class="form-input" value="${splitState.tipPct}" />
              </div>
            </div>

            <div class="split-result-banner">
              <div>
                <div class="optional-tag">Each Student Pays</div>
                <strong style="font-size:1.25rem;color:var(--accent-milestones-text);">${Utils.formatCurrency(perHead)}</strong>
              </div>
              <button type="button" id="log-split-btn" class="btn btn-primary btn-sm">Log My Share to Ledger</button>
            </div>
          </section>
        </div>
      </div>
    `;

    /* Mode toggle */
    container.querySelectorAll('[data-calc-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        calcMode = btn.getAttribute('data-calc-mode');
        renderCalculatorTab(container);
      });
    });

    /* Calc keys */
    const updateDisplayOnly = () => {
      const eEl = document.getElementById('calc-expr-line');
      const rEl = document.getElementById('calc-result-line');
      if (eEl) eEl.textContent = calcExpr || 'Ready';
      if (rEl) rEl.textContent = calcDisplay;
    };

    container.querySelectorAll('[data-calc-ins]').forEach((btn) => {
      btn.addEventListener('click', () => {
        calcExpr += btn.getAttribute('data-calc-ins');
        calcDisplay = calcExpr;
        updateDisplayOnly();
      });
    });

    container.querySelectorAll('[data-calc-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.getAttribute('data-calc-act');
        if (act === 'clear') {
          calcExpr = '';
          calcDisplay = '0';
          updateDisplayOnly();
        } else if (act === 'back') {
          calcExpr = calcExpr.slice(0, -1);
          calcDisplay = calcExpr || '0';
          updateDisplayOnly();
        } else if (act === 'eval') {
          if (!calcExpr.trim()) return;
          try {
            const exprBefore = calcExpr;
            const res = safeEvaluateMath(calcExpr);
            calcDisplay = res;
            calcExpr = res;
            Store.update((s) => {
              s.wsCalcHistory.unshift({ expr: exprBefore, res });
              s.wsCalcHistory = s.wsCalcHistory.slice(0, 12);
            });
            renderCalculatorTab(container);
          } catch (err) {
            calcDisplay = 'Error';
            updateDisplayOnly();
          }
        }
      });
    });

    container.querySelectorAll('[data-recall-res]').forEach((btn) => {
      btn.addEventListener('click', () => {
        calcExpr = btn.getAttribute('data-recall-res');
        calcDisplay = calcExpr;
        updateDisplayOnly();
      });
    });

    const clearHist = document.getElementById('clear-calc-hist');
    if (clearHist) {
      clearHist.addEventListener('click', () => {
        Store.update((s) => { s.wsCalcHistory = []; });
        renderCalculatorTab(container);
      });
    }

    /* Weighted Grade events */
    container.querySelectorAll('[data-grade-field]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const idx = Number(inp.getAttribute('data-grade-idx'));
        const field = inp.getAttribute('data-grade-field');
        if (!gradeRows[idx]) return;
        gradeRows[idx][field] = field === 'label' ? inp.value : Number(inp.value) || 0;
        renderCalculatorTab(container);
      });
    });

    container.querySelectorAll('[data-del-grade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (gradeRows.length <= 1) return;
        gradeRows.splice(Number(btn.getAttribute('data-del-grade')), 1);
        renderCalculatorTab(container);
      });
    });

    const addGradeBtn = document.getElementById('add-grade-row-btn');
    if (addGradeBtn) {
      addGradeBtn.addEventListener('click', () => {
        gradeRows.push({ label: `Component ${gradeRows.length + 1}`, weight: 10, score: 90 });
        renderCalculatorTab(container);
      });
    }

    /* Bill Splitter events */
    const syncSplit = () => {
      splitState.total = Math.max(0, Number(document.getElementById('split-total').value) || 0);
      splitState.people = Math.max(1, Number(document.getElementById('split-people').value) || 1);
      splitState.tipPct = Math.max(0, Number(document.getElementById('split-tip').value) || 0);
      renderCalculatorTab(container);
    };
    ['split-total', 'split-people', 'split-tip'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', syncSplit);
    });

    const logSplitBtn = document.getElementById('log-split-btn');
    if (logSplitBtn) {
      logSplitBtn.addEventListener('click', () => {
        if (!(perHead > 0)) return;
        Store.update((s) => {
          s.wsFinance.ledger.unshift({
            id: `tx_${Date.now()}`,
            kind: 'expense',
            title: `Group Outing Split (${splitState.people} pax)`,
            category: 'Food',
            amount: perHead,
            date: 'Today'
          });
        });
        Utils.showToast(`Logged your ${Utils.formatCurrency(perHead)} share to Budget Ledger`);
      });
    }
  }

  document.addEventListener('keydown', (e) => {
    if (activeTab !== 'calculator') return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (/^[0-9.+\-*/()]$/.test(e.key)) {
      e.preventDefault();
      calcExpr += e.key === '*' ? '×' : e.key === '/' ? '÷' : e.key;
      calcDisplay = calcExpr;
      const eEl = document.getElementById('calc-expr-line');
      const rEl = document.getElementById('calc-result-line');
      if (eEl) eEl.textContent = calcExpr || 'Ready';
      if (rEl) rEl.textContent = calcDisplay;
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      calcExpr = calcExpr.slice(0, -1);
      calcDisplay = calcExpr || '0';
      const eEl = document.getElementById('calc-expr-line');
      const rEl = document.getElementById('calc-result-line');
      if (eEl) eEl.textContent = calcExpr || 'Ready';
      if (rEl) rEl.textContent = calcDisplay;
    } else if (e.key === 'Enter') {
      const eqBtn = root.querySelector('[data-calc-act="eval"]');
      if (eqBtn) {
        e.preventDefault();
        eqBtn.click();
      }
    }
  });

  render();
})();
