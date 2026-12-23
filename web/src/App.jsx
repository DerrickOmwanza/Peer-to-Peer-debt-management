/**
 * AMANI — auth state machine.
 * splash → login(email+password) → code → checking → success | (error → code)
 * signup → (register) → code → checking → success
 * phone icon → input(phone) → code → checking → success
 * A verified session skips straight to home.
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
  /* The splash is an OVERLAY: login is mounted beneath it from the start,
     so its ending melts into the page with no layout jump. */
  const [splashVisible, setSplashVisible] = useState(shouldShowSplash);
  const [step, setStep] = useState('login');
  const [method, setMethod] = useState(null); // 'email' | 'phone' — for the code step
  const [identity, setIdentity] = useState('');
  const [errorCount, setErrorCount] = useState(0);
  const [devCode, setDevCode] = useState(null);

  /* Auth session check runs in parallel with the splash —
     a valid session skips straight to home. */
  useEffect(() => {
    let alive = true;
    getSession().then((session) => {
      if (alive && session) {
        markSplashShown();
        setSplashVisible(false);
        setStep('home');
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const finishSplash = useCallback(() => {
    markSplashShown();
    setSplashVisible(false);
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

  const renderStep = () => {
    switch (step) {
      case 'login':
        return (
          <LoginScreen
            key="login"
            entranceDelay={splashVisible ? 2.2 : 0}
            onLogin={handleLogin}
            onOAuth={handleOAuth}
            onPhone={handlePhone}
            onSignup={() => setStep('signup')}
            onForgot={handleForgot}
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
        return <SuccessScreen key="success" onNext={() => setStep('home')} />;
      case 'home':
        return <HomeScreen key="home" />;
      default:
        return <LoginScreen key="login" entranceDelay={0} onLogin={handleLogin} onOAuth={handleOAuth} onPhone={handlePhone} onSignup={() => setStep('signup')} onForgot={handleForgot} />;
    }
  };

  return (
    <AuthLayout>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div {...MOTION.step} className="w-full">
          {renderStep()}
        </motion.div>
      </AnimatePresence>

      {/* Splash overlay — sits above the mounted login; melts into it on exit */}
      <AnimatePresence>
        {splashVisible && <SplashScreen key="splash" onFinish={finishSplash} />}
      </AnimatePresence>
    </AuthLayout>
  );
}
