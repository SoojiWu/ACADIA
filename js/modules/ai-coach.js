/* ==========================================================================
   AI ACADEMIC WORKSPACE MODULE — Doc Q&A, Study Kits & Speaking Coach
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  Shell.init({
    basePath: '..',
    activePage: 'ai-coach',
    breadcrumb: 'AI Academic Workspace',
    pageTitle: 'AI Coach & Study Kits'
  });

  const root = document.getElementById('ai-coach-root');
  if (!root) return;

  const THESIS_STATUSES = ['Not Started', 'Drafting', 'For Adviser Review', 'Revision Needed', 'Approved'];
  const SPEAKING_PROMPTS = {
    'Thesis Defense': [
      'Defend why your proposed methodology outperforms baseline approaches in under 90 seconds.',
      'Explain your evaluation sample size, metrics, and primary limitation clearly to panelists.',
      'Summarize the real-world academic impact of your capstone system without jargon.'
    ],
    'Impromptu Prompt': [
      'Should universities adopt open-book AI-assisted exams for software engineering courses?',
      'What study habit made the biggest measurable impact on your semester GPA?',
      'Explain the difference between parallelism and concurrency to a first-year student.'
    ],
    'Oral Reading': [
      'Transformers replace recurrent layers entirely with multi-head self-attention mechanisms, enabling parallel processing across sequence tokens while preserving global contextual relationships.',
      'Banker’s Algorithm evaluates resource allocation requests in advance, granting requests only when a safe execution sequence exists for all active processes.'
    ]
  };
  const FILLER_REGEX = /\b(um|uh|like|basically|actually|literally|you know|sort of|kind of)\b/gi;

  let activeTab = resolveTabFromHash();
  let quizSelections = {};
  let quizGraded = false;

  /* Speaking Coach local state */
  let speakMode = 'Thesis Defense';
  let speakPromptIdx = 0;
  let speakTranscript = 'Good afternoon panelists. Our system basically streamlines student note-taking, flashcards, and academic scheduling into one workspace. Um, during our pilot cohort, students reduced context switching and, like, improved weekly recall scores by 18 percent.';
  let speakElapsedSec = 42;
  let speakRunning = false;
  let speakInterval = null;
  let recognition = null;

  function resolveTabFromHash() {
    const h = window.location.hash;
    if (h === '#study-kit') return 'study-kit';
    if (h === '#speaking') return 'speaking';
    return 'qa';
  }

  function setTab(tab) {
    if (speakRunning) stopRehearsal();
    activeTab = tab;
    const targetHash = tab === 'qa' ? '' : `#${tab}`;
    if (window.location.hash !== targetHash) {
      history.replaceState(null, '', targetHash || window.location.pathname);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    render();
  }

  window.addEventListener('hashchange', () => {
    const next = resolveTabFromHash();
    if (next !== activeTab) {
      if (speakRunning) stopRehearsal();
      activeTab = next;
      render();
    }
  });

  function render() {
    root.innerHTML = `
      <div class="ws-command-bar">
        <div class="ws-title-block">
          <div class="ws-title-meta">
            <span class="badge badge-brand">AI Academic Workspace</span>
            <span class="badge badge-milestones">Synced to Mastery Chart</span>
          </div>
          <h2>AI Tutor, Study Kits &amp; Defense Coach</h2>
          <p>Ground Q&amp;A in your own lecture notes, score interactive study kits, track thesis milestones, and rehearse oral presentations.</p>
        </div>

        <div class="ws-tabs-bar" role="tablist" aria-label="AI Coach sections">
          <button type="button" class="ws-tab-btn ${activeTab === 'qa' ? 'active' : ''}" data-ai-tab="qa" role="tab" aria-selected="${activeTab === 'qa'}">AI Assistant &amp; Q&amp;A</button>
          <button type="button" class="ws-tab-btn ${activeTab === 'study-kit' ? 'active' : ''}" data-ai-tab="study-kit" role="tab" aria-selected="${activeTab === 'study-kit'}">Study Kits &amp; Quiz</button>
          <button type="button" class="ws-tab-btn ${activeTab === 'speaking' ? 'active' : ''}" data-ai-tab="speaking" role="tab" aria-selected="${activeTab === 'speaking'}">Speaking Coach</button>
        </div>
      </div>

      <div id="ai-tab-body"></div>
    `;

    root.querySelectorAll('[data-ai-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-ai-tab')));
    });

    const body = document.getElementById('ai-tab-body');
    if (activeTab === 'qa') renderQaTab(body);
    else if (activeTab === 'study-kit') renderStudyKitTab(body);
    else renderSpeakingTab(body);
  }

  /* ========================================================================
     TAB 1: DOCUMENT-GROUNDED AI Q&A + THESIS MILESTONES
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

    const best = scored.length > 0 ? scored[0].sent : 'Add or sync lecture text on the left to ground answers in your course material.';
    const second = scored.length > 1 ? scored[1].sent : '';

    if (style === 'Concise') {
      return `
        <strong>Concise Answer (${Utils.esc(docTitle)}):</strong><br/>
        ${Utils.esc(best)}
        <div class="chat-cite-box"><strong>Source Excerpt:</strong> "${Utils.esc(best)}"</div>
      `;
    }

    if (style === 'Socratic') {
      return `
        <strong>Socratic Checkpoint:</strong> Before memorizing the rule, trace <em>why</em> the source states:<br/>
        "${Utils.esc(best)}"<br/><br/>
        <strong>Reflect:</strong> What would break or degrade if this mechanism were removed? Reply with your intuition and I’ll verify it.
      `;
    }

    return `
      <strong>Step-by-Step Breakdown (${Utils.esc(docTitle)}):</strong>
      <ol style="margin:6px 0 6px 18px;display:flex;flex-direction:column;gap:4px;">
        <li><strong>Core Mechanism:</strong> ${Utils.esc(best)}</li>
        ${second ? `<li><strong>Supporting Detail:</strong> ${Utils.esc(second)}</li>` : ''}
        <li><strong>Exam Application:</strong> Practice explaining this step aloud or convert this source into a Practice Quiz in the <em>Study Kits</em> tab.</li>
      </ol>
      <div class="chat-cite-box"><strong>Grounded in:</strong> ${Utils.esc(docTitle)}</div>
    `;
  }

  function renderQaTab(container) {
    const state = Store.getState();
    const ai = state.wsAiDoc;
    const subjects = state.wsSubjects || [];
    const chapters = (state.wsThesis && state.wsThesis.chapters) || [];
    const metrics = Store.getComputedMetrics();

    const noteOptions = [];
    subjects.forEach((sub) => {
      (sub.notes || []).forEach((nt) => {
        noteOptions.push({ id: `${sub.id}::${nt.id}`, label: `${sub.code} — ${nt.title}`, title: `${sub.code}: ${nt.title}`, html: nt.html });
      });
    });

    container.innerHTML = `
      <div class="ai-qa-grid">
        <!-- Left: Document Source + Thesis Milestone Sync -->
        <div class="ai-left-stack">
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Active Source Material</h3>
              <label class="btn btn-secondary btn-xs" style="cursor:pointer;">
                Upload .txt/.md
                <input id="doc-upload-input" type="file" accept=".txt,.md,text/plain,text/markdown" class="hidden" />
              </label>
            </div>

            <div class="doc-sync-row">
              <select id="sync-note-select" class="form-select" aria-label="Choose a saved lecture note">
                ${noteOptions.map((o) => `<option value="${Utils.esc(o.id)}">${Utils.esc(o.label)}</option>`).join('')}
              </select>
              <button type="button" id="sync-note-btn" class="btn btn-secondary btn-sm">Sync Note</button>
            </div>

            <div class="doc-preset-strip">
              <span class="optional-tag">Presets:</span>
              <button type="button" class="tool-chip-btn" data-sample-doc="transformers">Transformers &amp; Attention</button>
              <button type="button" class="tool-chip-btn" data-sample-doc="deadlocks">OS Deadlocks</button>
            </div>

            <div class="form-group" style="margin-bottom:8px;">
              <label class="form-label" for="ai-doc-title">Document Title</label>
              <input id="ai-doc-title" type="text" class="form-input" value="${Utils.esc(ai.docTitle)}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="ai-doc-text">Grounded Context Text</label>
              <textarea id="ai-doc-text" class="form-textarea doc-textarea">${Utils.esc(ai.docText)}</textarea>
            </div>

            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px;">
              <button type="button" id="send-to-kit-btn" class="btn btn-primary btn-sm">Build Study Kit from Source →</button>
            </div>
          </section>

          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Thesis Chapter Milestones</h3>
              <span class="badge badge-milestones">${metrics.thesisPct}% Complete</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill milestones" style="width:${metrics.thesisPct}%;"></div>
            </div>
            <div class="thesis-list">
              ${chapters.map((ch) => `
                <div class="thesis-row">
                  <div class="thesis-row-info">
                    <div class="thesis-row-name">${Utils.esc(ch.name)}</div>
                    <div class="thesis-row-meta">${Utils.esc(ch.due)} • ${Utils.esc(ch.notes)}</div>
                  </div>
                  <select class="form-select thesis-status-select" data-chapter-id="${ch.id}" aria-label="Status for ${Utils.esc(ch.name)}">
                    ${THESIS_STATUSES.map((st) => `<option value="${st}" ${ch.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                  </select>
                </div>
              `).join('')}
            </div>
          </section>
        </div>

        <!-- Right: Grounded AI Chat -->
        <section class="surface-card widget-card ai-chat-card">
          <div class="section-header-row">
            <div>
              <h3 class="section-title">Acadia AI Study Coach</h3>
              <span class="optional-tag">Grounded in "${Utils.esc(ai.docTitle)}"</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="filter-pills" aria-label="Coaching response style">
                ${['Concise', 'Step-by-Step', 'Socratic'].map((st) => `
                  <button type="button" class="filter-pill ${ai.coachStyle === st ? 'active' : ''}" data-coach-style="${st}">${st}</button>
                `).join('')}
              </div>
              <button type="button" id="clear-ai-chat-btn" class="btn btn-ghost btn-xs">Clear</button>
            </div>
          </div>

          <div class="ai-prompt-chips">
            <button type="button" class="tool-chip-btn" data-quick-ask="Summarize the core concepts from this material">Summarize Core Concepts</button>
            <button type="button" class="tool-chip-btn" data-quick-ask="Explain the key mechanism or formula step by step">Explain Key Mechanism</button>
            <button type="button" class="tool-chip-btn" data-quick-ask="What common exam pitfalls should I watch out for?">Exam Pitfalls</button>
            <button type="button" class="tool-chip-btn" data-quick-ask="Give me a quick conceptual check question">Quick Concept Check</button>
          </div>

          <div id="ai-chat-feed" class="ai-chat-feed">
            ${(ai.chat || []).map((msg) => `
              <div class="chat-bubble ${msg.role}">${msg.html}</div>
            `).join('')}
          </div>

          <form id="ai-chat-form" class="ai-chat-form">
            <input id="ai-chat-input" type="text" class="form-input" placeholder="Ask a question grounded in your active lecture material..." required />
            <button type="submit" class="btn btn-primary">Ask Coach</button>
          </form>
        </section>
      </div>
    `;

    const feed = document.getElementById('ai-chat-feed');
    if (feed) feed.scrollTop = feed.scrollHeight;

    /* Sync note from Notes workspace */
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
            html: `<strong>Synced Lecture Note:</strong> Loaded <em>"${Utils.esc(found.title)}"</em>. Ask me anything about it!`
          });
        });
        Utils.showToast(`Synced "${found.title}" to AI Coach`);
        renderQaTab(container);
      });
    }

    /* Upload .txt / .md */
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
            s.wsAiDoc.docTitle = file.name.replace(/\.(txt|md)$/i, '');
            s.wsAiDoc.docText = text;
          });
          Utils.showToast(`Loaded "${file.name}"`);
          renderQaTab(container);
        };
        reader.readAsText(file);
      });
    }

    /* Presets */
    container.querySelectorAll('[data-sample-doc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-sample-doc');
        const sample = Store.SAMPLE_DOCS[key];
        if (!sample) return;
        Store.update((s) => {
          s.wsAiDoc.docTitle = sample.title;
          s.wsAiDoc.docText = sample.body;
        });
        Utils.showToast(`Loaded preset "${sample.title}"`);
        renderQaTab(container);
      });
    });

    /* Persist edits to doc title/text */
    const docTitleEl = document.getElementById('ai-doc-title');
    const docTextEl = document.getElementById('ai-doc-text');
    const saveDocContext = () => {
      Store.update((s) => {
        s.wsAiDoc.docTitle = docTitleEl.value.trim() || 'Untitled Source';
        s.wsAiDoc.docText = docTextEl.value.trim();
      });
    };
    if (docTitleEl) docTitleEl.addEventListener('change', saveDocContext);
    if (docTextEl) docTextEl.addEventListener('change', saveDocContext);

    /* Send to Study Kit */
    const toKitBtn = document.getElementById('send-to-kit-btn');
    if (toKitBtn) {
      toKitBtn.addEventListener('click', () => {
        saveDocContext();
        const cur = Store.getState().wsAiDoc;
        Store.update((s) => {
          s.wsStudyKit = Store.buildStudyKitFromText(cur.docTitle, cur.docText, s.wsStudyKit.difficulty || 'Standard');
          s.continueLearning.subject = cur.docTitle;
        });
        quizSelections = {};
        quizGraded = false;
        Utils.showToast('Generated fresh Study Kit & Flashcards!');
        setTab('study-kit');
      });
    }

    /* Thesis milestones update */
    container.querySelectorAll('[data-chapter-id]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const cid = sel.getAttribute('data-chapter-id');
        Store.update((s) => {
          const ch = s.wsThesis.chapters.find((c) => c.id === cid);
          if (ch) ch.status = sel.value;
        });
        Utils.showToast('Thesis milestone updated — synced to Mastery Chart');
        renderQaTab(container);
      });
    });

    /* Coach style switch */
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
      Store.update((s) => {
        s.wsAiDoc.chat.push({ role: 'user', html: Utils.esc(q) });
        const reply = buildGroundedReply(q, s.wsAiDoc.docTitle, s.wsAiDoc.docText, s.wsAiDoc.coachStyle);
        s.wsAiDoc.chat.push({ role: 'assistant', html: reply });
      });
      renderQaTab(container);
    };

    container.querySelectorAll('[data-quick-ask]').forEach((btn) => {
      btn.addEventListener('click', () => askQuestion(btn.getAttribute('data-quick-ask')));
    });

    const chatForm = document.getElementById('ai-chat-form');
    if (chatForm) {
      chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = document.getElementById('ai-chat-input');
        askQuestion(inp.value);
      });
    }

    const clearChatBtn = document.getElementById('clear-ai-chat-btn');
    if (clearChatBtn) {
      clearChatBtn.addEventListener('click', () => {
        Store.update((s) => {
          s.wsAiDoc.chat = [{
            role: 'assistant',
            html: `<strong>Chat cleared.</strong> Ready to answer questions grounded in <em>"${Utils.esc(s.wsAiDoc.docTitle)}"</em>.`
          }];
        });
        renderQaTab(container);
      });
    }
  }

  /* ========================================================================
     TAB 2: AI STUDY KITS, SUMMARY REVIEWER & SCORED PRACTICE QUIZ
     ======================================================================== */
  function renderStudyKitTab(container) {
    const kit = Store.getState().wsStudyKit;
    const cards = kit.flashcards || [];
    const mastered = cards.filter((c) => c.mastered).length;
    const quiz = kit.quiz || [];
    const optLetters = ['A', 'B', 'C', 'D'];

    let correctCount = 0;
    if (quizGraded) {
      quiz.forEach((q, idx) => {
        if (quizSelections[idx] === q.correctIndex) correctCount += 1;
      });
    }

    container.innerHTML = `
      <!-- Top Kit Generator Card -->
      <section class="surface-card widget-card kit-gen-card">
        <div class="section-header-row">
          <h3 class="section-title">Generate or Refresh Study Kit</h3>
          <span class="badge badge-brand">Last Quiz Score: ${kit.lastQuizPct || 0}%</span>
        </div>

        <form id="kit-gen-form">
          <div class="kit-gen-grid">
            <div class="form-group">
              <label class="form-label" for="kit-title-inp">Study Kit Topic</label>
              <input id="kit-title-inp" type="text" class="form-input" value="${Utils.esc(kit.title)}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="kit-diff-sel">Quiz Rigor</label>
              <select id="kit-diff-sel" class="form-select">
                ${['Foundational', 'Standard', 'Exam Rigor'].map((d) => `
                  <option value="${d}" ${kit.difficulty === d ? 'selected' : ''}>${d}</option>
                `).join('')}
              </select>
            </div>
            <button type="submit" class="btn btn-cta-gradient">Regenerate Study Kit</button>
          </div>
          <div class="form-group">
            <label class="form-label" for="kit-source-inp">Source Lecture Notes</label>
            <textarea id="kit-source-inp" class="form-textarea" rows="3" placeholder="Paste lecture notes or syllabus paragraphs to build flashcards, summaries, and a practice quiz...">${Utils.esc(kit.sourceText)}</textarea>
          </div>
        </form>
      </section>

      <div class="kit-workspace-grid">
        <!-- Left: Executive Summary & Flashcard Deck Link -->
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Executive Summary</h3>
            <span class="badge badge-academics">${(kit.summaryBullets || []).length} Key Takeaways</span>
          </div>

          <div class="kit-bullets-list">
            ${(kit.summaryBullets || []).map((b, i) => `
              <div class="kit-bullet-item"><strong>${i + 1}.</strong> ${Utils.esc(b)}</div>
            `).join('')}
          </div>

          <div class="kit-actions-row">
            <button type="button" id="copy-summary-btn" class="btn btn-secondary btn-sm">Copy Summary</button>
            <button type="button" id="download-reviewer-btn" class="btn btn-primary btn-sm">Download .md Reviewer</button>
          </div>

          <div class="kit-deck-banner">
            <div>
              <strong style="font-size:0.88rem;color:var(--accent-brand-text);">Active 3D Flashcard Deck</strong>
              <div class="optional-tag" style="margin-top:2px;">${mastered} of ${cards.length} cards mastered • synced across Notes &amp; Dashboard</div>
            </div>
            <a href="notes.html#flashcards" class="btn btn-primary btn-sm">Practice 3D Deck →</a>
          </div>
        </section>

        <!-- Right: Scored Practice Quiz -->
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <div>
              <h3 class="section-title">Scored Practice Quiz</h3>
              <span class="optional-tag">${quizGraded ? `Scored ${correctCount} / ${quiz.length} (${Math.round((correctCount / Math.max(1, quiz.length)) * 100)}%)` : 'Select an answer for each question, then grade'}</span>
            </div>
            <div style="display:flex;gap:7px;">
              ${quizGraded ? '<button type="button" id="reset-quiz-btn" class="btn btn-secondary btn-xs">Retake</button>' : ''}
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
      </div>
    `;

    /* Regenerate Kit */
    const genForm = document.getElementById('kit-gen-form');
    if (genForm) {
      genForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('kit-title-inp').value.trim();
        const diff = document.getElementById('kit-diff-sel').value;
        const src = document.getElementById('kit-source-inp').value.trim();
        Store.update((s) => {
          s.wsStudyKit = Store.buildStudyKitFromText(title, src, diff);
          s.continueLearning.subject = title || s.continueLearning.subject;
        });
        quizSelections = {};
        quizGraded = false;
        Utils.showToast(`Built new ${diff} Study Kit for "${title}"`);
        renderStudyKitTab(container);
      });
    }

    /* Copy & Download Reviewer */
    const copyBtn = document.getElementById('copy-summary-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const txt = (kit.summaryBullets || []).map((b, i) => `${i + 1}. ${b}`).join('\n');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).catch(() => {});
        }
        Utils.showToast('Copied executive summary to clipboard');
      });
    }

    const dlBtn = document.getElementById('download-reviewer-btn');
    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        const md = [
          `# ${kit.title} — Acadia Study Reviewer`,
          `\n## Key Takeaways`,
          ...(kit.summaryBullets || []).map((b) => `- ${b}`),
          `\n## Active Recall Flashcards`,
          ...cards.map((c, i) => `### Card ${i + 1}\n**Q:** ${c.front}\n**A:** ${c.back}\n`)
        ].join('\n');
        Utils.downloadFile(`${(kit.title || 'study-kit').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`, md, 'text/markdown;charset=utf-8');
        Utils.showToast('Downloaded Markdown study reviewer');
      });
    }

    /* Quiz selection & grading */
    container.querySelectorAll('[data-quiz-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (quizGraded) return;
        const qIdx = Number(btn.getAttribute('data-quiz-q'));
        const oIdx = Number(btn.getAttribute('data-quiz-o'));
        quizSelections[qIdx] = oIdx;
        renderStudyKitTab(container);
      });
    });

    const gradeBtn = document.getElementById('grade-quiz-btn');
    if (gradeBtn) {
      gradeBtn.addEventListener('click', () => {
        if (quiz.length === 0) return;
        quizGraded = true;
        let right = 0;
        quiz.forEach((q, idx) => {
          if (quizSelections[idx] === q.correctIndex) right += 1;
        });
        const pct = Math.round((right / quiz.length) * 100);
        Store.update((s) => {
          s.wsStudyKit.lastQuizPct = pct;
        });
        Utils.showToast(`Quiz graded: ${right}/${quiz.length} (${pct}%) — Mastery updated!`);
        renderStudyKitTab(container);
      });
    }

    const resetBtn = document.getElementById('reset-quiz-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        quizSelections = {};
        quizGraded = false;
        renderStudyKitTab(container);
      });
    }
  }

  /* ========================================================================
     TAB 3: SPEAKING & ORAL DEFENSE COACH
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

    return { wordCount, fillerCount, wpm, pacingLabel, pacingClass, clarity, highlightedHtml };
  }

  function stopRehearsal() {
    speakRunning = false;
    if (speakInterval) {
      clearInterval(speakInterval);
      speakInterval = null;
    }
    if (recognition) {
      try { recognition.stop(); } catch (err) { /* noop */ }
      recognition = null;
    }
  }

  function renderSpeakingTab(container) {
    const prompts = SPEAKING_PROMPTS[speakMode] || SPEAKING_PROMPTS['Thesis Defense'];
    const currentPrompt = prompts[speakPromptIdx % prompts.length];
    const stats = analyzeTranscript(speakTranscript, speakElapsedSec);

    container.innerHTML = `
      <div class="speak-grid">
        <!-- Left: Rehearsal Controls & Transcript Input -->
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Oral Defense &amp; Delivery Studio</h3>
            <div class="filter-pills">
              ${Object.keys(SPEAKING_PROMPTS).map((m) => `
                <button type="button" class="filter-pill ${speakMode === m ? 'active' : ''}" data-speak-mode="${m}">${m}</button>
              `).join('')}
            </div>
          </div>

          <div class="speak-prompt-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <span class="badge badge-focus">${Utils.esc(speakMode)} Prompt</span>
              <button type="button" id="spin-prompt-btn" class="btn btn-secondary btn-xs">Next Prompt</button>
            </div>
            <p style="font-size:0.86rem;color:var(--text-primary);font-weight:550;line-height:1.5;">${Utils.esc(currentPrompt)}</p>
          </div>

          <div class="speak-stage-row">
            <div>
              <div style="font-size:0.72rem;color:var(--sidebar-text-muted);font-weight:600;">REHEARSAL CLOCK</div>
              <div id="speak-timer-val" class="speak-timer-val">${Utils.formatMMSS(speakElapsedSec)}</div>
            </div>
            <div class="waveform-bars ${speakRunning ? 'active' : ''}" aria-hidden="true">
              ${Array.from({ length: 12 }).map(() => '<span class="waveform-bar"></span>').join('')}
            </div>
            <div style="display:flex;gap:7px;">
              <button type="button" id="toggle-rehearse-btn" class="btn ${speakRunning ? 'btn-danger' : 'btn-cta-gradient'} btn-sm">
                ${speakRunning ? 'Stop' : 'Start Session'}
              </button>
              <button type="button" id="reset-speak-btn" class="btn btn-secondary btn-sm">Reset</button>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="speak-transcript-inp">Live / Practice Transcript (edit or paste to evaluate)</label>
            <textarea id="speak-transcript-inp" class="form-textarea" rows="5" placeholder="Speak with microphone or type/paste your script here...">${Utils.esc(speakTranscript)}</textarea>
          </div>
        </section>

        <!-- Right: Rubric Metrics & Crimson Filler Highlight -->
        <section class="surface-card widget-card">
          <div class="section-header-row">
            <h3 class="section-title">Clarity &amp; Pacing Feedback</h3>
            <span class="badge ${stats.pacingClass}">${stats.pacingLabel}</span>
          </div>

          <div class="speak-metrics-grid">
            <div class="speak-metric-box">
              <div class="speak-metric-label">Clarity Score</div>
              <div id="speak-clarity-val" class="speak-metric-val" style="color:var(--accent-brand-text);">${stats.clarity}%</div>
            </div>
            <div class="speak-metric-box">
              <div class="speak-metric-label">Speaking Pace</div>
              <div id="speak-wpm-val" class="speak-metric-val" style="color:var(--accent-academics-text);">${stats.wpm} WPM</div>
            </div>
            <div class="speak-metric-box">
              <div class="speak-metric-label">Filler Words</div>
              <div id="speak-filler-val" class="speak-metric-val" style="color:${stats.fillerCount > 0 ? 'var(--accent-finance-neg-text)' : 'var(--accent-finance-pos-text)'};">${stats.fillerCount}</div>
            </div>
            <div class="speak-metric-box">
              <div class="speak-metric-label">Word Count</div>
              <div id="speak-words-val" class="speak-metric-val">${stats.wordCount} words</div>
            </div>
          </div>

          <div class="form-label" style="margin-bottom:6px;">Highlighted Filler Detection</div>
          <div id="speak-preview-box" class="speak-preview-box">
            ${stats.highlightedHtml || '<span style="color:var(--text-muted);">Start speaking or enter your script to inspect filler words.</span>'}
          </div>

          <div class="list-row-item" style="align-items:flex-start;">
            <div class="list-row-body">
              <div class="list-row-title">Coach Takeaway</div>
              <div class="list-row-meta" style="margin-top:4px;font-size:0.78rem;color:var(--text-secondary);">
                ${stats.fillerCount > 0
                  ? `Replace the ${stats.fillerCount} highlighted filler word(s) with a clean 1-second pause to sound more authoritative during panel Q&A.`
                  : 'Zero filler words detected! Maintain steady eye contact and pause briefly before stating your key metric.'}
              </div>
            </div>
          </div>
        </section>
      </div>
    `;

    container.querySelectorAll('[data-speak-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        speakMode = btn.getAttribute('data-speak-mode');
        speakPromptIdx = 0;
        renderSpeakingTab(container);
      });
    });

    const spinBtn = document.getElementById('spin-prompt-btn');
    if (spinBtn) {
      spinBtn.addEventListener('click', () => {
        speakPromptIdx += 1;
        renderSpeakingTab(container);
      });
    }

    const toggleBtn = document.getElementById('toggle-rehearse-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (speakRunning) {
          stopRehearsal();
          Utils.showToast('Rehearsal stopped — feedback refreshed');
          renderSpeakingTab(container);
        } else {
          speakRunning = true;
          speakElapsedSec = Math.max(1, speakElapsedSec);
          speakInterval = setInterval(() => {
            speakElapsedSec += 1;
            const tEl = document.getElementById('speak-timer-val');
            if (tEl) tEl.textContent = Utils.formatMMSS(speakElapsedSec);
          }, 1000);

          const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (SpeechRec) {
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
                  const ta = document.getElementById('speak-transcript-inp');
                  if (ta) ta.value = speakTranscript;
                }
              };
              recognition.start();
            } catch (err) {
              /* Microphone unavailable; timer + manual transcript still active */
            }
          }
          renderSpeakingTab(container);
        }
      });
    }

    const resetSpeakBtn = document.getElementById('reset-speak-btn');
    if (resetSpeakBtn) {
      resetSpeakBtn.addEventListener('click', () => {
        stopRehearsal();
        speakElapsedSec = 0;
        speakTranscript = '';
        renderSpeakingTab(container);
      });
    }

    const ta = document.getElementById('speak-transcript-inp');
    if (ta) {
      ta.addEventListener('input', () => {
        speakTranscript = ta.value;
        if (speakElapsedSec === 0 && speakTranscript.trim()) speakElapsedSec = 30;
        const live = analyzeTranscript(speakTranscript, speakElapsedSec);
        const cEl = document.getElementById('speak-clarity-val');
        const wEl = document.getElementById('speak-wpm-val');
        const fEl = document.getElementById('speak-filler-val');
        const wcEl = document.getElementById('speak-words-val');
        const pEl = document.getElementById('speak-preview-box');
        if (cEl) cEl.textContent = `${live.clarity}%`;
        if (wEl) wEl.textContent = `${live.wpm} WPM`;
        if (fEl) fEl.textContent = String(live.fillerCount);
        if (wcEl) wcEl.textContent = `${live.wordCount} words`;
        if (pEl) {
          pEl.innerHTML = live.highlightedHtml || '<span style="color:var(--text-muted);">Start speaking or enter your script to inspect filler words.</span>';
        }
      });
    }
  }

  render();
})();
