import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const isMainPage = Boolean(document.getElementById('welcomeUser'));

if (isMainPage) {
  initMainPage();
} else {
  initAuthPage();
}

async function initAuthPage() {
  const { data: sessionData } = await supabase.auth.getSession();
  if (sessionData?.session) {
    window.location.replace('./main.html');
    return;
  }

  const toggleSignInBtn = document.getElementById('toggleSignIn');
  const toggleSignUpBtn = document.getElementById('toggleSignUp');
  const authForm = document.getElementById('authForm');
  const fullNameGroup = document.getElementById('fullNameGroup');
  const fullNameInput = document.getElementById('fullName');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const submitBtn = document.getElementById('submitBtn');
  const statusMsg = document.getElementById('statusMsg');

  let mode = 'signin'; // 'signin' | 'signup'

  function showStatus(message, type) {
    statusMsg.textContent = message;
    statusMsg.className = `status-msg ${type}`;
    statusMsg.hidden = false;
  }

  function clearStatus() {
    statusMsg.hidden = true;
    statusMsg.textContent = '';
  }

  function setMode(nextMode) {
    mode = nextMode;
    clearStatus();
    const isSignUp = mode === 'signup';
    toggleSignInBtn.setAttribute('aria-pressed', String(!isSignUp));
    toggleSignUpBtn.setAttribute('aria-pressed', String(isSignUp));
    fullNameGroup.hidden = !isSignUp;
    fullNameInput.required = isSignUp;
    submitBtn.textContent = isSignUp ? 'Create New Account' : 'Sign In';
  }

  toggleSignInBtn.addEventListener('click', () => setMode('signin'));
  toggleSignUpBtn.addEventListener('click', () => setMode('signup'));

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearStatus();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    submitBtn.disabled = true;

    try {
      if (mode === 'signup') {
        const fullName = fullNameInput.value.trim();
        if (!fullName) {
          showStatus('Please enter your Full Name.', 'error');
          submitBtn.disabled = false;
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        });

        if (error) {
          showStatus(error.message, 'error');
          submitBtn.disabled = false;
          return;
        }

        if (data?.user?.identities?.length === 0) {
          showStatus('An account with this email already exists.', 'error');
          submitBtn.disabled = false;
          return;
        }

        showStatus(
          'Account created successfully! Please sign in with your credentials.',
          'success'
        );
        setMode('signin');
        emailInput.value = email;
        passwordInput.value = '';
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          showStatus(error.message, 'error');
          submitBtn.disabled = false;
          return;
        }

        if (data?.session) {
          window.location.replace('./main.html');
          return;
        }
      }
    } catch (err) {
      showStatus(err?.message || 'Unable to connect to Supabase.', 'error');
    }

    submitBtn.disabled = false;
  });
}

async function initMainPage() {
  const welcomeUserEl = document.getElementById('welcomeUser');
  const logoutBtn = document.getElementById('logoutBtn');

  const { data, error } = await supabase.auth.getSession();
  const session = data?.session;

  if (error || !session) {
    window.location.replace('./index.html');
    return;
  }

  const fullName =
    session.user?.user_metadata?.full_name || session.user?.email || 'User';
  welcomeUserEl.textContent = `Welcome, ${fullName}`;

  logoutBtn.addEventListener('click', async () => {
    logoutBtn.disabled = true;
    await supabase.auth.signOut();
    window.location.replace('./index.html');
  });
}
