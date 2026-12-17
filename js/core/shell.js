/* ==========================================================================
   ACADIA APP SHELL — Plan-Aware Sidebar, Minimal Top Bar, Lock Gates &
   Subscription Payment Checkout Modal (GCash, Maya, Card, Bank Transfer)
   ========================================================================== */

window.AcadiaShell = (function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;

  let shellConfig = { basePath: '.', activePage: 'dashboard' };
  let activeBillingCycle = 'monthly';
  let checkoutTargetPlan = null; // null (comparison view) | 'plus' | 'pro'
  let checkoutPaymentMethod = 'gcash'; // gcash | maya | card | bank
  let lastReceipt = null;
  let isProcessingPayment = false;

  const SIDEBAR_GROUPS = [
    {
      id: 'planner',
      title: 'Academic Productivity',
      icon: 'productivity',
      items: [
        { label: 'Planner & Calendar', href: 'pages/planner.html', hash: '', feature: 'planner' },
        { label: 'Task Manager', href: 'pages/planner.html#kanban', hash: '#kanban', feature: 'tasks' },
        { label: 'Subjects & Notes', href: 'pages/planner.html#subjects', hash: '#subjects', feature: 'subjects_notes' },
        { label: 'Focus Timer', href: 'pages/planner.html#focus', hash: '#focus', feature: 'focus_timer' }
      ]
    },
    {
      id: 'notes',
      title: 'Study Hub',
      icon: 'video',
      items: [
        { label: 'Live Study Meet', href: 'pages/notes.html', hash: '', feature: 'live_study_meet' },
        { label: 'Community Library', href: 'pages/notes.html#library', hash: '#library', feature: 'community_library' },
        { label: 'Publish & Share Notes', href: 'pages/notes.html#publish', hash: '#publish', feature: 'note_publishing' }
      ]
    },
    {
      id: 'ai-coach',
      title: 'AI Academic Workspace',
      icon: 'aiWorkspace',
      items: [
        { label: 'AI Assistant & Doc Q&A', href: 'pages/ai-coach.html', hash: '', feature: 'ai_assistant_basic' },
        { label: 'Summary, Cards & Quiz', href: 'pages/ai-coach.html#study-kit', hash: '#study-kit', feature: 'ai_summary' },
        { label: 'Speech & Reading Coach', href: 'pages/ai-coach.html#speaking', hash: '#speaking', feature: 'ai_speech_reading' }
      ]
    },
    {
      id: 'research',
      title: 'Research Workspace',
      icon: 'research',
      items: [
        { label: 'Literature Organizer', href: 'pages/research.html', hash: '', feature: 'research_workspace' },
        { label: 'Citation Generator', href: 'pages/research.html#citations', hash: '#citations', feature: 'research_workspace' },
        { label: 'Reference Manager', href: 'pages/research.html#references', hash: '#references', feature: 'research_workspace' },
        { label: 'Thesis & Capstone', href: 'pages/research.html#thesis', hash: '#thesis', feature: 'research_workspace' }
      ]
    },
    {
      id: 'finance',
      title: 'Financial Management',
      icon: 'finance',
      items: [
        { label: 'Allowance Tracker', href: 'pages/finance.html', hash: '', feature: 'allowance_expenses' },
        { label: 'Expense Tracker', href: 'pages/finance.html#expenses', hash: '#expenses', feature: 'allowance_expenses' },
        { label: 'Tuition Payments', href: 'pages/finance.html#tuition', hash: '#tuition', feature: 'tuition_tracker' }
      ]
    },
    {
      id: 'creative',
      title: 'Creative Studio',
      icon: 'creativeStudio',
      items: [
        { label: 'My Projects', href: 'pages/creative.html', hash: '', feature: 'creative_docs' },
        { label: 'Documents & Slides', href: 'pages/creative.html#docs', hash: '#docs', feature: 'creative_docs' },
        { label: 'Digital Art & Design', href: 'pages/creative.html#art', hash: '#art', feature: 'creative_art' },
        { label: 'Whiteboard & Diagrams', href: 'pages/creative.html#whiteboard', hash: '#whiteboard', feature: 'creative_whiteboard' }
      ]
    }
  ];

  function resolveHref(basePath, relPath) {
    return basePath === '..' ? `../${relPath}` : relPath;
  }

  function getPlanMeta(user) {
    const tier = (user && user.planTier) || 'free';
    if (tier === 'pro') return { tier: 'pro', title: 'Acadia Pro Active', sub: 'Unlimited AI · 50 GB+' };
    if (tier === 'plus') return { tier: 'plus', title: 'Acadia Plus Active', sub: '100 AI/mo · 15 GB' };
    const q = Store.getAiQuota();
    return { tier: 'free', title: 'Acadia Free (₱0)', sub: `${q.remaining}/${q.limit} AI credits · Upgrade` };
  }

  /* ========================================================================
     REUSABLE PLAN LOCK GATE HELPER FOR ALL WORKSPACES
     ======================================================================== */
  function renderLockGate(opts) {
    const reqPlan = Store.getRequiredPlan(opts.featureKey);
    const curPlan = Store.getCurrentPlan();
    const rawBenefits = opts.benefits || reqPlan.highlights || [];
    const hasLead = rawBenefits.length > 0 && /^everything in/i.test(String(rawBenefits[0]).trim());
    const leadText = hasLead ? rawBenefits[0] : `Included with ${reqPlan.name}`;
    const benefitItems = hasLead ? rawBenefits.slice(1) : rawBenefits;
    const priceLabel = `₱${reqPlan.priceMonthly}/mo`;

    return `
      <section class="plan-lock-gate">
        <div class="plan-lock-icon" aria-hidden="true">🔒</div>
        <span class="badge ${reqPlan.id === 'pro' ? 'badge-brand' : 'badge-academics'}">Requires ${Utils.esc(reqPlan.name)} (${priceLabel})</span>
        <h3 class="plan-lock-title">${Utils.esc(opts.title || 'Upgrade Required')}</h3>
        <p class="plan-lock-desc">
          You are currently on <strong>${Utils.esc(curPlan.name)} (₱${curPlan.priceMonthly}/mo)</strong>.
          ${Utils.esc(opts.description || `Subscribe to ${reqPlan.name} to unlock this tool and all included benefits.`)}
        </p>

        <div class="plan-lock-benefits-wrap">
          <div class="plan-lock-benefits-lead">${Utils.esc(leadText)}</div>
          <ul class="plan-lock-benefits">
            ${benefitItems.map((b) => `<li><span style="color:var(--accent-brand);font-weight:800;">✓</span><span>${Utils.esc(b)}</span></li>`).join('')}
          </ul>
        </div>

        <div class="plan-lock-actions">
          <button type="button" class="btn ${reqPlan.id === 'pro' ? 'btn-cta-gradient' : 'btn-primary'}" data-unlock-plan="${reqPlan.id}">
            Unlock with ${Utils.esc(reqPlan.name)} (${priceLabel}) →
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-open-plans="compare">Compare All 3 Plans</button>
        </div>
      </section>
    `;
  }

  function bindLockGateActions(scope) {
    const el = scope || document;
    el.querySelectorAll('[data-unlock-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openUpgradeModal(btn.getAttribute('data-unlock-plan'));
      });
    });
    el.querySelectorAll('[data-open-plans]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openUpgradeModal(null);
      });
    });
  }

  function openUpgradeModal(preselectPlanId) {
    const userPop = document.getElementById('user-popover');
    const notifPop = document.getElementById('notif-popover');
    if (userPop) userPop.classList.add('hidden');
    if (notifPop) notifPop.classList.add('hidden');

    lastReceipt = null;
    if (preselectPlanId === 'plus' || preselectPlanId === 'pro') {
      checkoutTargetPlan = preselectPlanId;
    } else {
      checkoutTargetPlan = null;
    }

    renderUpgradeModalBody();
    const modal = document.getElementById('upgrade-modal');
    if (modal) modal.classList.remove('hidden');
  }

  function refreshSidebarAndBadges() {
    const sidebarMount = document.getElementById('sidebar-mount');
    if (sidebarMount) {
      renderSidebar(sidebarMount, shellConfig.basePath, shellConfig.activePage);
      bindSidebarDynamicHandlers();
    }
    const topMeta = document.getElementById('topbar-user-meta');
    if (topMeta) topMeta.textContent = Store.getCurrentPlan().name;
    renderProfilePlanSummary();
    renderMobileAppsGrid(shellConfig.basePath);
  }

  function init(config) {
    shellConfig = {
      basePath: config.basePath || '.',
      activePage: config.activePage || 'dashboard',
      breadcrumb: config.breadcrumb || 'Overview',
      pageTitle: config.pageTitle || 'Home Dashboard'
    };

    const state = Store.getState();
    Store.applyTheme(state.preferences.theme);
    document.body.classList.toggle('ui-compact', Boolean(state.preferences.compactMode));

    try {
      if (sessionStorage.getItem('acadia_warp_arrive') === '1') {
        sessionStorage.removeItem('acadia_warp_arrive');
        const shellEl = document.getElementById('app-shell');
        if (shellEl) {
          shellEl.classList.add('is-building-up');
          setTimeout(() => { shellEl.classList.remove('is-building-up'); }, 900);
        }
      }
    } catch (err) { /* ignore */ }

    const sidebarMount = document.getElementById('sidebar-mount');
    const topbarMount = document.getElementById('topbar-mount');
    const modalsMount = document.getElementById('modals-mount');

    if (sidebarMount) renderSidebar(sidebarMount, shellConfig.basePath, shellConfig.activePage);
    if (topbarMount) renderTopbar(topbarMount, shellConfig.basePath, shellConfig.breadcrumb, shellConfig.pageTitle);
    if (modalsMount) renderSharedModals(modalsMount, shellConfig.basePath);
    renderMobileBottomNav(shellConfig.basePath, shellConfig.activePage);

    bindShellInteractions(shellConfig.basePath, shellConfig.activePage);

    /* Keep sidebar lock badges & AI credit count live whenever plan/credits update */
    window.addEventListener('acadia:statechange', () => {
      refreshSidebarAndBadges();
    });
  }

  function renderSidebar(mount, basePath, activePage) {
    const state = Store.getState();
    const currentHash = window.location.hash || '';
    const planMeta = getPlanMeta(state.user);

    mount.innerHTML = `
      <div class="sidebar-header">
        <a href="${resolveHref(basePath, 'dashboard.html')}" class="sidebar-brand" title="Home Dashboard">
          <span class="sidebar-logo-box">${Utils.getIcon('sparkLogo')}</span>
          <span class="sidebar-brand-text">
            <span class="sidebar-brand-name">ACADIA</span>
          </span>
        </a>
        <button type="button" id="sidebar-collapse-btn" class="sidebar-collapse-btn" title="Collapse sidebar" aria-label="Collapse sidebar">
          ${Utils.getIcon('chevronLeft')}
        </button>
      </div>

      <nav class="sidebar-nav" aria-label="Workspace navigation">
        <div class="nav-section-label">Overview</div>
        <a href="${resolveHref(basePath, 'dashboard.html')}" class="nav-item-link ${activePage === 'dashboard' ? 'active' : ''}">
          <span class="nav-icon">${Utils.getIcon('home')}</span>
          <span class="nav-label">Home Dashboard</span>
        </a>

        <div class="nav-section-label">Workspaces</div>
        ${SIDEBAR_GROUPS.map((group) => {
          const isActiveGroup = activePage === group.id;
          return `
            <div class="nav-group ${isActiveGroup ? 'open has-active' : ''}" data-nav-group="${group.id}">
              <button type="button" class="nav-group-trigger" data-toggle-group="${group.id}" aria-expanded="${isActiveGroup ? 'true' : 'false'}">
                <span class="nav-icon">${Utils.getIcon(group.icon)}</span>
                <span class="nav-label">${Utils.esc(group.title)}</span>
                <span class="nav-chevron">${Utils.getIcon('chevronDown')}</span>
              </button>
              <div class="nav-sublist">
                ${group.items.map((sub, idx) => {
                  const isSubActive = isActiveGroup && (sub.hash === currentHash || (idx === 0 && !group.items.some((i) => i.hash && i.hash === currentHash)));
                  const unlocked = Store.hasAccess(sub.feature);
                  const reqPlan = Store.getRequiredPlan(sub.feature);
                  return `
                    <a href="${resolveHref(basePath, sub.href)}" class="nav-subitem-link ${isSubActive ? 'active' : ''}" data-sub-hash="${sub.hash}" style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                      <span>${Utils.esc(sub.label)}</span>
                      ${!unlocked ? `<span class="nav-lock-tag">🔒 ${reqPlan.id === 'pro' ? 'Pro' : 'Plus'}</span>` : ''}
                    </a>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </nav>

      <div class="sidebar-footer">
        <button type="button" id="sidebar-upgrade-btn" class="sidebar-premium-pill">
          <span class="spark-badge">${Utils.getIcon('crown')}</span>
          <span class="premium-pill-copy">
            <span id="sidebar-premium-title" style="display:block;line-height:1.2;">${planMeta.title}</span>
            <span id="sidebar-premium-sub" class="premium-pill-sub">${planMeta.sub}</span>
          </span>
        </button>
      </div>
    `;
  }

  function renderTopbar(mount, basePath, breadcrumb, pageTitle) {
    const state = Store.getState();
    const { user, notifications } = state;
    const preset = Utils.getAvatarPreset(user.avatarPreset);
    const fullName = `${user.firstName} ${user.lastName}`.trim() || 'Student';
    const unreadCount = (notifications || []).filter((n) => n.unread).length;
    const curPlan = Store.getCurrentPlan();

    const showBreadcrumb = breadcrumb && String(breadcrumb).trim().toLowerCase() !== String(pageTitle || '').trim().toLowerCase();

    mount.innerHTML = `
      <div class="topbar-left">
        <button type="button" id="mobile-menu-btn" class="mobile-menu-btn" aria-label="Open menu">
          ${Utils.getIcon('menu')}
        </button>
        <a href="${resolveHref(basePath, 'dashboard.html')}" class="mobile-topbar-logo" aria-label="Acadia Home">
          ${Utils.getIcon('sparkLogo')}
        </a>
        <div class="topbar-title-group">
          ${showBreadcrumb ? `<span class="topbar-breadcrumb">${Utils.esc(breadcrumb)}</span>` : ''}
          <h1 class="topbar-page-title">${Utils.esc(pageTitle)}</h1>
        </div>
      </div>

      <div class="topbar-search-wrap">
        <div class="topbar-search-box">
          ${Utils.getIcon('search')}
          <input id="global-search-input" type="text" class="topbar-search-input" placeholder="Search notes, tasks, budget, AI kits..." autocomplete="off" aria-label="Global search" />
          <span class="search-kbd">Ctrl K</span>
        </div>
        <div id="search-results-dropdown" class="search-results-dropdown hidden"></div>
      </div>

      <div class="topbar-right">
        <button type="button" id="mobile-search-btn" class="topbar-icon-btn mobile-search-trigger" aria-label="Search workspace">
          ${Utils.getIcon('search')}
        </button>

        <div class="notif-menu-wrap">
          <button type="button" id="notif-bell-btn" class="topbar-icon-btn" aria-label="Notifications">
            ${Utils.getIcon('bell')}
            <span id="notif-unread-badge" class="notif-badge ${unreadCount > 0 ? '' : 'hidden'}">${unreadCount}</span>
          </button>
          <div id="notif-popover" class="popover-menu notif-popover hidden">
            <div class="popover-header">
              <h4>Notifications</h4>
              <button type="button" id="mark-all-read-btn" class="link-btn">Mark all read</button>
            </div>
            <div id="notif-list" class="notif-list">
              ${(notifications || []).length === 0
                ? '<div style="padding:12px;font-size:0.78rem;color:var(--text-muted);text-align:center;">No notifications yet.</div>'
                : (notifications || []).map((n) => `
                  <button type="button" class="notif-item ${n.unread ? 'unread' : ''}" data-notif-id="${n.id}" data-notif-href="${resolveHref(basePath, n.href)}">
                    <span class="notif-item-title">${Utils.esc(n.title)}</span>
                    <span class="notif-item-time">${Utils.esc(n.time)}</span>
                  </button>
                `).join('')}
            </div>
          </div>
        </div>

        <div class="user-menu-wrap">
          <button type="button" id="user-pill-btn" class="user-pill-btn" aria-label="User profile menu">
            <span id="topbar-avatar" class="user-avatar-circle" style="background:${preset.bg};">${preset.emoji}</span>
            <span class="user-pill-info">
              <span id="topbar-user-name" class="user-pill-name">${Utils.esc(user.firstName || 'Student')}</span>
              <span id="topbar-user-meta" class="user-pill-meta">${Utils.esc(curPlan.name)}</span>
            </span>
            <span class="user-pill-chevron">${Utils.getIcon('chevronDown')}</span>
          </button>

          <div id="user-popover" class="popover-menu hidden">
            <div class="popover-header">
              <div>
                <h4 id="popover-full-name">${Utils.esc(fullName)}</h4>
                <div id="popover-email" class="popover-email">${Utils.esc(user.email || 'Not signed in')}</div>
              </div>
            </div>
            <div class="popover-theme-row">
              <span class="popover-theme-label">Color Theme</span>
              <div class="theme-swatch-row">
                ${Store.THEMES.map((t) => `
                  <button type="button" class="theme-orb-btn ${(state.preferences.theme || 'acadia-merged') === t.id ? 'active' : ''}" data-pick-theme="${t.id}" title="${Utils.esc(t.name)}" aria-label="${Utils.esc(t.name)}">
                    <span class="theme-orb-fill" style="background:${t.swatch};"></span>
                  </button>
                `).join('')}
              </div>
            </div>
            <button type="button" id="popover-profile-btn" class="menu-action-item">
              ${Utils.getIcon('user')}
              <span>Profile</span>
            </button>
            <button type="button" id="popover-goals-btn" class="menu-action-item">
              ${Utils.getIcon('trophy')}
              <span>Study Goals</span>
            </button>
            <button type="button" id="popover-billing-btn" class="menu-action-item">
              ${Utils.getIcon('crown')}
              <span>Billing &amp; Plans</span>
            </button>
            <button type="button" id="popover-logout-btn" class="menu-action-item danger">
              ${Utils.getIcon('logout')}
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderProfilePlanSummary() {
    const slot = document.getElementById('billing-modal-slot');
    if (!slot) return;
    const st = Store.getState();
    const plan = Store.getCurrentPlan();
    const quota = Store.getAiQuota();
    const storage = Store.getStorageInfo();
    const history = st.billingHistory || [];

    slot.innerHTML = `
      <div class="profile-plan-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div>
            <strong style="font-size:0.95rem;color:var(--text-primary);">${Utils.esc(plan.name)}</strong>
            <span class="badge badge-brand" style="margin-left:6px;">₱${plan.priceMonthly}/mo</span>
          </div>
          <button type="button" id="billing-manage-plan-btn" class="btn btn-cta-gradient btn-xs">Upgrade / Change Plan →</button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:4px;">
          <div style="padding:9px 11px;border-radius:var(--radius-sm);background:var(--bg-surface);border:1px solid var(--border-default);">
            <div style="font-size:0.7rem;color:var(--text-muted);font-weight:600;">AI Credits Quota</div>
            <strong style="font-size:0.86rem;color:var(--text-primary);">${quota.unlimited ? '∞ Unlimited (Pro)' : `${quota.remaining} / ${quota.limit} remaining`}</strong>
          </div>
          <div style="padding:9px 11px;border-radius:var(--radius-sm);background:var(--bg-surface);border:1px solid var(--border-default);">
            <div style="font-size:0.7rem;color:var(--text-muted);font-weight:600;">Cloud Storage</div>
            <strong style="font-size:0.86rem;color:var(--text-primary);">${storage.usedMb} MB / ${storage.limitGb} GB</strong>
          </div>
        </div>

        <div style="font-size:0.78rem;color:var(--text-secondary);padding-top:4px;">
          <strong>Saved Payment Method:</strong> ${st.user.paymentMethod ? `${Utils.esc(st.user.paymentMethod.label)} (${Utils.esc(st.user.paymentMethod.accountMasked)})` : 'None — Free Tier (₱0/mo)'}
        </div>
      </div>

      <div style="margin-top:14px;">
        <div style="font-size:0.74rem;font-weight:750;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:8px;">Invoice &amp; Payment History</div>
        ${history.length === 0 ? `
          <div style="padding:14px;border-radius:var(--radius-sm);background:var(--bg-recessed);border:1px solid var(--border-default);font-size:0.8rem;color:var(--text-muted);text-align:center;">
            No paid invoices yet. Subscriptions paid via GCash, Maya, Card, or Bank Transfer will appear here.
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:7px;">
            ${history.map((b) => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg-recessed);border:1px solid var(--border-default);font-size:0.8rem;">
                <div>
                  <strong style="color:var(--text-primary);display:block;">${Utils.esc(b.planName)} (${b.cycle === 'annual' ? 'Annual' : 'Monthly'})</strong>
                  <span style="font-size:0.72rem;color:var(--text-muted);">${Utils.esc(b.method)} (${Utils.esc(b.accountMasked)}) · ${Utils.esc(b.date)} · ${Utils.esc(b.id)}</span>
                </div>
                <strong style="color:var(--accent-finance-pos-text);font-variant-numeric:tabular-nums;">₱${Number(b.amount).toLocaleString()}</strong>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;

    const mpBtn = document.getElementById('billing-manage-plan-btn');
    if (mpBtn) {
      mpBtn.addEventListener('click', () => {
        const bm = document.getElementById('billing-modal');
        if (bm) bm.classList.add('hidden');
        openUpgradeModal(null);
      });
    }
  }

  /* ========================================================================
     UPGRADE MODAL: 3-TIER COMPARISON -> PAYMENT CHECKOUT -> OFFICIAL RECEIPT
     ======================================================================== */
  function renderUpgradeModalBody() {
    const mount = document.getElementById('upgrade-modal-dynamic');
    if (!mount) return;
    const state = Store.getState();
    const curTier = (state.user && state.user.planTier) || 'free';

    /* VIEW 3: OFFICIAL PAYMENT RECEIPT */
    if (lastReceipt) {
      const r = lastReceipt;
      mount.innerHTML = `
        <div class="billing-receipt-card">
          <div style="width:52px;height:52px;border-radius:50%;background:var(--accent-finance-pos-tint);color:var(--accent-finance-pos-text);display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:800;">✓</div>
          <span class="badge badge-savings">Payment Confirmed · Plan Unlocked</span>
          <h3 class="modal-title" style="margin:2px 0 0;">Welcome to ${Utils.esc(r.plan.name)}!</h3>
          <p class="modal-desc" style="margin-bottom:4px;">Your additional plan benefits are now active across every Acadia workspace.</p>

          <div class="receipt-rows">
            <div class="pay-sum-row"><span>Receipt Reference</span><strong>${Utils.esc(r.receiptId)}</strong></div>
            <div class="pay-sum-row"><span>Subscribed Plan</span><strong>${Utils.esc(r.plan.name)} (${r.cycle === 'annual' ? 'Annual' : 'Monthly'})</strong></div>
            <div class="pay-sum-row"><span>Payment Method</span><strong>${Utils.esc(r.paymentLabel)} · ${Utils.esc(r.accountMasked)}</strong></div>
            <div class="pay-sum-row"><span>Amount Paid</span><strong style="color:var(--accent-finance-pos-text);">₱${Number(r.amount).toLocaleString()}</strong></div>
            <div class="pay-sum-row"><span>Next Renewal</span><strong>${Utils.esc(r.renewalLabel)}</strong></div>
          </div>

          <button type="button" id="receipt-done-btn" class="btn btn-cta-gradient" style="width:100%;margin-top:6px;">
            Continue to Unlocked Workspace →
          </button>
        </div>
      `;

      document.getElementById('receipt-done-btn').addEventListener('click', () => {
        lastReceipt = null;
        checkoutTargetPlan = null;
        const modal = document.getElementById('upgrade-modal');
        if (modal) modal.classList.add('hidden');
        window.dispatchEvent(new CustomEvent('acadia:statechange'));
      });
      return;
    }

    /* VIEW 2: PAYMENT CHECKOUT FOR ACADIA PLUS OR ACADIA PRO */
    if (checkoutTargetPlan === 'plus' || checkoutTargetPlan === 'pro') {
      const plan = Store.PLAN_TIERS[checkoutTargetPlan];
      const amount = activeBillingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
      const isPro = plan.id === 'pro';

      const methodFieldsHtml = checkoutPaymentMethod === 'gcash' ? `
        <div class="form-group">
          <label class="form-label" for="pay-gcash-num">GCash Mobile Number</label>
          <input id="pay-gcash-num" type="tel" class="form-input" placeholder="0917 123 4567" maxlength="13" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="pay-gcash-name">GCash Account Name</label>
          <input id="pay-gcash-name" type="text" class="form-input" value="${Utils.esc(`${state.user.firstName} ${state.user.lastName}`.trim())}" placeholder="Full Name" required />
        </div>
      ` : checkoutPaymentMethod === 'maya' ? `
        <div class="form-group">
          <label class="form-label" for="pay-maya-num">Maya Mobile Number</label>
          <input id="pay-maya-num" type="tel" class="form-input" placeholder="0918 555 2345" maxlength="13" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="pay-maya-name">Maya Account Name</label>
          <input id="pay-maya-name" type="text" class="form-input" value="${Utils.esc(`${state.user.firstName} ${state.user.lastName}`.trim())}" placeholder="Full Name" required />
        </div>
      ` : checkoutPaymentMethod === 'card' ? `
        <div class="form-group">
          <label class="form-label" for="pay-card-name">Cardholder Name</label>
          <input id="pay-card-name" type="text" class="form-input" value="${Utils.esc(`${state.user.firstName} ${state.user.lastName}`.trim())}" placeholder="Name on card" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="pay-card-num">Card Number (Visa / Mastercard)</label>
          <input id="pay-card-num" type="text" class="form-input" placeholder="4532 1890 4421 8810" maxlength="19" required />
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div class="form-group">
            <label class="form-label" for="pay-card-exp">Expiry (MM/YY)</label>
            <input id="pay-card-exp" type="text" class="form-input" placeholder="08/28" maxlength="5" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="pay-card-cvv">CVV</label>
            <input id="pay-card-cvv" type="password" class="form-input" placeholder="123" maxlength="4" required />
          </div>
        </div>
      ` : `
        <div class="form-group">
          <label class="form-label" for="pay-bank-name">Philippine Bank</label>
          <select id="pay-bank-name" class="form-select">
            <option value="BPI Online">BPI Online</option>
            <option value="BDO Digital Banking">BDO Digital Banking</option>
            <option value="UnionBank Online">UnionBank Online</option>
            <option value="LandBank iAccess">LandBank iAccess</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="pay-bank-holder">Account Holder Name</label>
          <input id="pay-bank-holder" type="text" class="form-input" value="${Utils.esc(`${state.user.firstName} ${state.user.lastName}`.trim())}" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="pay-bank-acct">Account / Reference Last 4 Digits</label>
          <input id="pay-bank-acct" type="text" class="form-input" placeholder="e.g. 4921" maxlength="10" required />
        </div>
      `;

      mount.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;padding-right:38px;flex-wrap:wrap;">
          <button type="button" id="pay-back-to-plans" class="btn btn-secondary btn-xs">← Back to Plans</button>
          <div class="billing-toggle" role="group" aria-label="Checkout billing cycle">
            <button type="button" class="billing-toggle-btn ${activeBillingCycle === 'monthly' ? 'active' : ''}" data-checkout-billing="monthly">Monthly (₱${plan.priceMonthly})</button>
            <button type="button" class="billing-toggle-btn ${activeBillingCycle === 'annual' ? 'active' : ''}" data-checkout-billing="annual">Annual (₱${plan.priceAnnual.toLocaleString()} · Save 16%)</button>
          </div>
        </div>

        <div class="pay-checkout-grid">
          <div class="pay-summary-card ${isPro ? 'is-pro' : ''}">
            <div>
              <span class="badge ${isPro ? 'tier-pro-badge' : 'badge-brand'}">${Utils.esc(plan.name)}</span>
              <h3 style="font-size:1.15rem;font-weight:800;margin-top:8px;">Subscription Checkout</h3>
              <p class="optional-tag" style="margin-top:2px;">Instant activation — unlocks every additional benefit below immediately after payment.</p>
            </div>

            <ul class="tier-features" style="margin:4px 0;">
              ${plan.highlights.map((h) => `<li>&#10003; ${Utils.esc(h)}</li>`).join('')}
            </ul>

            <div style="display:flex;flex-direction:column;gap:6px;margin-top:auto;">
              <div class="pay-sum-row"><span>Billing Cycle</span><strong>${activeBillingCycle === 'annual' ? 'Annual (12 months)' : 'Monthly'}</strong></div>
              <div class="pay-sum-row"><span>AI Monthly Quota</span><strong>${plan.aiCreditsLimit < 0 ? 'Unlimited' : `${plan.aiCreditsLimit} credits/mo`}</strong></div>
              <div class="pay-sum-row"><span>Cloud Storage</span><strong>${plan.storageLimitGb} GB</strong></div>
              <div class="pay-sum-row pay-sum-total">
                <span>Total Due Today</span>
                <span>₱${amount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <form id="subscription-checkout-form" novalidate>
            <h4 style="font-size:0.9rem;font-weight:750;color:var(--text-primary);margin-bottom:8px;">Select Payment Method</h4>
            <div class="pay-methods-grid">
              <button type="button" class="pay-method-btn ${checkoutPaymentMethod === 'gcash' ? 'active' : ''}" data-pay-method="gcash">
                <strong>GCash</strong>
                <span>Instant PH e-wallet</span>
              </button>
              <button type="button" class="pay-method-btn ${checkoutPaymentMethod === 'maya' ? 'active' : ''}" data-pay-method="maya">
                <strong>Maya</strong>
                <span>Maya wallet / pay</span>
              </button>
              <button type="button" class="pay-method-btn ${checkoutPaymentMethod === 'card' ? 'active' : ''}" data-pay-method="card">
                <strong>Debit / Credit Card</strong>
                <span>Visa &amp; Mastercard</span>
              </button>
              <button type="button" class="pay-method-btn ${checkoutPaymentMethod === 'bank' ? 'active' : ''}" data-pay-method="bank">
                <strong>Bank Transfer</strong>
                <span>BPI · BDO · UnionBank</span>
              </button>
            </div>

            <div id="pay-error-banner" class="pay-error-banner hidden"></div>
            <div class="pay-fields-box">${methodFieldsHtml}</div>

            <label class="checkbox-label" style="margin-bottom:12px;">
              <input id="pay-agree-cb" type="checkbox" checked />
              <span>Authorize ₱${amount.toLocaleString()} payment for ${Utils.esc(plan.name)}. Cancel anytime.</span>
            </label>

            <button type="submit" id="pay-confirm-btn" class="btn ${isPro ? 'btn-cta-gradient' : 'btn-primary'}" style="width:100%;">
              Pay ₱${amount.toLocaleString()} &amp; Activate ${Utils.esc(plan.name)}
            </button>
          </form>
        </div>
      `;

      document.getElementById('pay-back-to-plans').addEventListener('click', () => {
        checkoutTargetPlan = null;
        renderUpgradeModalBody();
      });

      mount.querySelectorAll('[data-checkout-billing]').forEach((b) => {
        b.addEventListener('click', () => {
          activeBillingCycle = b.getAttribute('data-checkout-billing');
          renderUpgradeModalBody();
        });
      });

      mount.querySelectorAll('[data-pay-method]').forEach((b) => {
        b.addEventListener('click', () => {
          checkoutPaymentMethod = b.getAttribute('data-pay-method');
          renderUpgradeModalBody();
        });
      });

      document.getElementById('subscription-checkout-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (isProcessingPayment) return;

        const errBox = document.getElementById('pay-error-banner');
        const showErr = (m) => {
          errBox.textContent = m;
          errBox.classList.remove('hidden');
        };
        errBox.classList.add('hidden');

        if (!document.getElementById('pay-agree-cb').checked) {
          showErr('Please authorize the subscription payment to continue.');
          return;
        }

        let paymentLabel = 'GCash';
        let accountMasked = '';

        if (checkoutPaymentMethod === 'gcash' || checkoutPaymentMethod === 'maya') {
          const prefix = checkoutPaymentMethod;
          const rawNum = (document.getElementById(`pay-${prefix}-num`).value || '').replace(/\D/g, '');
          const holder = (document.getElementById(`pay-${prefix}-name`).value || '').trim();
          if (!/^09\d{9}$/.test(rawNum)) {
            showErr(`Enter a valid 11-digit Philippine mobile number starting with 09 (e.g., 09171234567).`);
            return;
          }
          if (!holder) { showErr('Enter the e-wallet account name.'); return; }
          paymentLabel = prefix === 'gcash' ? 'GCash' : 'Maya';
          accountMasked = `•••• ${rawNum.slice(-4)}`;
        } else if (checkoutPaymentMethod === 'card') {
          const holder = (document.getElementById('pay-card-name').value || '').trim();
          const digits = (document.getElementById('pay-card-num').value || '').replace(/\D/g, '');
          const exp = (document.getElementById('pay-card-exp').value || '').trim();
          const cvv = (document.getElementById('pay-card-cvv').value || '').replace(/\D/g, '');
          if (!holder) { showErr('Enter the cardholder name.'); return; }
          if (digits.length < 13 || digits.length > 19) { showErr('Enter a valid 13–19 digit debit or credit card number.'); return; }
          if (!/^\d{2}\/\d{2}$/.test(exp)) { showErr('Enter expiry date in MM/YY format.'); return; }
          if (cvv.length < 3) { showErr('Enter a valid 3 or 4 digit CVV.'); return; }
          paymentLabel = digits.startsWith('5') ? 'Mastercard' : 'Visa Card';
          accountMasked = `•••• ${digits.slice(-4)}`;
        } else {
          const bank = document.getElementById('pay-bank-name').value;
          const holder = (document.getElementById('pay-bank-holder').value || '').trim();
          const acct = (document.getElementById('pay-bank-acct').value || '').replace(/\D/g, '');
          if (!holder) { showErr('Enter the bank account holder name.'); return; }
          if (acct.length < 4) { showErr('Enter the last 4 digits of your bank account or reference number.'); return; }
          paymentLabel = bank;
          accountMasked = `•••• ${acct.slice(-4)}`;
        }

        isProcessingPayment = true;
        const confirmBtn = document.getElementById('pay-confirm-btn');
        if (confirmBtn) {
          confirmBtn.disabled = true;
          confirmBtn.textContent = `Processing ${paymentLabel} payment…`;
        }

        setTimeout(() => {
          const res = Store.subscribePlan(plan.id, activeBillingCycle, {
            method: checkoutPaymentMethod,
            label: paymentLabel,
            accountMasked
          });
          isProcessingPayment = false;
          if (res.ok) {
            lastReceipt = { ...res, paymentLabel, accountMasked };
            const topMeta = document.getElementById('topbar-user-meta');
            if (topMeta) topMeta.textContent = res.plan.name;
            refreshSidebarAndBadges();
            renderUpgradeModalBody();
            Utils.showToast(`Payment confirmed! ${res.plan.name} unlocked.`);
            window.dispatchEvent(new CustomEvent('acadia:statechange'));
          }
        }, 650);
      });
      return;
    }

    /* VIEW 1: 3-TIER PLAN COMPARISON (FREE / PLUS / PRO) */
    mount.innerHTML = `
      <div class="pricing-modal-head">
        <div>
          <span class="badge badge-brand">Freemium SaaS Model</span>
          <h3 id="upgrade-modal-title" class="modal-title" style="margin-top:6px;">Choose Your Acadia Student Plan</h3>
          <p class="modal-desc" style="margin-bottom:0;">Replace ₱2,450+/mo in stacked app subscriptions with one unified student workspace.</p>
        </div>
        <div class="billing-toggle" role="group" aria-label="Billing cycle">
          <button type="button" class="billing-toggle-btn ${activeBillingCycle === 'monthly' ? 'active' : ''}" data-billing="monthly">Monthly</button>
          <button type="button" class="billing-toggle-btn ${activeBillingCycle === 'annual' ? 'active' : ''}" data-billing="annual">Annual (Save 16%)</button>
        </div>
      </div>

      <div class="pricing-tiers-grid">
        <!-- Tier 1: ACADIA FREE -->
        <div class="pricing-tier-card tier-free ${curTier === 'free' ? 'is-current' : ''}">
          <div class="tier-eyebrow">ACADIA FREE</div>
          <div class="tier-price-row">
            <span class="tier-price">₱0</span>
            <span class="tier-period">/mo</span>
          </div>
          <div class="tier-subprice">Lifetime free access</div>
          <ul class="tier-features">
            <li>&#10003; Planner, calendar &amp; Pomodoro timer</li>
            <li>&#10003; Personal notes &amp; allowance tracker</li>
            <li>&#10003; Starter AI credits (10/mo)</li>
            <li>&#10003; Basic docs &amp; 1 GB cloud storage</li>
          </ul>
          <button type="button" class="btn btn-secondary btn-sm tier-select-btn" data-select-plan="free" ${curTier === 'free' ? 'disabled' : ''}>
            ${curTier === 'free' ? 'Current Plan ✓' : 'Switch to Free'}
          </button>
        </div>

        <!-- Tier 2: ACADIA PLUS -->
        <div class="pricing-tier-card tier-plus ${curTier === 'plus' ? 'is-current' : ''}">
          <div class="tier-eyebrow-row">
            <span class="tier-eyebrow">ACADIA PLUS</span>
            <span class="badge badge-brand">Most Popular</span>
          </div>
          <div class="tier-price-row">
            <span class="tier-price">${activeBillingCycle === 'annual' ? '₱1,499' : '₱149'}</span>
            <span class="tier-period">${activeBillingCycle === 'annual' ? '/year' : '/mo'}</span>
          </div>
          <div class="tier-subprice">${activeBillingCycle === 'annual' ? 'Only ₱125/mo billed annually' : '₱1,499/year billed annually'}</div>
          <ul class="tier-features">
            <li>&#10003; Everything in Free, plus:</li>
            <li>&#10003; Expanded AI summaries, quizzes &amp; flashcards</li>
            <li>&#10003; Full Research &amp; APA/MLA citation manager</li>
            <li>&#10003; Community Library &amp; standard Creative Studio</li>
            <li>&#10003; 15 GB cloud storage</li>
          </ul>
          <button type="button" class="btn btn-primary btn-sm tier-select-btn" data-select-plan="plus" ${curTier === 'plus' ? 'disabled' : ''}>
            ${curTier === 'plus' ? 'Active Plan ✓' : 'Continue to Payment →'}
          </button>
        </div>

        <!-- Tier 3: ACADIA PRO -->
        <div class="pricing-tier-card tier-pro ${curTier === 'pro' ? 'is-current' : ''}">
          <div class="tier-eyebrow-row">
            <span class="tier-eyebrow">ACADIA PRO</span>
            <span class="tier-pro-badge">All-Access</span>
          </div>
          <div class="tier-price-row">
            <span class="tier-price">${activeBillingCycle === 'annual' ? '₱2,999' : '₱299'}</span>
            <span class="tier-period">${activeBillingCycle === 'annual' ? '/year' : '/mo'}</span>
          </div>
          <div class="tier-subprice">${activeBillingCycle === 'annual' ? 'Only ₱250/mo billed annually' : '₱2,999/year billed annually'}</div>
          <ul class="tier-features">
            <li>&#10003; Everything in Plus, plus:</li>
            <li>&#10003; Unlimited AI + Speech &amp; Reading Coach</li>
            <li>&#10003; Live Virtual Study Rooms &amp; note publishing</li>
            <li>&#10003; Digital Art Studio &amp; premium design templates</li>
            <li>&#10003; Detailed financial &amp; productivity analytics</li>
            <li>&#10003; 50 GB+ storage &amp; priority AI speed</li>
          </ul>
          <button type="button" class="btn btn-cta-gradient btn-sm tier-select-btn" data-select-plan="pro" ${curTier === 'pro' ? 'disabled' : ''}>
            ${curTier === 'pro' ? 'Active Plan ✓' : 'Continue to Payment →'}
          </button>
        </div>
      </div>
    `;

    mount.querySelectorAll('[data-billing]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeBillingCycle = btn.getAttribute('data-billing');
        renderUpgradeModalBody();
      });
    });

    mount.querySelectorAll('[data-select-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = btn.getAttribute('data-select-plan');
        if (chosen === 'free') {
          Store.subscribePlan('free', 'monthly', null);
          const topMeta = document.getElementById('topbar-user-meta');
          if (topMeta) topMeta.textContent = 'Acadia Free';
          refreshSidebarAndBadges();
          renderUpgradeModalBody();
          Utils.showToast('Switched to Acadia Free (₱0/mo). Paid tools are now locked.');
          window.dispatchEvent(new CustomEvent('acadia:statechange'));
        } else {
          checkoutTargetPlan = chosen;
          renderUpgradeModalBody();
        }
      });
    });
  }

  function renderSharedModals(mount, basePath) {
    const state = Store.getState();
    const { user, preferences } = state;

    const pomo = state.wsPomodoro || { focusMins: 25, shortMins: 5, longMins: 15 };

    mount.innerHTML = `
      <!-- 1. Dedicated Student Profile & Appearance Modal -->
      <div id="profile-modal" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
        <div class="modal-card">
          <button type="button" class="modal-close-btn" data-close-modal="profile-modal" aria-label="Close">
            ${Utils.getIcon('close')}
          </button>
          <h3 id="profile-modal-title" class="modal-title">Student Profile</h3>
          <p class="modal-desc">Update your personal academic details, avatar badge, and color theme.</p>

          <form id="shell-profile-form" class="modal-form-stack">
            <div class="modal-grid-2">
              <div class="form-group">
                <label class="form-label" for="sp-first">First Name</label>
                <input id="sp-first" type="text" class="form-input" value="${Utils.esc(user.firstName)}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="sp-last">Last Name</label>
                <input id="sp-last" type="text" class="form-input" value="${Utils.esc(user.lastName)}" />
              </div>
            </div>

            <div class="modal-grid-2">
              <div class="form-group">
                <label class="form-label" for="sp-school">University / School</label>
                <input id="sp-school" type="text" class="form-input" value="${Utils.esc(user.school || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sp-student-id">Student ID</label>
                <input id="sp-student-id" type="text" class="form-input" value="${Utils.esc(user.studentId || '')}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="sp-course">Program &amp; Year</label>
              <input id="sp-course" type="text" class="form-input" value="${Utils.esc(user.courseYear)}" required />
            </div>

            <div class="form-group">
              <span class="form-label">Website Color Theme</span>
              <div class="modal-theme-grid">
                ${Store.THEMES.map((t) => `
                  <button type="button" class="modal-theme-card ${(preferences.theme || 'acadia-merged') === t.id ? 'active' : ''}" data-pick-theme="${t.id}">
                    <span class="modal-theme-dot" style="background:${t.swatch};"></span>
                    <span>${Utils.esc(t.name)}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="form-group">
              <span class="form-label">Avatar Badge</span>
              <div class="avatar-picker-row">
                ${Utils.AVATAR_PRESETS.map((p) => `
                  <button type="button" class="avatar-pick-btn ${user.avatarPreset === p.id ? 'selected' : ''}" data-pick-avatar="${p.id}" title="${Utils.esc(p.label)}">
                    ${p.emoji}
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="modal-actions">
              <button type="button" id="shell-clear-data-btn" class="btn btn-ghost btn-sm">Clear Workspace Data</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Profile</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 2. Dedicated Study Goals Modal -->
      <div id="goals-modal" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="goals-modal-title">
        <div class="modal-card">
          <button type="button" class="modal-close-btn" data-close-modal="goals-modal" aria-label="Close">
            ${Utils.getIcon('close')}
          </button>
          <h3 id="goals-modal-title" class="modal-title">Study Goals &amp; Focus Targets</h3>
          <p class="modal-desc">Customize your daily study target and Pomodoro interval lengths.</p>

          <form id="shell-goals-form" class="modal-form-stack">
            <div class="form-group">
              <label class="form-label" for="sp-goal">Daily Study Target (<span id="sp-goal-lbl">${preferences.dailyGoalMinutes}</span> mins / day)</label>
              <input id="sp-goal" type="range" min="30" max="300" step="15" value="${preferences.dailyGoalMinutes}" />
            </div>

            <div class="modal-grid-2">
              <div class="form-group">
                <label class="form-label" for="sg-focus-mins">Pomodoro Focus (mins)</label>
                <input id="sg-focus-mins" type="number" min="10" max="90" class="form-input" value="${pomo.focusMins || 25}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sg-break-mins">Short Break (mins)</label>
                <input id="sg-break-mins" type="number" min="3" max="30" class="form-input" value="${pomo.shortMins || 5}" />
              </div>
            </div>

            <div class="modal-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-close-modal="goals-modal">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Goals</button>
            </div>
          </form>
        </div>
      </div>

      <!-- 3. Dedicated Billing & Subscription History Modal -->
      <div id="billing-modal" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="billing-modal-title">
        <div class="modal-card">
          <button type="button" class="modal-close-btn" data-close-modal="billing-modal" aria-label="Close">
            ${Utils.getIcon('close')}
          </button>
          <h3 id="billing-modal-title" class="modal-title">Billing &amp; Subscription</h3>
          <p class="modal-desc">Review your active student plan, AI quota, cloud storage, payment method, and invoices.</p>
          <div id="billing-modal-slot"></div>
        </div>
      </div>

      <!-- Acadia Freemium SaaS Plans + Payment Checkout Modal -->
      <div id="upgrade-modal" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="upgrade-modal-title">
        <div class="modal-card pricing-modal-card">
          <button type="button" class="modal-close-btn" data-close-modal="upgrade-modal" aria-label="Close">
            ${Utils.getIcon('close')}
          </button>
          <div id="upgrade-modal-dynamic"></div>
        </div>
      </div>

      <!-- Logout Confirmation Modal -->
      <div id="logout-modal" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="logout-modal-title">
        <div class="modal-card">
          <button type="button" class="modal-close-btn" data-close-modal="logout-modal" aria-label="Close">
            ${Utils.getIcon('close')}
          </button>
          <div class="modal-icon-badge danger">${Utils.getIcon('logout')}</div>
          <h3 id="logout-modal-title" class="modal-title">Log out of Acadia?</h3>
          <p class="modal-desc">Your personal account data, subscription plan, and records remain safely saved for when you sign back in.</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-close-modal="logout-modal">Cancel</button>
            <button type="button" id="confirm-logout-btn" class="btn btn-danger btn-sm" data-auth-href="${resolveHref(basePath, 'index.html')}">Log Out</button>
          </div>
        </div>
      </div>

      <!-- Mobile Quick-Search Bottom Sheet -->
      <div id="mobile-search-modal" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="mobile-search-title">
        <div class="modal-card mobile-sheet-card">
          <button type="button" class="modal-close-btn" data-close-modal="mobile-search-modal" aria-label="Close search">
            ${Utils.getIcon('close')}
          </button>
          <h3 id="mobile-search-title" class="modal-title">Quick Search</h3>
          <p class="modal-desc">Jump straight to any note, task, budget entry, or workspace tool.</p>
          <div class="mobile-search-input-wrap">
            ${Utils.getIcon('search')}
            <input id="mobile-search-input" type="search" class="form-input" placeholder="Search notes, tasks, budget, AI..." autocomplete="off" />
          </div>
          <div id="mobile-search-results" class="mobile-search-results"></div>
        </div>
      </div>

      <!-- Mobile Full Navigation Bottom Sheet (Replaces Phone Burger Menu) -->
      <div id="mobile-apps-modal" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="mobile-apps-title">
        <div class="modal-card mobile-sheet-card mobile-nav-sheet">
          <button type="button" class="modal-close-btn" data-close-modal="mobile-apps-modal" aria-label="Close navigation">
            ${Utils.getIcon('close')}
          </button>
          <div class="mobile-nav-sheet-brand">
            <span class="mobile-nav-sheet-logo">${Utils.getIcon('sparkLogo')}</span>
            <div>
              <h3 id="mobile-apps-title" class="modal-title" style="margin-bottom:0;">Acadia Menu</h3>
              <p class="modal-desc" style="margin-bottom:0;">All workspaces, tools, and your active student plan.</p>
            </div>
          </div>
          <div id="mobile-apps-grid" class="mobile-nav-tree"></div>
          <div class="mobile-apps-footer">
            <button type="button" id="mobile-apps-plan-btn" class="sidebar-premium-pill">
              <span class="spark-badge">${Utils.getIcon('crown')}</span>
              <span class="premium-pill-copy">
                <span id="mobile-plan-title" style="display:block;line-height:1.2;">${getPlanMeta(state.user).title}</span>
                <span id="mobile-plan-sub" class="premium-pill-sub">${getPlanMeta(state.user).sub}</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    `;

    renderProfilePlanSummary();
    renderUpgradeModalBody();
    renderMobileAppsGrid(basePath);
  }

  function renderMobileAppsGrid(basePath) {
    const grid = document.getElementById('mobile-apps-grid');
    if (!grid) return;
    const state = Store.getState();
    const currentHash = window.location.hash || '';
    const planMeta = getPlanMeta(state.user);

    const planTitleEl = document.getElementById('mobile-plan-title');
    const planSubEl = document.getElementById('mobile-plan-sub');
    if (planTitleEl) planTitleEl.textContent = planMeta.title;
    if (planSubEl) planSubEl.textContent = planMeta.sub;

    grid.innerHTML = `
      <a href="${resolveHref(basePath, 'dashboard.html')}" class="mobile-nav-overview-link ${shellConfig.activePage === 'dashboard' ? 'active' : ''}">
        <span class="mobile-nav-group-icon">${Utils.getIcon('home')}</span>
        <span>Home Dashboard</span>
      </a>

      ${SIDEBAR_GROUPS.map((group) => {
        const isActiveGroup = shellConfig.activePage === group.id;
        return `
          <div class="mobile-nav-group ${isActiveGroup ? 'is-active' : ''}">
            <div class="mobile-nav-group-head">
              <span class="mobile-nav-group-icon">${Utils.getIcon(group.icon)}</span>
              <span class="mobile-nav-group-title">${Utils.esc(group.title)}</span>
            </div>
            <div class="mobile-nav-subgrid">
              ${group.items.map((sub, idx) => {
                const isSubActive = isActiveGroup && (sub.hash === currentHash || (idx === 0 && !group.items.some((i) => i.hash && i.hash === currentHash)));
                const unlocked = Store.hasAccess(sub.feature);
                const reqPlan = Store.getRequiredPlan(sub.feature);
                return `
                  <a href="${resolveHref(basePath, sub.href)}" class="mobile-nav-sublink ${isSubActive ? 'active' : ''}" data-mobile-nav-link>
                    <span>${Utils.esc(sub.label)}</span>
                    ${!unlocked ? `<span class="mobile-nav-lock">🔒 ${reqPlan.id === 'pro' ? 'Pro' : 'Plus'}</span>` : ''}
                  </a>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }).join('')}
    `;

    grid.querySelectorAll('[data-mobile-nav-link]').forEach((a) => {
      a.addEventListener('click', () => {
        const modal = document.getElementById('mobile-apps-modal');
        if (modal) modal.classList.add('hidden');
      });
    });
  }

  function renderMobileBottomNav(basePath, activePage) {
    let nav = document.getElementById('mobile-bottom-nav');
    if (!nav) {
      nav = document.createElement('nav');
      nav.id = 'mobile-bottom-nav';
      nav.className = 'mobile-bottom-nav';
      nav.setAttribute('aria-label', 'Mobile navigation');
      document.body.appendChild(nav);
    }

    const isAppsActive = ['notes', 'research', 'creative'].includes(activePage);

    nav.innerHTML = `
      <a href="${resolveHref(basePath, 'dashboard.html')}" class="mobile-dock-item ${activePage === 'dashboard' ? 'active' : ''}">
        <span class="mobile-dock-icon">${Utils.getIcon('home')}</span>
        <span class="mobile-dock-label">Home</span>
      </a>
      <a href="${resolveHref(basePath, 'pages/planner.html')}" class="mobile-dock-item ${activePage === 'planner' ? 'active' : ''}">
        <span class="mobile-dock-icon">${Utils.getIcon('productivity')}</span>
        <span class="mobile-dock-label">Plan</span>
      </a>
      <a href="${resolveHref(basePath, 'pages/ai-coach.html')}" class="mobile-dock-item ${activePage === 'ai-coach' ? 'active' : ''}">
        <span class="mobile-dock-icon">${Utils.getIcon('aiWorkspace')}</span>
        <span class="mobile-dock-label">AI Hub</span>
      </a>
      <a href="${resolveHref(basePath, 'pages/finance.html')}" class="mobile-dock-item ${activePage === 'finance' ? 'active' : ''}">
        <span class="mobile-dock-icon">${Utils.getIcon('finance')}</span>
        <span class="mobile-dock-label">Finance</span>
      </a>
      <button type="button" id="mobile-dock-apps-btn" class="mobile-dock-item ${isAppsActive ? 'active' : ''}" aria-label="All Workspaces and Menu">
        <span class="mobile-dock-icon">${Utils.getIcon('creativeStudio')}</span>
        <span class="mobile-dock-label">Menu</span>
      </button>
    `;
  }

  function bindSidebarDynamicHandlers() {
    const shell = document.getElementById('app-shell');
    const collapseBtn = document.getElementById('sidebar-collapse-btn');
    if (collapseBtn && shell) {
      if (localStorage.getItem('acadia_sidebar_collapsed') === '1') {
        shell.classList.add('sidebar-collapsed');
      }
      collapseBtn.addEventListener('click', () => {
        const next = shell.classList.toggle('sidebar-collapsed');
        localStorage.setItem('acadia_sidebar_collapsed', next ? '1' : '0');
      });
    }

    document.querySelectorAll('[data-toggle-group]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const groupId = btn.getAttribute('data-toggle-group');
        const groupEl = document.querySelector(`[data-nav-group="${groupId}"]`);
        if (!groupEl) return;
        if (shell && shell.classList.contains('sidebar-collapsed')) {
          shell.classList.remove('sidebar-collapsed');
          localStorage.setItem('acadia_sidebar_collapsed', '0');
          groupEl.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
          return;
        }
        const isOpen = groupEl.classList.toggle('open');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    });

    const sideUpgrade = document.getElementById('sidebar-upgrade-btn');
    if (sideUpgrade) sideUpgrade.addEventListener('click', () => openUpgradeModal(null));
  }

  function bindShellInteractions(basePath, activePage) {
    const shell = document.getElementById('app-shell');
    const backdrop = document.getElementById('sidebar-backdrop');

    bindSidebarDynamicHandlers();

    const mobileBtn = document.getElementById('mobile-menu-btn');
    const closeDrawer = () => {
      if (shell) shell.classList.remove('mobile-nav-open');
      if (backdrop) backdrop.classList.remove('visible');
    };
    if (mobileBtn && shell && backdrop) {
      mobileBtn.addEventListener('click', () => {
        shell.classList.add('mobile-nav-open');
        backdrop.classList.add('visible');
      });
      backdrop.addEventListener('click', closeDrawer);

      /* Swipe-left to close open mobile sidebar drawer */
      const sidebarEl = document.getElementById('sidebar-mount');
      if (sidebarEl) {
        let drawerTouchX = 0;
        sidebarEl.addEventListener('touchstart', (e) => {
          if (e.touches && e.touches.length === 1) drawerTouchX = e.touches[0].clientX;
        }, { passive: true });
        sidebarEl.addEventListener('touchend', (e) => {
          if (!drawerTouchX || !e.changedTouches || !e.changedTouches.length) return;
          if (e.changedTouches[0].clientX - drawerTouchX < -58) closeDrawer();
          drawerTouchX = 0;
        }, { passive: true });
      }
    }

    /* Mobile Quick-Search Sheet & All-Workspaces Bottom Sheet */
    const mobileSearchBtn = document.getElementById('mobile-search-btn');
    const mobileSearchModal = document.getElementById('mobile-search-modal');
    const mobileSearchInput = document.getElementById('mobile-search-input');
    const mobileSearchResults = document.getElementById('mobile-search-results');

    const renderMobileSearchResults = () => {
      if (!mobileSearchResults) return;
      const q = ((mobileSearchInput && mobileSearchInput.value) || '').trim().toLowerCase();
      const index = Store.getSearchIndex(basePath);
      const matches = q
        ? index.filter((item) =>
            item.title.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q) ||
            item.keywords.toLowerCase().includes(q)
          )
        : index.slice(0, 6);

      if (matches.length === 0) {
        mobileSearchResults.innerHTML = `<div class="empty-state-box" style="min-height:80px;">No results for "${Utils.esc(q)}"</div>`;
        return;
      }
      mobileSearchResults.innerHTML = matches.slice(0, 8).map((m) => `
        <a href="${m.href}" class="search-result-item">
          <div>
            <div class="search-result-title">${Utils.esc(m.title)}</div>
            <div class="search-result-cat">${Utils.esc(m.category)}</div>
          </div>
          <span class="badge badge-brand">Open</span>
        </a>
      `).join('');
    };

    if (mobileSearchBtn && mobileSearchModal) {
      mobileSearchBtn.addEventListener('click', () => {
        mobileSearchModal.classList.remove('hidden');
        renderMobileSearchResults();
        if (mobileSearchInput) setTimeout(() => mobileSearchInput.focus(), 80);
      });
    }
    if (mobileSearchInput) {
      mobileSearchInput.addEventListener('input', renderMobileSearchResults);
    }

    const mobileAppsBtn = document.getElementById('mobile-dock-apps-btn');
    const mobileAppsModal = document.getElementById('mobile-apps-modal');
    if (mobileAppsBtn && mobileAppsModal) {
      mobileAppsBtn.addEventListener('click', () => {
        renderMobileAppsGrid(basePath);
        mobileAppsModal.classList.remove('hidden');
      });
    }

    const mobileAppsPlanBtn = document.getElementById('mobile-apps-plan-btn');
    if (mobileAppsPlanBtn) {
      mobileAppsPlanBtn.addEventListener('click', () => {
        if (mobileAppsModal) mobileAppsModal.classList.add('hidden');
        openUpgradeModal(null);
      });
    }

    /* Swipe-down from top of mobile bottom-sheet modal to dismiss */
    document.querySelectorAll('.modal-overlay').forEach((ov) => {
      const card = ov.querySelector('.modal-card');
      if (!card) return;
      let sheetStartY = 0;
      card.addEventListener('touchstart', (e) => {
        if (window.innerWidth > 640 || !e.touches || e.touches.length !== 1) return;
        if (card.scrollTop <= 2) sheetStartY = e.touches[0].clientY;
      }, { passive: true });
      card.addEventListener('touchend', (e) => {
        if (!sheetStartY || window.innerWidth > 640 || !e.changedTouches || !e.changedTouches.length) return;
        if (e.changedTouches[0].clientY - sheetStartY > 92 && card.scrollTop <= 2) {
          ov.classList.add('hidden');
        }
        sheetStartY = 0;
      }, { passive: true });
    });

    const syncSubActive = () => {
      const h = window.location.hash || '';
      const activeGroup = document.querySelector(`[data-nav-group="${activePage}"]`);
      if (!activeGroup) return;
      const links = Array.from(activeGroup.querySelectorAll('.nav-subitem-link'));
      const matched = links.some((a) => a.getAttribute('data-sub-hash') === h && h !== '');
      links.forEach((a, idx) => {
        const targetH = a.getAttribute('data-sub-hash');
        a.classList.toggle('active', matched ? targetH === h : idx === 0);
      });
    };
    window.addEventListener('hashchange', syncSubActive);

    /* Global Search */
    const searchInput = document.getElementById('global-search-input');
    const searchDropdown = document.getElementById('search-results-dropdown');
    if (searchInput && searchDropdown) {
      const runSearch = () => {
        const q = searchInput.value.trim().toLowerCase();
        if (!q) { searchDropdown.classList.add('hidden'); return; }
        const matches = Store.getSearchIndex(basePath).filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q) ||
            item.keywords.toLowerCase().includes(q)
        );
        if (matches.length === 0) {
          searchDropdown.innerHTML = `<div style="padding:10px;font-size:0.8rem;color:var(--text-muted);">No matches for "${Utils.esc(q)}"</div>`;
        } else {
          searchDropdown.innerHTML = matches.slice(0, 7).map((m) => `
            <a href="${m.href}" class="search-result-item">
              <div>
                <div class="search-result-title">${Utils.esc(m.title)}</div>
                <div class="search-result-cat">${Utils.esc(m.category)}</div>
              </div>
              <span class="badge badge-brand">Open</span>
            </a>
          `).join('');
        }
        searchDropdown.classList.remove('hidden');
      };
      searchInput.addEventListener('input', runSearch);
      searchInput.addEventListener('focus', runSearch);
    }

    /* Popovers */
    const notifBtn = document.getElementById('notif-bell-btn');
    const notifPop = document.getElementById('notif-popover');
    const userBtn = document.getElementById('user-pill-btn');
    const userPop = document.getElementById('user-popover');

    if (notifBtn && notifPop) {
      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (userPop) userPop.classList.add('hidden');
        notifPop.classList.toggle('hidden');
      });
    }
    if (userBtn && userPop) {
      userBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (notifPop) notifPop.classList.add('hidden');
        userPop.classList.toggle('hidden');
      });
    }

    const markReadBtn = document.getElementById('mark-all-read-btn');
    if (markReadBtn) {
      markReadBtn.addEventListener('click', () => {
        Store.update((s) => { s.notifications.forEach((n) => { n.unread = false; }); });
        const badge = document.getElementById('notif-unread-badge');
        if (badge) badge.classList.add('hidden');
        document.querySelectorAll('.notif-item.unread').forEach((el) => el.classList.remove('unread'));
        Utils.showToast('All notifications marked as read');
      });
    }

    document.querySelectorAll('[data-notif-id]').forEach((item) => {
      item.addEventListener('click', () => {
        const id = item.getAttribute('data-notif-id');
        const href = item.getAttribute('data-notif-href');
        Store.update((s) => {
          const target = s.notifications.find((n) => n.id === id);
          if (target) target.unread = false;
        });
        window.location.href = href;
      });
    });

    const closeModal = (id) => {
      const m = document.getElementById(id);
      if (m) m.classList.add('hidden');
    };

    const popProf = document.getElementById('popover-profile-btn');
    if (popProf) popProf.addEventListener('click', () => {
      if (userPop) userPop.classList.add('hidden');
      document.getElementById('profile-modal').classList.remove('hidden');
    });
    const popGoals = document.getElementById('popover-goals-btn');
    if (popGoals) popGoals.addEventListener('click', () => {
      if (userPop) userPop.classList.add('hidden');
      document.getElementById('goals-modal').classList.remove('hidden');
    });
    const popBilling = document.getElementById('popover-billing-btn');
    if (popBilling) popBilling.addEventListener('click', () => {
      if (userPop) userPop.classList.add('hidden');
      renderProfilePlanSummary();
      document.getElementById('billing-modal').classList.remove('hidden');
    });
    const popOut = document.getElementById('popover-logout-btn');
    if (popOut) popOut.addEventListener('click', () => {
      if (userPop) userPop.classList.add('hidden');
      document.getElementById('logout-modal').classList.remove('hidden');
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });

    document.querySelectorAll('.modal-overlay').forEach((ov) => {
      ov.addEventListener('click', (e) => {
        if (e.target === ov) ov.classList.add('hidden');
      });
    });

    /* Color Theme Switchers */
    document.querySelectorAll('[data-pick-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const activeId = Store.setTheme(btn.getAttribute('data-pick-theme'));
        document.querySelectorAll('[data-pick-theme]').forEach((el) => {
          el.classList.toggle('active', el.getAttribute('data-pick-theme') === activeId);
        });
        const found = Store.THEMES.find((t) => t.id === activeId);
        if (found) Utils.showToast(`Theme switched to ${found.name}`);
      });
    });

    /* Profile Form */
    let pickedAvatar = Store.getState().user.avatarPreset;
    const goalSlider = document.getElementById('sp-goal');
    const goalLbl = document.getElementById('sp-goal-lbl');
    if (goalSlider && goalLbl) {
      goalSlider.addEventListener('input', () => { goalLbl.textContent = goalSlider.value; });
    }
    document.querySelectorAll('[data-pick-avatar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        pickedAvatar = btn.getAttribute('data-pick-avatar');
        document.querySelectorAll('[data-pick-avatar]').forEach((b) => b.classList.toggle('selected', b === btn));
      });
    });

    const profileForm = document.getElementById('shell-profile-form');
    if (profileForm) {
      profileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        Store.update((s) => {
          s.user.firstName = document.getElementById('sp-first').value.trim() || 'Student';
          s.user.lastName = document.getElementById('sp-last').value.trim();
          const schoolEl = document.getElementById('sp-school');
          const idEl = document.getElementById('sp-student-id');
          if (schoolEl) s.user.school = schoolEl.value.trim();
          if (idEl) s.user.studentId = idEl.value.trim();
          s.user.courseYear = document.getElementById('sp-course').value.trim() || 'Acadia Student';
          s.user.avatarPreset = pickedAvatar;
        });
        const u = Store.getState().user;
        const preset = Utils.getAvatarPreset(u.avatarPreset);
        document.getElementById('topbar-user-name').textContent = u.firstName;
        document.getElementById('popover-full-name').textContent = `${u.firstName} ${u.lastName}`.trim();
        const av = document.getElementById('topbar-avatar');
        av.textContent = preset.emoji;
        av.style.background = preset.bg;
        closeModal('profile-modal');
        Utils.showToast('Profile updated!');
        window.dispatchEvent(new CustomEvent('acadia:statechange'));
      });
    }

    const goalsForm = document.getElementById('shell-goals-form');
    if (goalsForm) {
      goalsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const focusM = Math.max(10, Math.min(90, Number(document.getElementById('sg-focus-mins').value) || 25));
        const breakM = Math.max(3, Math.min(30, Number(document.getElementById('sg-break-mins').value) || 5));
        Store.update((s) => {
          s.preferences.dailyGoalMinutes = Number(goalSlider.value) || 120;
          s.wsPomodoro.focusMins = focusM;
          s.wsPomodoro.shortMins = breakM;
        });
        closeModal('goals-modal');
        Utils.showToast('Study goals updated!');
        window.dispatchEvent(new CustomEvent('acadia:statechange'));
      });
    }

    const clearDataBtn = document.getElementById('shell-clear-data-btn');
    if (clearDataBtn) {
      clearDataBtn.addEventListener('click', () => {
        Store.clearAccountData();
        Utils.showToast('Workspace data cleared to 0.');
        window.location.reload();
      });
    }

    const logoutConfirm = document.getElementById('confirm-logout-btn');
    if (logoutConfirm) {
      logoutConfirm.addEventListener('click', () => {
        Store.update((s) => { s.auth.isAuthenticated = false; });
        window.location.href = logoutConfirm.getAttribute('data-auth-href');
      });
    }

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && searchInput) {
        e.preventDefault();
        searchInput.focus();
      }
      if (e.key === 'Escape') {
        if (searchDropdown) searchDropdown.classList.add('hidden');
        if (notifPop) notifPop.classList.add('hidden');
        if (userPop) userPop.classList.add('hidden');
        document.querySelectorAll('.modal-overlay:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      }
    });

    document.addEventListener('click', (e) => {
      if (notifPop && notifBtn && !notifPop.contains(e.target) && !notifBtn.contains(e.target)) notifPop.classList.add('hidden');
      if (userPop && userBtn && !userPop.contains(e.target) && !userBtn.contains(e.target)) userPop.classList.add('hidden');
      if (searchDropdown && searchInput && !searchDropdown.contains(e.target) && !searchInput.contains(e.target)) searchDropdown.classList.add('hidden');
    });
  }

  return {
    init,
    openUpgradeModal,
    renderLockGate,
    bindLockGateActions
  };
})();
