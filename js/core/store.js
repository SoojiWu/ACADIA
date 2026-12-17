/* ==========================================================================
   ACADIA SHARED STATE STORE — Unified localStorage Persistence & Live Metrics
   ========================================================================== */

window.AcadiaStore = (function () {
  const STORAGE_KEY = 'acadia_platform_v2';
  const THEME_KEY = 'acadia_theme';

  const THEMES = [
    { id: 'acadia-merged', name: 'Acadia Royal Merge', swatch: 'linear-gradient(135deg, #3E1764 0%, #6D28D9 55%, #E6C068 100%)' },
    { id: 'midnight-plum', name: 'Midnight Plum (Dark)', swatch: 'linear-gradient(135deg, #130B20 0%, #3E1764 60%, #E6C068 100%)' },
    { id: 'ivory-gold', name: 'Ivory & Gold', swatch: 'linear-gradient(135deg, #FAF6EE 0%, #C69538 58%, #3E1764 100%)' },
    { id: 'celestial-indigo', name: 'Scholar Indigo', swatch: 'linear-gradient(135deg, #161F42 0%, #3B5BDB 60%, #93C5FD 100%)' },
    { id: 'botanical-sage', name: 'Campus Botanical', swatch: 'linear-gradient(135deg, #102D2B 0%, #0D9488 60%, #5EEAD4 100%)' }
  ];

  const SAMPLE_DOCS = {
    transformers: {
      title: 'Transformer Self-Attention & Neural Architectures',
      body: `Transformers replace recurrent layers entirely with multi-head self-attention mechanisms, enabling parallel processing across sequence tokens. Each input token is projected into three vectors: Query (Q), Key (K), and Value (V). Scaled dot-product attention computes softmax((Q * K^T) / sqrt(d_k)) * V, where scaling by sqrt(d_k) prevents large dot products from pushing softmax into regions with tiny gradients. Positional encodings are added to input embeddings because self-attention alone is permutation-invariant and lacks inherent token order. Multi-head attention runs several attention projections in parallel so the model jointly attends to syntax, coreference, and semantic relations.`
    },
    deadlocks: {
      title: 'Operating Systems: Deadlock Characterization & Banker’s Algorithm',
      body: `A deadlock occurs in multiprogramming systems when a set of blocked processes each holds a resource and waits to acquire a resource held by another process in the set. Coffman identified four necessary conditions that must hold simultaneously: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. Deadlock prevention invalidates at least one condition structurally, such as enforcing a total ordering of resource types to eliminate Circular Wait. Banker's Algorithm is a deadlock avoidance scheme that checks whether granting a resource leaves the system in a safe state where a safe execution sequence exists for all processes.`
    }
  };

  function buildStudyKitFromText(title, rawText, difficulty) {
    const clean = (rawText || SAMPLE_DOCS.transformers.body).replace(/\s+/g, ' ').trim();
    const sentences = clean.split(/(?<=[.!?])\s+/).filter((s) => s.length > 18);
    const baseSentences = sentences.length >= 3
      ? sentences
      : SAMPLE_DOCS.transformers.body.split(/(?<=[.!?])\s+/);

    const flashcards = baseSentences.slice(0, 6).map((sent, idx) => {
      const words = sent.replace(/[^a-zA-Z0-9\s-]/g, '').split(/\s+/).filter((w) => w.length > 5);
      const focusTerm = words[0] || `Concept #${idx + 1}`;
      return {
        id: `fc_${idx}_${Date.now()}`,
        front: `Explain the role and mechanism of "${focusTerm}" in ${title || 'this topic'}.`,
        back: sent,
        mastered: idx < 2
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
      const answerWord = words[Math.min(1, words.length - 1)] || 'Self-Attention';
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
      lastQuizPct: 84
    };
  }

  function buildDefaultCalendarEvents() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const maxDay = new Date(y, m + 1, 0).getDate();
    const pad = (n) => String(n).padStart(2, '0');
    const fmt = (day) => `${y}-${pad(m + 1)}-${pad(Math.max(1, Math.min(day, maxDay)))}`;
    const todayDay = now.getDate();

    return [
      { id: 'ev1', date: fmt(todayDay), title: 'Software Engineering Sprint Review', time: '2:00 PM', tag: 'Project' },
      { id: 'ev2', date: fmt(todayDay + 2), title: 'Artificial Intelligence Midterm Quiz', time: '10:30 AM', tag: 'Exam' },
      { id: 'ev3', date: fmt(todayDay + 5), title: 'Thesis Chapter 2 Literature Draft', time: '11:59 PM', tag: 'Research' },
      { id: 'ev4', date: fmt(todayDay - 2), title: 'Operating Systems Lab Report #4', time: '5:00 PM', tag: 'Assignment' },
      { id: 'ev5', date: fmt(24), title: 'Tuition Installment #2 Due', time: '4:00 PM', tag: 'Finance' }
    ];
  }

  function getDefaultState() {
    return {
      auth: {
        isAuthenticated: false,
        rememberMe: true,
        lastEmail: 'claire.santos@acadia.edu'
      },
      user: {
        firstName: 'Claire',
        lastName: 'Santos',
        studentId: '2024-08412',
        email: 'claire.santos@acadia.edu',
        school: 'Acadia State University',
        courseYear: 'BS Computer Science • 3rd Year',
        avatarPreset: 'bunny',
        isPremium: false
      },
      preferences: {
        dailyGoalMinutes: 150,
        compactMode: false,
        theme: 'acadia-merged'
      },
      stats: {
        loggedStudyMinutes: 115,
        streakDays: 12,
        gpaScale: 'Dean’s Lister • Sem 1'
      },
      continueLearning: {
        subject: 'Artificial Intelligence & Neural Systems',
        progress: 78
      },
      priorities: [
        { id: 'p1', title: 'Finalize Thesis Chapter 2 Related Literature Matrix', category: 'Research', type: 'priority', due: 'Today • 6:00 PM', done: false },
        { id: 'p2', title: 'Review 3D Flashcards for Transformer Self-Attention', category: 'AI Study', type: 'recommended', due: '15m active recall', done: false },
        { id: 'p3', title: 'Submit Database Normalization ERD Diagram', category: 'Assignment', type: 'priority', due: 'Tomorrow • 11:59 PM', done: false },
        { id: 'p4', title: 'Complete 2 Pomodoro Focus Sessions (50 mins)', category: 'Focus', type: 'recommended', due: 'Daily Habit', done: true }
      ],
      calendarEvents: buildDefaultCalendarEvents(),
      wsKanbanTasks: [
        { id: 'kt1', title: 'Complete OS Deadlock Avoidance Simulation', subject: 'CS 302 • Operating Systems', priority: 'High', due: 'Tomorrow', status: 'todo' },
        { id: 'kt2', title: 'Annotate Attention Is All You Need paper', subject: 'CS 310 • Artificial Intelligence', priority: 'Medium', due: 'Thu • 5:00 PM', status: 'todo' },
        { id: 'kt3', title: 'Draft Thesis Chapter 2 Synthesis Section', subject: 'RES 401 • CS Thesis 1', priority: 'High', due: 'Today • 8:00 PM', status: 'inprogress' },
        { id: 'kt4', title: 'Build Sprint 3 UI Wireframes for Software Eng', subject: 'CS 305 • Software Eng', priority: 'Medium', due: 'Submitted', status: 'done' }
      ],
      wsPomodoro: {
        focusMins: 25,
        shortMins: 5,
        longMins: 15,
        completedSessions: 4,
        boundTask: 'Finalize Thesis Chapter 2 Related Literature Matrix',
        history: [
          { id: 'ph1', task: 'CS 310 — Transformer Self-Attention Review', mins: 25, time: '9:40 AM' },
          { id: 'ph2', task: 'RES 401 — RRL Matrix Synthesis', mins: 25, time: '10:15 AM' }
        ]
      },
      wsSubjects: [
        {
          id: 'sub1',
          code: 'CS 310',
          name: 'Artificial Intelligence',
          semester: '1st Sem 2026',
          instructor: 'Prof. Jung Jaehyun',
          units: 3,
          grade: 3.95,
          notes: [
            {
              id: 'nt1',
              title: 'Lecture 4: Transformer Self-Attention Mechanics',
              updated: 'Today, 10:15 AM',
              html: `<h3>Core Idea of Self-Attention</h3><p>Self-attention relates different positions of a single sequence to compute contextual representations in parallel.</p><ul><li><strong>Query (Q):</strong> Representation looking for relevant context.</li><li><strong>Key (K):</strong> Index representation matched against queries.</li><li><strong>Value (V):</strong> Content aggregated by attention weights.</li></ul><blockquote><strong>Exam Tip:</strong> Divide Q·Kᵀ by √d<sub>k</sub> to prevent vanishing softmax gradients.</blockquote>`
            },
            {
              id: 'nt2',
              title: 'Heuristic Search: A* Admissibility Proof',
              updated: '2 days ago',
              html: `<p>An A* heuristic <strong>h(n)</strong> is admissible if it never overestimates the true optimal cost to reach the goal: <code>h(n) ≤ h*(n)</code>.</p>`
            }
          ]
        },
        {
          id: 'sub2',
          code: 'CS 302',
          name: 'Operating Systems',
          semester: '1st Sem 2026',
          instructor: 'Prof. Mark Lee',
          units: 3,
          grade: 3.82,
          notes: [
            {
              id: 'nt3',
              title: 'CPU Scheduling & Banker’s Algorithm',
              updated: 'Yesterday',
              html: `<h3>Scheduling Criteria</h3><ul><li><strong>Turnaround Time:</strong> Completion − Arrival.</li><li><strong>Waiting Time:</strong> Turnaround − Burst Time.</li><li><strong>Round Robin:</strong> Uses fixed time quantum <em>q</em> for responsiveness.</li></ul>`
            }
          ]
        },
        {
          id: 'sub3',
          code: 'RES 401',
          name: 'CS Thesis & Research 1',
          semester: '2nd Sem 2026',
          instructor: 'Dr. Elena Cruz',
          units: 3,
          grade: 3.88,
          notes: [
            {
              id: 'nt4',
              title: 'Adviser Consultation & SUS Evaluation Scope',
              updated: '3 days ago',
              html: `<p>Measure undergraduate concept retention, System Usability Scale (SUS ≥ 85), and reduction in context-switching friction.</p>`
            }
          ]
        }
      ],
      wsStudyKit: buildStudyKitFromText(SAMPLE_DOCS.transformers.title, SAMPLE_DOCS.transformers.body, 'Standard'),
      wsStudyPeers: [
        { id: 'u1', name: 'Maren Maureen', initials: 'MM', topic: 'OS Finals Prep Room', status: 'Online' },
        { id: 'u2', name: 'Jung Jaehyun', initials: 'JJ', topic: 'Silent Thesis Writing Club', status: 'Focusing' },
        { id: 'u3', name: 'Kierra Culhane', initials: 'KC', topic: 'Software Eng Group 4', status: 'Online' },
        { id: 'u4', name: 'Ryan Herwinds', initials: 'RH', topic: 'Focus Timer • 45m Deep Work', status: 'Focusing' }
      ],
      wsCommunityNotes: [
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
          author: 'Dr. Claire Archive',
          likes: 215,
          likedByMe: true,
          bookmarked: true,
          summary: 'Thematic literature synthesis templates and in-text citation formatting rules.',
          content: `# APA 7th & RRL Synthesis\n\n- Group studies thematically by consensus, methodology, and empirical gap.\n- 1 Author: (Santos, 2025)\n- 2 Authors: (Santos & Lee, 2025)\n- 3+ Authors: (Santos et al., 2025)`
        }
      ],
      wsAiDoc: {
        docTitle: SAMPLE_DOCS.transformers.title,
        docText: SAMPLE_DOCS.transformers.body,
        coachStyle: 'Step-by-Step',
        chat: [
          {
            role: 'assistant',
            html: `<strong>Acadia AI Coach Ready</strong> — Grounded in <em>"${SAMPLE_DOCS.transformers.title}"</em>. Sync one of your lecture notes on the left or ask any question below.`
          }
        ]
      },
      wsThesis: {
        chapters: [
          { id: 'ch1', name: 'Chapter 1: Problem & Research Background', status: 'Approved', due: 'Completed', notes: 'Signed off by Dr. Elena Cruz.' },
          { id: 'ch2', name: 'Chapter 2: Review of Related Literature', status: 'For Adviser Review', due: 'Fri • 5:00 PM', notes: 'Synthesized 14 peer-reviewed studies.' },
          { id: 'ch3', name: 'Chapter 3: System Architecture & Methodology', status: 'Drafting', due: 'Next Wed', notes: 'Finalizing usability evaluation rubric.' },
          { id: 'ch4', name: 'Chapter 4: Results, Testing & Analysis', status: 'Not Started', due: 'Month End', notes: 'Awaiting pilot cohort sessions.' },
          { id: 'ch5', name: 'Chapter 5: Conclusion & Oral Defense', status: 'Not Started', due: 'Finals Week', notes: 'Prepare 15-minute defense deck.' }
        ]
      },
      wsFinance: {
        periodView: 'Monthly',
        monthlyBudgetCap: 11000,
        ledger: [
          { id: 'tx1', kind: 'allowance', title: 'Monthly Parent & Scholarship Stipend', category: 'Allowance', amount: 14500, date: '1st of Month' },
          { id: 'tx2', kind: 'expense', title: 'Campus Meal Plan & Study Cafes', category: 'Food', amount: 4200, date: 'This Month' },
          { id: 'tx3', kind: 'expense', title: 'LRT / Shuttle Commute Reload', category: 'Transportation', amount: 1650, date: 'This Month' },
          { id: 'tx4', kind: 'expense', title: 'Lab Manuals, Printing & Stationery', category: 'School Supplies', amount: 1320, date: 'Last Week' },
          { id: 'tx5', kind: 'expense', title: 'Dorm Wi-Fi & Personal Essentials', category: 'Personal', amount: 1250, date: 'Last Week' }
        ],
        tuitionTotal: 48000,
        installments: [
          { id: 'tu1', label: 'Enrollment Downpayment', due: 'Aug 15', amount: 15000, paid: true, ref: 'OR-88412' },
          { id: 'tu2', label: 'Prelims Installment #1', due: 'Sep 30', amount: 11000, paid: true, ref: 'OR-91045' },
          { id: 'tu3', label: 'Midterms Installment #2', due: 'Nov 15', amount: 11000, paid: false, ref: '' },
          { id: 'tu4', label: 'Finals Balance #3', due: 'Dec 18', amount: 11000, paid: false, ref: '' }
        ],
        groupFunds: {
          groupName: 'CS Capstone & Class Treasury (BSCS 3-A)',
          targetPerHead: 300,
          members: [
            { id: 'gm1', name: 'Claire Santos (You)', paid: true },
            { id: 'gm2', name: 'Maren Maureen', paid: true },
            { id: 'gm3', name: 'Jung Jaehyun', paid: true },
            { id: 'gm4', name: 'Kierra Culhane', paid: false },
            { id: 'gm5', name: 'Ryan Herwinds', paid: true }
          ],
          expenses: [
            { id: 'ge1', item: 'Thesis Manuscript Hardbound Printing', cost: 550 },
            { id: 'ge2', item: 'Seminar Snacks & Certificates', cost: 420 }
          ]
        }
      },
      wsCalcHistory: [
        { expr: '14500 - 8420', res: '6080' },
        { expr: '(94 + 89 + 96) / 3', res: '93' }
      ],
      notifications: [
        { id: 'n1', title: 'Maren invited you to "OS Finals Prep" Study Hub', time: '8 mins ago', unread: true, href: 'pages/notes.html#study-hub' },
        { id: 'n2', title: 'Daily Study Streak reached 12 days!', time: '1 hour ago', unread: true, href: 'pages/planner.html#focus' },
        { id: 'n3', title: 'Midterms Tuition Installment #2 due soon', time: 'Yesterday', unread: false, href: 'pages/finance.html#tuition' }
      ],
      registeredUsers: []
    };
  }

  let state = load();

  function applyTheme(themeId) {
    const valid = THEMES.some((t) => t.id === themeId) ? themeId : 'acadia-merged';
    document.documentElement.setAttribute('data-theme', valid);
    return valid;
  }

  function setTheme(themeId) {
    const valid = applyTheme(themeId);
    state.preferences.theme = valid;
    try {
      localStorage.setItem(THEME_KEY, valid);
    } catch (err) { /* ignore */ }
    save();
    window.dispatchEvent(new CustomEvent('acadia:themechange', { detail: { theme: valid } }));
    return valid;
  }

  applyTheme(state.preferences.theme || (function () {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return 'acadia-merged'; }
  })());

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      const def = getDefaultState();
      return {
        ...def,
        ...parsed,
        auth: { ...def.auth, ...(parsed.auth || {}) },
        user: { ...def.user, ...(parsed.user || {}) },
        preferences: { ...def.preferences, ...(parsed.preferences || {}) },
        stats: { ...def.stats, ...(parsed.stats || {}) },
        continueLearning: { ...def.continueLearning, ...(parsed.continueLearning || {}) },
        wsPomodoro: { ...def.wsPomodoro, ...(parsed.wsPomodoro || {}) },
        wsAiDoc: { ...def.wsAiDoc, ...(parsed.wsAiDoc || {}) },
        wsThesis: { ...def.wsThesis, ...(parsed.wsThesis || {}) },
        wsFinance: { ...def.wsFinance, ...(parsed.wsFinance || {}) }
      };
    } catch (err) {
      return getDefaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Could not persist Acadia state:', err);
    }
  }

  function getState() {
    return state;
  }

  function update(mutator) {
    mutator(state);
    save();
    return state;
  }

  function resetDemoData() {
    const keepAuth = state.auth.isAuthenticated;
    state = getDefaultState();
    state.auth.isAuthenticated = keepAuth;
    save();
    return state;
  }

  function getComputedMetrics() {
    const s = state;

    /* 1. Focus Target % (Terracotta) */
    const goalMins = Math.max(15, Number(s.preferences.dailyGoalMinutes) || 150);
    const loggedMins = Math.max(0, Number(s.stats.loggedStudyMinutes) || 0);
    const focusPct = Math.min(100, Math.round((loggedMins / goalMins) * 100));

    /* 2. Coursework % (Indigo) */
    const prios = s.priorities || [];
    const kb = s.wsKanbanTasks || [];
    const prioDone = prios.filter((p) => p.done).length;
    const kbDone = kb.filter((t) => t.status === 'done').length + kb.filter((t) => t.status === 'inprogress').length * 0.5;
    const totalTasks = prios.length + kb.length;
    const courseworkPct = totalTasks > 0
      ? Math.min(100, Math.max(20, Math.round(((prioDone + kbDone) / totalTasks) * 100)))
      : 86;

    /* 3. AI Study Kits % (Violet) */
    const cards = (s.wsStudyKit && s.wsStudyKit.flashcards) || [];
    const masteredCards = cards.filter((c) => c.mastered).length;
    const cardPct = cards.length > 0 ? Math.round((masteredCards / cards.length) * 100) : 78;
    const quizPct = typeof s.wsStudyKit?.lastQuizPct === 'number' ? s.wsStudyKit.lastQuizPct : 84;
    const studyKitPct = Math.min(100, Math.max(25, Math.round(cardPct * 0.5 + quizPct * 0.5)));

    /* 4. Thesis Milestones % (Teal) */
    const chapters = (s.wsThesis && s.wsThesis.chapters) || [];
    const statusWeights = {
      Approved: 1,
      'For Adviser Review': 0.75,
      'Revision Needed': 0.55,
      Drafting: 0.4,
      'Not Started': 0.05
    };
    const thesisPct = chapters.length > 0
      ? Math.min(100, Math.round((chapters.reduce((a, c) => a + (statusWeights[c.status] ?? 0.2), 0) / chapters.length) * 100))
      : 68;

    /* 5. Weighted GPA from Subjects */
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
    const computedGpa = totalUnits > 0 ? (weightedSum / totalUnits).toFixed(2) : '3.88';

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
      allowance,
      expenses,
      netSavings,
      pendingPriorities,
      completedPriorities: prioDone,
      pendingKanban,
      activeTasksTotal
    };
  }

  function getSearchIndex(basePath) {
    const prefix = basePath === '..' ? '../' : '';
    const items = [
      { title: 'Home Dashboard', category: 'Overview', href: `${prefix}dashboard.html`, keywords: 'overview kpi mastery calendar priorities' },
      { title: 'Subjects & Notes', category: 'Study Hub & Notes', href: `${prefix}pages/notes.html`, keywords: 'courses gpa notes lecture editor' },
      { title: '3D Flashcards', category: 'Study Hub & Notes', href: `${prefix}pages/notes.html#flashcards`, keywords: 'active recall deck spaced repetition' },
      { title: 'Study Hub & Peers', category: 'Study Hub & Notes', href: `${prefix}pages/notes.html#study-hub`, keywords: 'peers online study rooms community library' },
      { title: 'Planner & Calendar', category: 'Academic Productivity', href: `${prefix}pages/planner.html`, keywords: 'schedule deadlines calendar monthly' },
      { title: 'Kanban Task Board', category: 'Academic Productivity', href: `${prefix}pages/planner.html#kanban`, keywords: 'tasks todo assignments exams' },
      { title: 'Focus Timer (Pomodoro)', category: 'Academic Productivity', href: `${prefix}pages/planner.html#focus`, keywords: 'pomodoro study streak ambient audio' },
      { title: 'Budget & Expense Tracker', category: 'Student Life & Finance', href: `${prefix}pages/finance.html`, keywords: 'allowance spending savings ledger cap' },
      { title: 'Tuition & Class Finances', category: 'Student Life & Finance', href: `${prefix}pages/finance.html#tuition`, keywords: 'installments treasury contributions' },
      { title: 'Student Calculator', category: 'Student Life & Finance', href: `${prefix}pages/finance.html#calculator`, keywords: 'scientific grade calculator split bill' },
      { title: 'AI Assistant & Doc Q&A', category: 'AI Academic Workspace', href: `${prefix}pages/ai-coach.html`, keywords: 'ai tutor document question socratic' },
      { title: 'AI Study Kits & Quizzes', category: 'AI Academic Workspace', href: `${prefix}pages/ai-coach.html#study-kit`, keywords: 'quiz summary reviewer generate' },
      { title: 'Speaking & Defense Coach', category: 'AI Academic Workspace', href: `${prefix}pages/ai-coach.html#speaking`, keywords: 'impromptu pacing filler speech rehearsal' }
    ];

    (state.wsSubjects || []).forEach((sub) => {
      (sub.notes || []).forEach((nt) => {
        items.push({
          title: `${sub.code}: ${nt.title}`,
          category: 'Saved Lecture Note',
          href: `${prefix}pages/notes.html`,
          keywords: `${sub.name} ${nt.title}`
        });
      });
    });

    return items;
  }

  return {
    THEMES,
    SAMPLE_DOCS,
    buildStudyKitFromText,
    getState,
    update,
    save,
    resetDemoData,
    applyTheme,
    setTheme,
    getComputedMetrics,
    getSearchIndex
  };
})();
