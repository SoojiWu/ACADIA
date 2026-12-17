/* ==========================================================================
   STUDENT AUTHENTICATION MODULE — Dual-Container Liquid Wave Portal,
   2-Step Onboarding, Live Crest/Bunny Physics & Bidirectional Warp Launch
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;

  let mode = 'login'; // 'login' (wave on LEFT, Login on RIGHT) | 'register' (wave on RIGHT, Register on LEFT)
  let regStep = 1; // Desktop 2-step state (1 or 2)
  let mobileRegPage = 1; // Mobile continuous 4-page state (1, 2, 3, or 4)
  let pickedGoalMins = 150;
  let isTransitioning = false;
  let isWaveGliding = false;
  let waveMoveTimer = null;

  const MOBILE_REG_META = {
    1: { label: 'Your Name & Email', nextLabel: 'Next: Password' },
    2: { label: 'Create Password', nextLabel: 'Next: Campus' },
    3: { label: 'Your Campus & ID', nextLabel: 'Next: Program' },
    4: { label: 'Degree & Launch', nextLabel: 'Create Account' }
  };

  function isMobileRegViewport() {
    return window.innerWidth <= 640;
  }

  /* ========================================================================
     60FPS GPU-ONLY WARP TRANSITION (WORKS FROM EITHER LEFT OR RIGHT WAVE SIDE)
     ======================================================================== */
  function launchWarpTransition(statusLabel, targetUrl) {
    if (isTransitioning) return;
    isTransitioning = true;

    const shell = document.getElementById('student-auth-shell');
    const rail = document.getElementById('auth-editorial-rail');
    const curtain = document.getElementById('warp-curtain-bg');
    const emblemCenter = document.getElementById('live-emblem-center');
    const stage = document.getElementById('live-emblem-stage');
    const crestSlot = document.getElementById('live-crest-slot');
    const statusEl = document.getElementById('warp-status-text');
    const dest = targetUrl || 'dashboard.html';

    if (statusEl && statusLabel) statusEl.textContent = statusLabel;

    try {
      sessionStorage.setItem('acadia_warp_arrive', '1');
    } catch (err) { /* ignore storage restrictions */ }

    if (!shell || !rail || !curtain || !emblemCenter) {
      window.location.href = dest;
      return;
    }

    /* Single read batch BEFORE any DOM writes (zero layout thrash) */
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const railRect = rail.getBoundingClientRect();
    const emblemRect = emblemCenter.getBoundingClientRect();
    const crestRect = (crestSlot || stage || emblemCenter).getBoundingClientRect();
    const isMobileStack = vw <= 920;
    const isOnRight = mode === 'register' && !isMobileStack;

    /* Pin transform-origin & glide directly to the circular logo's exact geometric center */
    const crestCenterX = crestRect.left + crestRect.width / 2;
    const crestCenterY = crestRect.top + crestRect.height / 2;
    const originX = Math.round(crestCenterX - emblemRect.left);
    const originY = Math.round(crestCenterY - emblemRect.top);
    const glideX = Math.round(vw / 2 - crestCenterX);
    const glideY = Math.round(vh / 2 - crestCenterY);

    /* Write batch 1 */
    if (crestSlot) crestSlot.style.transform = 'none';
    if (stage) stage.setAttribute('data-proximity', 'hover');

    emblemCenter.style.transformOrigin = `${originX}px ${originY}px`;
    emblemCenter.style.setProperty('--glide-x', `${glideX}px`);
    emblemCenter.style.setProperty('--glide-y', `${glideY}px`);

    if (isMobileStack) {
      curtain.style.transformOrigin = 'center top';
      curtain.style.transform = `scale3d(1, ${Math.min(1, (railRect.height + 16) / vh).toFixed(4)}, 1)`;
    } else if (isOnRight) {
      curtain.style.transformOrigin = 'right center';
      curtain.style.transform = `scale3d(${(railRect.width / vw).toFixed(4)}, 1, 1)`;
    } else {
      curtain.style.transformOrigin = 'left center';
      curtain.style.transform = `scale3d(${(railRect.width / vw).toFixed(4)}, 1, 1)`;
    }
    curtain.classList.add('is-pinned');

    /* Write batch 2 — unified single-frame flow (collapse + curtain + emblem glide at once) */
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        curtain.classList.add('is-expanded');
        shell.classList.add('is-entering');
      });
    });

    /* Stage 2: Snappy, zero-lag collapse exit into Dashboard */
    const chargeMs = isMobileStack ? 460 : 580;
    const navMs = isMobileStack ? 720 : 860;

    setTimeout(() => {
      shell.classList.add('is-warping');
      if (statusEl) statusEl.textContent = 'Building workspace…';
    }, chargeMs);

    setTimeout(() => {
      window.location.href = dest;
    }, navMs);
  }

  function showAlert(msg, isSuccess) {
    const loginBox = document.getElementById('auth-alert-box');
    const regBox = document.getElementById('register-alert-box');
    const activeBox = mode === 'register' ? (regBox || loginBox) : loginBox;
    const otherBox = activeBox === regBox ? loginBox : regBox;

    if (otherBox) {
      otherBox.classList.add('hidden');
      otherBox.classList.remove('success');
      otherBox.textContent = '';
    }
    if (!activeBox) return;
    if (!msg) {
      activeBox.classList.add('hidden');
      activeBox.classList.remove('success');
      activeBox.textContent = '';
    } else {
      activeBox.textContent = msg;
      activeBox.classList.toggle('success', Boolean(isSuccess));
      activeBox.classList.remove('hidden');
    }
  }

  function setFieldError(inputId, msg) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(`err-${inputId}`);
    if (input) input.classList.toggle('is-invalid', Boolean(msg));
    if (err) {
      err.textContent = msg || '';
      err.classList.toggle('hidden', !msg);
    }
  }

  function clearAllFieldErrors() {
    document.querySelectorAll('.form-input.is-invalid, .form-select.is-invalid').forEach((el) => {
      el.classList.remove('is-invalid');
    });
    document.querySelectorAll('.field-error').forEach((el) => {
      el.textContent = '';
      el.classList.add('hidden');
    });
  }

  function setRegStep(step) {
    regStep = step === 2 ? 2 : 1;
    showAlert('');
    clearAllFieldErrors();

    const pane1 = document.getElementById('reg-step-1');
    const pane2 = document.getElementById('reg-step-2');
    const st1 = document.getElementById('stepper-1');
    const st2 = document.getElementById('stepper-2');
    const line = document.getElementById('stepper-line');
    if (!pane1 || !pane2) return;

    if (regStep === 1) {
      pane1.classList.remove('hidden');
      pane2.classList.add('hidden');
      if (st1) st1.className = 'reg-step-pill active';
      if (st2) st2.className = 'reg-step-pill';
      if (line) line.classList.remove('done');
    } else {
      pane1.classList.add('hidden');
      pane2.classList.remove('hidden');
      if (st1) st1.className = 'reg-step-pill done';
      if (st2) st2.className = 'reg-step-pill active';
      if (line) line.classList.add('done');
      const schoolInput = document.getElementById('su-school');
      if (schoolInput && !schoolInput.value && !isMobileRegViewport()) schoolInput.focus();
    }
  }

  function setMobileRegPage(pageNum, direction) {
    const clamped = Math.max(1, Math.min(4, Number(pageNum) || 1));
    mobileRegPage = clamped;
    setRegStep(clamped <= 2 ? 1 : 2);

    const form = document.getElementById('signup-form');
    const regCard = document.querySelector('#register-panel .auth-card-clean');
    const lblEl = document.getElementById('mobile-reg-step-label');
    const cntEl = document.getElementById('mobile-reg-step-count');
    const backBtn = document.getElementById('mobile-reg-back-btn');
    const nextLbl = document.getElementById('mobile-reg-next-label');
    const meta = MOBILE_REG_META[clamped];

    if (form) form.setAttribute('data-mobile-step', String(clamped));
    if (regCard) regCard.setAttribute('data-mobile-reg-page', String(clamped));
    if (lblEl && meta) lblEl.textContent = meta.label;
    if (cntEl) cntEl.textContent = `${clamped} / 4`;
    if (nextLbl && meta) nextLbl.textContent = meta.nextLabel;
    if (backBtn) backBtn.classList.toggle('hidden', clamped === 1);

    document.querySelectorAll('[data-reg-seg]').forEach((seg) => {
      const n = Number(seg.getAttribute('data-reg-seg'));
      seg.classList.toggle('done', n < clamped);
      seg.classList.toggle('active', n === clamped);
    });

    document.querySelectorAll('.reg-subpage').forEach((sub) => {
      const isCur = Number(sub.getAttribute('data-mobile-page')) === clamped;
      sub.classList.remove('is-active-page', 'slide-from-right', 'slide-from-left');
      if (isCur) {
        void sub.offsetWidth;
        sub.classList.add('is-active-page', direction === 'back' ? 'slide-from-left' : 'slide-from-right');
      }
    });
  }

  function validateMobileRegPage(pageNum) {
    clearAllFieldErrors();
    showAlert('');
    let valid = true;

    if (pageNum === 1) {
      const first = document.getElementById('su-first').value.trim();
      const last = document.getElementById('su-last').value.trim();
      const email = document.getElementById('su-email').value.trim();
      if (!first) { setFieldError('su-first', 'First name is required.'); valid = false; }
      if (!last) { setFieldError('su-last', 'Last name is required.'); valid = false; }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('su-email', 'Enter a valid university or personal email.');
        valid = false;
      } else {
        const dup = (Store.getRegisteredUsers() || []).find(
          (u) => u.email.toLowerCase() === email.toLowerCase()
        );
        if (dup) {
          setFieldError('su-email', 'This email is already registered.');
          valid = false;
        }
      }
    } else if (pageNum === 2) {
      const pw = document.getElementById('su-password').value;
      const confirm = document.getElementById('su-confirm').value;
      if (pw.length < 6) { setFieldError('su-password', 'Min. 6 characters.'); valid = false; }
      if (pw !== confirm) { setFieldError('su-confirm', 'Passwords do not match.'); valid = false; }
    } else if (pageNum === 3) {
      const school = document.getElementById('su-school').value.trim();
      const studentId = document.getElementById('su-student-id').value.trim();
      if (!school) { setFieldError('su-school', 'Enter your university or school.'); valid = false; }
      if (!studentId) { setFieldError('su-student-id', 'Enter your Student ID.'); valid = false; }
    } else if (pageNum === 4) {
      const program = document.getElementById('su-program').value.trim();
      const terms = document.getElementById('su-terms').checked;
      if (!program) { setFieldError('su-program', 'Enter your degree program.'); valid = false; }
      if (!terms) { showAlert('Please agree to Acadia’s Student Terms.'); valid = false; }
    }
    return valid;
  }

  /* ========================================================================
     BIDIRECTIONAL SLOW LIQUID SLUG-WAVE MODE SWITCHER
     ======================================================================== */
  function setMode(nextMode, animate) {
    const resolved = nextMode === 'register' || nextMode === 'signup' ? 'register' : 'login';
    const changed = resolved !== mode;
    mode = resolved;

    showAlert('');
    clearAllFieldErrors();

    const shell = document.getElementById('student-auth-shell');
    const loginPanel = document.getElementById('login-panel');
    const registerPanel = document.getElementById('register-panel');
    const stage = document.getElementById('live-emblem-stage');

    if (shell) {
      if (animate !== false && changed) {
        if (waveMoveTimer) clearTimeout(waveMoveTimer);
        isWaveGliding = true;
        shell.classList.remove('is-wave-moving', 'dir-right', 'dir-left');
        /* Force clean animation retrigger on next frame */
        void shell.offsetWidth;
        shell.classList.add('is-wave-moving', mode === 'register' ? 'dir-right' : 'dir-left');

        /* Playful bunny hop as the wave glides across */
        if (stage) {
          stage.classList.remove('is-hopping');
          void stage.offsetWidth;
          stage.classList.add('is-hopping');
          setTimeout(() => stage.classList.remove('is-hopping'), 580);
        }

        waveMoveTimer = setTimeout(() => {
          shell.classList.remove('is-wave-moving', 'dir-right', 'dir-left');
          isWaveGliding = false;
          waveMoveTimer = null;
        }, 900);
      }

      shell.classList.toggle('is-register-mode', mode === 'register');
      shell.setAttribute('data-auth-mode', mode);
    }

    if (loginPanel) loginPanel.setAttribute('aria-hidden', String(mode === 'register'));
    if (registerPanel) registerPanel.setAttribute('aria-hidden', String(mode !== 'register'));

    document.querySelectorAll('.mobile-auth-tab').forEach((tab) => {
      const active = tab.getAttribute('data-switch-mode') === mode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    if (mode === 'register') {
      setMobileRegPage(1, 'next');
    } else {
      const state = Store.getState();
      const idInput = document.getElementById('li-identifier');
      if (state.auth.rememberMe && state.auth.lastEmail && idInput && !idInput.value) {
        idInput.value = state.auth.lastEmail;
      }
    }
  }

  function updatePasswordFeedback() {
    const pw = (document.getElementById('su-password') || {}).value || '';
    const hasLen = pw.length >= 6;
    const hasUpper = /[A-Z]/.test(pw);
    const hasNum = /[0-9]/.test(pw);

    let score = 0;
    if (hasLen) score++;
    if (pw.length >= 9) score++;
    if (hasUpper && hasNum) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;

    const bars = document.querySelectorAll('#pw-strength-bars .pw-bar');
    const label = document.getElementById('pw-strength-label');
    const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];

    bars.forEach((b, i) => {
      b.className = 'pw-bar';
      if (i < score) b.classList.add(`level-${score}`);
    });
    if (label) {
      label.textContent = pw ? labels[score] || 'Weak' : '';
    }
  }

  function validateStep1() {
    clearAllFieldErrors();
    showAlert('');

    const first = document.getElementById('su-first').value.trim();
    const last = document.getElementById('su-last').value.trim();
    const email = document.getElementById('su-email').value.trim();
    const pw = document.getElementById('su-password').value;
    const confirm = document.getElementById('su-confirm').value;

    let valid = true;
    if (!first) { setFieldError('su-first', 'First name is required.'); valid = false; }
    if (!last) { setFieldError('su-last', 'Last name is required.'); valid = false; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError('su-email', 'Enter a valid university or personal email.');
      valid = false;
    } else {
      const dup = (Store.getRegisteredUsers() || []).find(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      );
      if (dup) {
        setFieldError('su-email', 'This email is already registered.');
        valid = false;
      }
    }
    if (pw.length < 6) { setFieldError('su-password', 'Min. 6 characters.'); valid = false; }
    if (pw !== confirm) { setFieldError('su-confirm', 'Passwords do not match.'); valid = false; }
    return valid;
  }

  /* ========================================================================
     LIVE INTERACTIVE ACADIA CREST & PROXIMITY-REACTIVE BUNNY ENGINE
     ======================================================================== */
  function initLiveCrestAndBunny() {
    const stage = document.getElementById('live-emblem-stage');
    const crestSlot = document.getElementById('live-crest-slot');
    const bunnySlot = document.getElementById('live-bunny-slot');
    if (!stage || !crestSlot || !bunnySlot) return;

    crestSlot.innerHTML = Utils.ACADIA_CREST_LIVE_SVG;
    bunnySlot.innerHTML = Utils.LIVE_BUNNY_SVG;

    const pupilL = bunnySlot.querySelector('.bunny-pupil-left');
    const pupilR = bunnySlot.querySelector('.bunny-pupil-right');
    const headGroup = bunnySlot.querySelector('.bunny-head-group');
    const eyesOpen = bunnySlot.querySelector('.bunny-eyes-open');

    let isPasswordFocused = false;
    let isPointerInsideStage = false;
    let rafPending = false;
    let lastClientX = null;
    let lastClientY = null;

    function setProximityState(nextState) {
      if (stage.getAttribute('data-proximity') !== nextState) {
        stage.setAttribute('data-proximity', nextState);
      }
    }

    function applyPointerPhysics() {
      rafPending = false;
      if (isTransitioning || isWaveGliding) return;
      if (isPasswordFocused) {
        setProximityState('privacy');
        crestSlot.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
        if (headGroup) headGroup.style.transform = 'translate(0px, 0px) rotate(0deg)';
        return;
      }
      if (lastClientX === null || lastClientY === null) return;

      const stageRect = stage.getBoundingClientRect();
      const bunnyRect = bunnySlot.getBoundingClientRect();
      const stageCx = stageRect.left + stageRect.width / 2;
      const stageCy = stageRect.top + stageRect.height / 2;
      const bunnyCx = bunnyRect.left + bunnyRect.width / 2;
      const bunnyCy = bunnyRect.top + bunnyRect.height * 0.45;

      const dxStage = lastClientX - stageCx;
      const dyStage = lastClientY - stageCy;
      const distStage = Math.hypot(dxStage, dyStage);

      const dxBunny = lastClientX - bunnyCx;
      const dyBunny = lastClientY - bunnyCy;
      const distBunny = Math.hypot(dxBunny, dyBunny);
      const minDist = Math.min(distStage, distBunny);

      let state = 'far';
      if (isPointerInsideStage || minDist <= 95) state = 'hover';
      else if (minDist <= 185) state = 'close';
      else if (minDist <= 310) state = 'near';
      else if (minDist <= 470) state = 'halfway';
      setProximityState(state);

      const angle = Math.atan2(dyBunny, dxBunny);
      const eyeReach = state === 'far' ? 1.5 : state === 'halfway' ? 2.3 : state === 'near' ? 3.0 : 3.5;
      const px = Math.cos(angle) * eyeReach;
      const py = Math.sin(angle) * (eyeReach * 0.85);
      const eyeTransform = `translate(${px.toFixed(2)}px, ${py.toFixed(2)}px)`;
      if (pupilL) pupilL.style.transform = eyeTransform;
      if (pupilR) pupilR.style.transform = eyeTransform;

      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const tiltGain = state === 'hover' ? 1.15 : state === 'close' ? 1.0 : state === 'near' ? 0.8 : state === 'halfway' ? 0.55 : 0.25;
      const headRot = clamp((dxBunny / 42) * tiltGain, -10, 10);
      const hx = clamp((dxBunny / 55) * tiltGain, -5.5, 5.5);
      const hy = clamp((dyBunny / 60) * tiltGain, -4, 4);
      if (headGroup) {
        headGroup.style.transform = `translate(${hx.toFixed(1)}px, ${hy.toFixed(1)}px) rotate(${headRot.toFixed(1)}deg)`;
      }

      const liftY = state === 'hover' ? -7 : state === 'close' ? -4.5 : state === 'near' ? -2.5 : state === 'halfway' ? -1 : 0;
      const pullX = clamp((dxBunny / 90) * tiltGain, -7, 7);
      const bScale = state === 'hover' ? 1.06 : state === 'close' ? 1.035 : state === 'near' ? 1.015 : 1;
      bunnySlot.style.transform = `translate3d(${pullX.toFixed(1)}px, ${liftY}px, 0) scale(${bScale})`;

      const crestTilt = state === 'hover' ? 1 : state === 'close' ? 0.78 : state === 'near' ? 0.48 : state === 'halfway' ? 0.24 : 0.08;
      const rotY = clamp(dxStage / 24, -13, 13) * crestTilt;
      const rotX = clamp(-dyStage / 24, -11, 11) * crestTilt;
      const crestScale = state === 'hover' ? 1.045 : state === 'close' ? 1.025 : state === 'near' ? 1.012 : 1;
      crestSlot.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${crestScale})`;
    }

    document.addEventListener('mousemove', (e) => {
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(applyPointerPhysics);
      }
    });

    document.addEventListener('mouseleave', () => {
      if (isPasswordFocused || isTransitioning) return;
      isPointerInsideStage = false;
      setProximityState('far');
      crestSlot.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
      bunnySlot.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
      if (pupilL) pupilL.style.transform = 'translate(0px, 0px)';
      if (pupilR) pupilR.style.transform = 'translate(0px, 0px)';
      if (headGroup) headGroup.style.transform = 'translate(0px, 0px) rotate(0deg)';
    });

    stage.addEventListener('mouseenter', () => {
      isPointerInsideStage = true;
      if (!isPasswordFocused) setProximityState('hover');
    });

    stage.addEventListener('mouseleave', () => {
      isPointerInsideStage = false;
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(applyPointerPhysics);
      }
    });

    const triggerCheerHop = () => {
      stage.classList.remove('is-hopping');
      void stage.offsetWidth;
      stage.classList.add('is-hopping');
      setTimeout(() => stage.classList.remove('is-hopping'), 580);
    };

    stage.addEventListener('click', triggerCheerHop);
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerCheerHop();
      }
    });

    ['li-password', 'su-password', 'su-confirm'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('focus', () => {
        if (el.type === 'password') {
          isPasswordFocused = true;
          setProximityState('privacy');
        }
      });
      el.addEventListener('blur', () => {
        isPasswordFocused = false;
        if (!rafPending) {
          rafPending = true;
          window.requestAnimationFrame(applyPointerPhysics);
        }
      });
    });

    function scheduleBlink() {
      const delay = 3000 + Math.random() * 2600;
      setTimeout(() => {
        const cur = stage.getAttribute('data-proximity');
        if (eyesOpen && cur !== 'hover' && cur !== 'privacy') {
          eyesOpen.classList.add('blinking');
          setTimeout(() => eyesOpen.classList.remove('blinking'), 140);
        }
        scheduleBlink();
      }, delay);
    }
    scheduleBlink();
  }

  function openModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.remove('hidden');
  }

  function closeModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.add('hidden');
  }

  function initAuthThemeBar() {
    const bar = document.getElementById('auth-theme-bar');
    if (!bar) return;
    const current = Store.getState().preferences.theme || 'acadia-merged';
    bar.innerHTML = Store.THEMES.map((t) => `
      <button type="button" class="auth-theme-orb ${current === t.id ? 'active' : ''}" data-auth-theme="${t.id}" title="${Utils.esc(t.name)}" aria-label="Switch theme to ${Utils.esc(t.name)}">
        <span style="background:${t.swatch};"></span>
      </button>
    `).join('');

    bar.querySelectorAll('[data-auth-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextId = Store.setTheme(btn.getAttribute('data-auth-theme'));
        bar.querySelectorAll('[data-auth-theme]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-auth-theme') === nextId);
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    Utils.hydrateIcons(document);
    initAuthThemeBar();
    initLiveCrestAndBunny();

    /* Password visibility toggles */
    document.querySelectorAll('.pw-toggle-btn').forEach((btn) => {
      btn.innerHTML = Utils.getIcon('eye');
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.getAttribute('data-target'));
        if (!input) return;
        const isPw = input.type === 'password';
        input.type = isPw ? 'text' : 'password';
        btn.innerHTML = Utils.getIcon(isPw ? 'eyeOff' : 'eye');
      });
    });

    /* Clear field error on input */
    document.querySelectorAll('.form-input, .form-select').forEach((inp) => {
      inp.addEventListener('input', () => {
        if (inp.id) setFieldError(inp.id, '');
      });
    });

    /* Caps Lock detector */
    const liPassword = document.getElementById('li-password');
    const capsWarning = document.getElementById('caps-lock-warning');
    if (liPassword && capsWarning) {
      const checkCaps = (e) => {
        if (typeof e.getModifierState === 'function') {
          capsWarning.classList.toggle('hidden', !e.getModifierState('CapsLock'));
        }
      };
      liPassword.addEventListener('keyup', checkCaps);
      liPassword.addEventListener('keydown', checkCaps);
    }

    /* Live password strength */
    const suPw = document.getElementById('su-password');
    const suConfirm = document.getElementById('su-confirm');
    if (suPw) suPw.addEventListener('input', updatePasswordFeedback);
    if (suConfirm) suConfirm.addEventListener('input', updatePasswordFeedback);

    /* Initial mode without animated jump */
    setMobileRegPage(1, 'next');
    const params = new URLSearchParams(window.location.search);
    const initialMode = params.get('mode') || window.location.hash.replace(/^#/, '') || 'login';
    setMode(initialMode, false);

    /* Allow tapping completed progress segments on mobile to jump back */
    document.querySelectorAll('[data-reg-seg]').forEach((seg) => {
      seg.addEventListener('click', () => {
        const targetPage = Number(seg.getAttribute('data-reg-seg'));
        if (targetPage && targetPage < mobileRegPage) {
          setMobileRegPage(targetPage, 'back');
        }
      });
    });

    /* All liquid wave CTA & inline mode switch triggers */
    document.querySelectorAll('[data-switch-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setMode(btn.getAttribute('data-switch-mode'), true);
      });
    });

    /* Sign In Submit (Requires Registered Account — Clean Multi-Account Sign-In) */
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        clearAllFieldErrors();
        showAlert('');

        const identifier = document.getElementById('li-identifier').value.trim();
        const pw = document.getElementById('li-password').value;
        const remember = document.getElementById('li-remember').checked;

        let ok = true;
        if (!identifier) { setFieldError('li-identifier', 'Enter your student email or Student ID.'); ok = false; }
        if (!pw) { setFieldError('li-password', 'Enter your password.'); ok = false; }
        if (!ok) return;

        const result = Store.loginAccount(identifier, pw, remember);
        if (!result.ok) {
          if (result.code === 'wrong_password') setFieldError('li-password', 'Incorrect password.');
          else setFieldError('li-identifier', 'Account not registered yet.');
          showAlert(result.error);
          return;
        }

        const userFirst = Store.getState().user.firstName || 'Scholar';
        launchWarpTransition(`Welcome back, ${userFirst}…`, 'dashboard.html');
      });
    }

    /* Step 1 -> Step 2 (Desktop) + Continuous 4-Page Navigation (Mobile) */
    const nextBtn = document.getElementById('reg-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (validateStep1()) setMobileRegPage(3, 'next');
      });
    }

    const backBtn = document.getElementById('reg-back-btn');
    if (backBtn) backBtn.addEventListener('click', () => setMobileRegPage(1, 'back'));

    const mobNextBtn = document.getElementById('mobile-reg-next-btn');
    const mobBackBtn = document.getElementById('mobile-reg-back-btn');
    const signupForm = document.getElementById('signup-form');

    if (mobBackBtn) {
      mobBackBtn.addEventListener('click', () => {
        if (mobileRegPage > 1) setMobileRegPage(mobileRegPage - 1, 'back');
      });
    }

    if (mobNextBtn) {
      mobNextBtn.addEventListener('click', () => {
        if (!validateMobileRegPage(mobileRegPage)) return;
        if (mobileRegPage < 4) {
          setMobileRegPage(mobileRegPage + 1, 'next');
        } else if (signupForm) {
          signupForm.requestSubmit ? signupForm.requestSubmit() : signupForm.dispatchEvent(new Event('submit', { cancelable: true }));
        }
      });
    }

    /* Register Submit — Provisions Clean-Slate 0-Data Account on Acadia Free (₱0/mo) */
    if (signupForm) {
      signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (isMobileRegViewport() && mobileRegPage < 4) {
          if (validateMobileRegPage(mobileRegPage)) setMobileRegPage(mobileRegPage + 1, 'next');
          return;
        }
        if (!isMobileRegViewport() && regStep === 1) {
          if (validateStep1()) setMobileRegPage(3, 'next');
          return;
        }

        clearAllFieldErrors();
        showAlert('');

        const firstName = document.getElementById('su-first').value.trim();
        const lastName = document.getElementById('su-last').value.trim();
        const email = document.getElementById('su-email').value.trim();
        const pw = document.getElementById('su-password').value;
        const school = document.getElementById('su-school').value.trim();
        const studentId = document.getElementById('su-student-id').value.trim();
        const yearLevel = document.getElementById('su-year').value;
        const program = document.getElementById('su-program').value.trim();
        const terms = document.getElementById('su-terms').checked;

        let valid = true;
        if (!school) { setFieldError('su-school', 'Enter your university or school.'); valid = false; }
        if (!studentId) { setFieldError('su-student-id', 'Enter your Student ID.'); valid = false; }
        if (!program) { setFieldError('su-program', 'Enter your degree program.'); valid = false; }
        if (!terms) { showAlert('Please agree to Acadia’s Student Terms.'); valid = false; }
        if (!valid) return;

        const courseYear = `${program} • ${yearLevel}`;
        const reg = Store.registerAccount({
          firstName,
          lastName,
          email,
          studentId,
          school,
          courseYear,
          dailyGoalMinutes: pickedGoalMins,
          password: pw
        });

        if (!reg.ok) {
          showAlert(reg.error);
          return;
        }

        launchWarpTransition(`Setting up ${firstName}’s workspace…`, 'dashboard.html');
      });
    }

    /* Campus SSO Buttons — Provisions Clean-Slate Free Account for Provider */
    document.querySelectorAll('[data-social]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const provider = btn.getAttribute('data-social');
        Store.loginWithSSO(provider);
        launchWarpTransition(`Connecting ${provider} account…`, 'dashboard.html');
      });
    });

    /* Forgot Password Modal */
    const forgotTrigger = document.getElementById('forgot-pw-trigger');
    if (forgotTrigger) {
      forgotTrigger.addEventListener('click', () => {
        const idVal = (document.getElementById('li-identifier') || {}).value || '';
        const targetInp = document.getElementById('forgot-email-input');
        if (targetInp) targetInp.value = idVal.trim();
        const fb = document.getElementById('forgot-pw-feedback');
        if (fb) fb.classList.add('hidden');
        openModal('forgot-pw-modal');
      });
    }

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });

    document.querySelectorAll('.modal-overlay').forEach((ov) => {
      ov.addEventListener('click', (e) => {
        if (e.target === ov) ov.classList.add('hidden');
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      }
    });

    /* Mobile Touch Tap-to-React Bunny + Swipe Left/Right to Switch Sign In / Register */
    const stageEl = document.getElementById('live-emblem-stage');
    if (stageEl) {
      let tapResetTimer = null;
      stageEl.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || window.innerWidth <= 920) {
          stageEl.setAttribute('data-proximity', 'hover');
          stageEl.classList.remove('is-hopping');
          void stageEl.offsetWidth;
          stageEl.classList.add('is-hopping');
          clearTimeout(tapResetTimer);
          tapResetTimer = setTimeout(() => {
            stageEl.classList.remove('is-hopping');
            stageEl.setAttribute('data-proximity', 'far');
          }, 1200);
        }
      });
    }

    const dualStage = document.querySelector('.auth-dual-stage');
    if (dualStage) {
      let swipeStartX = 0;
      let swipeStartY = 0;
      dualStage.addEventListener('touchstart', (e) => {
        if (window.innerWidth > 920 || !e.touches || e.touches.length !== 1) return;
        const tag = (e.target && e.target.tagName) || '';
        if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/i.test(tag)) return;
        swipeStartX = e.touches[0].clientX;
        swipeStartY = e.touches[0].clientY;
      }, { passive: true });
      dualStage.addEventListener('touchend', (e) => {
        if (!swipeStartX || window.innerWidth > 920 || !e.changedTouches || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - swipeStartX;
        const dy = e.changedTouches[0].clientY - swipeStartY;
        swipeStartX = 0;
        if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.45) {
          if (dx < 0 && mode === 'login') setMode('register', true);
          else if (dx > 0 && mode === 'register') setMode('login', true);
        }
      }, { passive: true });
    }

    const forgotForm = document.getElementById('forgot-pw-form');
    if (forgotForm) {
      forgotForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const target = document.getElementById('forgot-email-input').value.trim();
        if (!target) return;
        const fb = document.getElementById('forgot-pw-feedback');
        if (fb) {
          fb.textContent = `✓ Reset link sent for "${target}".`;
          fb.classList.remove('hidden');
        }
      });
    }
  });
})();
