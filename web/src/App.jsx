/**
 * AMANI — auth state machine.
 * splash (own full window) → login(email+password) → code → checking → success | (error → code)
 * signup → (register) → code → checking → success
 * phone icon → input(phone) → code → checking → success
 * A verified session skips straight to home.
 *
 * The splash is a STEP, not an overlay: it renders alone (its own horizon
 * window), then crossfades into login as the lockup settles into the
 * top-left corner — login's brand row sits at the same spot, so the
 * handover reads as one continuous motion.
 */

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import AuthLayout from './components/auth/AuthLayout';
import SplashScreen from './screens/auth/SplashScreen';
import LoginScreen from './screens/auth/LoginScreen';
import WelcomeScreen from './screens/auth/WelcomeScreen';
import SignupScreen from './screens/auth/SignupScreen';
import PreferencesScreen from './screens/auth/PreferencesScreen';
import InputScreen from './screens/auth/InputScreen';
import CodeScreen from './screens/auth/CodeScreen';
import CheckingScreen from './screens/auth/CheckingScreen';
import SuccessScreen from './screens/auth/SuccessScreen';
import HomeScreen from './screens/HomeScreen';
import {
  completeSignup,
  getSession,
  oauth,
  startEmail,
  verifyCode,
} from './services/authService';
import BiometricSheet from './components/auth/BiometricSheet';
import {
  detectBiometric,
  getBioStyle,
  hasEnrolledOnDevice,
  prefetchAuthOptions,
  prefetchRegisterOptions,
  registerBiometric,
  setBioStyle as persistBioStyle,
  startBiometricLogin,
} from './services/biometrics';
import { LAST_USED_KEY, MOTION } from './lib/constants';
import { markSplashShown, shouldShowSplash } from './lib/splash';

function rememberLastUsed(method) {
  try {
    localStorage.setItem(LAST_USED_KEY, method);
  } catch {
    /* private mode — the dot simply won't persist */
  }
}

/* First visit (no enrollment, never authed) → Welcome; otherwise Login. */
function postSplashStep() {
  try {
    if (hasEnrolledOnDevice('face') || hasEnrolledOnDevice('fingerprint')) return 'login';
    if (localStorage.getItem('amani.visited') === '1') return 'login';
  } catch {
    /* storage unavailable — treat as first visit */
  }
  return 'welcome';
}

