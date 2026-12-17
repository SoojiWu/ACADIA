/* ==========================================================================
   ACADIA CENTRAL STATE STORE — Clean-Slate Multi-Account Store,
   Strict Free / Plus / Pro Plan Entitlements, AI Credit Metering & Billing
   ========================================================================== */

window.AcadiaStore = (function () {
  const STORAGE_KEY = 'acadia_platform_v3';
  const ACCOUNTS_KEY = 'acadia_accounts_v3';
  const USERS_KEY = 'acadia_users_v3';
  const THEME_KEY = 'acadia_theme_v1';

  const THEMES = [
    { id: 'acadia-merged', name: 'Acadia Indigo', metaColor: '#25284A', swatch: 'linear-gradient(135deg, #25284A 0%, #6B45B0 100%)' },
    { id: 'midnight-violet', name: 'Midnight Violet', metaColor: '#0C0D1D', swatch: 'linear-gradient(135deg, #140F30 0%, #8B5CF6 100%)' },
    { id: 'obsidian-slate', name: 'Obsidian Slate', metaColor: '#0B1017', swatch: 'linear-gradient(135deg, #0F172A 0%, #60A5FA 100%)' },
    { id: 'ocean-sapphire', name: 'Ocean Sapphire', metaColor: '#102347', swatch: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)' },
    { id: 'forest-sage', name: 'Forest Sage', metaColor: '#0D2925', swatch: 'linear-gradient(135deg, #115E59 0%, #0D9488 100%)' }
  ];

  const LEGACY_THEME_MAP = {
    'midnight-plum': 'midnight-violet',
    'ivory-gold': 'obsidian-slate',
    'celestial-indigo': 'ocean-sapphire',
    'botanical-sage': 'forest-sage'
  };

  const PLAN_TIERS = {
    free: {
      id: 'free',
      rank: 0,
      name: 'Acadia Free',
      priceMonthly: 0,
      priceAnnual: 0,
      aiCreditsLimit: 10,
      storageLimitGb: 1,
      badgeLabel: 'Free · ₱0/mo',
      highlights: [
        'Planner, calendar & Pomodoro timer',
        'Personal notes & allowance tracker',
        'Starter AI credits (10/mo)',
        'Basic docs, whiteboard & 1 GB cloud storage'
      ]
    },
    plus: {
      id: 'plus',
      rank: 1,
      name: 'Acadia Plus',
      priceMonthly: 149,
      priceAnnual: 1499,
      aiCreditsLimit: 100,
      storageLimitGb: 15,
      badgeLabel: 'Plus · ₱149/mo',
      highlights: [
        'Everything in Free, plus:',
        'Expanded AI summaries, flashcards, quizzes & reviewers (100 credits/mo)',
        'Full Research Workspace & APA/MLA/Chicago/IEEE Citation Manager',
        'Community Library & standard Creative Studio (Slides, Sheets, Diagrams)',
        '15 GB cloud storage'
      ]
    },
    pro: {
      id: 'pro',
      rank: 2,
      name: 'Acadia Pro',
      priceMonthly: 299,
      priceAnnual: 2999,
      aiCreditsLimit: -1, // Unlimited
      storageLimitGb: 50,
      badgeLabel: 'Pro · ₱299/mo',
      highlights: [
        'Everything in Plus, plus:',
        'Unlimited AI + AI Speech & Reading Coach',
        'Live Virtual Study Rooms (Acadia Meet) & Note Publishing',
        'Digital Art Studio (ibisPaint layers) & Graphic Design Studio',
        'Detailed financial & productivity analytics',
        '50 GB+ cloud storage',
        'Priority AI response speed'
      ]
    }
  };

  const FEATURE_REQUIREMENTS = {
    /* FREE (₱0/mo) */
    planner: 'free',
    calendar: 'free',
    tasks: 'free',
    subjects_notes: 'free',
    focus_timer: 'free',
    allowance_expenses: 'free',
    tuition_tracker: 'free',
    ai_assistant_basic: 'free',
    ai_summary: 'free',
    creative_docs: 'free',
    creative_whiteboard: 'free',

    /* PLUS (₱149/mo) */
    ai_flashcards: 'plus',
    ai_quiz: 'plus',
    ai_reviewer: 'plus',
    research_workspace: 'plus',
    community_library: 'plus',
    creative_slides: 'plus',
    creative_sheets: 'plus',
    creative_diagrams: 'plus',

    /* PRO (₱299/mo) */
    ai_unlimited: 'pro',
    ai_speech_reading: 'pro',
    live_study_meet: 'pro',
    note_publishing: 'pro',
    creative_art: 'pro',
    creative_design: 'pro',
    detailed_analytics: 'pro'
  };

  const SAMPLE_DOCS = {
    transformers: {
      title: 'Attention & Transformer Architectures',
      body: 'Self-attention allows every token in a sequence to attend to all other tokens simultaneously by computing scaled dot products between Query (Q) and Key (K) vectors divided by sqrt(d_k). Multi-head attention runs several attention projections in parallel so the model captures syntactic and semantic dependencies at different scales. Positional encodings inject sequence order without recurrent bottlenecks, enabling parallel GPU training.'
    },
    deadlocks: {
      title: 'Operating Systems: Deadlocks & Banker’s Algorithm',
      body: 'A deadlock occurs when four Coffman conditions hold simultaneously: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. Banker’s Algorithm avoids deadlocks dynamically by simulating resource allocation requests and granting them only when a safe execution sequence exists for all active processes. Need[i] equals Max[i] minus Allocation[i].'
    }
  };

  /* Peer-contributed Community Library items (readable once Acadia Plus/Pro is unlocked) */
  const CAMPUS_COMMUNITY_LIBRARY = [
    {
      id: 'cn1',
      title: 'Operating Systems Midterm Reviewer (Deadlocks & Paging)',
      subject: 'Computer Science',
      author: 'Maren Maureen',
      likes: 148,
      likedByMe: false,
      bookmarked: false,
      summary: 'Banker’s Algorithm trace tables, page replacement (LRU, Optimal, FIFO), and thrashing.',
      content: `# Operating Systems Midterm Reviewer\n\n## Coffman Deadlock Conditions\n1. Mutual Exclusion\n2. Hold and Wait\n3. No Preemption\n4. Circular Wait\n\n## Banker's Algorithm\n- Need[i] = Max[i] - Allocation[i]\n- Grant only if resulting state yields a safe sequence.`
    },
    {
      id: 'cn2',
      title: 'APA 7th & Quantitative RRL Synthesis Cheat Sheet',
      subject: 'Research',
      author: 'Dr. Elena Cruz',
      likes: 215,
      likedByMe: false,
      bookmarked: false,
      summary: 'Thematic literature synthesis templates and in-text citation formatting rules.',
      content: `# APA 7th & RRL Synthesis\n\n- Group studies thematically by consensus, methodology, and empirical gap.\n- 1 Author: (Santos, 2025)\n- 2 Authors: (Santos & Lee, 2025)\n- 3+ Authors: (Santos et al., 2025)`
    }
  ];

  function buildStudyKitFromText(title, sourceText, difficulty) {
    const clean = (sourceText || '').replace(/\s+/g, ' ').trim();
    if (!clean) {
      return {
        title: title || '',
        sourceText: '',
        difficulty: difficulty || 'Standard',
        summaryBullets: [],
        flashcards: [],
        quiz: [],
        lastQuizPct: null
      };
    }

    const sentences = clean.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.length > 16);
    const baseSentences = sentences.length >= 2 ? sentences : [clean];

    const flashcards = baseSentences.slice(0, 6).map((sent, idx) => {
      const words = sent.replace(/[^a-zA-Z0-9\s-]/g, '').split(/\s+/).filter((w) => w.length > 4);
      const anchor = words[0] || 'Core Concept';
      return {
        id: `fc_${Date.now()}_${idx}`,
        front: `Explain the role and mechanism of "${anchor}" in ${title || 'this lesson'}.`,
        back: sent,
        mastered: false
      };
    });

    const distractors = [
      'Stochastic Dropout Regularization',
      'Sequential Recurrent Bottleneck',
      'Static Polling Interrupt',
      'Greedy Local Pruning',
      'Unbounded Queue Thrashing'
    ];

    const quiz = baseSentences.slice(0, 4).map((sent, idx) => {
      const words = sent.replace(/[^a-zA-Z0-9\s-]/g, '').split(/\s+/).filter((w) => w.length > 5);
      const answerWord = words[Math.min(1, words.length - 1)] || 'Key Mechanism';
      const escapedRegex = answerWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const blanked = sent.replace(new RegExp(escapedRegex, 'i'), '________');
      const rawOpts = [
        answerWord,
        distractors[idx % distractors.length],
        distractors[(idx + 2) % distractors.length],
        distractors[(idx + 3) % distractors.length]
      ];
      const shift = (idx + 1) % 4;
      const rotated = rawOpts.map((_, i) => rawOpts[(i - shift + 4) % 4]);

      return {
        id: `qz_${idx}`,
        question: `[${difficulty || 'Standard'}] Complete the key statement: "${blanked}"`,
        options: rotated,
        correctIndex: shift,
        explanation: `Verified from source: "${sent}"`
      };
    });

    return {
      title: title || 'Custom Study Material',
      sourceText: clean,
      difficulty: difficulty || 'Standard',
      summaryBullets: baseSentences.slice(0, 5),
      flashcards,
      quiz,
      lastQuizPct: null
    };
  }

  /* TRUE 0-DATA CLEAN SLATE STATE FOR EVERY NEW ACCOUNT */
  function getBlankAccountState(profile) {
    const p = profile || {};
    const savedTheme = (function () {
      try { return localStorage.getItem(THEME_KEY) || 'acadia-merged'; } catch (e) { return 'acadia-merged'; }
    })();

    return {
      auth: {
        isAuthenticated: Boolean(p.email),
        rememberMe: true,
        lastEmail: p.email || ''
      },
      user: {
        firstName: p.firstName || 'Student',
        lastName: p.lastName || '',
        studentId: p.studentId || '',
        email: p.email || '',
        school: p.school || '',
        courseYear: p.courseYear || 'New Acadia Student',
        avatarPreset: p.avatarPreset || 'bunny',
        isPremium: false,
        planTier: 'free',
        billingCycle: 'monthly',
        paymentMethod: null,
        aiCreditsUsed: 0
      },
      preferences: {
        dailyGoalMinutes: p.dailyGoalMinutes || 120,
        compactMode: false,
        theme: savedTheme
      },
      stats: {
        loggedStudyMinutes: 0,
        streakDays: 0,
        gpaScale: 'Add subjects to compute GPA'
      },
      continueLearning: {
        subject: '',
        progress: 0
      },
      priorities: [],
      wsDailyActivities: [],
      calendarEvents: [],
      wsKanbanTasks: [],
      wsPomodoro: {
        focusMins: 25,
        shortMins: 5,
        longMins: 15,
        completedSessions: 0,
        boundTask: '',
        history: []
      },
      wsSubjects: [],
      wsStudyKit: {
        title: '',
        sourceText: '',
        difficulty: 'Standard',
        summaryBullets: [],
        flashcards: [],
        quiz: [],
        lastQuizPct: null
      },
      wsCommunityNotes: JSON.parse(JSON.stringify(CAMPUS_COMMUNITY_LIBRARY)),
      wsAiDoc: {
        docTitle: '',
        docText: '',
        coachStyle: 'Step-by-Step',
        chat: [
          {
            role: 'assistant',
            html: '<strong>Acadia AI Assistant Ready</strong> — Upload a `.txt`/`.md` file, sync one of your Personal Notes, or paste lecture material on the left to ask grounded questions.'
          }
        ]
      },
      wsMeetRooms: [],
      wsThesis: {
        chapters: [],
        requirements: []
      },
      wsResearch: {
        sources: []
      },
      wsCreative: {
        docs: [],
        slides: [],
        spreadsheets: [],
        designs: [],
        diagrams: [],
        artworks: []
      },
      wsFinance: {
        periodView: 'Monthly',
        monthlyBudgetCap: 0,
        ledger: [],
        tuitionTotal: 0,
        installments: []
      },
      billingHistory: [],
      notifications: [
        {
          id: 'n_welcome',
          title: 'Welcome to Acadia Free (₱0/mo)! Start by adding a subject, task, or allowance.',
          time: 'Just now',
          unread: true,
          href: 'pages/planner.html'
        }
      ]
    };
  }

  function loadUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }

  function saveUsers(users) {
    try { localStorage.setItem(USERS_KEY, JSON.stringify(users || [])); } catch (e) { /* noop */ }
  }

  function loadAccountsMap() {
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }

  function saveAccountsMap(map) {
    try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(map || {})); } catch (e) { /* noop */ }
  }

  function hydrateState(parsed) {
    const def = getBlankAccountState();
    if (!parsed || typeof parsed !== 'object') return def;
    return {
      ...def,
      ...parsed,
      auth: { ...def.auth, ...(parsed.auth || {}) },
      user: { ...def.user, ...(parsed.user || {}) },
      preferences: { ...def.preferences, ...(parsed.preferences || {}) },
      stats: { ...def.stats, ...(parsed.stats || {}) },
      continueLearning: { ...def.continueLearning, ...(parsed.continueLearning || {}) },
      wsPomodoro: { ...def.wsPomodoro, ...(parsed.wsPomodoro || {}) },
      wsStudyKit: { ...def.wsStudyKit, ...(parsed.wsStudyKit || {}) },
      wsAiDoc: { ...def.wsAiDoc, ...(parsed.wsAiDoc || {}) },
      wsThesis: { ...def.wsThesis, ...(parsed.wsThesis || {}) },
      wsResearch: { ...def.wsResearch, ...(parsed.wsResearch || {}) },
      wsCreative: { ...def.wsCreative, ...(parsed.wsCreative || {}) },
      wsFinance: { ...def.wsFinance, ...(parsed.wsFinance || {}) },
      priorities: Array.isArray(parsed.priorities) ? parsed.priorities : [],
      wsDailyActivities: Array.isArray(parsed.wsDailyActivities) ? parsed.wsDailyActivities : [],
      calendarEvents: Array.isArray(parsed.calendarEvents) ? parsed.calendarEvents : [],
      wsKanbanTasks: Array.isArray(parsed.wsKanbanTasks) ? parsed.wsKanbanTasks : [],
      wsSubjects: Array.isArray(parsed.wsSubjects) ? parsed.wsSubjects : [],
      wsMeetRooms: Array.isArray(parsed.wsMeetRooms) ? parsed.wsMeetRooms : [],
      wsCommunityNotes: Array.isArray(parsed.wsCommunityNotes) ? parsed.wsCommunityNotes : def.wsCommunityNotes,
      billingHistory: Array.isArray(parsed.billingHistory) ? parsed.billingHistory : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : def.notifications
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getBlankAccountState();
      return hydrateState(JSON.parse(raw));
    } catch (err) {
      return getBlankAccountState();
    }
  }

  let state = load();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const emailKey = (state.user && state.user.email || '').trim().toLowerCase();
      if (emailKey) {
        const accounts = loadAccountsMap();
        accounts[emailKey] = state;
        saveAccountsMap(accounts);
      }
    } catch (err) {
      console.warn('Could not persist Acadia state:', err);
    }
  }

  function applyTheme(themeId) {
    const mapped = LEGACY_THEME_MAP[themeId] || themeId;
    const matched = THEMES.find((t) => t.id === mapped) || THEMES[0];
    document.documentElement.setAttribute('data-theme', matched.id);
    const metaEl = document.querySelector('meta[name="theme-color"]');
    if (metaEl && matched.metaColor) metaEl.setAttribute('content', matched.metaColor);
    return matched.id;
  }

  function setTheme(themeId) {
    const valid = applyTheme(themeId);
    state.preferences.theme = valid;
    try { localStorage.setItem(THEME_KEY, valid); } catch (err) { /* ignore */ }
    save();
    window.dispatchEvent(new CustomEvent('acadia:themechange', { detail: { theme: valid } }));
    return valid;
  }

  applyTheme(state.preferences.theme || (function () {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return 'acadia-merged'; }
  })());

  /* ========================================================================
     MULTI-ACCOUNT REGISTRATION, SIGN-IN & CLEAN-SLATE PROVISIONING
     ======================================================================== */
  function getRegisteredUsers() {
    return loadUsers();
  }

  function registerAccount(profile) {
    const emailKey = (profile.email || '').trim().toLowerCase();
    const users = loadUsers();
    if (users.some((u) => (u.email || '').toLowerCase() === emailKey)) {
      return { ok: false, error: 'This email is already registered.' };
    }
    users.push({
      firstName: profile.firstName,
      lastName: profile.lastName,
      email: profile.email.trim(),
      studentId: profile.studentId || '',
      school: profile.school || '',
      courseYear: profile.courseYear || 'Acadia Student',
      dailyGoalMinutes: profile.dailyGoalMinutes || 120,
      password: profile.password
    });
    saveUsers(users);

    /* Fresh 0-data account strictly on Acadia Free (₱0/mo) */
    state = getBlankAccountState({
      firstName: profile.firstName,
      lastName: profile.lastName,
      email: profile.email.trim(),
      studentId: profile.studentId || '',
      school: profile.school || '',
      courseYear: profile.courseYear || 'Acadia Student',
      dailyGoalMinutes: profile.dailyGoalMinutes || 120
    });
    state.auth.isAuthenticated = true;
    save();
    return { ok: true, state };
  }

  function loginAccount(identifier, password, remember) {
    const lowId = (identifier || '').trim().toLowerCase();
    const users = loadUsers();
    const matched = users.find(
      (u) =>
        (u.email && u.email.toLowerCase() === lowId) ||
        (u.studentId && u.studentId.toLowerCase() === lowId)
    );

    if (!matched) {
      return {
        ok: false,
        code: 'not_found',
        error: 'No Acadia account found for that email or Student ID. Click "Register Now" to create a new account.'
      };
    }

    if (matched.password && matched.password !== password) {
      return {
        ok: false,
        code: 'wrong_password',
        error: 'Incorrect password for this account. Please try again.'
      };
    }

    const emailKey = matched.email.toLowerCase();
    const accounts = loadAccountsMap();
    state = accounts[emailKey] ? hydrateState(accounts[emailKey]) : getBlankAccountState(matched);
    state.auth.isAuthenticated = true;
    state.auth.rememberMe = Boolean(remember);
    state.auth.lastEmail = matched.email;
    save();
    return { ok: true, user: matched };
  }

  function loginWithSSO(provider) {
    const cleanProv = String(provider || 'Campus').trim();
    const email = `scholar@${cleanProv.toLowerCase()}.acadia.edu`;
    const users = loadUsers();
    const accounts = loadAccountsMap();

    if (!users.some((u) => u.email.toLowerCase() === email)) {
      users.push({
        firstName: `${cleanProv} Scholar`,
        lastName: '',
        email,
        studentId: `SSO-${Math.floor(10000 + Math.random() * 89999)}`,
        school: `${cleanProv} Campus SSO`,
        courseYear: 'Acadia Free Member',
        dailyGoalMinutes: 120,
        password: ''
      });
      saveUsers(users);
    }

    state = accounts[email]
      ? hydrateState(accounts[email])
      : getBlankAccountState({
          firstName: `${cleanProv} Scholar`,
          lastName: '',
          email,
          school: `${cleanProv} Campus SSO`,
          courseYear: 'Acadia Free Member'
        });
    state.auth.isAuthenticated = true;
    state.auth.lastEmail = email;
    save();
    return { ok: true, state };
  }

  function clearAccountData() {
    const keepUser = { ...state.user };
    const keepAuth = { ...state.auth };
    const keepBilling = [...(state.billingHistory || [])];
    const fresh = getBlankAccountState(keepUser);
    fresh.auth = keepAuth;
    fresh.user = { ...fresh.user, ...keepUser, aiCreditsUsed: 0 };
    fresh.billingHistory = keepBilling;
    state = fresh;
    save();
    return state;
  }

  /* ========================================================================
     STRICT PLAN ENTITLEMENT, AI CREDIT METERING & PAYMENT SUBSCRIPTION ENGINE
     ======================================================================== */
  function getCurrentPlan() {
    const tierId = (state.user && state.user.planTier) || 'free';
    return PLAN_TIERS[tierId] || PLAN_TIERS.free;
  }

  function getRequiredPlan(featureKey) {
    const reqId = FEATURE_REQUIREMENTS[featureKey] || 'free';
    return PLAN_TIERS[reqId] || PLAN_TIERS.free;
  }

  function hasAccess(featureKey) {
    const current = getCurrentPlan();
    const required = getRequiredPlan(featureKey);
    return current.rank >= required.rank;
  }

  function getAiQuota() {
    const plan = getCurrentPlan();
    const used = Math.max(0, Number(state.user && state.user.aiCreditsUsed) || 0);
    const unlimited = plan.aiCreditsLimit < 0;
    const limit = unlimited ? Infinity : plan.aiCreditsLimit;
    const remaining = unlimited ? Infinity : Math.max(0, limit - used);
    return { used, limit, remaining, unlimited, exhausted: !unlimited && remaining <= 0 };
  }

  function consumeAiCredit() {
    const q = getAiQuota();
    if (q.unlimited) return { ok: true, remaining: Infinity };
    if (q.remaining <= 0) return { ok: false, remaining: 0 };
    state.user.aiCreditsUsed = q.used + 1;
    save();
    return { ok: true, remaining: Math.max(0, q.limit - state.user.aiCreditsUsed) };
  }

  function getStorageInfo() {
    const plan = getCurrentPlan();
    const cr = state.wsCreative || {};
    const count =
      (cr.docs || []).length * 1.4 +
      (cr.slides || []).length * 2.2 +
      (cr.spreadsheets || []).length * 0.9 +
      (cr.artworks || []).length * 4.8 +
      (cr.designs || []).length * 3.1 +
      (cr.diagrams || []).length * 0.8 +
      (state.wsSubjects || []).reduce((sum, s) => sum + (s.notes || []).length * 0.4, 0) +
      ((state.wsResearch && state.wsResearch.sources) || []).length * 0.5;
    const usedMb = Number(count.toFixed(1));
    const limitGb = plan.storageLimitGb;
    const pct = Math.min(100, Number(((usedMb / (limitGb * 1024)) * 100).toFixed(1)));
    return { usedMb, limitGb, pct };
  }

  function subscribePlan(planId, billingCycle, paymentInfo) {
    const plan = PLAN_TIERS[planId];
    if (!plan) return { ok: false, error: 'Invalid plan selected.' };
    const cycle = billingCycle === 'annual' ? 'annual' : 'monthly';
    const amount = cycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
    const receiptId = `ACD-PAY-${Math.floor(100000 + Math.random() * 899999)}`;
    const nowLabel = new Date().toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

    const nextDate = new Date();
    if (cycle === 'annual') nextDate.setFullYear(nextDate.getFullYear() + 1);
    else nextDate.setMonth(nextDate.getMonth() + 1);
    const renewalLabel = nextDate.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

    state.user.planTier = plan.id;
    state.user.isPremium = plan.id !== 'free';
    state.user.billingCycle = cycle;
    if (paymentInfo && plan.id !== 'free') {
      state.user.paymentMethod = {
        method: paymentInfo.method,
        label: paymentInfo.label,
        accountMasked: paymentInfo.accountMasked
      };
      if (!Array.isArray(state.billingHistory)) state.billingHistory = [];
      state.billingHistory.unshift({
        id: receiptId,
        planId: plan.id,
        planName: plan.name,
        cycle,
        amount,
        method: paymentInfo.label,
        accountMasked: paymentInfo.accountMasked,
        date: nowLabel,
        renewsOn: renewalLabel,
        status: 'Paid'
      });
      state.notifications.unshift({
        id: `n_sub_${Date.now()}`,
        title: `${plan.name} activated via ${paymentInfo.label} (₱${amount.toLocaleString()} · Receipt ${receiptId})`,
        time: 'Just now',
        unread: true,
        href: 'dashboard.html'
      });
    } else if (plan.id === 'free') {
      state.notifications.unshift({
        id: `n_free_${Date.now()}`,
        title: 'Switched back to Acadia Free (₱0/mo).',
        time: 'Just now',
        unread: true,
        href: 'dashboard.html'
      });
    }

    save();
    return { ok: true, receiptId, amount, plan, cycle, date: nowLabel, renewalLabel };
  }

  function getState() {
    return state;
  }

  function update(mutator) {
    mutator(state);
    save();
    return state;
  }

  /* ========================================================================
     GENUINE 0-BASED COMPUTED METRICS (NO FAKE HARDCODED FLOORS)
     ======================================================================== */
  function getComputedMetrics() {
    const s = state;

    /* 1. Daily Study Goal % */
    const goalMins = Math.max(15, Number(s.preferences.dailyGoalMinutes) || 120);
    const loggedMins = Math.max(0, Number(s.stats.loggedStudyMinutes) || 0);
    const focusPct = Math.min(100, Math.round((loggedMins / goalMins) * 100));

    /* 2. Coursework % */
    const prios = s.priorities || [];
    const kb = s.wsKanbanTasks || [];
    const prioDone = prios.filter((p) => p.done).length;
    const kbDone = kb.filter((t) => t.status === 'done').length + kb.filter((t) => t.status === 'inprogress').length * 0.5;
    const totalTasks = prios.length + kb.length;
    const courseworkPct = totalTasks > 0
      ? Math.min(100, Math.round(((prioDone + kbDone) / totalTasks) * 100))
      : 0;

    /* 3. AI Study Kits % */
    const cards = (s.wsStudyKit && s.wsStudyKit.flashcards) || [];
    const masteredCards = cards.filter((c) => c.mastered).length;
    const hasQuizScore = typeof s.wsStudyKit?.lastQuizPct === 'number';
    let studyKitPct = 0;
    if (cards.length > 0 && hasQuizScore) {
      studyKitPct = Math.round(((masteredCards / cards.length) * 100) * 0.5 + s.wsStudyKit.lastQuizPct * 0.5);
    } else if (cards.length > 0) {
      studyKitPct = Math.round((masteredCards / cards.length) * 100);
    } else if (hasQuizScore) {
      studyKitPct = s.wsStudyKit.lastQuizPct;
    }

    /* 4. Thesis Milestones % */
    const chapters = (s.wsThesis && s.wsThesis.chapters) || [];
    const statusWeights = {
      Approved: 1,
      'For Adviser Review': 0.75,
      'Revision Needed': 0.55,
      Drafting: 0.4,
      'Not Started': 0
    };
    const thesisPct = chapters.length > 0
      ? Math.min(100, Math.round((chapters.reduce((a, c) => a + (statusWeights[c.status] ?? 0), 0) / chapters.length) * 100))
      : 0;

    /* 5. Weighted GPA from Subjects (0.00 when no subjects exist) */
    let weightedSum = 0;
    let totalUnits = 0;
    (s.wsSubjects || []).forEach((sub) => {
      const u = Number(sub.units) || 3;
      const g = Number(sub.grade);
      if (!Number.isNaN(g) && g > 0) {
        weightedSum += g * u;
        totalUnits += u;
      }
    });
    const computedGpa = totalUnits > 0 ? (weightedSum / totalUnits).toFixed(2) : '0.00';

    /* 6. Live Finance Net Savings */
    const ledger = (s.wsFinance && s.wsFinance.ledger) || [];
    const allowance = ledger.filter((x) => x.kind === 'allowance').reduce((a, b) => a + Number(b.amount || 0), 0);
    const expenses = ledger.filter((x) => x.kind === 'expense').reduce((a, b) => a + Number(b.amount || 0), 0);
    const netSavings = allowance - expenses;

    const pendingPriorities = prios.filter((p) => !p.done).length;
    const pendingKanban = kb.filter((t) => t.status !== 'done').length;
    const activeTasksTotal = pendingPriorities + pendingKanban;
    const overallMastery = Math.round((courseworkPct + studyKitPct + thesisPct + focusPct) / 4);

    return {
      focusPct,
      courseworkPct,
      studyKitPct,
      thesisPct,
      overallMastery,
      computedGpa,
      subjectCount: (s.wsSubjects || []).length,
      allowance,
      expenses,
      netSavings,
      savings: netSavings,
      pendingPriorities,
      completedPriorities: prioDone,
      pendingKanban,
      activeTasksTotal
    };
  }

  function getSearchIndex(basePath) {
    const prefix = basePath === '..' ? '../' : '';
    const items = [
      { title: 'Home Dashboard', category: 'Overview', href: `${prefix}dashboard.html`, keywords: 'overview welcome continue learning daily activities priorities study goal progress' },
      { title: 'Academic Planner & Calendar', category: 'Academic Productivity', href: `${prefix}pages/planner.html`, keywords: 'planner calendar daily weekly monthly deadlines exams projects' },
      { title: 'Task Manager', category: 'Academic Productivity', href: `${prefix}pages/planner.html#kanban`, keywords: 'tasks priority status todo assignments' },
      { title: 'Subject Organizer & Personal Notes', category: 'Academic Productivity', href: `${prefix}pages/planner.html#subjects`, keywords: 'subjects courses semester personal notes editor' },
      { title: 'Focus Timer (Pomodoro)', category: 'Academic Productivity', href: `${prefix}pages/planner.html#focus`, keywords: 'pomodoro study sessions breaks ambient audio' },
      { title: 'Virtual Study Meet (Acadia Meet)', category: 'Study Hub · Pro', href: `${prefix}pages/notes.html`, keywords: 'google meet online study together video call sabot project room' },
      { title: 'Community Library', category: 'Study Hub · Plus', href: `${prefix}pages/notes.html#library`, keywords: 'community library peer reviewers shared materials' },
      { title: 'Note Publishing & Sharing', category: 'Study Hub · Pro', href: `${prefix}pages/notes.html#publish`, keywords: 'publish share original notes pro' },
      { title: 'AI Learning Assistant & Doc Q&A', category: 'AI Academic Workspace', href: `${prefix}pages/ai-coach.html`, keywords: 'ai assistant explanation problem solving document qa' },
      { title: 'AI Summary, Flashcards, Quiz & Reviewer', category: 'AI Academic Workspace', href: `${prefix}pages/ai-coach.html#study-kit`, keywords: 'summary generator flashcard quiz reviewer difficulty' },
      { title: 'AI Speech & Reading Coach', category: 'AI Academic Workspace · Pro', href: `${prefix}pages/ai-coach.html#speaking`, keywords: 'speech reading coach reporting presentation impromptu' },
      { title: 'Literature Review Organizer', category: 'Research Workspace · Plus', href: `${prefix}pages/research.html`, keywords: 'literature review rrl studies findings' },
      { title: 'Citation Generator (APA/MLA/Chicago/IEEE)', category: 'Research Workspace · Plus', href: `${prefix}pages/research.html#citations`, keywords: 'citation generator apa mla chicago ieee' },
      { title: 'Reference Manager', category: 'Research Workspace · Plus', href: `${prefix}pages/research.html#references`, keywords: 'reference manager sources bibliography' },
      { title: 'Thesis & Capstone Tracker', category: 'Research Workspace · Plus', href: `${prefix}pages/research.html#thesis`, keywords: 'thesis capstone chapters requirements deadlines revisions' },
      { title: 'Allowance Tracker', category: 'Financial Management', href: `${prefix}pages/finance.html`, keywords: 'daily weekly monthly allowance tracker' },
      { title: 'Expense Tracker', category: 'Financial Management', href: `${prefix}pages/finance.html#expenses`, keywords: 'transportation food school supplies personal expenses' },
      { title: 'Tuition Payment Tracker', category: 'Financial Management', href: `${prefix}pages/finance.html#tuition`, keywords: 'tuition balance payment schedule manual payment' },
      { title: 'My Projects & Import/Export', category: 'Creative & Productivity Studio', href: `${prefix}pages/creative.html`, keywords: 'my projects import export docx pptx xlsx pdf png jpg' },
      { title: 'Document Creator', category: 'Creative & Productivity Studio', href: `${prefix}pages/creative.html#docs`, keywords: 'document essay report paper docx pdf' },
      { title: 'Presentation Creator', category: 'Creative Studio · Plus', href: `${prefix}pages/creative.html#slides`, keywords: 'slides presentation templates layouts transitions pptx' },
      { title: 'Spreadsheet Creator', category: 'Creative Studio · Plus', href: `${prefix}pages/creative.html#sheets`, keywords: 'spreadsheet formulas sum average tables charts xlsx' },
      { title: 'Digital Art Studio', category: 'Creative Studio · Pro', href: `${prefix}pages/creative.html#art`, keywords: 'digital art ibispaint brushes layers canvas png jpg' },
      { title: 'Graphic Design Studio', category: 'Creative Studio · Pro', href: `${prefix}pages/creative.html#design`, keywords: 'poster infographic brochure graphic design drag drop' },
      { title: 'Interactive Whiteboard', category: 'Creative & Productivity Studio', href: `${prefix}pages/creative.html#whiteboard`, keywords: 'whiteboard brainstorm math handwritten notes' },
      { title: 'Diagram & Flowchart Creator', category: 'Creative Studio · Plus', href: `${prefix}pages/creative.html#diagrams`, keywords: 'flowchart org chart concept map diagram' }
    ];

    (state.wsSubjects || []).forEach((sub) => {
      (sub.notes || []).forEach((nt) => {
        items.push({
          title: `${sub.code}: ${nt.title}`,
          category: 'Personal Note',
          href: `${prefix}pages/planner.html#subjects`,
          keywords: `${sub.name} ${nt.title}`
        });
      });
    });

    return items;
  }

  return {
    THEMES,
    PLAN_TIERS,
    FEATURE_REQUIREMENTS,
    SAMPLE_DOCS,
    buildStudyKitFromText,
    getBlankAccountState,
    getRegisteredUsers,
    registerAccount,
    loginAccount,
    loginWithSSO,
    clearAccountData,
    getCurrentPlan,
    getRequiredPlan,
    hasAccess,
    getAiQuota,
    consumeAiCredit,
    getStorageInfo,
    subscribePlan,
    getState,
    update,
    save,
    applyTheme,
    setTheme,
    getComputedMetrics,
    getSearchIndex
  };
})();
