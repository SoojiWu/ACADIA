/* ==========================================================================
   STUDENT AUTHENTICATION MODULE — Email/ID Sign-In, 2-Step Onboarding & Live Mascot
   ========================================================================== */

(function () {
  const Store = window.AcadiaStore;
  const Utils = window.AcadiaUtils;

  let mode = 'login';
  let regStep = 1;
  let pickedGoalMins = 150;
  let isTransitioning = false;

  /* ========================================================================
     60FPS GPU-ONLY SLIDE-THROUGH LOADER & HYPERSPACE WARP TRANSITION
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
    const isMobileStack = vw <= 900;

    const glideX = Math.round(vw / 2 - (emblemRect.left + emblemRect.width / 2));
    const glideY = Math.round(vh / 2 - (emblemRect.top + emblemRect.height / 2));

    /* Write batch 1: Pin GPU curtain at exact initial scale & set glide target */
    if (crestSlot) crestSlot.style.transform = 'none';
    if (stage) stage.setAttribute('data-proximity', 'hover');

    emblemCenter.style.setProperty('--glide-x', `${glideX}px`);
    emblemCenter.style.setProperty('--glide-y', `${glideY}px`);

    if (isMobileStack) {
      curtain.style.transformOrigin = 'center top';
      curtain.style.transform = `scale3d(1, ${(railRect.height / vh).toFixed(4)}, 1)`;
    } else {
      curtain.style.transformOrigin = 'left center';
      curtain.style.transform = `scale3d(${(railRect.width / vw).toFixed(4)}, 1, 1)`;
    }
    curtain.classList.add('is-pinned');

    /* Write batch 2 (next paint frame): Pure GPU scaleX/scaleY + translate3d glide */
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        curtain.classList.add('is-expanded');
        shell.classList.add('is-entering');
      });
    });

    /* Stage 2: Crisp zero-blur warp exit directly into Dashboard container build-up */
    setTimeout(() => {
      shell.classList.add('is-warping');
      if (statusEl) statusEl.textContent = 'Building workspace…';
    }, 660);

    setTimeout(() => {
      window.location.href = dest;
    }, 980);
  }

  function showAlert(msg, isSuccess) {
    const box = document.getElementById('auth-alert-box');
    if (!box) return;
    if (!msg) {
      box.classList.add('hidden');
      box.classList.remove('success');
      box.textContent = '';
    } else {
      box.textContent = msg;
      box.classList.toggle('success', Boolean(isSuccess));
      box.classList.remove('hidden');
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
    const subheading = document.getElementById('auth-subheading');

    if (regStep === 1) {
      pane1.classList.remove('hidden');
      pane2.classList.add('hidden');
      st1.className = 'reg-step-pill active';
      st2.className = 'reg-step-pill';
      line.classList.remove('done');
    } else {
      pane1.classList.add('hidden');
      pane2.classList.remove('hidden');
      st1.className = 'reg-step-pill done';
      st2.className = 'reg-step-pill active';
      line.classList.add('done');
      const schoolInput = document.getElementById('su-school');
      if (schoolInput && !schoolInput.value) schoolInput.focus();
    }
  }

  function setMode(nextMode) {
    mode = nextMode === 'register' || nextMode === 'signup' ? 'register' : 'login';
    showAlert('');
    clearAllFieldErrors();

    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const tabLogin = document.getElementById('tab-login-btn');
    const tabSignup = document.getElementById('tab-signup-btn');
    const heading = document.getElementById('auth-heading');
    const subheading = document.getElementById('auth-subheading');
    const footerSwitch = document.getElementById('auth-footer-switch');

    if (mode === 'register') {
      signupForm.classList.remove('hidden');
      loginForm.classList.add('hidden');
      tabSignup.classList.add('active');
      tabSignup.setAttribute('aria-selected', 'true');
      tabLogin.classList.remove('active');
      tabLogin.setAttribute('aria-selected', 'false');
      heading.textContent = 'Create account';
      subheading.textContent = 'Set up your Acadia student account.';
      setRegStep(1);
      footerSwitch.innerHTML = 'Have an account? <button type="button" id="auth-bottom-toggle" class="link-btn">Sign in</button>';
    } else {
      signupForm.classList.add('hidden');
      loginForm.classList.remove('hidden');
      tabSignup.classList.remove('active');
      tabSignup.setAttribute('aria-selected', 'false');
      tabLogin.classList.add('active');
      tabLogin.setAttribute('aria-selected', 'true');
      heading.textContent = 'Welcome back';
      subheading.textContent = 'Sign in with your student email or ID.';
      footerSwitch.innerHTML = 'New to Acadia? <button type="button" id="auth-bottom-toggle" class="link-btn">Register</button>';

      const state = Store.getState();
      const idInput = document.getElementById('li-identifier');
      if (state.auth.rememberMe && state.auth.lastEmail && idInput && !idInput.value) {
        idInput.value = state.auth.lastEmail;
      }
    }

    const bottomToggle = document.getElementById('auth-bottom-toggle');
    if (bottomToggle) {
      bottomToggle.addEventListener('click', () => {
        setMode(mode === 'register' ? 'login' : 'register');
      });
    }
  }

  function updatePasswordFeedback() {
    const pw = (document.getElementById('su-password') || {}).value || '';
    const confirm = (document.getElementById('su-confirm') || {}).value || '';

    const hasLen = pw.length >= 6;
    const hasUpper = /[A-Z]/.test(pw);
    const hasNum = /[0-9]/.test(pw);
    const hasMatch = pw.length > 0 && pw === confirm;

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

    const setRule = (id, met, text) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle('met', met);
      el.textContent = `${met ? '✓' : '○'} ${text}`;
    };

    setRule('rule-len', hasLen, '6+ chars');
    setRule('rule-upper', hasUpper, 'Uppercase');
    setRule('rule-num', hasNum, 'Number');
    setRule('rule-match', hasMatch, 'Match');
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
      const dup = (Store.getState().registeredUsers || []).find(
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
      if (isTransitioning) return;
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

      /* Classify 5 clear proximity tiers: hover | close | near | halfway | far */
      let state = 'far';
      if (isPointerInsideStage || minDist <= 95) {
        state = 'hover';
      } else if (minDist <= 185) {
        state = 'close';
      } else if (minDist <= 310) {
        state = 'near';
      } else if (minDist <= 470) {
        state = 'halfway';
      }
      setProximityState(state);

      /* Smooth continuous eye tracking toward pointer */
      const angle = Math.atan2(dyBunny, dxBunny);
      const eyeReach = state === 'far' ? 1.5 : state === 'halfway' ? 2.3 : state === 'near' ? 3.0 : 3.5;
      const px = Math.cos(angle) * eyeReach;
      const py = Math.sin(angle) * (eyeReach * 0.85);
      const eyeTransform = `translate(${px.toFixed(2)}px, ${py.toFixed(2)}px)`;
      if (pupilL) pupilL.style.transform = eyeTransform;
      if (pupilR) pupilR.style.transform = eyeTransform;

      /* Expressive head tilt + physical body lean toward pointer */
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const tiltGain = state === 'hover' ? 1.15 : state === 'close' ? 1.0 : state === 'near' ? 0.8 : state === 'halfway' ? 0.55 : 0.25;
      const headRot = clamp((dxBunny / 42) * tiltGain, -10, 10);
      const hx = clamp((dxBunny / 55) * tiltGain, -5.5, 5.5);
      const hy = clamp((dyBunny / 60) * tiltGain, -4, 4);
      if (headGroup) {
        headGroup.style.transform = `translate(${hx.toFixed(1)}px, ${hy.toFixed(1)}px) rotate(${headRot.toFixed(1)}deg)`;
      }

      /* Lively bunny wrapper lean/lift proportional to closeness */
      const liftY = state === 'hover' ? -7 : state === 'close' ? -4.5 : state === 'near' ? -2.5 : state === 'halfway' ? -1 : 0;
      const pullX = clamp((dxBunny / 90) * tiltGain, -7, 7);
      const bScale = state === 'hover' ? 1.06 : state === 'close' ? 1.035 : state === 'near' ? 1.015 : 1;
      bunnySlot.style.transform = `translate3d(${pullX.toFixed(1)}px, ${liftY}px, 0) scale(${bScale})`;

      /* 3D metallic crest tilt proportional to closeness */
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

    /* Click / Keyboard celebration hop */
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

    /* Password Privacy Shield Reaction */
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

    /* Natural Idle Blinking */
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

    /* Mode initialization */
    const params = new URLSearchParams(window.location.search);
    const initialMode = params.get('mode') || window.location.hash.replace(/^#/, '') || 'login';
    setMode(initialMode);

    document.getElementById('tab-login-btn').addEventListener('click', () => setMode('login'));
    document.getElementById('tab-signup-btn').addEventListener('click', () => setMode('register'));

    /* Quick Demo Student launch */
    const demoBtn = document.getElementById('auth-demo-btn');
    if (demoBtn) {
      demoBtn.addEventListener('click', () => {
        Store.update((s) => { s.auth.isAuthenticated = true; });
        launchWarpTransition('Opening Demo Student workspace…', 'dashboard.html');
      });
    }

    /* Sign In Submit (Email OR Student ID) */
    document.getElementById('login-form').addEventListener('submit', (e) => {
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

      const lowId = identifier.toLowerCase();
      const state = Store.getState();
      const matched = (state.registeredUsers || []).find(
        (u) =>
          (u.email && u.email.toLowerCase() === lowId) ||
          (u.studentId && u.studentId.toLowerCase() === lowId)
      );

      if (matched && matched.password && matched.password !== pw) {
        setFieldError('li-password', 'Incorrect password for this account.');
        showAlert('Incorrect password. Try again or reset your password.');
        return;
      }

      Store.update((s) => {
        if (matched) {
          s.user.firstName = matched.firstName;
          s.user.lastName = matched.lastName;
          s.user.email = matched.email;
          if (matched.studentId) s.user.studentId = matched.studentId;
          if (matched.school) s.user.school = matched.school;
          if (matched.courseYear) s.user.courseYear = matched.courseYear;
          if (matched.dailyGoalMinutes) s.preferences.dailyGoalMinutes = matched.dailyGoalMinutes;
        } else if (lowId === 'claire.santos@acadia.edu' || lowId === '2024-08412') {
          s.user.firstName = 'Claire';
          s.user.lastName = 'Santos';
          s.user.studentId = '2024-08412';
          s.user.email = 'claire.santos@acadia.edu';
          s.user.school = 'Acadia State University';
          s.user.courseYear = 'BS Computer Science • 3rd Year';
        } else if (identifier.includes('@')) {
          s.user.email = identifier;
          const prefix = identifier.split('@')[0].split(/[._-]/)[0];
          if (prefix) {
            s.user.firstName = prefix.charAt(0).toUpperCase() + prefix.slice(1);
          }
        } else {
          s.user.studentId = identifier;
        }
        s.auth.isAuthenticated = true;
        s.auth.rememberMe = remember;
        s.auth.lastEmail = s.user.email;
      });

      const userFirst = Store.getState().user.firstName || 'Scholar';
      launchWarpTransition(`Welcome back, ${userFirst}…`, 'dashboard.html');
    });

    /* Step 1 -> Step 2 */
    const nextBtn = document.getElementById('reg-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (validateStep1()) setRegStep(2);
      });
    }

    const backBtn = document.getElementById('reg-back-btn');
    if (backBtn) backBtn.addEventListener('click', () => setRegStep(1));

    /* Register Submit */
    document.getElementById('signup-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (regStep === 1) {
        if (validateStep1()) setRegStep(2);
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

      Store.update((s) => {
        s.user.firstName = firstName;
        s.user.lastName = lastName;
        s.user.email = email;
        s.user.studentId = studentId;
        s.user.school = school;
        s.user.courseYear = courseYear;
        s.preferences.dailyGoalMinutes = pickedGoalMins;
        s.auth.isAuthenticated = true;
        s.auth.lastEmail = email;
        s.registeredUsers.push({
          firstName,
          lastName,
          email,
          studentId,
          school,
          courseYear,
          dailyGoalMinutes: pickedGoalMins,
          password: pw
        });
      });

      launchWarpTransition(`Creating ${firstName}’s workspace…`, 'dashboard.html');
    });

    /* Campus SSO Buttons */
    document.querySelectorAll('[data-social]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const provider = btn.getAttribute('data-social');
        Store.update((s) => { s.auth.isAuthenticated = true; });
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
