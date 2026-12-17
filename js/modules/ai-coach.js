/* ==========================================================================
   AI ACADEMIC WORKSPACE MODULE — Strictly Aligned to Spec B.3
   AI Learning Assistant, Doc Q&A, Summary/Flashcard/Quiz/Reviewer Generators,
   AI Speech Coach (Reporting & Impromptu) & AI Reading Coach
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  Shell.init({
    basePath: '..',
    activePage: 'ai-coach',
    breadcrumb: 'Workspaces',
    pageTitle: 'AI Academic Workspace'
  });

  const root = document.getElementById('ai-coach-root');
  if (!root) return;

  const REPORTING_PROMPTS = [
    'Present your group’s project architecture and justify why your design choices solve the core problem in under 2 minutes.',
    'Report the key findings of your latest lab or case study clearly to classmates without reading word-for-word from slides.',
    'Defend your evaluation methodology, sample size, and main limitation concisely during classroom Q&A.'
  ];

  const IMPROMPTU_PROMPTS = [
    'Should universities allow open-book AI-assisted exams for problem-solving courses?',
    'What single study system made the biggest measurable impact on your academic productivity?',
    'Explain the difference between correlation and causation using an everyday student example.',
    'Is asynchronous online collaboration more effective than in-person group study sessions?',
    'How should students balance academic specialization with cross-disciplinary creative skills?',
    'Why is structured note-taking more effective than passive rereading before finals?'
  ];

  const READING_PASSAGES = [
    {
      id: 'rd-1',
      title: 'Attention Mechanisms in Modern Neural Architectures',
      subject: 'Computer Science',
      text: 'Transformer models process entire sequences simultaneously by computing scaled dot-product attention across every token pair. Unlike recurrent architectures that compress historical context sequentially, multi-head self-attention preserves long-range dependencies while accelerating parallel training across specialized hardware accelerators.',
      vocab: [
        { word: 'simultaneously', guide: 'sy-mul-TAY-nee-us-lee' },
        { word: 'architectures', guide: 'AR-ki-tek-cherz' },
        { word: 'sequentially', guide: 'si-KWEN-shul-ee' },
        { word: 'dependencies', guide: 'di-PEN-den-seez' }
      ],
      questions: [
        {
          q: 'How do Transformer models differ from recurrent architectures when handling sequence context?',
          options: ['They process tokens simultaneously using self-attention instead of sequentially', 'They eliminate token embeddings completely', 'They only work on single-sentence inputs'],
          correct: 0
        },
        {
          q: 'What key training advantage does multi-head self-attention provide?',
          options: ['Manual feature labeling', 'Accelerated parallel training while preserving long-range dependencies', 'Zero memory requirements'],
          correct: 1
        }
      ]
    },
    {
      id: 'rd-2',
      title: 'Deadlock Prevention & Safe Execution States',
      subject: 'Operating Systems',
      text: 'In multiprogramming environments, deadlock arises when competing processes hold exclusive resources while waiting indefinitely for allocations held by peers. Avoidance algorithms such as Banker’s Algorithm simulate each resource request before approval, verifying that a safe execution sequence still exists for every active process.',
      vocab: [
        { word: 'multiprogramming', guide: 'mul-tee-PROH-gram-ing' },
        { word: 'indefinitely', guide: 'in-DEF-uh-nit-lee' },
        { word: 'allocations', guide: 'al-uh-KAY-shunz' },
        { word: 'algorithms', guide: 'AL-guh-rith-umz' }
      ],
      questions: [
        {
          q: 'When does a deadlock occur according to the passage?',
          options: ['When CPU utilization reaches 50%', 'When processes hold exclusive resources while waiting indefinitely for peers', 'When a process terminates normally'],
          correct: 1
        },
        {
          q: 'What does Banker’s Algorithm verify prior to approving a resource request?',
          options: ['That a safe execution sequence still exists for all active processes', 'That no files are open on disk', 'That only one user is logged in'],
          correct: 0
        }
      ]
    },
    {
      id: 'rd-3',
      title: 'Cognitive Load & Active Recall Retention',
      subject: 'Educational Psychology',
      text: 'Empirical studies demonstrate that spaced retrieval practice strengthens neural consolidation significantly more than massed rereading. When learners actively reconstruct explanations from memory, metacognitive calibration improves, allowing students to identify conceptual gaps well before summative examinations.',
      vocab: [
        { word: 'empirical', guide: 'em-PEER-i-kul' },
        { word: 'consolidation', guide: 'kun-sol-i-DAY-shun' },
        { word: 'metacognitive', guide: 'met-uh-KOG-ni-tiv' },
        { word: 'summative', guide: 'SUM-uh-tiv' }
      ],
      questions: [
        {
          q: 'Which technique strengthens neural consolidation more effectively than massed rereading?',
          options: ['Spaced retrieval practice', 'Highlighting every sentence', 'Cramming the night before'],
          correct: 0
        },
        {
          q: 'What benefit comes from improved metacognitive calibration?',
          options: ['Faster handwriting speed', 'Identifying conceptual gaps well before summative examinations', 'Eliminating the need for notes'],
          correct: 1
        }
      ]
    }
  ];

  const FILLER_REGEX = /\b(um|uh|like|basically|actually|literally|you know|sort of|kind of)\b/gi;
  const PRONOUNCE_DICTIONARY = [
    { word: 'methodology', guide: 'meth-uh-DOL-uh-jee' },
    { word: 'architecture', guide: 'AR-ki-tek-cher' },
    { word: 'algorithm', guide: 'AL-guh-rith-um' },
    { word: 'optimization', guide: 'op-tuh-mi-ZAY-shun' },
    { word: 'synchronization', guide: 'sing-kruh-ni-ZAY-shun' },
    { word: 'evaluation', guide: 'i-val-yoo-AY-shun' },
    { word: 'simultaneously', guide: 'sy-mul-TAY-nee-us-lee' },
    { word: 'hypothesis', guide: 'hy-POTH-uh-sis' },
    { word: 'implementation', guide: 'im-pluh-men-TAY-shun' },
    { word: 'productivity', guide: 'proh-duk-TIV-i-tee' }
  ];

  let activeTab = resolveTabFromHash();
  let activeGenTab = window.location.hash === '#flashcards' ? 'flashcards' : 'summary';

  /* Flashcard local UI state */
  let fcIndex = 0;
  let fcFlipped = false;

  /* Quiz state */
  let quizSelections = {};
  let quizGraded = false;

  /* Speech & Reading Coach local state */
  let coachMode = 'reporting'; // reporting | impromptu | reading
  let reportPromptIdx = 0;
  let impromptuPromptIdx = 0;
  let prepDurationSec = 30;
  let responseDurationSec = 90;
  let coachPhase = 'idle'; // idle | prep | speak | done
  let phaseRemainingSec = 0;
  let speakElapsedSec = 42;
  let speakTranscript = 'Good afternoon everyone. Today I am reporting our core methodology and architecture findings. Um, during our evaluation, students reduced context switching and, like, improved weekly recall scores by 18 percent.';
  let coachTimerId = null;
  let recognition = null;

  /* Reading Coach state */
  let activePassageIdx = 0;
  let readingRunning = false;
  let readingElapsedSec = 0;
  let readingTimerId = null;
  let readingDone = false;
  let readingAnswers = {};
  let readingGraded = false;

  function resolveTabFromHash() {
    const h = window.location.hash;
    if (h === '#study-kit' || h === '#flashcards' || h === '#quiz' || h === '#reviewer') return 'study-kit';
    if (h === '#speaking' || h === '#reading') return 'speaking';
    return 'qa';
  }

  function setTab(tab, subGen) {
    stopAllTimers();
    activeTab = tab;
    if (subGen) activeGenTab = subGen;
    const targetHash = tab === 'qa' ? '' : (tab === 'study-kit' ? (subGen === 'flashcards' ? '#flashcards' : '#study-kit') : '#speaking');
    if (window.location.hash !== targetHash) {
      history.replaceState(null, '', targetHash || window.location.pathname);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    render();
  }

  window.addEventListener('hashchange', () => {
    const next = resolveTabFromHash();
    if (window.location.hash === '#flashcards') activeGenTab = 'flashcards';
    else if (window.location.hash === '#quiz') activeGenTab = 'quiz';
    else if (window.location.hash === '#reviewer') activeGenTab = 'reviewer';
    if (window.location.hash === '#reading') coachMode = 'reading';
    if (next !== activeTab) {
      stopAllTimers();
      activeTab = next;
      render();
    }
  });

  function stopAllTimers() {
    if (coachTimerId) {
      clearInterval(coachTimerId);
      coachTimerId = null;
    }
    if (readingTimerId) {
      clearInterval(readingTimerId);
      readingTimerId = null;
    }
    readingRunning = false;
    if (coachPhase === 'prep' || coachPhase === 'speak') coachPhase = 'idle';
    if (recognition) {
      try { recognition.stop(); } catch (err) { /* noop */ }
      recognition = null;
    }
  }

  function render() {
    const quota = Store.getAiQuota();
    const curPlan = Store.getCurrentPlan();
    const quotaLabel = quota.unlimited ? '∞ Unlimited Pro AI' : `${quota.remaining} / ${quota.limit} AI Credits Left`;

    root.innerHTML = `
      <div class="ws-command-bar">
        <div class="ws-title-block">
          <div class="ws-title-meta">
            <span class="badge ${quota.exhausted ? 'badge-expense' : 'badge-academics'}">${quotaLabel}</span>
            <span class="badge badge-neutral">${Utils.esc(curPlan.name)}</span>
          </div>
          <h2>Guided Learning, Study Kits &amp; Fluency Practice</h2>
          <p>Ask questions on uploaded lessons, generate structured review materials, or rehearse presentations and reading with live feedback.</p>
        </div>

        <div class="ws-tabs-bar" role="tablist" aria-label="AI Academic Workspace sections">
          <button type="button" class="ws-tab-btn ${activeTab === 'qa' ? 'active' : ''}" data-ai-tab="qa" role="tab" aria-selected="${activeTab === 'qa'}">AI Assistant &amp; Doc Q&amp;A</button>
          <button type="button" class="ws-tab-btn ${activeTab === 'study-kit' ? 'active' : ''}" data-ai-tab="study-kit" role="tab" aria-selected="${activeTab === 'study-kit'}">Summary, Cards, Quiz &amp; Reviewer</button>
          <button type="button" class="ws-tab-btn ${activeTab === 'speaking' ? 'active' : ''}" data-ai-tab="speaking" role="tab" aria-selected="${activeTab === 'speaking'}">Speech &amp; Reading Coach ${!Store.hasAccess('ai_speech_reading') ? '<span class="tab-lock-pill">🔒 Pro</span>' : ''}</button>
        </div>
      </div>

      <div id="ai-tab-body"></div>
    `;

    root.querySelectorAll('[data-ai-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-ai-tab')));
    });

    const body = document.getElementById('ai-tab-body');
    if (activeTab === 'qa') renderQaTab(body);
    else if (activeTab === 'study-kit') renderGeneratorsTab(body);
    else renderSpeechReadingTab(body);
  }

  /* ========================================================================
     TAB 1: AI LEARNING ASSISTANT & DOCUMENT-BASED Q&A
     ======================================================================== */
  function buildGroundedReply(prompt, docTitle, docText, style) {
    const clean = (docText || '').replace(/\s+/g, ' ').trim();
    const sentences = clean.split(/(?<=[.!?])\s+/).filter((s) => s.length > 15);
    const terms = prompt.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 3);

    const scored = sentences.map((sent) => {
      const low = sent.toLowerCase();
      let score = 0;
      terms.forEach((t) => { if (low.includes(t)) score += 2; });
      return { sent, score };
    }).sort((a, b) => b.score - a.score);

    const best = scored.length > 0 ? scored[0].sent : 'Upload a file, sync a Personal Note, or paste study text on the left to ground Q&A in your exact material.';
    const second = scored.length > 1 ? scored[1].sent : '';

    if (style === 'Concise') {
      return `
        <strong>Concise Explanation (${Utils.esc(docTitle)}):</strong><br/>
        ${Utils.esc(best)}
        <div class="chat-cite-box"><strong>Document Excerpt:</strong> "${Utils.esc(best)}"</div>
      `;
    }

    if (style === 'Socratic') {
      return `
        <strong>Guided Socratic Check:</strong> Look closely at this statement from <em>${Utils.esc(docTitle)}</em>:<br/>
        "${Utils.esc(best)}"<br/><br/>
        <strong>Try This First:</strong> In your own words, what problem would occur if this principle were removed? Share your guess and I will guide you step by step.
      `;
    }

    return `
      <strong>Guided Problem-Solving Breakdown (${Utils.esc(docTitle)}):</strong>
      <ol style="margin:6px 0 6px 18px;display:flex;flex-direction:column;gap:4px;">
        <li><strong>Identify Core Concept:</strong> ${Utils.esc(best)}</li>
        ${second ? `<li><strong>Connect Supporting Rule:</strong> ${Utils.esc(second)}</li>` : ''}
        <li><strong>Apply &amp; Verify:</strong> Test yourself by turning this material into Flashcards, a Practice Quiz, or a full Exam Reviewer in the Generators tab.</li>
      </ol>
      <div class="chat-cite-box"><strong>Grounded Source:</strong> ${Utils.esc(docTitle)}</div>
    `;
  }

  function renderQaTab(container) {
    const state = Store.getState();
    const ai = state.wsAiDoc;
    const subjects = state.wsSubjects || [];

    const noteOptions = [];
    subjects.forEach((sub) => {
      (sub.notes || []).forEach((nt) => {
        noteOptions.push({ id: `${sub.id}::${nt.id}`, label: `${sub.code} — ${nt.title}`, title: `${sub.code}: ${nt.title}`, html: nt.html });
      });
    });

    container.innerHTML = `
      <div class="ai-qa-grid">
        <!-- Left: Uploaded / Synced Material + Guided Problem-Solving Workflows -->
        <div class="ai-left-stack">
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Uploaded Learning Material</h3>
              <label class="btn btn-secondary btn-xs" style="cursor:pointer;">
                ${Utils.icon('upload', 14)} Upload .txt / .md
                <input id="doc-upload-input" type="file" accept=".txt,.md,.csv,text/plain,text/markdown" class="hidden" />
              </label>
            </div>

            <div class="doc-sync-row">
              <select id="sync-note-select" class="form-select" aria-label="Sync from Personal Notes">
                ${noteOptions.length > 0
                  ? noteOptions.map((o) => `<option value="${Utils.esc(o.id)}">${Utils.esc(o.label)}</option>`).join('')
                  : '<option value="">No Personal Notes yet</option>'}
              </select>
              <button type="button" id="sync-note-btn" class="btn btn-secondary btn-sm">Sync Personal Note</button>
            </div>

            <div class="doc-preset-strip">
              <span class="optional-tag">Sample Materials:</span>
              <button type="button" class="tool-chip-btn" data-sample-doc="transformers">Transformers &amp; Attention</button>
              <button type="button" class="tool-chip-btn" data-sample-doc="deadlocks">OS Deadlocks</button>
            </div>

            <div class="form-group" style="margin-bottom:8px;">
              <label class="form-label" for="ai-doc-title">Document Title</label>
              <input id="ai-doc-title" type="text" class="form-input" value="${Utils.esc(ai.docTitle)}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="ai-doc-text">Document Content (for Q&amp;A &amp; Generators)</label>
              <textarea id="ai-doc-text" class="form-textarea doc-textarea">${Utils.esc(ai.docText)}</textarea>
            </div>

            <div class="ai-quick-gen-grid">
              <button type="button" class="btn btn-secondary btn-sm" data-launch-gen="summary">Generate Summary →</button>
              <button type="button" class="btn btn-secondary btn-sm" data-launch-gen="flashcards">Generate Flashcards →</button>
              <button type="button" class="btn btn-secondary btn-sm" data-launch-gen="quiz">Generate Practice Quiz →</button>
              <button type="button" class="btn btn-primary btn-sm" data-launch-gen="reviewer">Generate Full Reviewer →</button>
            </div>
          </section>

          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Guided Problem-Solving Modes</h3>
              <span class="badge badge-academics">Personalized Tutor</span>
            </div>
            <p class="optional-tag">Pick a guided academic workflow to work through difficult lessons step by step.</p>
            <div class="ai-guided-list">
              <button type="button" class="ai-guided-btn" data-guided-prompt="Break down the most complex concept in this material into simple steps with an analogy.">
                <div>
                  <strong>Guided Concept Explainer</strong>
                  <span>Simplify dense definitions using intuitive analogies</span>
                </div>
                <span class="badge badge-brand">Ask</span>
              </button>
              <button type="button" class="ai-guided-btn" data-guided-prompt="Walk me through a step-by-step practice problem based on this document without giving away the final answer immediately.">
                <div>
                  <strong>Step-by-Step Problem Solver</strong>
                  <span>Work through derivations &amp; logic one hint at a time</span>
                </div>
                <span class="badge badge-brand">Solve</span>
              </button>
              <button type="button" class="ai-guided-btn" data-guided-prompt="List the top 3 exam traps and misconceptions students make on this topic.">
                <div>
                  <strong>Exam Misconception Check</strong>
                  <span>Catch common grading mistakes before quizzes</span>
                </div>
                <span class="badge badge-brand">Check</span>
              </button>
            </div>
          </section>
        </div>

        <!-- Right: AI Learning Assistant & Document-Based Q&A Chat -->
        <section class="surface-card widget-card ai-chat-card">
          <div class="section-header-row">
            <div>
              <h3 class="section-title">AI Learning Assistant &amp; Document Q&amp;A</h3>
              <span class="optional-tag">Grounded in "${Utils.esc(ai.docTitle)}"</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="filter-pills" aria-label="Explanation style">
                ${['Step-by-Step', 'Concise', 'Socratic'].map((st) => `
                  <button type="button" class="filter-pill ${ai.coachStyle === st ? 'active' : ''}" data-coach-style="${st}">${st}</button>
                `).join('')}
              </div>
              <button type="button" id="clear-ai-chat-btn" class="btn btn-ghost btn-xs">Clear</button>
            </div>
          </div>

          <div class="ai-prompt-chips">
            <button type="button" class="tool-chip-btn" data-quick-ask="Explain the main idea of this uploaded material clearly">Explain Main Idea</button>
            <button type="button" class="tool-chip-btn" data-quick-ask="How do the key mechanisms in this document connect together?">Connect Concepts</button>
            <button type="button" class="tool-chip-btn" data-quick-ask="Give me a guided check question from this lesson">Concept Check</button>
            <button type="button" class="tool-chip-btn" data-quick-ask="What formulas or core rules must I memorize from this document?">Key Rules</button>
          </div>

          <div id="ai-chat-feed" class="ai-chat-feed">
            ${(ai.chat || []).map((msg) => `
              <div class="chat-bubble ${msg.role}">${msg.html}</div>
            `).join('')}
          </div>

          <form id="ai-chat-form" class="ai-chat-form">
            <input id="ai-chat-input" type="text" class="form-input" placeholder="Ask a question about your uploaded document or paste a problem to solve..." required />
            <button type="submit" class="btn btn-primary">Ask AI</button>
          </form>
        </section>
      </div>
    `;

    const feed = document.getElementById('ai-chat-feed');
    if (feed) feed.scrollTop = feed.scrollHeight;

    const docTitleEl = document.getElementById('ai-doc-title');
    const docTextEl = document.getElementById('ai-doc-text');
    const saveDocContext = () => {
      Store.update((s) => {
        s.wsAiDoc.docTitle = (docTitleEl ? docTitleEl.value.trim() : '') || 'Untitled Material';
        s.wsAiDoc.docText = docTextEl ? docTextEl.value.trim() : '';
      });
    };
    if (docTitleEl) docTitleEl.addEventListener('change', saveDocContext);
    if (docTextEl) docTextEl.addEventListener('change', saveDocContext);

    const syncBtn = document.getElementById('sync-note-btn');
    if (syncBtn) {
      syncBtn.addEventListener('click', () => {
        const sel = document.getElementById('sync-note-select').value;
        const found = noteOptions.find((o) => o.id === sel);
        if (!found) return;
        const tmp = document.createElement('div');
        tmp.innerHTML = found.html || '';
        const plain = (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
        Store.update((s) => {
          s.wsAiDoc.docTitle = found.title;
          s.wsAiDoc.docText = plain || found.title;
          s.wsAiDoc.chat.push({
            role: 'assistant',
            html: `<strong>Synced Personal Note:</strong> Loaded <em>"${Utils.esc(found.title)}"</em>. Ready for Document-Based Q&amp;A and Study Generators.`
          });
        });
        Utils.showToast(`Synced "${found.title}"`);
        renderQaTab(container);
      });
    }

    const uploadEl = document.getElementById('doc-upload-input');
    if (uploadEl) {
      uploadEl.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result || '').trim();
          if (!text) return;
          Store.update((s) => {
            s.wsAiDoc.docTitle = file.name.replace(/\.(txt|md|csv)$/i, '');
            s.wsAiDoc.docText = text;
            s.wsAiDoc.chat.push({
              role: 'assistant',
              html: `<strong>Uploaded Material:</strong> Loaded <em>"${Utils.esc(file.name)}"</em> (${text.split(/\s+/).length} words). Ask anything about it!`
            });
          });
          Utils.showToast(`Uploaded "${file.name}"`);
          renderQaTab(container);
        };
        reader.readAsText(file);
      });
    }

    container.querySelectorAll('[data-sample-doc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sample = Store.SAMPLE_DOCS[btn.getAttribute('data-sample-doc')];
        if (!sample) return;
        Store.update((s) => {
          s.wsAiDoc.docTitle = sample.title;
          s.wsAiDoc.docText = sample.body;
        });
        Utils.showToast(`Loaded "${sample.title}"`);
        renderQaTab(container);
      });
    });

    container.querySelectorAll('[data-launch-gen]').forEach((btn) => {
      btn.addEventListener('click', () => {
        saveDocContext();
        const targetGen = btn.getAttribute('data-launch-gen');
        const cur = Store.getState().wsAiDoc;
        Store.update((s) => {
          s.wsStudyKit = Store.buildStudyKitFromText(cur.docTitle, cur.docText, s.wsStudyKit.difficulty || 'Standard');
          s.continueLearning.subject = cur.docTitle;
        });
        fcIndex = 0;
        fcFlipped = false;
        quizSelections = {};
        quizGraded = false;
        Utils.showToast(`Generated fresh ${targetGen} from "${cur.docTitle}"`);
        setTab('study-kit', targetGen);
      });
    });

    container.querySelectorAll('[data-coach-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.update((s) => { s.wsAiDoc.coachStyle = btn.getAttribute('data-coach-style'); });
        renderQaTab(container);
      });
    });

    const askQuestion = (qText) => {
      const q = (qText || '').trim();
      if (!q) return;
      saveDocContext();
      const creditRes = Store.consumeAiCredit();
      if (!creditRes.ok) {
        Utils.showToast('0 Free AI credits left this month — upgrade to Acadia Plus or Pro!');
        Shell.openUpgradeModal('plus');
        return;
      }
      Store.update((s) => {
        s.wsAiDoc.chat.push({ role: 'user', html: Utils.esc(q) });
        const reply = buildGroundedReply(q, s.wsAiDoc.docTitle || 'Study Material', s.wsAiDoc.docText, s.wsAiDoc.coachStyle);
        s.wsAiDoc.chat.push({ role: 'assistant', html: reply });
      });
      window.dispatchEvent(new CustomEvent('acadia:statechange'));
      render();
    };

    container.querySelectorAll('[data-quick-ask]').forEach((btn) => {
      btn.addEventListener('click', () => askQuestion(btn.getAttribute('data-quick-ask')));
    });

    container.querySelectorAll('[data-guided-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => askQuestion(btn.getAttribute('data-guided-prompt')));
    });

    const chatForm = document.getElementById('ai-chat-form');
    if (chatForm) {
      chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        askQuestion(document.getElementById('ai-chat-input').value);
      });
    }

    const clearChatBtn = document.getElementById('clear-ai-chat-btn');
    if (clearChatBtn) {
      clearChatBtn.addEventListener('click', () => {
        Store.update((s) => {
          s.wsAiDoc.chat = [{
            role: 'assistant',
            html: `<strong>Session Cleared.</strong> Ask any question grounded in <em>"${Utils.esc(s.wsAiDoc.docTitle)}"</em>.`
          }];
        });
        renderQaTab(container);
      });
    }
  }

  /* ========================================================================
     TAB 2: AI SUMMARY, FLASHCARD, QUIZ & REVIEWER GENERATORS
     ======================================================================== */
  function buildStructuredReviewer(kit) {
    const bullets = kit.summaryBullets || [];
    const cards = kit.flashcards || [];
    const quiz = kit.quiz || [];
    const words = (kit.sourceText || '').replace(/[^a-zA-Z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length >= 6);
    const uniqueTerms = Array.from(new Set(words.map((w) => w.toLowerCase()))).slice(0, 6);

    return {
      overview: `Structured exam reviewer compiled from "${kit.title}" (${kit.difficulty || 'Standard'} rigor). Covers ${bullets.length} primary takeaways, ${cards.length} recall prompts, and ${quiz.length} practice checks.`,
      takeaways: bullets,
      concepts: cards.map((c, idx) => ({
        term: uniqueTerms[idx] ? uniqueTerms[idx].replace(/^\w/, (ch) => ch.toUpperCase()) : `Core Concept ${idx + 1}`,
        question: c.front,
        explanation: c.back
      })),
      likelyQuestions: [
        `Compare and contrast the central mechanism in "${kit.title}" with an alternative approach.`,
        `Explain step by step how "${bullets[0] || kit.title}" impacts real-world performance or outcomes.`,
        `Identify one limitation or edge case mentioned in your study material and propose how to mitigate it.`
      ]
    };
  }

  function renderGeneratorsTab(container) {
    const kit = Store.getState().wsStudyKit;
    const cards = kit.flashcards || [];
    const mastered = cards.filter((c) => c.mastered).length;
    const quiz = kit.quiz || [];

    container.innerHTML = `
      <!-- Source Input & Difficulty Bar -->
      <section class="surface-card widget-card kit-gen-card">
        <div class="section-header-row">
          <h3 class="section-title">Academic Material Source</h3>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <label class="btn btn-secondary btn-xs" style="cursor:pointer;">
              ${Utils.icon('upload', 13)} Upload Material
              <input id="kit-file-upload" type="file" accept=".txt,.md,text/plain,text/markdown" class="hidden" />
            </label>
            <span class="badge badge-brand">Last Quiz: ${kit.lastQuizPct || 0}%</span>
            <span class="badge badge-academics">${mastered}/${cards.length} Cards Mastered</span>
          </div>
        </div>

        <form id="kit-gen-form">
          <div class="kit-gen-grid">
            <div class="form-group">
              <label class="form-label" for="kit-title-inp">Topic / Lesson Title</label>
              <input id="kit-title-inp" type="text" class="form-input" value="${Utils.esc(kit.title)}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="kit-diff-sel">Quiz Difficulty Level</label>
              <select id="kit-diff-sel" class="form-select">
                ${['Easy', 'Standard', 'Challenging'].map((d) => `
                  <option value="${d}" ${(kit.difficulty === d || (d === 'Easy' && kit.difficulty === 'Foundational') || (d === 'Challenging' && kit.difficulty === 'Exam Rigor')) ? 'selected' : ''}>${d}</option>
                `).join('')}
              </select>
            </div>
            <button type="submit" class="btn btn-cta-gradient">Generate All Study Tools</button>
          </div>
          <div class="form-group">
            <label class="form-label" for="kit-source-inp">Uploaded / Pasted Academic Content</label>
            <textarea id="kit-source-inp" class="form-textarea" rows="3" placeholder="Paste lecture notes, chapters, or uploaded study text...">${Utils.esc(kit.sourceText)}</textarea>
          </div>
        </form>
      </section>

      <!-- 4 Dedicated Generator Sub-Tabs -->
      <div class="gen-subtabs-bar" role="tablist" aria-label="AI Study Generators">
        <button type="button" class="gen-subtab-btn ${activeGenTab === 'summary' ? 'active' : ''}" data-gen-tab="summary">
          ${Utils.icon('document', 15)} AI Summary Generator
        </button>
        <button type="button" class="gen-subtab-btn ${activeGenTab === 'flashcards' ? 'active' : ''}" data-gen-tab="flashcards">
          ${Utils.icon('flashcard', 15)} AI Flashcard Generator (${cards.length}) ${!Store.hasAccess('ai_flashcards') ? '<span class="tab-lock-pill">🔒 Plus</span>' : ''}
        </button>
        <button type="button" class="gen-subtab-btn ${activeGenTab === 'quiz' ? 'active' : ''}" data-gen-tab="quiz">
          ${Utils.icon('checkCircle', 15)} AI Quiz Generator (${quiz.length}) ${!Store.hasAccess('ai_quiz') ? '<span class="tab-lock-pill">🔒 Plus</span>' : ''}
        </button>
        <button type="button" class="gen-subtab-btn ${activeGenTab === 'reviewer' ? 'active' : ''}" data-gen-tab="reviewer">
          ${Utils.icon('bookOpen', 15)} AI Reviewer Generator ${!Store.hasAccess('ai_reviewer') ? '<span class="tab-lock-pill">🔒 Plus</span>' : ''}
        </button>
      </div>

      <div id="gen-subtab-body"></div>
    `;

    /* Bind source file upload */
    const fileInp = document.getElementById('kit-file-upload');
    if (fileInp) {
      fileInp.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const txt = String(reader.result || '').trim();
          if (!txt) return;
          const cleanTitle = file.name.replace(/\.(txt|md)$/i, '');
          Store.update((s) => {
            s.wsStudyKit = Store.buildStudyKitFromText(cleanTitle, txt, s.wsStudyKit.difficulty || 'Standard');
            s.wsAiDoc.docTitle = cleanTitle;
            s.wsAiDoc.docText = txt;
          });
          fcIndex = 0;
          fcFlipped = false;
          quizSelections = {};
          quizGraded = false;
          Utils.showToast(`Generated Study Kits from "${file.name}"`);
          renderGeneratorsTab(container);
        };
        reader.readAsText(file);
      });
    }

    /* Bind Regenerate All */
    const genForm = document.getElementById('kit-gen-form');
    if (genForm) {
      genForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('kit-title-inp').value.trim();
        const diff = document.getElementById('kit-diff-sel').value;
        const src = document.getElementById('kit-source-inp').value.trim();
        if (!src) { Utils.showToast('Paste or upload study notes first!'); return; }
        const creditRes = Store.consumeAiCredit();
        if (!creditRes.ok) {
          Utils.showToast('0 AI credits left — upgrade to Acadia Plus or Pro!');
          Shell.openUpgradeModal('plus');
          return;
        }
        Store.update((s) => {
          s.wsStudyKit = Store.buildStudyKitFromText(title, src, diff);
          s.wsAiDoc.docTitle = title;
          s.wsAiDoc.docText = src;
          s.continueLearning.subject = title || s.continueLearning.subject;
          s.continueLearning.progress = Math.max(s.continueLearning.progress || 0, 15);
        });
        fcIndex = 0;
        fcFlipped = false;
        quizSelections = {};
        quizGraded = false;
        Utils.showToast(`Generated study tools for "${title}"!`);
        window.dispatchEvent(new CustomEvent('acadia:statechange'));
        render();
      });
    }

    /* Bind Sub-tabs */
    container.querySelectorAll('[data-gen-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeGenTab = btn.getAttribute('data-gen-tab');
        renderGeneratorsTab(container);
      });
    });

    const subBody = document.getElementById('gen-subtab-body');
    if (activeGenTab === 'summary') {
      renderSummaryPanel(subBody, kit);
    } else if (activeGenTab === 'flashcards') {
      if (!Store.hasAccess('ai_flashcards')) {
        subBody.innerHTML = Shell.renderLockGate({
          featureKey: 'ai_flashcards',
          title: 'AI 3D Flashcard Generator',
          description: 'Auto-generate interactive 3D recall flashcards from uploaded notes and sync mastery directly to your Dashboard.'
        });
        Shell.bindLockGateActions(subBody);
      } else {
        renderFlashcardsPanel(subBody, kit);
      }
    } else if (activeGenTab === 'quiz') {
      if (!Store.hasAccess('ai_quiz')) {
        subBody.innerHTML = Shell.renderLockGate({
          featureKey: 'ai_quiz',
          title: 'AI Practice Quiz Generator',
          description: 'Generate graded multiple-choice practice exams with customizable Easy, Standard, and Challenging difficulty levels.'
        });
        Shell.bindLockGateActions(subBody);
      } else {
        renderQuizPanel(subBody, kit);
      }
    } else {
      if (!Store.hasAccess('ai_reviewer')) {
        subBody.innerHTML = Shell.renderLockGate({
          featureKey: 'ai_reviewer',
          title: 'AI Structured Academic Reviewer Generator',
          description: 'Compile full structured exam study guides with executive synthesis, core concept definitions, and high-yield essay prompts.'
        });
        Shell.bindLockGateActions(subBody);
      } else {
        renderReviewerPanel(subBody, kit);
      }
    }
  }

  function renderSummaryPanel(el, kit) {
    const bullets = kit.summaryBullets || [];
    if (bullets.length === 0) {
      el.innerHTML = `<section class="surface-card widget-card"><div class="empty-state-box"><span>No summary generated yet. Paste or upload study material above and click <strong>Generate All Study Tools</strong> (uses 1 AI credit).</span></div></section>`;
      return;
    }
    el.innerHTML = `
      <section class="surface-card widget-card">
        <div class="section-header-row">
          <div>
            <h3 class="section-title">Organized Lesson Summary — ${Utils.esc(kit.title || 'Lesson')}</h3>
            <span class="optional-tag">Distilled into ${bullets.length} scannable executive points</span>
          </div>
          <div class="kit-actions-row">
            <button type="button" id="copy-summary-btn" class="btn btn-secondary btn-sm">Copy Summary</button>
            <button type="button" id="dl-summary-btn" class="btn btn-primary btn-sm">Export Summary (.md)</button>
          </div>
        </div>

        <div class="kit-bullets-list">
          ${bullets.map((b, i) => `
            <div class="kit-bullet-item"><strong>Point ${i + 1}:</strong> ${Utils.esc(b)}</div>
          `).join('')}
        </div>
      </section>
    `;

    document.getElementById('copy-summary-btn').addEventListener('click', () => {
      const txt = bullets.map((b, i) => `${i + 1}. ${b}`).join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {});
      Utils.showToast('Summary copied to clipboard');
    });

    document.getElementById('dl-summary-btn').addEventListener('click', () => {
      const md = `# ${kit.title} — AI Summary\n\n${bullets.map((b, i) => `${i + 1}. ${b}`).join('\n')}\n`;
      Utils.downloadFile(`${(kit.title || 'summary').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-summary.md`, md, 'text/markdown;charset=utf-8');
      Utils.showToast('Downloaded summary .md');
    });
  }

  function renderFlashcardsPanel(el, kit) {
    const cards = kit.flashcards || [];
    if (cards.length === 0) {
      el.innerHTML = `<section class="surface-card widget-card"><p class="optional-tag">Paste or upload material above and click Generate All Study Tools to create flashcards.</p></section>`;
      return;
    }
    if (fcIndex >= cards.length) fcIndex = 0;
    const card = cards[fcIndex];
    const masteredCount = cards.filter((c) => c.mastered).length;
    const pct = Math.round((masteredCount / cards.length) * 100);

    el.innerHTML = `
      <div class="ai-fc-layout">
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <div>
              <h3 class="section-title">Interactive 3D Flashcards</h3>
              <span class="optional-tag">Card ${fcIndex + 1} of ${cards.length} • ${pct}% Deck Mastery</span>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" id="fc-shuffle-btn" class="btn btn-secondary btn-xs">Shuffle</button>
              <span class="badge ${card.mastered ? 'badge-savings' : 'badge-academics'}">${card.mastered ? 'Mastered' : 'Learning'}</span>
            </div>
          </div>

          <div class="progress-track">
            <div class="progress-fill brand" style="width:${pct}%;"></div>
          </div>

          <div class="fc-stage">
            <div id="fc-card-3d" class="fc-card-3d ${fcFlipped ? 'is-flipped' : ''}" role="button" tabindex="0" aria-label="Flip flashcard">
              <div class="fc-face fc-face-front">
                <div class="fc-face-tag">Question / Prompt</div>
                <div class="fc-face-text">${Utils.esc(card.front)}</div>
                <div class="fc-face-hint">Click card to reveal answer</div>
              </div>
              <div class="fc-face fc-face-back">
                <div class="fc-face-tag">Answer / Explanation</div>
                <div class="fc-face-text">${Utils.esc(card.back)}</div>
                <div class="fc-face-hint">Click card to flip back</div>
              </div>
            </div>
          </div>

          <div class="fc-controls-row">
            <div style="display:flex;gap:7px;">
              <button type="button" id="fc-prev-btn" class="btn btn-secondary btn-sm">← Prev</button>
              <button type="button" id="fc-flip-btn" class="btn btn-secondary btn-sm">Flip Card</button>
              <button type="button" id="fc-next-btn" class="btn btn-secondary btn-sm">Next →</button>
            </div>
            <button type="button" id="fc-master-btn" class="btn ${card.mastered ? 'btn-secondary' : 'btn-primary'} btn-sm">
              ${card.mastered ? '✓ Mastered (Unmark)' : 'Mark Mastered'}
            </button>
          </div>
        </section>

        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Deck Overview &amp; Add Card</h3>
            <span class="badge badge-brand">${cards.length} Cards</span>
          </div>

          <div class="fc-deck-list">
            ${cards.map((c, idx) => `
              <button type="button" class="fc-deck-item ${idx === fcIndex ? 'active' : ''}" data-fc-jump="${idx}">
                <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><strong>${idx + 1}.</strong> ${Utils.esc(c.front)}</span>
                <span class="badge ${c.mastered ? 'badge-savings' : 'badge-neutral'}">${c.mastered ? '✓' : 'Study'}</span>
              </button>
            `).join('')}
          </div>

          <form id="fc-add-form" style="display:flex;flex-direction:column;gap:8px;padding-top:10px;border-top:1px solid var(--border-subtle);">
            <input id="fc-new-front" type="text" class="form-input" placeholder="New card question / term..." required />
            <input id="fc-new-back" type="text" class="form-input" placeholder="Answer / definition..." required />
            <button type="submit" class="btn btn-primary btn-sm">+ Add Flashcard to Deck</button>
          </form>
        </section>
      </div>
    `;

    const flipCard = () => {
      fcFlipped = !fcFlipped;
      const elCard = document.getElementById('fc-card-3d');
      if (elCard) elCard.classList.toggle('is-flipped', fcFlipped);
    };

    const cardEl = document.getElementById('fc-card-3d');
    if (cardEl) {
      cardEl.addEventListener('click', flipCard);
      cardEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipCard(); }
      });
    }
    document.getElementById('fc-flip-btn').addEventListener('click', flipCard);
    document.getElementById('fc-prev-btn').addEventListener('click', () => {
      fcIndex = (fcIndex - 1 + cards.length) % cards.length;
      fcFlipped = false;
      renderFlashcardsPanel(el, Store.getState().wsStudyKit);
    });
    document.getElementById('fc-next-btn').addEventListener('click', () => {
      fcIndex = (fcIndex + 1) % cards.length;
      fcFlipped = false;
      renderFlashcardsPanel(el, Store.getState().wsStudyKit);
    });
    document.getElementById('fc-shuffle-btn').addEventListener('click', () => {
      Store.update((s) => {
        const arr = s.wsStudyKit.flashcards;
        for (let i = arr.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
      });
      fcIndex = 0;
      fcFlipped = false;
      Utils.showToast('Flashcard deck shuffled');
      renderFlashcardsPanel(el, Store.getState().wsStudyKit);
    });
    document.getElementById('fc-master-btn').addEventListener('click', () => {
      Store.update((s) => {
        const target = s.wsStudyKit.flashcards[fcIndex];
        if (target) target.mastered = !target.mastered;
      });
      Utils.showToast('Mastery status synced to Learning Progress');
      renderGeneratorsTab(document.getElementById('ai-tab-body'));
    });

    el.querySelectorAll('[data-fc-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        fcIndex = Number(btn.getAttribute('data-fc-jump'));
        fcFlipped = false;
        renderFlashcardsPanel(el, Store.getState().wsStudyKit);
      });
    });

    document.getElementById('fc-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = document.getElementById('fc-new-front').value.trim();
      const b = document.getElementById('fc-new-back').value.trim();
      if (!f || !b) return;
      Store.update((s) => {
        s.wsStudyKit.flashcards.push({ id: Utils.uid('fc'), front: f, back: b, mastered: false });
      });
      fcIndex = Store.getState().wsStudyKit.flashcards.length - 1;
      fcFlipped = false;
      Utils.showToast('Flashcard added to deck');
      renderGeneratorsTab(document.getElementById('ai-tab-body'));
    });
  }

  function renderQuizPanel(el, kit) {
    const quiz = kit.quiz || [];
    if (quiz.length === 0) {
      el.innerHTML = `<section class="surface-card widget-card"><div class="empty-state-box"><span>No practice quiz generated yet. Paste or upload study material above and click <strong>Generate All Study Tools</strong>.</span></div></section>`;
      return;
    }
    const optLetters = ['A', 'B', 'C', 'D'];
    let correctCount = 0;
    if (quizGraded) {
      quiz.forEach((q, idx) => {
        if (quizSelections[idx] === q.correctIndex) correctCount += 1;
      });
    }

    el.innerHTML = `
      <section class="surface-card widget-card">
        <div class="section-header-row">
          <div>
            <h3 class="section-title">Practice Quiz — ${Utils.esc(kit.difficulty || 'Standard')} Difficulty</h3>
            <span class="optional-tag">${quizGraded ? `Score: ${correctCount} / ${quiz.length} (${Math.round((correctCount / Math.max(1, quiz.length)) * 100)}%)` : 'Select one option per question, then click Grade Quiz'}</span>
          </div>
          <div style="display:flex;gap:7px;">
            ${quizGraded ? '<button type="button" id="reset-quiz-btn" class="btn btn-secondary btn-sm">Retake Quiz</button>' : ''}
            <button type="button" id="grade-quiz-btn" class="btn btn-primary btn-sm">Grade Quiz</button>
          </div>
        </div>

        <div class="quiz-stack">
          ${quiz.map((q, qIdx) => `
            <div class="quiz-item-card">
              <div class="quiz-q-title">${qIdx + 1}. ${Utils.esc(q.question)}</div>
              <div class="quiz-options-grid">
                ${(q.options || []).map((opt, oIdx) => {
                  const isPicked = quizSelections[qIdx] === oIdx;
                  let cls = '';
                  if (quizGraded) {
                    if (oIdx === q.correctIndex) cls = 'correct';
                    else if (isPicked && oIdx !== q.correctIndex) cls = 'wrong';
                  } else if (isPicked) {
                    cls = 'selected';
                  }
                  return `
                    <button type="button" class="quiz-opt-btn ${cls}" data-quiz-q="${qIdx}" data-quiz-o="${oIdx}">
                      <span class="quiz-opt-key">${optLetters[oIdx] || oIdx + 1}</span>
                      <span>${Utils.esc(opt)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${quizGraded ? `<div class="quiz-explain">${Utils.esc(q.explanation)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </section>
    `;

    el.querySelectorAll('[data-quiz-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (quizGraded) return;
        quizSelections[Number(btn.getAttribute('data-quiz-q'))] = Number(btn.getAttribute('data-quiz-o'));
        renderQuizPanel(el, kit);
      });
    });

    document.getElementById('grade-quiz-btn').addEventListener('click', () => {
      if (quiz.length === 0) return;
      quizGraded = true;
      let right = 0;
      quiz.forEach((q, idx) => { if (quizSelections[idx] === q.correctIndex) right += 1; });
      const pct = Math.round((right / quiz.length) * 100);
      Store.update((s) => { s.wsStudyKit.lastQuizPct = pct; });
      Utils.showToast(`Quiz graded: ${right}/${quiz.length} (${pct}%) — Synced to Learning Progress`);
      renderGeneratorsTab(document.getElementById('ai-tab-body'));
    });

    const resetBtn = document.getElementById('reset-quiz-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        quizSelections = {};
        quizGraded = false;
        renderQuizPanel(el, kit);
      });
    }
  }

  function renderReviewerPanel(el, kit) {
    if (!kit.sourceText && (kit.summaryBullets || []).length === 0) {
      el.innerHTML = `<section class="surface-card widget-card"><div class="empty-state-box"><span>No academic reviewer generated yet. Paste or upload study material above and click <strong>Generate All Study Tools</strong>.</span></div></section>`;
      return;
    }
    const rev = buildStructuredReviewer(kit);

    el.innerHTML = `
      <section class="surface-card widget-card">
        <div class="section-header-row">
          <div>
            <h3 class="section-title">Comprehensive Academic Reviewer — ${Utils.esc(kit.title)}</h3>
            <span class="optional-tag">Structured exam study guide with key definitions &amp; essay checkpoints</span>
          </div>
          <div class="kit-actions-row">
            <button type="button" id="copy-rev-btn" class="btn btn-secondary btn-sm">Copy Reviewer</button>
            <button type="button" id="dl-rev-btn" class="btn btn-primary btn-sm">Download .md Reviewer</button>
            <button type="button" id="print-rev-btn" class="btn btn-secondary btn-sm">Print / PDF</button>
          </div>
        </div>

        <div class="reviewer-sheet">
          <div class="reviewer-section-box">
            <h4>I. Scope &amp; Executive Synthesis</h4>
            <p style="font-size:0.84rem;color:var(--text-secondary);line-height:1.55;">${Utils.esc(rev.overview)}</p>
            <ul style="margin:10px 0 0 18px;display:flex;flex-direction:column;gap:5px;font-size:0.83rem;color:var(--text-primary);">
              ${rev.takeaways.map((t) => `<li>${Utils.esc(t)}</li>`).join('')}
            </ul>
          </div>

          <div class="reviewer-section-box">
            <h4>II. Core Concepts &amp; Definitions Matrix</h4>
            <div class="reviewer-terms-grid">
              ${rev.concepts.map((c) => `
                <div class="reviewer-term-card">
                  <strong style="color:var(--accent-brand-text);display:block;margin-bottom:3px;">${Utils.esc(c.term)}</strong>
                  <div style="font-weight:600;color:var(--text-primary);margin-bottom:3px;">${Utils.esc(c.question)}</div>
                  <div style="color:var(--text-secondary);">${Utils.esc(c.explanation)}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="reviewer-section-box">
            <h4>III. High-Yield Exam &amp; Essay Prompts</h4>
            <ol style="margin:6px 0 0 18px;display:flex;flex-direction:column;gap:6px;font-size:0.83rem;color:var(--text-primary);">
              ${rev.likelyQuestions.map((q) => `<li>${Utils.esc(q)}</li>`).join('')}
            </ol>
          </div>
        </div>
      </section>
    `;

    const buildMarkdown = () => [
      `# ${kit.title} — Comprehensive Academic Reviewer`,
      `\n## I. Scope & Executive Synthesis`,
      rev.overview,
      ...rev.takeaways.map((t) => `- ${t}`),
      `\n## II. Core Concepts & Definitions`,
      ...rev.concepts.map((c) => `### ${c.term}\n- **Prompt:** ${c.question}\n- **Answer:** ${c.explanation}`),
      `\n## III. High-Yield Exam Prompts`,
      ...rev.likelyQuestions.map((q, i) => `${i + 1}. ${q}`)
    ].join('\n');

    document.getElementById('copy-rev-btn').addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(buildMarkdown()).catch(() => {});
      Utils.showToast('Full academic reviewer copied');
    });

    document.getElementById('dl-rev-btn').addEventListener('click', () => {
      Utils.downloadFile(`${(kit.title || 'reviewer').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-reviewer.md`, buildMarkdown(), 'text/markdown;charset=utf-8');
      Utils.showToast('Downloaded comprehensive reviewer (.md)');
    });

    document.getElementById('print-rev-btn').addEventListener('click', () => window.print());
  }

  /* ========================================================================
     TAB 3: AI SPEECH COACH (REPORTING + IMPROMPTU) & AI READING COACH
     ======================================================================== */
  function analyzeTranscript(text, seconds) {
    const clean = (text || '').trim();
    const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const fillerMatches = clean.match(FILLER_REGEX) || [];
    const fillerCount = fillerMatches.length;
    const mins = Math.max(0.15, (Number(seconds) || 30) / 60);
    const wpm = Math.round(wordCount / mins);

    let pacingLabel = 'Ideal Pace';
    let pacingClass = 'badge-savings';
    if (wpm < 105) { pacingLabel = 'Slightly Slow'; pacingClass = 'badge-academics'; }
    else if (wpm > 165) { pacingLabel = 'Fast Pace'; pacingClass = 'badge-focus'; }

    const fillerRatio = wordCount > 0 ? fillerCount / wordCount : 0;
    const clarity = Math.max(48, Math.min(99, Math.round(98 - fillerRatio * 240 - (wpm > 175 || wpm < 85 ? 8 : 0))));
    const highlightedHtml = Utils.esc(clean).replace(FILLER_REGEX, '<span class="filler-highlight-chip">$1</span>');

    /* Extract challenging multi-syllable academic words for pronunciation cues */
    const low = clean.toLowerCase();
    const matchedVocab = PRONOUNCE_DICTIONARY.filter((v) => low.includes(v.word));
    const pronunciationScore = Math.max(76, Math.min(98, clarity + 2));

    return { wordCount, fillerCount, wpm, pacingLabel, pacingClass, clarity, pronunciationScore, highlightedHtml, matchedVocab };
  }

  function speakWordAloud(word) {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(word);
        utter.rate = 0.88;
        window.speechSynthesis.speak(utter);
        Utils.showToast(`Pronouncing "${word}"`);
      } catch (err) {
        Utils.showToast(`Guide: ${word}`);
      }
    } else {
      Utils.showToast(`Pronunciation guide: ${word}`);
    }
  }

  function startSpeechCapture(onUpdate) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;
    try {
      recognition = new SpeechRec();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = (ev) => {
        let captured = '';
        for (let i = 0; i < ev.results.length; i += 1) {
          captured += `${ev.results[i][0].transcript} `;
        }
        if (captured.trim()) {
          speakTranscript = captured.trim();
          onUpdate(speakTranscript);
        }
      };
      recognition.start();
    } catch (err) {
      /* Safe fallback if mic permission is denied or unavailable */
    }
  }

  function renderSpeechReadingTab(container) {
    if (!Store.hasAccess('ai_speech_reading')) {
      container.innerHTML = Shell.renderLockGate({
        featureKey: 'ai_speech_reading',
        title: 'AI Speech Coach & AI Reading Coach',
        description: 'Rehearse classroom reporting, timed Impromptu Speaking (prep & response timers), filler-word detection, pronunciation audio drills, and reading fluency/comprehension checks.'
      });
      Shell.bindLockGateActions(container);
      return;
    }

    container.innerHTML = `
      <div class="gen-subtabs-bar" role="tablist" aria-label="Speech and Reading Coach Modes">
        <button type="button" class="gen-subtab-btn ${coachMode === 'reporting' ? 'active' : ''}" data-coach-mode="reporting">
          ${Utils.icon('mic', 15)} Reporting &amp; Presentation Practice
        </button>
        <button type="button" class="gen-subtab-btn ${coachMode === 'impromptu' ? 'active' : ''}" data-coach-mode="impromptu">
          ${Utils.icon('sparkle', 15)} Impromptu Speaking
        </button>
        <button type="button" class="gen-subtab-btn ${coachMode === 'reading' ? 'active' : ''}" data-coach-mode="reading">
          ${Utils.icon('bookOpen', 15)} AI Reading Coach
        </button>
      </div>
      <div id="speech-reading-body"></div>
    `;

    container.querySelectorAll('[data-coach-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopAllTimers();
        coachMode = btn.getAttribute('data-coach-mode');
        renderSpeechReadingTab(container);
      });
    });

    const body = document.getElementById('speech-reading-body');
    if (coachMode === 'reading') renderReadingCoach(body);
    else renderSpeechCoach(body);
  }

  function renderSpeechCoach(container) {
    const isImpromptu = coachMode === 'impromptu';
    const prompts = isImpromptu ? IMPROMPTU_PROMPTS : REPORTING_PROMPTS;
    const idx = isImpromptu ? impromptuPromptIdx : reportPromptIdx;
    const currentPrompt = prompts[idx % prompts.length];
    const stats = analyzeTranscript(speakTranscript, speakElapsedSec);
    const activeWave = coachPhase === 'speak';

    const stageLabel = isImpromptu
      ? (coachPhase === 'prep' ? 'PREPARATION COUNTDOWN' : (coachPhase === 'speak' ? 'RESPONSE COUNTDOWN' : 'READY FOR IMPROMPTU'))
      : (coachPhase === 'speak' ? 'REPORTING REHEARSAL LIVE' : 'REHEARSAL CLOCK');

    const clockText = isImpromptu
      ? (coachPhase === 'idle' ? `${Utils.formatMMSS(prepDurationSec)} prep / ${Utils.formatMMSS(responseDurationSec)} talk` : Utils.formatMMSS(phaseRemainingSec))
      : Utils.formatMMSS(speakElapsedSec);

    container.innerHTML = `
      <div class="speak-grid">
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">${isImpromptu ? 'Impromptu Speaking Studio' : 'Reporting & Presentation Practice'}</h3>
            <span class="badge badge-brand">${isImpromptu ? 'Timed Prep + Speech' : 'Classroom Rehearsal'}</span>
          </div>

          <div class="speak-prompt-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <span class="badge badge-focus">${isImpromptu ? 'Random Impromptu Topic' : 'Presentation Scenario'}</span>
              <button type="button" id="next-speak-prompt-btn" class="btn btn-secondary btn-xs">${isImpromptu ? 'Spin Random Topic' : 'Next Scenario'}</button>
            </div>
            <p style="font-size:0.86rem;color:var(--text-primary);font-weight:550;line-height:1.5;">${Utils.esc(currentPrompt)}</p>
          </div>

          ${isImpromptu ? `
            <div class="impromptu-config-row">
              <div class="form-group">
                <label class="form-label" for="prep-time-sel">Preparation Time</label>
                <select id="prep-time-sel" class="form-select" ${coachPhase !== 'idle' ? 'disabled' : ''}>
                  ${[15, 30, 45, 60].map((s) => `<option value="${s}" ${prepDurationSec === s ? 'selected' : ''}>${s} seconds</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="resp-time-sel">Response Time</label>
                <select id="resp-time-sel" class="form-select" ${coachPhase !== 'idle' ? 'disabled' : ''}>
                  ${[60, 90, 120, 180].map((s) => `<option value="${s}" ${responseDurationSec === s ? 'selected' : ''}>${s} seconds</option>`).join('')}
                </select>
              </div>
            </div>
          ` : ''}

          <div class="speak-stage-row">
            <div>
              <div style="font-size:0.7rem;color:var(--sidebar-text-muted);font-weight:700;">${stageLabel}</div>
              <div id="speak-timer-val" class="speak-timer-val" style="font-size:${isImpromptu && coachPhase === 'idle' ? '1.05rem' : '1.55rem'};">${clockText}</div>
            </div>
            <div class="waveform-bars ${activeWave ? 'active' : ''}" aria-hidden="true">
              ${Array.from({ length: 12 }).map(() => '<span class="waveform-bar"></span>').join('')}
            </div>
            <div style="display:flex;gap:7px;">
              <button type="button" id="toggle-rehearse-btn" class="btn ${coachPhase === 'prep' || coachPhase === 'speak' ? 'btn-danger' : 'btn-cta-gradient'} btn-sm">
                ${coachPhase === 'prep' || coachPhase === 'speak' ? 'Stop' : (isImpromptu ? 'Start Prep Timer' : 'Start Rehearsal')}
              </button>
              <button type="button" id="reset-speak-btn" class="btn btn-secondary btn-sm">Reset</button>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="speak-transcript-inp">Live / Practice Speech Script (speak via mic or type/paste to analyze)</label>
            <textarea id="speak-transcript-inp" class="form-textarea" rows="5" placeholder="Start speaking or type your presentation draft here...">${Utils.esc(speakTranscript)}</textarea>
          </div>
        </section>

        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">AI Speech Feedback</h3>
            <span class="badge ${stats.pacingClass}">${stats.pacingLabel}</span>
          </div>

          <div class="speak-metrics-grid">
            <div class="speak-metric-box">
              <div class="speak-metric-label">Speaking Clarity</div>
              <div id="speak-clarity-val" class="speak-metric-val" style="color:var(--accent-brand-text);">${stats.clarity}%</div>
            </div>
            <div class="speak-metric-box">
              <div class="speak-metric-label">Pronunciation Index</div>
              <div id="speak-pron-val" class="speak-metric-val" style="color:var(--accent-finance-pos-text);">${stats.pronunciationScore}%</div>
            </div>
            <div class="speak-metric-box">
              <div class="speak-metric-label">Pacing Speed</div>
              <div id="speak-wpm-val" class="speak-metric-val" style="color:var(--accent-academics-text);">${stats.wpm} WPM</div>
            </div>
            <div class="speak-metric-box">
              <div class="speak-metric-label">Filler Words</div>
              <div id="speak-filler-val" class="speak-metric-val" style="color:${stats.fillerCount > 0 ? 'var(--accent-finance-neg-text)' : 'var(--accent-finance-pos-text)'};">${stats.fillerCount}</div>
            </div>
          </div>

          <div class="form-label" style="margin-bottom:6px;">Filler Word Detection</div>
          <div id="speak-preview-box" class="speak-preview-box">
            ${stats.highlightedHtml || '<span style="color:var(--text-muted);">Speak or enter text to inspect filler words.</span>'}
          </div>

          <div style="margin-bottom:12px;">
            <div class="form-label">Pronunciation Guide (click a word to hear)</div>
            <div class="pronounce-chips">
              ${(stats.matchedVocab.length > 0 ? stats.matchedVocab : PRONOUNCE_DICTIONARY.slice(0, 4)).map((v) => `
                <button type="button" class="pronounce-chip" data-speak-word="${Utils.esc(v.word)}">
                  <strong>${Utils.esc(v.word)}</strong>
                  <small>${Utils.esc(v.guide)}</small>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="list-row-item" style="align-items:flex-start;">
            <div class="list-row-body">
              <div class="list-row-title">Coaching Note</div>
              <div class="list-row-meta" style="margin-top:4px;font-size:0.78rem;color:var(--text-secondary);">
                ${stats.fillerCount > 0
                  ? `Detected ${stats.fillerCount} filler word(s). Replace fillers with a deliberate 1-second breath pause to project executive presence.`
                  : 'Clean delivery with zero fillers! Emphasize transitions ("First...", "As a result...") to strengthen classroom reporting.'}
              </div>
            </div>
          </div>
        </section>
      </div>
    `;

    const nextPromptBtn = document.getElementById('next-speak-prompt-btn');
    if (nextPromptBtn) {
      nextPromptBtn.addEventListener('click', () => {
        if (isImpromptu) impromptuPromptIdx = (impromptuPromptIdx + 1) % IMPROMPTU_PROMPTS.length;
        else reportPromptIdx = (reportPromptIdx + 1) % REPORTING_PROMPTS.length;
        renderSpeechCoach(container);
      });
    }

    if (isImpromptu) {
      const prepSel = document.getElementById('prep-time-sel');
      const respSel = document.getElementById('resp-time-sel');
      if (prepSel) prepSel.addEventListener('change', () => { prepDurationSec = Number(prepSel.value); renderSpeechCoach(container); });
      if (respSel) respSel.addEventListener('change', () => { responseDurationSec = Number(respSel.value); renderSpeechCoach(container); });
    }

    const toggleBtn = document.getElementById('toggle-rehearse-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (coachPhase === 'prep' || coachPhase === 'speak') {
          stopAllTimers();
          coachPhase = 'idle';
          Utils.showToast('Session stopped — speech feedback refreshed');
          renderSpeechCoach(container);
          return;
        }

        if (isImpromptu) {
          coachPhase = 'prep';
          phaseRemainingSec = prepDurationSec;
          speakElapsedSec = 0;
          Utils.showToast(`Prep phase started (${prepDurationSec}s) — outline your 3 key points!`);
          coachTimerId = setInterval(() => {
            phaseRemainingSec -= 1;
            const tEl = document.getElementById('speak-timer-val');
            if (coachPhase === 'prep') {
              if (phaseRemainingSec <= 0) {
                coachPhase = 'speak';
                phaseRemainingSec = responseDurationSec;
                Utils.showToast(`Time to speak! (${responseDurationSec}s response timer)`);
                startSpeechCapture((txt) => {
                  const ta = document.getElementById('speak-transcript-inp');
                  if (ta) ta.value = txt;
                });
                renderSpeechCoach(container);
                return;
              }
            } else if (coachPhase === 'speak') {
              speakElapsedSec += 1;
              if (phaseRemainingSec <= 0) {
                stopAllTimers();
                coachPhase = 'idle';
                Utils.showToast('Impromptu response complete! Review your clarity & pacing.');
                renderSpeechCoach(container);
                return;
              }
            }
            if (tEl) tEl.textContent = Utils.formatMMSS(Math.max(0, phaseRemainingSec));
          }, 1000);
          renderSpeechCoach(container);
        } else {
          coachPhase = 'speak';
          speakElapsedSec = Math.max(1, speakElapsedSec);
          coachTimerId = setInterval(() => {
            speakElapsedSec += 1;
            const tEl = document.getElementById('speak-timer-val');
            if (tEl) tEl.textContent = Utils.formatMMSS(speakElapsedSec);
          }, 1000);
          startSpeechCapture((txt) => {
            const ta = document.getElementById('speak-transcript-inp');
            if (ta) ta.value = txt;
          });
          renderSpeechCoach(container);
        }
      });
    }

    document.getElementById('reset-speak-btn').addEventListener('click', () => {
      stopAllTimers();
      coachPhase = 'idle';
      speakElapsedSec = 0;
      speakTranscript = '';
      renderSpeechCoach(container);
    });

    container.querySelectorAll('[data-speak-word]').forEach((btn) => {
      btn.addEventListener('click', () => speakWordAloud(btn.getAttribute('data-speak-word')));
    });

    const ta = document.getElementById('speak-transcript-inp');
    if (ta) {
      ta.addEventListener('input', () => {
        speakTranscript = ta.value;
        if (speakElapsedSec === 0 && speakTranscript.trim()) speakElapsedSec = 30;
        const live = analyzeTranscript(speakTranscript, speakElapsedSec);
        document.getElementById('speak-clarity-val').textContent = `${live.clarity}%`;
        document.getElementById('speak-pron-val').textContent = `${live.pronunciationScore}%`;
        document.getElementById('speak-wpm-val').textContent = `${live.wpm} WPM`;
        document.getElementById('speak-filler-val').textContent = String(live.fillerCount);
        document.getElementById('speak-preview-box').innerHTML = live.highlightedHtml || '<span style="color:var(--text-muted);">Enter text to inspect.</span>';
      });
    }
  }

  function renderReadingCoach(container) {
    const passage = READING_PASSAGES[activePassageIdx % READING_PASSAGES.length];
    const wordTotal = passage.text.split(/\s+/).filter(Boolean).length;
    const readWpm = readingElapsedSec > 0 ? Math.round(wordTotal / (readingElapsedSec / 60)) : 0;
    const fluencyLabel = readWpm === 0 ? 'Not Timed Yet' : (readWpm >= 120 && readWpm <= 190 ? 'Fluent Pace' : (readWpm < 120 ? 'Careful / Steady' : 'Very Fast'));

    let compCorrect = 0;
    if (readingGraded) {
      passage.questions.forEach((q, idx) => {
        if (readingAnswers[idx] === q.correct) compCorrect += 1;
      });
    }
    const compPct = readingGraded ? Math.round((compCorrect / passage.questions.length) * 100) : null;

    container.innerHTML = `
      <div class="speak-grid">
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <div>
              <h3 class="section-title">AI Reading Coach — Fluency &amp; Pronunciation</h3>
              <span class="optional-tag">${Utils.esc(passage.subject)} • ${wordTotal} words</span>
            </div>
            <select id="reading-passage-sel" class="form-select" style="width:auto;min-width:190px;" aria-label="Choose reading passage">
              ${READING_PASSAGES.map((p, idx) => `<option value="${idx}" ${idx === activePassageIdx ? 'selected' : ''}>${Utils.esc(p.title)}</option>`).join('')}
            </select>
          </div>

          <div class="reading-passage-box">${Utils.esc(passage.text)}</div>

          <div class="speak-stage-row">
            <div>
              <div style="font-size:0.7rem;color:var(--sidebar-text-muted);font-weight:700;">READ-ALOUD FLUENCY TIMER</div>
              <div id="reading-timer-val" class="speak-timer-val">${Utils.formatMMSS(readingElapsedSec)}</div>
            </div>
            <div style="display:flex;gap:7px;">
              <button type="button" id="toggle-reading-btn" class="btn ${readingRunning ? 'btn-danger' : 'btn-cta-gradient'} btn-sm">
                ${readingRunning ? 'Finish Reading' : 'Start Read-Aloud'}
              </button>
              <button type="button" id="listen-passage-btn" class="btn btn-secondary btn-sm">Listen Model Audio</button>
            </div>
          </div>

          <div class="form-label">Key Vocabulary Pronunciation Drills (click to listen)</div>
          <div class="pronounce-chips">
            ${passage.vocab.map((v) => `
              <button type="button" class="pronounce-chip" data-read-word="${Utils.esc(v.word)}">
                <strong>${Utils.esc(v.word)}</strong>
                <small>${Utils.esc(v.guide)}</small>
              </button>
            `).join('')}
          </div>
        </section>

        <section class="surface-card widget-card">
          <div class="section-header-row">
            <div>
              <h3 class="section-title">Reading Comprehension &amp; Fluency Report</h3>
              <span class="optional-tag">Answer questions after reading to measure comprehension</span>
            </div>
            <span class="badge ${readingDone ? 'badge-savings' : 'badge-academics'}">${fluencyLabel}</span>
          </div>

          <div class="speak-metrics-grid">
            <div class="speak-metric-box">
              <div class="speak-metric-label">Reading Fluency</div>
              <div class="speak-metric-val" style="color:var(--accent-brand-text);">${readWpm > 0 ? `${readWpm} WPM` : '—'}</div>
            </div>
            <div class="speak-metric-box">
              <div class="speak-metric-label">Comprehension Score</div>
              <div class="speak-metric-val" style="color:var(--accent-finance-pos-text);">${compPct !== null ? `${compPct}%` : '—'}</div>
            </div>
          </div>

          <div class="quiz-stack" style="margin-bottom:12px;">
            ${passage.questions.map((q, qIdx) => `
              <div class="quiz-item-card">
                <div class="quiz-q-title">${qIdx + 1}. ${Utils.esc(q.q)}</div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  ${q.options.map((opt, oIdx) => {
                    const picked = readingAnswers[qIdx] === oIdx;
                    let cls = '';
                    if (readingGraded) {
                      if (oIdx === q.correct) cls = 'correct';
                      else if (picked) cls = 'wrong';
                    } else if (picked) cls = 'selected';
                    return `
                      <button type="button" class="quiz-opt-btn ${cls}" data-rc-q="${qIdx}" data-rc-o="${oIdx}">
                        <span class="quiz-opt-key">${String.fromCharCode(65 + oIdx)}</span>
                        <span>${Utils.esc(opt)}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            `).join('')}
          </div>

          <div style="display:flex;justify-content:flex-end;gap:8px;">
            ${readingGraded ? '<button type="button" id="reset-rc-btn" class="btn btn-secondary btn-sm">Retry Check</button>' : ''}
            <button type="button" id="grade-rc-btn" class="btn btn-primary btn-sm">Check Comprehension</button>
          </div>
        </section>
      </div>
    `;

    document.getElementById('reading-passage-sel').addEventListener('change', (e) => {
      stopAllTimers();
      activePassageIdx = Number(e.target.value);
      readingElapsedSec = 0;
      readingDone = false;
      readingAnswers = {};
      readingGraded = false;
      renderReadingCoach(container);
    });

    document.getElementById('toggle-reading-btn').addEventListener('click', () => {
      if (readingRunning) {
        clearInterval(readingTimerId);
        readingTimerId = null;
        readingRunning = false;
        readingDone = true;
        Utils.showToast(`Reading timed at ${Math.round(wordTotal / Math.max(0.1, readingElapsedSec / 60))} WPM`);
        renderReadingCoach(container);
      } else {
        readingRunning = true;
        readingElapsedSec = 0;
        readingDone = false;
        readingTimerId = setInterval(() => {
          readingElapsedSec += 1;
          const t = document.getElementById('reading-timer-val');
          if (t) t.textContent = Utils.formatMMSS(readingElapsedSec);
        }, 1000);
        renderReadingCoach(container);
      }
    });

    document.getElementById('listen-passage-btn').addEventListener('click', () => {
      speakWordAloud(passage.text);
    });

    container.querySelectorAll('[data-read-word]').forEach((btn) => {
      btn.addEventListener('click', () => speakWordAloud(btn.getAttribute('data-read-word')));
    });

    container.querySelectorAll('[data-rc-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (readingGraded) return;
        readingAnswers[Number(btn.getAttribute('data-rc-q'))] = Number(btn.getAttribute('data-rc-o'));
        renderReadingCoach(container);
      });
    });

    document.getElementById('grade-rc-btn').addEventListener('click', () => {
      readingGraded = true;
      let right = 0;
      passage.questions.forEach((q, idx) => { if (readingAnswers[idx] === q.correct) right += 1; });
      Utils.showToast(`Reading Comprehension: ${right}/${passage.questions.length} (${Math.round((right / passage.questions.length) * 100)}%)`);
      renderReadingCoach(container);
    });

    const resetRc = document.getElementById('reset-rc-btn');
    if (resetRc) {
      resetRc.addEventListener('click', () => {
        readingAnswers = {};
        readingGraded = false;
        renderReadingCoach(container);
      });
    }
  }

  render();
  window.addEventListener('acadia:statechange', render);
})();
