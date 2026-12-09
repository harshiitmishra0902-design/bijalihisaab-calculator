import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getSupabaseConfig } from './supabase-config.js';

const LOCAL_USERS_KEY = 'cg_bijli_users_v1';
const LOCAL_SESSION_KEY = 'cg_bijli_session_v1';
const SAVED_LOGIN_KEY = 'cg_bijli_saved_login_v1';
const DEMO_ADMIN_EMAIL = 'harshiitmishra0902@gmail.com';
const DEMO_ADMIN_PASSWORD = 'Admin@09#';
const DEMO_ADMIN_USER = {
  name: 'Harshit Mishra (Admin)',
  email: DEMO_ADMIN_EMAIL,
  role: 'admin',
};

export function initAuthAndSplash({ skipSplashOnBoot = false } = {}) {
  const splashScreen = document.getElementById('splashScreen');
  const storyScene = document.getElementById('storyScene');
  const brandReveal = document.getElementById('brandReveal');
  const splashProgressBar = document.getElementById('splashProgressBar');
  const skipSplashBtn = document.getElementById('skipSplashBtn');
  const phoneStepWait = document.getElementById('phoneStepWait');
  const phoneStepTotal = document.getElementById('phoneStepTotal');
  const savedBadge = document.getElementById('savedBadge');
  const flowArrow = document.getElementById('flowArrow');
  const animRupeeCounter = document.getElementById('animRupeeCounter');
  const storyCaption = document.getElementById('storyCaption');
  const storySub = document.getElementById('storySub');

  const authScreen = document.getElementById('authScreen');
  const appShell = document.getElementById('appShell');

  const authLogoWrap = document.getElementById('authLogoWrap');
  const authHeading = document.getElementById('authHeading');
  const authSubtext = document.getElementById('authSubtext');
  const backFromSignUpBtn = document.getElementById('backFromSignUpBtn');
  const authSwitchBtn = document.getElementById('authSwitchBtn');
  const igForgotWrap = document.getElementById('igForgotWrap');
  const igCreateWrap = document.getElementById('igCreateWrap');
  const authForm = document.getElementById('authForm');
  const authNameGroup = document.getElementById('authNameGroup');
  const authName = document.getElementById('authName');
  const authEmail = document.getElementById('authEmail');
  const authPassword = document.getElementById('authPassword');
  const authSubmitBtn = document.getElementById('authSubmitBtn');
  const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');

  const otpForm = document.getElementById('otpForm');
  const otpEmailDisplay = document.getElementById('otpEmailDisplay');
  const otpTokenInput = document.getElementById('otpTokenInput');
  const resendOtpBtn = document.getElementById('resendOtpBtn');
  const backFromOtpBtn = document.getElementById('backFromOtpBtn');

  const forgotForm = document.getElementById('forgotForm');
  const resetEmail = document.getElementById('resetEmail');
  const forgotSubmitBtn = document.getElementById('forgotSubmitBtn');
  const backToSignInBtn = document.getElementById('backToSignInBtn');

  const recoveryOtpForm = document.getElementById('recoveryOtpForm');
  const recoveryEmailDisplay = document.getElementById('recoveryEmailDisplay');
  const recoveryOtpInput = document.getElementById('recoveryOtpInput');
  const verifyRecoveryOtpBtn = document.getElementById('verifyRecoveryOtpBtn');
  const resendRecoveryOtpBtn = document.getElementById('resendRecoveryOtpBtn');
  const backFromRecoveryOtpBtn = document.getElementById('backFromRecoveryOtpBtn');

  const recoveryPasswordForm = document.getElementById('recoveryPasswordForm');
  const recoveryNewPassword = document.getElementById('recoveryNewPassword');
  const recoveryConfirmPassword = document.getElementById('recoveryConfirmPassword');
  const saveNewPasswordBtn = document.getElementById('saveNewPasswordBtn');
  const backFromRecoveryPwdBtn = document.getElementById('backFromRecoveryPwdBtn');

  const saveCredsModal = document.getElementById('saveCredsModal');
  const saveCredsEmailDisplay = document.getElementById('saveCredsEmailDisplay');
  const saveCredsYesBtn = document.getElementById('saveCredsYesBtn');
  const saveCredsNoBtn = document.getElementById('saveCredsNoBtn');

  const authStatus = document.getElementById('authStatus');
  const userLabel = document.getElementById('userLabel');
  const signOutBtn = document.getElementById('signOutBtn');
  const replayIntroBtn = document.getElementById('replayIntroBtn');

  let authMode = 'signin';
  let pendingEmail = '';
  let pendingPassword = '';
  let pendingUser = null;
  let localRecoveryOtp = '';
  let stepTimers = [];
  let counterRaf = null;

  const cfg = getSupabaseConfig();
  const supabase = cfg.configured ? createClient(cfg.url, cfg.anonKey) : null;

  function getLocalUsers() {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveLocalUsers(users) {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  }

  function getLocalSession() {
    try {
      const raw = localStorage.getItem(LOCAL_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setLocalSession(user) {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(user));
  }

  function clearLocalSession() {
    localStorage.removeItem(LOCAL_SESSION_KEY);
  }

  async function getActiveUser() {
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      if (data?.session?.user) return data.session.user;
    }
    return getLocalSession();
  }

  function clearSplashTimers() {
    for (const t of stepTimers) clearTimeout(t);
    stepTimers = [];
    if (counterRaf) cancelAnimationFrame(counterRaf);
    counterRaf = null;
  }

  function animateRupeeValue(targetVal, durationMs = 750) {
    const start = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = targetVal * eased;
      animRupeeCounter.textContent = `₹ ${current.toFixed(2)}`;
      if (progress < 1) {
        counterRaf = requestAnimationFrame(frame);
      }
    }
    counterRaf = requestAnimationFrame(frame);
  }

  function showStatus(msg, type = 'error') {
    authStatus.textContent = msg;
    authStatus.className = `auth-status ${type}`;
    authStatus.hidden = false;
  }

  function hideStatus() {
    authStatus.hidden = true;
  }

  function hideAllAuthForms() {
    authForm.hidden = true;
    otpForm.hidden = true;
    forgotForm.hidden = true;
    recoveryOtpForm.hidden = true;
    recoveryPasswordForm.hidden = true;
    saveCredsModal.hidden = true;
    authLogoWrap.hidden = true;
  }

  function showSaveCredsPrompt(user, email, password) {
    pendingUser = user;
    saveCredsEmailDisplay.textContent = email || user?.email || '';
    hideStatus();
    hideAllAuthForms();
    saveCredsModal.hidden = false;
    pendingPassword = password || '';
  }

  saveCredsYesBtn.addEventListener('click', () => {
    try {
      const emailToSave = saveCredsEmailDisplay.textContent.trim();
      if (emailToSave) {
        localStorage.setItem(
          SAVED_LOGIN_KEY,
          JSON.stringify({ email: emailToSave })
        );
      }
      if (window.PasswordCredential && pendingPassword && emailToSave) {
        const cred = new window.PasswordCredential({
          id: emailToSave,
          password: pendingPassword,
          name: pendingUser?.user_metadata?.full_name || pendingUser?.name || emailToSave,
        });
        navigator.credentials.store(cred).catch(() => {});
      }
    } catch {
      // Ignore storage errors
    }
    pendingPassword = '';
    if (pendingUser) showApp(pendingUser);
  });

  saveCredsNoBtn.addEventListener('click', () => {
    pendingPassword = '';
    if (pendingUser) showApp(pendingUser);
  });

  function setAuthMode(mode) {
    authMode = mode;
    hideStatus();
    hideAllAuthForms();
    authForm.hidden = false;
    const isSignUp = mode === 'signup';
    authLogoWrap.hidden = isSignUp;
    backFromSignUpBtn.hidden = !isSignUp;
    authHeading.textContent = isSignUp
      ? 'Create new account'
      : 'Log into BijliHisab';
    authSubtext.hidden = !isSignUp;
    authNameGroup.hidden = !isSignUp;
    authName.required = isSignUp;
    igForgotWrap.hidden = isSignUp;
    igCreateWrap.hidden = isSignUp;
    authSubmitBtn.textContent = isSignUp ? 'Sign up' : 'Log in';
  }

  function showApp(user) {
    splashScreen.hidden = true;
    authScreen.hidden = true;
    appShell.hidden = false;
    const displayName =
      user?.user_metadata?.full_name || user?.name || user?.email || 'Student';
    userLabel.textContent = displayName;
  }

  function showAuth() {
    splashScreen.hidden = true;
    appShell.hidden = true;
    authScreen.hidden = false;
    setAuthMode('signin');
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_LOGIN_KEY) || 'null');
      if (saved?.email && !authEmail.value) {
        authEmail.value = saved.email;
      }
    } catch {
      // Ignore
    }
  }

  async function finishSplash() {
    clearSplashTimers();
    const user = await getActiveUser();
    if (user) {
      showApp(user);
    } else {
      showAuth();
    }
  }

  function playSplash() {
    clearSplashTimers();

    appShell.hidden = true;
    authScreen.hidden = true;
    splashScreen.hidden = false;

    storyScene.hidden = false;
    brandReveal.hidden = true;

    phoneStepWait.removeAttribute('hidden');
    phoneStepTotal.setAttribute('hidden', '');
    savedBadge.setAttribute('hidden', '');
    flowArrow.setAttribute('opacity', '0.35');
    animRupeeCounter.textContent = '₹ 0.00';
    storyCaption.textContent = '1. Enter your past & current kWh meter readings';
    storySub.textContent = 'Select your start & end dates';

    splashProgressBar.style.animation = 'none';
    void splashProgressBar.offsetWidth;
    splashProgressBar.style.animation = 'progressFill 5s linear forwards';

    stepTimers.push(
      setTimeout(() => {
        phoneStepWait.setAttribute('hidden', '');
        phoneStepTotal.removeAttribute('hidden');
        flowArrow.setAttribute('opacity', '1');
        animateRupeeValue(505.61, 750);
        storyCaption.textContent = '2. Instantly calculate Units, Watt-hours & ₹ Bill';
        storySub.textContent = '91.9 kWh · 91,900 Wh · CSPDCL or Fixed Rate';
      }, 1250)
    );

    stepTimers.push(
      setTimeout(() => {
        savedBadge.removeAttribute('hidden');
        storyCaption.textContent = '3. Save & track your monthly bill history';
        storySub.textContent = 'Reload anytime and keep every past record';
      }, 2450)
    );

    stepTimers.push(
      setTimeout(() => {
        storyScene.hidden = true;
        brandReveal.hidden = false;
      }, 3450)
    );

    stepTimers.push(
      setTimeout(() => {
        finishSplash();
      }, 5000)
    );
  }

  skipSplashBtn.addEventListener('click', finishSplash);
  replayIntroBtn.addEventListener('click', playSplash);

  authSwitchBtn.addEventListener('click', () => setAuthMode('signup'));
  backFromSignUpBtn.addEventListener('click', () => setAuthMode('signin'));

  forgotPasswordBtn.addEventListener('click', () => {
    hideStatus();
    hideAllAuthForms();
    forgotForm.hidden = false;
    resetEmail.value = authEmail.value.trim();
  });

  backToSignInBtn.addEventListener('click', () => setAuthMode('signin'));
  backFromOtpBtn.addEventListener('click', () => setAuthMode('signup'));
  backFromRecoveryOtpBtn.addEventListener('click', () => {
    hideStatus();
    hideAllAuthForms();
    forgotForm.hidden = false;
  });
  backFromRecoveryPwdBtn.addEventListener('click', () => setAuthMode('signin'));

  // Sign In / Create Account
  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideStatus();

    const email = authEmail.value.trim().toLowerCase();
    const password = authPassword.value;

    if (!supabase) {
      const users = getLocalUsers();
      if (authMode === 'signup') {
        const name = authName.value.trim() || email.split('@')[0];
        if (users.some((u) => u.email === email)) {
          showStatus('Account already exists. Please Sign In.', 'error');
          return;
        }
        const newUser = { name, email, password };
        users.push(newUser);
        saveLocalUsers(users);
        setLocalSession({ name, email });
        showApp(newUser);
      } else {
        if (email === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASSWORD) {
          setLocalSession(DEMO_ADMIN_USER);
          showApp(DEMO_ADMIN_USER);
          return;
        }
        const found = users.find((u) => u.email === email);
        if (!found) {
          showStatus('No account found for this email. Click Create Account.', 'error');
          return;
        }
        if (found.password !== password) {
          showStatus('Incorrect password. Try again or click Forgot Password?.', 'error');
          return;
        }
        setLocalSession({ name: found.name, email: found.email });
        showApp(found);
      }
      return;
    }

    if (authMode === 'signup') {
      const fullName = authName.value.trim() || email.split('@')[0];
      authSubmitBtn.disabled = true;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: window.location.origin,
        },
      });
      authSubmitBtn.disabled = false;

      if (error) {
        showStatus(error.message, 'error');
        return;
      }

      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        showStatus('An account with this email already exists. Please Log in or click Find your account.', 'error');
        return;
      }

      if (data?.session?.user) {
        showSaveCredsPrompt(data.session.user, email, password);
        return;
      }

      pendingEmail = email;
      pendingPassword = password;
      otpEmailDisplay.textContent = email;
      otpTokenInput.value = '';
      hideAllAuthForms();
      otpForm.hidden = false;
      showStatus('OTP sent to your email. Enter it below to verify.', 'success');
    } else {
      authSubmitBtn.disabled = true;
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      authSubmitBtn.disabled = false;

      if (error) {
        if (email === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASSWORD) {
          setLocalSession(DEMO_ADMIN_USER);
          showApp(DEMO_ADMIN_USER);
          return;
        }
        if (/email not confirmed/i.test(error.message)) {
          pendingEmail = email;
          otpEmailDisplay.textContent = email;
          hideAllAuthForms();
          otpForm.hidden = false;
          showStatus('Email not verified yet. Enter your OTP or click Resend OTP.', 'error');
          return;
        }
        showStatus(error.message, 'error');
        return;
      }

      showApp(data.user);
    }
  });

  // Verify Email OTP Token (Supabase)
  otpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideStatus();
    if (!supabase) return;

    const token = otpTokenInput.value.trim();
    let { data, error } = await supabase.auth.verifyOtp({
      email: pendingEmail,
      token,
      type: 'signup',
    });

    if (error) {
      const fallback = await supabase.auth.verifyOtp({
        email: pendingEmail,
        token,
        type: 'email',
      });
      data = fallback.data;
      error = fallback.error;
    }

    if (error) {
      showStatus(error.message, 'error');
      return;
    }

    if (data?.user) {
      showSaveCredsPrompt(data.user, pendingEmail, pendingPassword);
    }
  });

  resendOtpBtn.addEventListener('click', async () => {
    hideStatus();
    if (!supabase || !pendingEmail) return;
    resendOtpBtn.disabled = true;
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: pendingEmail,
      options: { emailRedirectTo: window.location.origin },
    });
    resendOtpBtn.disabled = false;
    if (error) {
      showStatus(error.message, 'error');
    } else {
      showStatus(`New OTP sent to ${pendingEmail}.`, 'success');
    }
  });

  // Forgot Password Step 1 -> send OTP to email
  forgotForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideStatus();
    const email = resetEmail.value.trim().toLowerCase();

    if (!supabase) {
      const users = getLocalUsers();
      if (!users.some((u) => u.email === email)) {
        showStatus('No registered account found for this email.', 'error');
        return;
      }
      pendingEmail = email;
      localRecoveryOtp = String(Math.floor(100000 + Math.random() * 900000));
      recoveryEmailDisplay.textContent = email;
      recoveryOtpInput.value = '';
      hideAllAuthForms();
      recoveryOtpForm.hidden = false;
      showStatus(
        `OTP sent (Local test mode: ${localRecoveryOtp}).`,
        'success'
      );
      return;
    }

    forgotSubmitBtn.disabled = true;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    forgotSubmitBtn.disabled = false;
    if (error) {
      showStatus(error.message, 'error');
      return;
    }

    pendingEmail = email;
    recoveryEmailDisplay.textContent = email;
    recoveryOtpInput.value = '';
    hideAllAuthForms();
    recoveryOtpForm.hidden = false;
    showStatus('OTP sent to your email. Enter the code to verify.', 'success');
  });

  resendRecoveryOtpBtn.addEventListener('click', async () => {
    hideStatus();
    if (!pendingEmail) return;

    if (!supabase) {
      localRecoveryOtp = String(Math.floor(100000 + Math.random() * 900000));
      showStatus(
        `New OTP sent (Local test mode: ${localRecoveryOtp}).`,
        'success'
      );
      return;
    }

    resendRecoveryOtpBtn.disabled = true;
    const { error } = await supabase.auth.resetPasswordForEmail(pendingEmail, {
      redirectTo: window.location.origin,
    });
    resendRecoveryOtpBtn.disabled = false;
    if (error) {
      showStatus(error.message, 'error');
    } else {
      showStatus(`New OTP sent to ${pendingEmail}.`, 'success');
    }
  });

  // Forgot Password Step 2 -> verify recovery OTP
  recoveryOtpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideStatus();
    const token = recoveryOtpInput.value.trim();

    if (!supabase) {
      if (token !== localRecoveryOtp) {
        showStatus('Invalid OTP. Please check the code and try again.', 'error');
        return;
      }
      recoveryNewPassword.value = '';
      recoveryConfirmPassword.value = '';
      hideAllAuthForms();
      recoveryPasswordForm.hidden = false;
      return;
    }

    verifyRecoveryOtpBtn.disabled = true;
    let { error: verifyErr } = await supabase.auth.verifyOtp({
      email: pendingEmail,
      token,
      type: 'recovery',
    });
    if (verifyErr) {
      const fallback = await supabase.auth.verifyOtp({
        email: pendingEmail,
        token,
        type: 'email',
      });
      verifyErr = fallback.error;
    }
    verifyRecoveryOtpBtn.disabled = false;
    if (verifyErr) {
      showStatus(verifyErr.message, 'error');
      return;
    }

    recoveryNewPassword.value = '';
    recoveryConfirmPassword.value = '';
    hideAllAuthForms();
    recoveryPasswordForm.hidden = false;
    showStatus('Code verified! Now create your new password.', 'success');
  });

  // Forgot Password Step 3 -> save new password
  recoveryPasswordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideStatus();

    const newPassword = recoveryNewPassword.value;
    const confirmPassword = recoveryConfirmPassword.value;
    if (newPassword !== confirmPassword) {
      showStatus('Passwords do not match. Please try again.', 'error');
      return;
    }

    if (!supabase) {
      const users = getLocalUsers();
      const idx = users.findIndex((u) => u.email === pendingEmail);
      if (idx === -1) {
        showStatus('Account not found.', 'error');
        return;
      }
      users[idx].password = newPassword;
      saveLocalUsers(users);
      setAuthMode('signin');
      authEmail.value = pendingEmail;
      showStatus('New password saved! Please Log in.', 'success');
      return;
    }

    saveNewPasswordBtn.disabled = true;
    const { data, error: updateErr } = await supabase.auth.updateUser({
      password: newPassword,
    });
    saveNewPasswordBtn.disabled = false;
    if (updateErr) {
      showStatus(updateErr.message, 'error');
      return;
    }

    showApp(data.user);
  });

  // Sign Out
  signOutBtn.addEventListener('click', async () => {
    clearLocalSession();
    if (supabase) {
      await supabase.auth.signOut();
    }
    authPassword.value = '';
    showAuth();
  });

  if (supabase) {
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        clearSplashTimers();
        splashScreen.hidden = true;
        appShell.hidden = true;
        authScreen.hidden = false;
        hideStatus();
        hideAllAuthForms();
        recoveryNewPassword.value = '';
        recoveryConfirmPassword.value = '';
        recoveryPasswordForm.hidden = false;
        showStatus('Email link verified! Now create your new password.', 'success');
      }
    });
  }

  // Boot with splash animation (unless skipping after save-and-reload)
  (async () => {
    if (skipSplashOnBoot) {
      const user = await getActiveUser();
      if (user) {
        showApp(user);
        return;
      }
    }
    playSplash();
  })();
}