export default function App() {
  const [step, setStep] = useState(() => (shouldShowSplash() ? 'splash' : postSplashStep()));
  const [method, setMethod] = useState(null); // 'email' | 'phone' — for the code step
  const [identity, setIdentity] = useState('');
  const [errorCount, setErrorCount] = useState(0);
  const [devCode, setDevCode] = useState(null);
  const [faceAttempt, setFaceAttempt] = useState(0);
  const [enrollAttempt, setEnrollAttempt] = useState(0);
  const [focusSignal, setFocusSignal] = useState(0); // bump → focus the email field
  const [authMode, setAuthMode] = useState('login'); // 'signup' | 'login'
  const [signupPayload, setSignupPayload] = useState(null);
  const [bioStyle, setBioStyleState] = useState(() => getBioStyle());

  /* Auth session check runs in parallel with the splash —
     a valid session skips straight to home. */
  useEffect(() => {
    let alive = true;
    getSession().then((session) => {
      if (alive && session) {
        markSplashShown();
        setStep('home');
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const finishSplash = useCallback(() => {
    markSplashShown();
    setStep((s) => (s === 'splash' ? postSplashStep() : s));
  }, []);

  const changeBioStyle = useCallback((s) => {
    persistBioStyle(s);
    setBioStyleState(s);
  }, []);

  /* OAuth stub — straight to checking → success (providers arrive post-pilot) */
  const handleOAuth = useCallback(async (provider) => {
    rememberLastUsed(provider);
    setStep('checking');
    try {
      await oauth(provider);
      setStep('success');
    } catch {
      setStep('login');
    }
  }, []);

  /* login: credentials proven → email code is the authorization step.
     A 429 (resend cooldown) is fine — the previous code is still valid. */
  const handleLogin = useCallback(async (email, pilotCodeHint) => {
    rememberLastUsed('email');
    setIdentity(email);
    setMethod('email');
    try {
      const { devCode } = await startEmail(email);
      setDevCode(devCode ?? pilotCodeHint ?? null);
    } catch {
      setDevCode(pilotCodeHint ?? null);
    }
    setStep('code');
  }, []);

  /* Signup starts with SMS and transparently uses email if SMS is rejected. */
  const handleSignupCodeSent = useCallback((payload, delivery) => {
    setSignupPayload(payload);
    setAuthMode('signup');
    setIdentity(delivery.identity);
    setMethod(delivery.method);
    setDevCode(delivery.devCode ?? null);
    setErrorCount(0);
    setStep('code');
  }, []);

  const handleSignupEmailFallback = useCallback((delivery) => {
    setIdentity(delivery.identity);
    setMethod(delivery.method);
    setDevCode(delivery.devCode ?? null);
    setErrorCount(0);
  }, []);

  /* phone icon: passwordless — code straight to the phone */
  const handlePhone = useCallback(() => {
    rememberLastUsed('phone');
    setMethod('phone');
    setStep('input');
  }, []);

  /* forgot password: the email code becomes the authorization */
  const handleForgot = useCallback((email, pilotCode) => {
    rememberLastUsed('email');
    setIdentity(email);
    setMethod('email');
    setDevCode(pilotCode ?? null);
    setStep('code');
  }, []);

  const handlePhoneSubmitted = useCallback((phone, pilotCode) => {
    setIdentity(phone);
    setDevCode(pilotCode ?? null);
    setStep('code');
  }, []);

  /* code → checking → success | error (shake + clear on code).
     Sign-up mode completes the account creation instead of a plain sign-in. */
  const handleVerify = useCallback(
    async (code) => {
      setStep('checking');
      try {
        if (authMode === 'signup' && signupPayload) {
          await completeSignup({ ...signupPayload, code, verification_method: method });
        } else {
          await verifyCode(identity, method, code);
        }
        setStep('success');
      } catch {
        setErrorCount((c) => c + 1);
        setStep('code');
      }
    },
    [identity, method, authMode, signupPayload]
  );

  /* Face ID sign-in: resolves {status:'success'} ONLY after the server has
     verified the passkey signature. Any failure resolves
     {status:'failed', reason} so the card can show honest copy plus
     Try again / Use password; a fresh challenge is prefetched for retry. */
  const faceAuthFactory = useCallback(
    () =>
      startBiometricLogin(bioStyle)
        .then(() => ({ status: 'success' }))
        .catch((e) => {
          prefetchAuthOptions().catch(() => {});
          return { status: 'failed', reason: e?.biometricReason || 'unknown' };
        }),
    [bioStyle]
  );

  const handleFaceId = useCallback(() => {
    setFaceAttempt((a) => a + 1);
    setStep('face');
  }, []);

  const handleFaceDone = useCallback(() => setStep('home'), []);
  const handleFaceCancel = useCallback(() => {
    setStep('login');
    setFocusSignal((s) => s + 1);
  }, []);

  /* Enrollment (after first sign-in): create this device's passkey.
     Same outcome contract as sign-in; "Not now" exits to prefs/home. */
  const enrollAuthFactory = useCallback(
    () =>
      registerBiometric(bioStyle)
        .then(() => ({ status: 'success' }))
        .catch((e) => {
          prefetchRegisterOptions().catch(() => {});
          return { status: 'failed', reason: e?.biometricReason || 'unknown' };
        }),
    [bioStyle]
  );

  const afterEnroll = useCallback(() => {
    setStep(authMode === 'signup' ? 'prefs' : 'home');
  }, [authMode]);
  const handleEnrollDone = afterEnroll;
  const handleEnrollCancel = afterEnroll;

  /* After the success screen: offer biometric enrollment once (device
     supports it and this browser hasn't enrolled that style yet);
     sign-ups then continue to the preference questions. */
  const handleSuccessNext = useCallback(async () => {
    try {
      const det = await detectBiometric();
      if (det.platformAuthenticator && !hasEnrolledOnDevice(bioStyle)) {
        // Fetch the enrollment challenge before the sheet opens so the
        // device prompt can fire within a tick of the tap gesture.
        prefetchRegisterOptions().catch(() => {});
        setEnrollAttempt((a) => a + 1);
        setStep('enroll');
        return;
      }
    } catch {
      /* fall through */
    }
    setStep(authMode === 'signup' ? 'prefs' : 'home');
  }, [authMode, bioStyle]);

  const renderStep = () => {
    switch (step) {
      case 'welcome':
        return (
          <WelcomeScreen
            key="welcome"
            onSignup={() => {
              setAuthMode('signup');
              setStep('signup');
            }}
            onLogin={() => {
              setAuthMode('login');
              setStep('login');
            }}
          />
        );
      case 'login':
        return (
          <LoginScreen
            key="login"
            focusSignal={focusSignal}
            onLogin={handleLogin}
            onOAuth={handleOAuth}
            onPhone={handlePhone}
            onSignup={() => {
              setAuthMode('signup');
              setStep('signup');
            }}
            onForgot={handleForgot}
            onFaceId={handleFaceId}
          />
        );
      case 'signup':
        return <SignupScreen key="signup" onBack={() => setStep('welcome')} onCodeSent={handleSignupCodeSent} />;
      case 'input':
        return <InputScreen key="input" method={method} onBack={() => setStep('login')} onSubmit={handlePhoneSubmitted} />;
      case 'code':
        return (
          <CodeScreen
            key={`code-${method}-${errorCount}`} // remount on channel/error → clear and refocus
            method={method}
            identity={identity}
            errorCount={errorCount}
            devCode={devCode}
            skipInitialSend={Boolean(signupPayload)}
            signup={Boolean(signupPayload)}
            fallbackEmail={signupPayload && method === 'phone' ? signupPayload.email : null}
            onFallbackEmail={handleSignupEmailFallback}
            onBack={() => setStep(signupPayload ? 'signup' : method === 'phone' ? 'input' : 'login')}
            onVerify={handleVerify}
          />
        );
      case 'checking':
        return <CheckingScreen key="checking" />;
      case 'success':
        return <SuccessScreen key="success" onNext={handleSuccessNext} />;
      case 'face':
        return (
          <BiometricSheet
            key={`face-${faceAttempt}`}
            style={bioStyle}
            authFactory={faceAuthFactory}
            onDone={handleFaceDone}
            onCancel={handleFaceCancel}
          />
        );
      case 'enroll':
        return (
          <BiometricSheet
            key={`enroll-${enrollAttempt}`}
            style={bioStyle}
            title="Unlock faster with biometrics?"
            cancelLabel="Not now"
            onStyleChange={changeBioStyle}
            authFactory={enrollAuthFactory}
            onDone={handleEnrollDone}
            onCancel={handleEnrollCancel}
          />
        );
      case 'prefs':
        return <PreferencesScreen key="prefs" onDone={() => setStep('home')} />;
      case 'home':
        return <HomeScreen key="home" />;
      default:
        return <LoginScreen key="login" focusSignal={focusSignal} onLogin={handleLogin} onOAuth={handleOAuth} onPhone={handlePhone} onSignup={() => { setAuthMode('signup'); setStep('signup'); }} onForgot={handleForgot} onFaceId={handleFaceId} />;
    }
  };

  return (
    <>
      {/* Auth flow (login … home) inside the horizon layout */}
      <AnimatePresence mode="wait" initial={false}>
        {step !== 'splash' && (
          <motion.div
            key="auth-shell"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            <AuthLayout signupMode={step === 'signup'} scrollable={step === 'home'}>
              <motion.div {...MOTION.step} className="flex w-full flex-1 flex-col">
                {renderStep()}
              </motion.div>
            </AuthLayout>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Splash — its own full window; crossfades into login as the
          lockup settles into the top-left corner */}
      <AnimatePresence>
        {step === 'splash' && <SplashScreen key="splash" onFinish={finishSplash} />}
      </AnimatePresence>
    </>
  );
}
