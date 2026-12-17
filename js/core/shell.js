/* ==========================================================================
   ACADIA APP SHELL — Decluttered Sidebar, Minimal Top Bar & Shared Modals
   ========================================================================== */

window.AcadiaShell = (function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;

  const SIDEBAR_GROUPS = [
    {
      id: 'planner',
      title: 'Academic Productivity',
      icon: 'productivity',
      items: [
        { label: 'Calendar & Agenda', href: 'pages/planner.html', hash: '' },
        { label: 'Task Kanban Board', href: 'pages/planner.html#kanban', hash: '#kanban' },
        { label: 'Focus Timer', href: 'pages/planner.html#focus', hash: '#focus' }
      ]
    },
    {
      id: 'notes',
      title: 'Study Hub & Notes',
      icon: 'bookOpen',
      items: [
        { label: 'Subjects & Notes', href: 'pages/notes.html', hash: '' },
        { label: '3D Flashcards', href: 'pages/notes.html#flashcards', hash: '#flashcards' },
        { label: 'Study Hub & Peers', href: 'pages/notes.html#study-hub', hash: '#study-hub' }
      ]
    },
    {
      id: 'ai-coach',
      title: 'AI Academic Workspace',
      icon: 'aiWorkspace',
      items: [
        { label: 'AI Assistant & Q&A', href: 'pages/ai-coach.html', hash: '' },
        { label: 'Study Kits & Quiz', href: 'pages/ai-coach.html#study-kit', hash: '#study-kit' },
        { label: 'Speaking Coach', href: 'pages/ai-coach.html#speaking', hash: '#speaking' }
      ]
    },
    {
      id: 'finance',
      title: 'Student Life & Finance',
      icon: 'finance',
      items: [
        { label: 'Budget & Expenses', href: 'pages/finance.html', hash: '' },
        { label: 'Tuition & Class Funds', href: 'pages/finance.html#tuition', hash: '#tuition' },
        { label: 'Student Calculator', href: 'pages/finance.html#calculator', hash: '#calculator' }
      ]
    }
  ];

  function resolveHref(basePath, relPath) {
    return basePath === '..' ? `../${relPath}` : relPath;
  }

  function init(config) {
    const basePath = config.basePath || '.';
    const activePage = config.activePage || 'dashboard';
    const breadcrumb = config.breadcrumb || 'Overview';
    const pageTitle = config.pageTitle || 'Home Dashboard';

    const state = Store.getState();
    Store.applyTheme(state.preferences.theme);
    document.body.classList.toggle('ui-compact', Boolean(state.preferences.compactMode));

    /* Staggered GPU Container Build-Up Cascade (zero flash veil) */
    try {
      if (sessionStorage.getItem('acadia_warp_arrive') === '1') {
        sessionStorage.removeItem('acadia_warp_arrive');
        const shellEl = document.getElementById('app-shell');
        if (shellEl) {
          shellEl.classList.add('is-building-up');
          setTimeout(() => {
            shellEl.classList.remove('is-building-up');
          }, 900);
        }
      }
    } catch (err) { /* ignore storage restrictions */ }

    const sidebarMount = document.getElementById('sidebar-mount');
    const topbarMount = document.getElementById('topbar-mount');
    const modalsMount = document.getElementById('modals-mount');

    if (sidebarMount) {
      renderSidebar(sidebarMount, basePath, activePage);
    }
    if (topbarMount) {
      renderTopbar(topbarMount, basePath, breadcrumb, pageTitle);
    }
    if (modalsMount) {
      renderSharedModals(modalsMount, basePath);
    }

    bindShellInteractions(basePath, activePage);
  }

  function renderSidebar(mount, basePath, activePage) {
    const state = Store.getState();
    const currentHash = window.location.hash || '';

    /* Collapse ALL workspace submenus by default; only expand the active workspace */
    mount.innerHTML = `
      <div class="sidebar-header">
        <a href="${resolveHref(basePath, 'dashboard.html')}" class="sidebar-brand" title="Home Dashboard">
          <span class="sidebar-logo-box">${Utils.getIcon('sparkLogo')}</span>
          <span class="sidebar-brand-text">
            <span class="sidebar-brand-name">Acadia</span>
            <span class="sidebar-brand-sub">Academic &amp; AI Hub</span>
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
                  return `
                    <a href="${resolveHref(basePath, sub.href)}" class="nav-subitem-link ${isSubActive ? 'active' : ''}" data-sub-hash="${sub.hash}">
                      ${Utils.esc(sub.label)}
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
            <span id="sidebar-premium-title" style="display:block;line-height:1.2;">${state.user.isPremium ? 'Acadia+ Pro Active' : 'Acadia+ Premium'}</span>
            <span class="premium-pill-sub">${state.user.isPremium ? 'All AI tools unlocked' : 'Unlimited AI & export'}</span>
          </span>
        </button>

        <div class="sidebar-util-stack">
          <button type="button" id="sidebar-profile-btn" class="nav-item-link">
            <span class="nav-icon">${Utils.getIcon('user')}</span>
            <span class="nav-label">Profile &amp; Settings</span>
          </button>
          <button type="button" id="sidebar-logout-btn" class="nav-item-link logout-btn">
            <span class="nav-icon">${Utils.getIcon('logout')}</span>
            <span class="nav-label">Log Out</span>
          </button>
        </div>
      </div>
    `;
  }

  /* Clean Top Bar: Page Title, Search Bar, Notifications Icon, User Profile Menu ONLY */
  function renderTopbar(mount, basePath, breadcrumb, pageTitle) {
    const state = Store.getState();
    const { user, notifications } = state;
    const preset = Utils.getAvatarPreset(user.avatarPreset);
    const fullName = `${user.firstName} ${user.lastName}`.trim();
    const unreadCount = (notifications || []).filter((n) => n.unread).length;

    mount.innerHTML = `
      <div class="topbar-left">
        <button type="button" id="mobile-menu-btn" class="mobile-menu-btn" aria-label="Open menu">
          ${Utils.getIcon('menu')}
        </button>
        <div class="topbar-title-group">
          <span class="topbar-breadcrumb">${Utils.esc(breadcrumb)}</span>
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
              ${(notifications || []).map((n) => `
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
              <span id="topbar-user-name" class="user-pill-name">${Utils.esc(user.firstName)}</span>
              <span id="topbar-user-meta" class="user-pill-meta">${Utils.esc(user.courseYear)}</span>
            </span>
            <span class="user-pill-chevron">${Utils.getIcon('chevronDown')}</span>
          </button>

          <div id="user-popover" class="popover-menu hidden">
            <div class="popover-header">
              <div>
                <h4 id="popover-full-name">${Utils.esc(fullName)}</h4>
                <div id="popover-email" class="popover-email">${Utils.esc(user.email)}</div>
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
              <span>Profile &amp; Goals</span>
            </button>
            <button type="button" id="popover-upgrade-btn" class="menu-action-item">
              ${Utils.getIcon('crown')}
              <span>Acadia+ Membership</span>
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

  function renderSharedModals(mount, basePath) {
    const state = Store.getState();
    const { user, preferences } = state;

    mount.innerHTML = `
      <!-- Profile & Preferences Modal -->
      <div id="profile-modal" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
        <div class="modal-card">
          <button type="button" class="modal-close-btn" data-close-modal="profile-modal" aria-label="Close">
            ${Utils.getIcon('close')}
          </button>
          <h3 id="profile-modal-title" class="modal-title">Profile &amp; Study Goals</h3>
          <p class="modal-desc">Updates sync live across your topbar header and Dashboard metrics.</p>

          <form id="shell-profile-form" class="modal-form-stack">
            <div class="modal-grid-2">
              <div class="form-group">
                <label class="form-label" for="sp-first">First Name</label>
                <input id="sp-first" type="text" class="form-input" value="${Utils.esc(user.firstName)}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="sp-last">Last Name</label>
                <input id="sp-last" type="text" class="form-input" value="${Utils.esc(user.lastName)}" required />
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
              <label class="form-label" for="sp-goal">Daily Study Goal (<span id="sp-goal-lbl">${preferences.dailyGoalMinutes}</span> mins)</label>
              <input id="sp-goal" type="range" min="60" max="300" step="15" value="${preferences.dailyGoalMinutes}" />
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
              <button type="button" id="shell-reset-demo-btn" class="btn btn-ghost btn-sm">Reset Sample Data</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Acadia+ Upgrade Modal -->
      <div id="upgrade-modal" class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="upgrade-modal-title">
        <div class="modal-card dark-plum">
          <button type="button" class="modal-close-btn" data-close-modal="upgrade-modal" aria-label="Close">
            ${Utils.getIcon('close')}
          </button>
          <div class="modal-icon-badge" style="background:rgba(255,255,255,0.14);color:#FFFFFF;">
            ${Utils.getIcon('crown')}
          </div>
          <h3 id="upgrade-modal-title" class="modal-title">Acadia+ Scholar Pro</h3>
          <p class="modal-desc">Unlimited AI Study Kits, verified peer publishing, and multi-format academic exports — ₱199/mo student annual pass.</p>
          <form id="shell-upgrade-form" class="modal-form-stack">
            <div class="form-group">
              <label class="form-label" for="upg-method">Payment Method</label>
              <select id="upg-method" class="form-select">
                <option value="Student GCash / E-Wallet">Student GCash / E-Wallet</option>
                <option value="Visa / Mastercard Debit">Visa / Mastercard Debit</option>
                <option value="Apple Pay / Google Pay">Apple Pay / Google Pay</option>
              </select>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-close-modal="upgrade-modal">Not Now</button>
              <button type="submit" class="btn btn-cta-gradient btn-sm">${user.isPremium ? 'Active Plan ✓' : 'Unlock Acadia+ Pro'}</button>
            </div>
          </form>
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
          <p class="modal-desc">Your notes, flashcards, tasks, and financial ledger remain safely stored on this device.</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-close-modal="logout-modal">Cancel</button>
            <button type="button" id="confirm-logout-btn" class="btn btn-danger btn-sm" data-auth-href="${resolveHref(basePath, 'auth.html')}">Log Out</button>
          </div>
        </div>
      </div>
    `;
  }

  function bindShellInteractions(basePath, activePage) {
    const shell = document.getElementById('app-shell');
    const backdrop = document.getElementById('sidebar-backdrop');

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
    }

    /* Accordion Submenu Toggles */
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

    /* Sync sub-link active highlight when hash changes on workspace pages */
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

    /* Global Search (Ctrl+K) */
    const searchInput = document.getElementById('global-search-input');
    const searchDropdown = document.getElementById('search-results-dropdown');
    if (searchInput && searchDropdown) {
      const runSearch = () => {
        const q = searchInput.value.trim().toLowerCase();
        if (!q) {
          searchDropdown.classList.add('hidden');
          return;
        }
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
        Store.update((s) => {
          s.notifications.forEach((n) => { n.unread = false; });
        });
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

    /* Modal Open / Close Helpers */
    const openModal = (id) => {
      if (userPop) userPop.classList.add('hidden');
      if (notifPop) notifPop.classList.add('hidden');
      const m = document.getElementById(id);
      if (m) m.classList.remove('hidden');
    };
    const closeModal = (id) => {
      const m = document.getElementById(id);
      if (m) m.classList.add('hidden');
    };

    const bindModalTrigger = (btnId, modalId) => {
      const el = document.getElementById(btnId);
      if (el) el.addEventListener('click', () => openModal(modalId));
    };

    bindModalTrigger('sidebar-profile-btn', 'profile-modal');
    bindModalTrigger('popover-profile-btn', 'profile-modal');
    bindModalTrigger('sidebar-upgrade-btn', 'upgrade-modal');
    bindModalTrigger('popover-upgrade-btn', 'upgrade-modal');
    bindModalTrigger('sidebar-logout-btn', 'logout-modal');
    bindModalTrigger('popover-logout-btn', 'logout-modal');

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });

    document.querySelectorAll('.modal-overlay').forEach((ov) => {
      ov.addEventListener('click', (e) => {
        if (e.target === ov) ov.classList.add('hidden');
      });
    });

    /* Live Color Theme Switchers (Popover & Profile Modal) */
    document.querySelectorAll('[data-pick-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextId = btn.getAttribute('data-pick-theme');
        const activeId = Store.setTheme(nextId);
        document.querySelectorAll('[data-pick-theme]').forEach((el) => {
          el.classList.toggle('active', el.getAttribute('data-pick-theme') === activeId);
        });
        const found = Store.THEMES.find((t) => t.id === activeId);
        if (found) Utils.showToast(`Theme switched to ${found.name}`);
      });
    });

    /* Profile Modal Form */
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
          s.user.firstName = document.getElementById('sp-first').value.trim() || 'Scholar';
          s.user.lastName = document.getElementById('sp-last').value.trim();
          const schoolEl = document.getElementById('sp-school');
          const idEl = document.getElementById('sp-student-id');
          if (schoolEl) s.user.school = schoolEl.value.trim() || s.user.school;
          if (idEl) s.user.studentId = idEl.value.trim();
          s.user.courseYear = document.getElementById('sp-course').value.trim() || 'Acadia Scholar';
          s.user.avatarPreset = pickedAvatar;
          s.preferences.dailyGoalMinutes = Number(goalSlider.value) || 150;
        });
        const u = Store.getState().user;
        const preset = Utils.getAvatarPreset(u.avatarPreset);
        document.getElementById('topbar-user-name').textContent = u.firstName;
        document.getElementById('topbar-user-meta').textContent = u.courseYear;
        document.getElementById('popover-full-name').textContent = `${u.firstName} ${u.lastName}`.trim();
        const av = document.getElementById('topbar-avatar');
        av.textContent = preset.emoji;
        av.style.background = preset.bg;
        closeModal('profile-modal');
        Utils.showToast('Profile and study target updated!');
        window.dispatchEvent(new CustomEvent('acadia:statechange'));
      });
    }

    const resetBtn = document.getElementById('shell-reset-demo-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        Store.resetDemoData();
        Utils.showToast('Restored default sample data.');
        window.location.reload();
      });
    }

    /* Upgrade Form */
    const upgForm = document.getElementById('shell-upgrade-form');
    if (upgForm) {
      upgForm.addEventListener('submit', (e) => {
        e.preventDefault();
        Store.update((s) => { s.user.isPremium = true; });
        const titleEl = document.getElementById('sidebar-premium-title');
        if (titleEl) titleEl.textContent = 'Acadia+ Pro Active';
        closeModal('upgrade-modal');
        Utils.showToast('Acadia+ Scholar Pro unlocked!');
        window.dispatchEvent(new CustomEvent('acadia:statechange'));
      });
    }

    /* Logout Confirm */
    const logoutConfirm = document.getElementById('confirm-logout-btn');
    if (logoutConfirm) {
      logoutConfirm.addEventListener('click', () => {
        Store.update((s) => { s.auth.isAuthenticated = false; });
        window.location.href = logoutConfirm.getAttribute('data-auth-href');
      });
    }

    /* Global Shortcuts & Outside Click */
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
      if (notifPop && notifBtn && !notifPop.contains(e.target) && !notifBtn.contains(e.target)) {
        notifPop.classList.add('hidden');
      }
      if (userPop && userBtn && !userPop.contains(e.target) && !userBtn.contains(e.target)) {
        userPop.classList.add('hidden');
      }
      if (searchDropdown && searchInput && !searchDropdown.contains(e.target) && !searchInput.contains(e.target)) {
        searchDropdown.classList.add('hidden');
      }
    });
  }

  return { init };
})();
