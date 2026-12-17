/* ==========================================================================
   STUDY HUB MODULE — Aligned Strictly to Section B.2 Specification:
   1. Acadia Meet (Google Meet-Style Live Online Study & Group Project Rooms)
   2. Community Library (Peer-Shared Academic Materials)
   3. Note Publishing & Sharing (Premium-Eligible Original Resources)
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;
  const Shell = window.AcadiaShell;

  let activeTab = 'meet'; // 'meet' | 'library' | 'publish'
  let activeRoomId = null;
  let meetSideTab = 'chat'; // 'chat' | 'agenda'
  let showSideDrawer = true;
  let micOn = true;
  let camOn = false;
  let screenSharing = false;
  let handRaised = false;
  let localStream = null;
  let screenStream = null;

  /* Shared Group Pomodoro inside Live Meet */
  let groupPomoSec = 25 * 60;
  let groupPomoRunning = false;
  let groupPomoInterval = null;

  /* Community Library filters */
  let libSearch = '';
  let libSubject = 'all';
  let previewNoteId = null;

  function resolveTabFromHash() {
    const h = window.location.hash.replace(/^#/, '');
    if (h === 'library' || h === 'study-hub') activeTab = 'library';
    else if (h === 'publish') activeTab = 'publish';
    else activeTab = 'meet';
  }

  function stopMediaTracks() {
    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
      localStream = null;
    }
    if (screenStream) {
      screenStream.getTracks().forEach((t) => t.stop());
      screenStream = null;
    }
    camOn = false;
    screenSharing = false;
    if (groupPomoInterval) {
      clearInterval(groupPomoInterval);
      groupPomoInterval = null;
      groupPomoRunning = false;
    }
  }

  function render() {
    const root = document.getElementById('notes-root');
    if (!root) return;

    const st = Store.getState();
    const rooms = st.wsMeetRooms || [];
    const notes = st.wsCommunityNotes || [];

    root.innerHTML = `
      <div class="view-animate">
        <div class="ws-command-bar">
          <div class="ws-title-block">
            <div class="ws-title-meta">
              <span class="badge badge-savings">${rooms.length} Live Meet Rooms</span>
              <span class="badge badge-neutral">${notes.length} Community Resources</span>
            </div>
            <h2>Collaborative Rooms &amp; Peer Resources</h2>
            <p>Meet classmates online for study sprints or group projects, explore shared reviewers, and publish your original notes.</p>
          </div>

          <div class="ws-tabs-bar" role="tablist">
            <button type="button" class="ws-tab-btn ${activeTab === 'meet' ? 'active' : ''}" data-shtab="meet">Live Study Meet ${!Store.hasAccess('live_study_meet') ? '<span class="tab-lock-pill">🔒 Pro</span>' : ''}</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'library' ? 'active' : ''}" data-shtab="library">Community Library ${!Store.hasAccess('community_library') ? '<span class="tab-lock-pill">🔒 Plus</span>' : ''}</button>
            <button type="button" class="ws-tab-btn ${activeTab === 'publish' ? 'active' : ''}" data-shtab="publish">Publish &amp; Share ${!Store.hasAccess('note_publishing') ? '<span class="tab-lock-pill">🔒 Pro</span>' : ''}</button>
          </div>
        </div>

        <div id="studyhub-tab-body"></div>
      </div>
    `;

    root.querySelectorAll('[data-shtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-shtab');
        if (next !== 'meet' && activeRoomId) {
          stopMediaTracks();
          activeRoomId = null;
        }
        activeTab = next;
        window.location.hash = next === 'meet' ? '' : `#${next}`;
        render();
      });
    });

    const body = root.querySelector('#studyhub-tab-body');
    if (activeTab === 'meet') renderMeetTab(body, st);
    else if (activeTab === 'library') renderLibraryTab(body, st);
    else renderPublishTab(body, st);
  }

  /* ========================================================================
     TAB 1: ACADIA MEET (GOOGLE MEET-STYLE VIRTUAL STUDY & PROJECT ROOMS)
     ======================================================================== */
  function renderMeetTab(container, st) {
    if (!Store.hasAccess('live_study_meet')) {
      container.innerHTML = Shell.renderLockGate({
        featureKey: 'live_study_meet',
        title: 'Live Virtual Study Rooms (Acadia Meet)',
        description: 'Host Google Meet-style study sessions and group project rooms with live video/mic, screen share, shared Pomodoro, and chat.'
      });
      Shell.bindLockGateActions(container);
      return;
    }

    const rooms = st.wsMeetRooms || [];
    const activeRoom = rooms.find((r) => r.id === activeRoomId);

    if (activeRoom) {
      renderActiveCallStage(container, st, activeRoom);
      return;
    }

    container.innerHTML = `
      <div class="meet-lobby-grid">
        <div style="display:flex;flex-direction:column;gap:var(--space-gap);">
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <h3 class="section-title">Start a Study / Project Meet</h3>
              <span class="badge badge-brand">Acadia Meet</span>
            </div>
            <form id="create-meet-form" style="display:flex;flex-direction:column;gap:10px;">
              <div class="form-group">
                <label class="form-label" for="meet-name-inp">Room Name</label>
                <input id="meet-name-inp" type="text" class="form-input" placeholder="e.g., Group 4 Capstone Sabot" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="meet-mode-sel">Session Type</label>
                <select id="meet-mode-sel" class="form-select">
                  <option value="Group Project Meet">Group Project Meet (Sabot &amp; Screen Share)</option>
                  <option value="Silent Study Sprint">Silent Study Together (Synced Pomodoro)</option>
                  <option value="Exam Review Room">Exam Review &amp; Q&amp;A Session</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="meet-topic-inp">Agenda / Topic</label>
                <input id="meet-topic-inp" type="text" class="form-input" placeholder="Draft slides, assign parts, review notes..." />
              </div>
              <button type="submit" class="btn btn-cta-gradient">
                ${Utils.getIcon('video')}
                <span>Launch Instant Meet Room</span>
              </button>
            </form>
          </section>

          <section class="surface-card widget-card">
            <h3 class="section-title" style="margin-bottom:8px;">Join with Room Code</h3>
            <form id="join-code-form" style="display:flex;gap:8px;">
              <input id="join-code-inp" type="text" class="form-input" placeholder="e.g., acd-capstone-401" required />
              <button type="submit" class="btn btn-primary btn-sm">Join</button>
            </form>
          </section>
        </div>

        <section class="surface-card widget-card">
          <div class="section-header-row">
            <div>
              <h3 class="section-title">Active Online Study &amp; Project Rooms</h3>
              <div style="font-size:0.77rem;color:var(--text-muted);">Join classmates live with camera, mic, screen share, chat, and shared project checklist.</div>
            </div>
            <span class="meet-live-pill"><span class="meet-live-dot"></span> ${rooms.length} Live Now</span>
          </div>

          <div style="flex:1;display:flex;flex-direction:column;gap:12px;">
            ${rooms.length === 0 ? `
              <div class="empty-state-box">No live study rooms active right now. Launch a Study Meet on the left or join using a room code.</div>
            ` : rooms.map((rm) => `
              <article class="meet-room-card">
                <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <strong style="font-size:0.95rem;color:var(--text-primary);">${Utils.esc(rm.name)}</strong>
                      <span class="badge badge-academics">${Utils.esc(rm.mode)}</span>
                    </div>
                    <div style="font-size:0.78rem;color:var(--text-secondary);margin-top:3px;">
                      Hosted by <strong>${Utils.esc(rm.host)}</strong> &middot; ${Utils.esc(rm.topic)}
                    </div>
                  </div>
                  <span class="badge badge-neutral" style="font-family:var(--font-mono);">${Utils.esc(rm.code)}</span>
                </div>

                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:4px;">
                  <div style="display:flex;align-items:center;gap:6px;font-size:0.77rem;color:var(--text-muted);">
                    <span class="meet-live-pill"><span class="meet-live-dot"></span> ${(rm.participants || []).length} in room</span>
                    <span>${(rm.participants || []).map((p) => p.name.split(' ')[0]).join(', ')}</span>
                  </div>
                  <div style="display:flex;gap:8px;">
                    <button type="button" class="btn btn-secondary btn-sm" data-copy-room="${Utils.esc(rm.code)}">Copy Code</button>
                    <button type="button" class="btn btn-primary btn-sm" data-join-room="${rm.id}">
                      ${Utils.getIcon('video')}
                      <span>Join Meet</span>
                    </button>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        </section>
      </div>
    `;

    container.querySelector('#create-meet-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = container.querySelector('#meet-name-inp').value.trim();
      const mode = container.querySelector('#meet-mode-sel').value;
      const topic = container.querySelector('#meet-topic-inp').value.trim() || 'Online Study & Group Collaboration';
      if (!name) return;
      const code = `acd-${Math.random().toString(36).slice(2, 6)}-${Math.floor(100 + Math.random() * 899)}`;
      const id = `room_${Date.now()}`;
      const u = Store.getState().user;
      Store.update((s) => {
        s.wsMeetRooms.unshift({
          id,
          code,
          name,
          mode,
          host: `${u.firstName} ${u.lastName}`.trim(),
          topic,
          participants: [
            { name: 'Maren Maureen', initials: 'MM', role: 'Classmate', muted: true, hand: false, speaking: false }
          ],
          agenda: [{ id: `ag_${Date.now()}`, text: topic, done: false }],
          chat: [{ sender: 'Acadia Meet', time: 'Now', text: `Room "${name}" created. Share code ${code} with your groupmates!` }]
        });
      });
      activeRoomId = id;
      Utils.showToast(`Joined live room (${code})`);
      render();
    });

    container.querySelector('#join-code-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = container.querySelector('#join-code-inp').value.trim().toLowerCase();
      const match = rooms.find((r) => r.code.toLowerCase() === code);
      if (match) {
        activeRoomId = match.id;
        Utils.showToast(`Joined "${match.name}"!`);
        render();
      } else {
        Utils.showToast(`No active room found for "${code}". Try acd-capstone-401.`);
      }
    });

    container.querySelectorAll('[data-join-room]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeRoomId = btn.getAttribute('data-join-room');
        render();
      });
    });

    container.querySelectorAll('[data-copy-room]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.getAttribute('data-copy-room');
        if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
        Utils.showToast(`Copied room code: ${code}`);
      });
    });
  }

  function renderActiveCallStage(container, st, room) {
    const user = st.user;
    const myInitials = `${(user.firstName || 'S')[0]}${(user.lastName || 'T')[0]}`.toUpperCase();

    container.innerHTML = `
      <section class="meet-stage-shell">
        <div class="meet-topbar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="meet-live-pill"><span class="meet-live-dot"></span> LIVE</span>
            <strong style="font-size:0.96rem;">${Utils.esc(room.name)}</strong>
            <span class="meet-room-code">${Utils.esc(room.code)}</span>
            <button type="button" id="copy-invite-btn" class="btn btn-secondary btn-xs">Copy Invite</button>
          </div>
          <div class="meet-pomo-pill">
            <span>Group Sprint:</span>
            <span id="meet-pomo-clock">${Utils.formatMMSS(groupPomoSec)}</span>
            <button type="button" id="meet-pomo-toggle" class="btn btn-xs" style="background:rgba(255,255,255,0.18);color:#fff;">
              ${groupPomoRunning ? 'Pause' : 'Start 25m'}
            </button>
          </div>
        </div>

        <div class="meet-body-grid ${showSideDrawer ? '' : 'side-closed'}">
          <div class="meet-video-area">
            ${screenSharing ? `
              <div class="meet-screen-stage">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <strong style="font-size:0.84rem;color:#DFDEF8;">&#128421; You are presenting to ${room.participants.length + 1} participants</strong>
                  <button type="button" id="stop-share-inline" class="btn btn-danger btn-xs">Stop Presenting</button>
                </div>
                ${screenStream
                  ? `<video id="meet-screen-video" autoplay playsinline muted></video>`
                  : `<div style="padding:18px;border-radius:10px;background:rgba(15,18,38,0.65);border:1px dashed rgba(207,207,235,0.35);font-size:0.82rem;color:#E5E4F7;">
                      <strong>Shared Workspace Preview:</strong> ${Utils.esc(room.topic)}<br/>
                      <span style="opacity:0.8;">All groupmates can view your live notes, slides, and sabotage/project checklist in real time.</span>
                    </div>`}
              </div>
            ` : ''}

            <div class="meet-tiles-grid">
              <!-- Your Live Video / Avatar Tile -->
              <div class="meet-tile ${micOn ? 'is-speaking' : ''}">
                ${camOn && localStream ? `<video id="meet-local-video" autoplay playsinline muted></video>` : `
                  <div class="meet-avatar-circle">${Utils.esc(myInitials)}</div>
                `}
                ${handRaised ? `<span class="meet-hand-badge">&#9995; Hand Raised</span>` : ''}
                <span class="meet-tile-name">${Utils.esc(user.firstName)} (You) ${micOn ? '' : '· Muted'}</span>
              </div>

              <!-- Classmate Participant Tiles -->
              ${(room.participants || []).map((p) => `
                <div class="meet-tile ${p.speaking && !p.muted ? 'is-speaking' : ''}">
                  <div class="meet-avatar-circle">${Utils.esc(p.initials)}</div>
                  <div style="font-size:0.74rem;color:#C6C5E6;margin-top:8px;">${Utils.esc(p.role)}</div>
                  ${p.hand ? `<span class="meet-hand-badge">&#9995; Hand Raised</span>` : ''}
                  <span class="meet-tile-name">${Utils.esc(p.name)} ${p.muted ? '· Muted' : '· Live'}</span>
                </div>
              `).join('')}
            </div>
          </div>

          ${showSideDrawer ? `
            <aside class="meet-side-drawer">
              <div class="filter-pills" style="background:rgba(255,255,255,0.08);border-color:rgba(255,255,255,0.14);">
                <button type="button" class="filter-pill ${meetSideTab === 'chat' ? 'active' : ''}" data-mside="chat">Room Chat</button>
                <button type="button" class="filter-pill ${meetSideTab === 'agenda' ? 'active' : ''}" data-mside="agenda">Project Sabot (${(room.agenda || []).length})</button>
              </div>

              ${meetSideTab === 'chat' ? `
                <div id="meet-chat-feed" class="meet-chat-feed">
                  ${(room.chat || []).map((m) => `
                    <div class="meet-chat-msg">
                      <div style="display:flex;justify-content:space-between;gap:6px;">
                        <strong>${Utils.esc(m.sender)}</strong>
                        <span style="font-size:0.68rem;color:#9CA0C9;">${Utils.esc(m.time)}</span>
                      </div>
                      <div style="margin-top:2px;">${Utils.esc(m.text)}</div>
                    </div>
                  `).join('')}
                </div>
                <form id="meet-chat-form" style="display:flex;gap:6px;margin-top:auto;">
                  <input id="meet-chat-inp" type="text" class="form-input" style="background:rgba(255,255,255,0.1);border-color:rgba(255,255,255,0.2);color:#fff;" placeholder="Message group..." required />
                  <button type="submit" class="btn btn-primary btn-sm">Send</button>
                </form>
              ` : `
                <div class="meet-chat-feed">
                  ${(room.agenda || []).map((ag) => `
                    <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.08);font-size:0.79rem;cursor:pointer;">
                      <input type="checkbox" data-toggle-agenda="${ag.id}" ${ag.done ? 'checked' : ''} />
                      <span style="${ag.done ? 'text-decoration:line-through;opacity:0.65;' : ''}">${Utils.esc(ag.text)}</span>
                    </label>
                  `).join('')}
                </div>
                <form id="meet-agenda-form" style="display:flex;gap:6px;margin-top:auto;">
                  <input id="meet-agenda-inp" type="text" class="form-input" style="background:rgba(255,255,255,0.1);border-color:rgba(255,255,255,0.2);color:#fff;" placeholder="Add group task..." required />
                  <button type="submit" class="btn btn-primary btn-sm">Add</button>
                </form>
              `}
            </aside>
          ` : ''}
        </div>

        <div class="meet-controls-bar">
          <button type="button" id="meet-mic-btn" class="meet-ctrl-btn ${micOn ? '' : 'is-off'}">
            ${Utils.getIcon(micOn ? 'mic' : 'micOff')}
            <span>${micOn ? 'Mic On' : 'Muted'}</span>
          </button>
          <button type="button" id="meet-cam-btn" class="meet-ctrl-btn ${camOn ? 'is-active' : ''}">
            ${Utils.getIcon(camOn ? 'video' : 'videoOff')}
            <span>${camOn ? 'Cam On' : 'Turn On Cam'}</span>
          </button>
          <button type="button" id="meet-share-btn" class="meet-ctrl-btn ${screenSharing ? 'is-active' : ''}">
            ${Utils.getIcon('screenShare')}
            <span>${screenSharing ? 'Stop Share' : 'Share Screen'}</span>
          </button>
          <button type="button" id="meet-hand-btn" class="meet-ctrl-btn ${handRaised ? 'is-active' : ''}">
            <span>&#9995; ${handRaised ? 'Lower Hand' : 'Raise Hand'}</span>
          </button>
          <button type="button" id="meet-side-toggle" class="meet-ctrl-btn ${showSideDrawer ? 'is-active' : ''}">
            <span>Chat &amp; Sabot</span>
          </button>
          <button type="button" id="meet-leave-btn" class="meet-ctrl-btn leave-btn">
            ${Utils.getIcon('phoneOff')}
            <span>Leave Call</span>
          </button>
        </div>
      </section>
    `;

    // Attach active MediaStreams if available
    const localVid = container.querySelector('#meet-local-video');
    if (localVid && localStream) localVid.srcObject = localStream;
    const screenVid = container.querySelector('#meet-screen-video');
    if (screenVid && screenStream) screenVid.srcObject = screenStream;

    container.querySelector('#copy-invite-btn').addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(room.code).catch(() => {});
      Utils.showToast(`Room code "${room.code}" copied — send to groupmates!`);
    });

    container.querySelector('#meet-pomo-toggle').addEventListener('click', () => {
      if (groupPomoRunning) {
        clearInterval(groupPomoInterval);
        groupPomoInterval = null;
        groupPomoRunning = false;
      } else {
        groupPomoRunning = true;
        groupPomoInterval = setInterval(() => {
          groupPomoSec = Math.max(0, groupPomoSec - 1);
          const clock = document.getElementById('meet-pomo-clock');
          if (clock) clock.textContent = Utils.formatMMSS(groupPomoSec);
          if (groupPomoSec === 0) {
            clearInterval(groupPomoInterval);
            groupPomoRunning = false;
            Utils.showToast('Group Study Sprint Complete! Take a 5-min break.');
          }
        }, 1000);
      }
      render();
    });

    container.querySelector('#meet-mic-btn').addEventListener('click', () => {
      micOn = !micOn;
      if (localStream) localStream.getAudioTracks().forEach((t) => { t.enabled = micOn; });
      render();
    });

    container.querySelector('#meet-cam-btn').addEventListener('click', async () => {
      if (camOn) {
        if (localStream) {
          localStream.getTracks().forEach((t) => t.stop());
          localStream = null;
        }
        camOn = false;
        render();
      } else {
        try {
          if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            camOn = true;
            Utils.showToast('Camera connected live!');
          } else {
            camOn = true;
            Utils.showToast('Camera preview simulated (no hardware device detected).');
          }
        } catch (_) {
          camOn = false;
          Utils.showToast('Camera access unavailable — staying in Avatar mode.');
        }
        render();
      }
    });

    const toggleShare = async () => {
      if (screenSharing) {
        if (screenStream) {
          screenStream.getTracks().forEach((t) => t.stop());
          screenStream = null;
        }
        screenSharing = false;
        render();
      } else {
        try {
          if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
            screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
            screenStream.getVideoTracks()[0].onended = () => { screenSharing = false; screenStream = null; render(); };
          }
        } catch (_) {
          screenStream = null; // fallback workspace share board
        }
        screenSharing = true;
        Utils.showToast('Presenting screen to Study Meet room');
        render();
      }
    };
    container.querySelector('#meet-share-btn').addEventListener('click', toggleShare);
    const stopShareInline = container.querySelector('#stop-share-inline');
    if (stopShareInline) stopShareInline.addEventListener('click', toggleShare);

    container.querySelector('#meet-hand-btn').addEventListener('click', () => {
      handRaised = !handRaised;
      render();
    });

    container.querySelector('#meet-side-toggle').addEventListener('click', () => {
      showSideDrawer = !showSideDrawer;
      render();
    });

    container.querySelector('#meet-leave-btn').addEventListener('click', () => {
      stopMediaTracks();
      activeRoomId = null;
      Utils.showToast('Left Study Meet room');
      render();
    });

    container.querySelectorAll('[data-mside]').forEach((btn) => {
      btn.addEventListener('click', () => {
        meetSideTab = btn.getAttribute('data-mside');
        render();
      });
    });

    const chatForm = container.querySelector('#meet-chat-form');
    if (chatForm) {
      chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = container.querySelector('#meet-chat-inp');
        const txt = inp.value.trim();
        if (!txt) return;
        Store.update((s) => {
          const r = (s.wsMeetRooms || []).find((x) => x.id === room.id);
          if (r) r.chat.push({ sender: `${user.firstName} (You)`, time: 'Now', text: txt });
        });
        render();
      });
    }

    const agendaForm = container.querySelector('#meet-agenda-form');
    if (agendaForm) {
      agendaForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const txt = container.querySelector('#meet-agenda-inp').value.trim();
        if (!txt) return;
        Store.update((s) => {
          const r = (s.wsMeetRooms || []).find((x) => x.id === room.id);
          if (r) r.agenda.push({ id: `ag_${Date.now()}`, text: txt, done: false });
        });
        render();
      });
    }

    container.querySelectorAll('[data-toggle-agenda]').forEach((chk) => {
      chk.addEventListener('change', () => {
        const agId = chk.getAttribute('data-toggle-agenda');
        Store.update((s) => {
          const r = (s.wsMeetRooms || []).find((x) => x.id === room.id);
          const item = r && r.agenda.find((a) => a.id === agId);
          if (item) item.done = chk.checked;
        });
        render();
      });
    });
  }

  /* ========================================================================
     TAB 2: COMMUNITY LIBRARY (Peer-Shared Academic Materials)
     ======================================================================== */
  function renderLibraryTab(container, st) {
    if (!Store.hasAccess('community_library')) {
      container.innerHTML = Shell.renderLockGate({
        featureKey: 'community_library',
        title: 'Community Study Library',
        description: 'Browse, read, bookmark, and download verified peer-shared reviewers and course cheat sheets.'
      });
      Shell.bindLockGateActions(container);
      return;
    }

    const notes = st.wsCommunityNotes || [];
    const subjects = Array.from(new Set(notes.map((n) => n.subject)));
    const filtered = notes.filter((n) => {
      if (libSubject !== 'all' && n.subject !== libSubject) return false;
      if (libSearch.trim()) {
        const hay = `${n.title} ${n.subject} ${n.author} ${n.summary}`.toLowerCase();
        if (!hay.includes(libSearch.trim().toLowerCase())) return false;
      }
      return true;
    });
    const activePreview = notes.find((n) => n.id === previewNoteId);

    container.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:var(--space-gap);">
        <section class="surface-card widget-card">
          <div class="section-header-row" style="flex-wrap:wrap;">
            <div class="filter-pills">
              <button type="button" class="filter-pill ${libSubject === 'all' ? 'active' : ''}" data-lsub="all">All Subjects (${notes.length})</button>
              ${subjects.map((sub) => `
                <button type="button" class="filter-pill ${libSubject === sub ? 'active' : ''}" data-lsub="${Utils.esc(sub)}">${Utils.esc(sub)}</button>
              `).join('')}
            </div>
            <input id="lib-search-inp" type="search" class="form-input" style="max-width:250px;" placeholder="Search peer reviewers..." value="${Utils.esc(libSearch)}" />
          </div>

          <div class="library-cards-grid">
            ${filtered.length === 0 ? `
              <div class="empty-state-box" style="grid-column:1 / -1;">No community study resources match your filter.</div>
            ` : filtered.map((nt) => `
              <article class="meet-room-card">
                <div style="display:flex;justify-content:space-between;gap:8px;">
                  <span class="badge badge-academics">${Utils.esc(nt.subject)}</span>
                  <span style="font-size:0.74rem;color:var(--text-muted);">&#9829; ${nt.likes}</span>
                </div>
                <strong style="font-size:0.93rem;color:var(--text-primary);">${Utils.esc(nt.title)}</strong>
                <p style="font-size:0.79rem;color:var(--text-secondary);line-height:1.45;">${Utils.esc(nt.summary)}</p>
                <div style="font-size:0.74rem;color:var(--text-muted);">Shared by <strong>${Utils.esc(nt.author)}</strong></div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
                  <button type="button" class="btn btn-primary btn-xs" data-read-lib="${nt.id}">Read Material</button>
                  <button type="button" class="btn btn-secondary btn-xs" data-like-lib="${nt.id}">${nt.likedByMe ? '♥ Liked' : '♡ Like'}</button>
                  <button type="button" class="btn btn-secondary btn-xs" data-dl-lib="${nt.id}">Download .MD</button>
                </div>
              </article>
            `).join('')}
          </div>
        </section>

        ${activePreview ? `
          <section class="surface-card widget-card">
            <div class="section-header-row">
              <div>
                <span class="badge badge-brand">${Utils.esc(activePreview.subject)}</span>
                <h3 class="section-title" style="margin-top:4px;">${Utils.esc(activePreview.title)}</h3>
              </div>
              <button type="button" id="close-lib-preview" class="btn btn-ghost btn-xs">Close Reader</button>
            </div>
            <pre style="white-space:pre-wrap;font-family:var(--font-sans);font-size:0.86rem;line-height:1.6;background:var(--bg-recessed);padding:16px;border-radius:12px;border:1px solid var(--border-default);margin-top:8px;">${Utils.esc(activePreview.content)}</pre>
          </section>
        ` : ''}
      </div>
    `;

    container.querySelectorAll('[data-lsub]').forEach((btn) => {
      btn.addEventListener('click', () => { libSubject = btn.getAttribute('data-lsub'); render(); });
    });
    const sInp = container.querySelector('#lib-search-inp');
    if (sInp) sInp.addEventListener('input', () => { libSearch = sInp.value; render(); });
    container.querySelectorAll('[data-read-lib]').forEach((btn) => {
      btn.addEventListener('click', () => { previewNoteId = btn.getAttribute('data-read-lib'); render(); });
    });
    const closePrev = container.querySelector('#close-lib-preview');
    if (closePrev) closePrev.addEventListener('click', () => { previewNoteId = null; render(); });
    container.querySelectorAll('[data-like-lib]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-like-lib');
        Store.update((s) => {
          const hit = s.wsCommunityNotes.find((x) => x.id === id);
          if (hit) {
            hit.likedByMe = !hit.likedByMe;
            hit.likes += hit.likedByMe ? 1 : -1;
          }
        });
        render();
      });
    });
    container.querySelectorAll('[data-dl-lib]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = notes.find((x) => x.id === btn.getAttribute('data-dl-lib'));
        if (hit) {
          Utils.downloadFile(`${hit.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`, hit.content, 'text/markdown;charset=utf-8');
          Utils.showToast('Downloaded community study resource!');
        }
      });
    });
  }

  /* ========================================================================
     TAB 3: NOTE PUBLISHING & SHARING (Premium-Eligible Original Resources)
     ======================================================================== */
  function renderPublishTab(container, st) {
    if (!Store.hasAccess('note_publishing')) {
      container.innerHTML = Shell.renderLockGate({
        featureKey: 'note_publishing',
        title: 'Note Publishing & Sharing',
        description: 'Publish and share your original academic reviewers, summaries, and study guides directly to the Acadia Community Library.'
      });
      Shell.bindLockGateActions(container);
      return;
    }

    const isEligible = true;
    const tierLabel = 'Acadia Pro';

    container.innerHTML = `
      <section class="surface-card widget-card">
        <div class="section-header-row">
          <div>
            <span class="badge ${isEligible ? 'badge-savings' : 'badge-brand'}">${isEligible ? `${tierLabel} Publisher Unlocked` : 'Premium Publisher Feature'}</span>
            <h3 class="section-title" style="margin-top:6px;">Publish &amp; Share Original Academic Resources</h3>
            <p style="font-size:0.81rem;color:var(--text-secondary);margin-top:2px;">
              Eligible Acadia Plus &amp; Pro scholars can publish verified reviewers, summaries, and study guides to the Community Library.
            </p>
          </div>
        </div>

        ${!isEligible ? `
          <div class="surface-recessed" style="padding:18px;border-radius:12px;border:1.5px solid var(--border-strong);margin-top:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <strong style="font-size:0.9rem;color:var(--text-primary);">Upgrade to Acadia Plus (₱149/mo) or Pro (₱299/mo) to Publish</strong>
              <p style="font-size:0.79rem;color:var(--text-secondary);margin-top:3px;">You are currently on <strong>Acadia Free</strong>. Upgrade anytime to publish and share original academic resources.</p>
            </div>
            <button type="button" id="open-plans-from-pub" class="btn btn-cta-gradient btn-sm">View Acadia Plans</button>
          </div>
        ` : `
          <form id="publish-resource-form" style="display:flex;flex-direction:column;gap:12px;margin-top:12px;">
            <div style="display:grid;grid-template-columns:1fr 200px;gap:10px;">
              <div class="form-group">
                <label class="form-label" for="pub-title">Resource Title</label>
                <input id="pub-title" type="text" class="form-input" placeholder="e.g., Data Structures &amp; Algorithms Finals Reviewer" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="pub-subject">Subject / Discipline</label>
                <input id="pub-subject" type="text" class="form-input" placeholder="Computer Science" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="pub-summary">Short Description</label>
              <input id="pub-summary" type="text" class="form-input" placeholder="Key topics covered in this study resource..." required />
            </div>
            <div class="form-group">
              <label class="form-label" for="pub-content">Original Reviewer / Notes Content</label>
              <textarea id="pub-content" class="form-textarea" rows="7" placeholder="# Key Concepts&#10;- Concept 1&#10;- Formula / Definition..." required></textarea>
            </div>
            <button type="submit" class="btn btn-cta-gradient">Publish to Community Library</button>
          </form>
        `}
      </section>
    `;

    const upgBtn = container.querySelector('#open-plans-from-pub');
    if (upgBtn) {
      upgBtn.addEventListener('click', () => {
        const modal = document.getElementById('upgrade-modal');
        if (modal) modal.classList.remove('hidden');
      });
    }

    const pubForm = container.querySelector('#publish-resource-form');
    if (pubForm) {
      pubForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const u = Store.getState().user;
        Store.update((s) => {
          s.wsCommunityNotes.unshift({
            id: `cn_${Date.now()}`,
            title: container.querySelector('#pub-title').value.trim(),
            subject: container.querySelector('#pub-subject').value.trim() || 'General',
            author: `${u.firstName} ${u.lastName}`.trim(),
            likes: 1,
            likedByMe: true,
            bookmarked: false,
            summary: container.querySelector('#pub-summary').value.trim(),
            content: container.querySelector('#pub-content').value.trim()
          });
        });
        Utils.showToast('Published your original resource to the Community Library!');
        activeTab = 'library';
        window.location.hash = '#library';
        render();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    resolveTabFromHash();
    Shell.init({
      basePath: '..',
      activePage: 'notes',
      breadcrumb: 'Workspaces',
      pageTitle: 'Study Hub'
    });
    render();
    window.addEventListener('hashchange', () => { resolveTabFromHash(); render(); });
    window.addEventListener('acadia:statechange', render);
    window.addEventListener('beforeunload', stopMediaTracks);
  });
})();
