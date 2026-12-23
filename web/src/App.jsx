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
import SignupScreen from './screens/auth/SignupScreen';
import InputScreen from './screens/auth/InputScreen';
import CodeScreen from './screens/auth/CodeScreen';
import CheckingScreen from './screens/auth/CheckingScreen';
import SuccessScreen from './screens/auth/SuccessScreen';
import HomeScreen from './screens/HomeScreen';
import {
  getSession,
  oauth,
  startEmail,
  verifyCode,
} from './services/authService';
import BiometricSheet from './components/auth/BiometricSheet';
import {
  detectBiometric,
  hasEnrolledOnDevice,
  registerBiometric,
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

export default function App() {
  const [step, setStep] = useState(() => (shouldShowSplash() ? 'splash' : 'login'));
  const [method, setMethod] = useState(null); // 'email' | 'phone' — for the code step
  const [identity, setIdentity] = useState('');
  const [errorCount, setErrorCount] = useState(0);
  const [devCode, setDevCode] = useState(null);
  const [facePhase, setFacePhase] = useState('scanning');
  const [faceAttempt, setFaceAttempt] = useState(0);
  const [enrollPhase, setEnrollPhase] = useState('scanning');
  const [enrollAttempt, setEnrollAttempt] = useState(0);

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
    setStep((s) => (s === 'splash' ? 'login' : s));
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

  /* signup: account created → email code */
  const handleRegistered = useCallback(async (email, pilotCode) => {
    setIdentity(email);
    setMethod('email');
    setDevCode(pilotCode ?? null);
    setStep('code');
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

  /* code → checking → success | error (shake + clear on code) */
  const handleVerify = useCallback(
    async (code) => {
      setStep('checking');
      try {
        await verifyCode(identity, method, code);
        setStep('success');
      } catch {
        setErrorCount((c) => c + 1);
        setStep('code');
      }
    },
    [identity, method]
  );

  /* Face ID sign-in: the OS prompt appears over the scanning animation;
     the server verdict (signature check) decides. Success → home. */
  const runFaceAuth = useCallback(async () => {
    setFacePhase('scanning');
    try {
      await startBiometricLogin('face');
      setFacePhase('processing');
      setTimeout(() => {
        setFacePhase('success');
        setTimeout(() => setStep('home'), 1100);
      }, 1100);
    } catch (e) {
      if (e?.name === 'NotAllowedError') setStep('login'); // user dismissed the prompt
      else setFacePhase('failed');
    }
  }, []);

  const handleFaceId = useCallback(() => {
    setFaceAttempt((a) => a + 1);
    setStep('face');
  }, []);

  useEffect(() => {
    if (step === 'face') runFaceAuth();
  }, [step, faceAttempt, runFaceAuth]);

  /* Enrollment (after first sign-in): create this device's passkey. */
  const runEnroll = useCallback(async () => {
    setEnrollPhase('scanning');
    try {
      await registerBiometric('face');
      setEnrollPhase('processing');
      setTimeout(() => {
        setEnrollPhase('success');
        setTimeout(() => setStep('home'), 1100);
      }, 900);
    } catch (e) {
      if (e?.name === 'NotAllowedError') setStep('home');
      else setEnrollPhase('failed');
    }
  }, []);

  useEffect(() => {
    if (step === 'enroll') runEnroll();
  }, [step, enrollAttempt, runEnroll]);

  /* After the success screen: offer Face ID enrollment once (device supports
     it and this browser hasn't enrolled yet), otherwise straight home. */
  const handleSuccessNext = useCallback(async () => {
    try {
      const det = await detectBiometric();
      if (det.platformAuthenticator && !hasEnrolledOnDevice('face')) {
        setEnrollAttempt((a) => a + 1);
        setStep('enroll');
        return;
      }
    } catch {
      /* fall through to home */
    }
    setStep('home');
  }, []);

  const renderStep = () => {
    switch (step) {
      case 'login':
        return (
          <LoginScreen
            key="login"
            onLogin={handleLogin}
            onOAuth={handleOAuth}
            onPhone={handlePhone}
            onSignup={() => setStep('signup')}
            onForgot={handleForgot}
            onFaceId={handleFaceId}
          />
        );
      case 'signup':
        return <SignupScreen key="signup" onBack={() => setStep('login')} onRegistered={handleRegistered} />;
      case 'input':
        return <InputScreen key="input" method={method} onBack={() => setStep('login')} onSubmit={handlePhoneSubmitted} />;
      case 'code':
        return (
          <CodeScreen
            key={`code-${errorCount}`} // remount per error → shake + clear + refocus
            method={method}
            identity={identity}
            errorCount={errorCount}
            devCode={devCode}
            onBack={() => setStep(method === 'phone' ? 'input' : 'login')}
            onVerify={handleVerify}
          />
        );
      case 'checking':
        return <CheckingScreen key="checking" />;
      case 'success':
        return <SuccessScreen key="success" onNext={handleSuccessNext} />;
      case 'face':
        return (
          <div key="face-step" className="flex flex-1 items-center justify-center py-4">
            <BiometricSheet
              key={`face-${faceAttempt}`}
              kind="face"
              phase={facePhase}
              onCancel={() => setStep('login')}
              onRetry={() => setFaceAttempt((a) => a + 1)}
              onUsePassword={() => setStep('login')}
            />
          </div>
        );
      case 'enroll':
        return (
          <div key="enroll-step" className="flex flex-1 items-center justify-center py-4">
            <BiometricSheet
              key={`enroll-${enrollAttempt}`}
              kind="face"
              phase={enrollPhase}
              fallbackLabel="Not now"
              onCancel={() => setStep('home')}
              onRetry={() => setEnrollAttempt((a) => a + 1)}
              onUsePassword={() => setStep('home')}
            />
          </div>
        );
      case 'home':
        return <HomeScreen key="home" />;
      default:
        return <LoginScreen key="login" onLogin={handleLogin} onOAuth={handleOAuth} onPhone={handlePhone} onSignup={() => setStep('signup')} onForgot={handleForgot} onFaceId={handleFaceId} />;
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
            <AuthLayout>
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
