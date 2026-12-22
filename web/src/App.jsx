/**
 * AMANI — auth state machine.
 * login → input → code → checking → success | (error → code)
 * (splash slots in front of login in Step 2c)
 *
 * The chosen method + identity flow through as state; authService
 * (mock today, real API in Step 3) does the work.
 */

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import AuthLayout from './components/auth/AuthLayout';
import LoginScreen from './screens/auth/LoginScreen';
import SplashScreen from './screens/auth/SplashScreen';
import InputScreen from './screens/auth/InputScreen';
import CodeScreen from './screens/auth/CodeScreen';
import CheckingScreen from './screens/auth/CheckingScreen';
import SuccessScreen from './screens/auth/SuccessScreen';
import HomeScreen from './screens/HomeScreen';
import { getSession, oauth, verifyCode } from './services/authService';
import { LAST_USED_KEY, MOTION } from './lib/constants';
import { markSplashShown, shouldShowSplash } from './lib/splash';

function rememberLastUsed(method) {
  try {
    localStorage.setItem(LAST_USED_KEY, method);
  } catch {
    /* private mode — the badge simply won't persist */
  }
}

export default function App() {
  const [step, setStep] = useState(() => (shouldShowSplash() ? 'splash' : 'login'));
  const [method, setMethod] = useState(null);
  const [identity, setIdentity] = useState('');
  const [errorCount, setErrorCount] = useState(0);
  const [devCode, setDevCode] = useState(null);

  /* Auth session check runs in parallel with the splash —
     a valid session skips straight to home (wired for real in Step 3). */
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

  /* login → input */
  const chooseMethod = (m) => {
    rememberLastUsed(m);
    setMethod(m);
    setStep('input');
  };

  /* OAuth goes straight to checking → success (no code step) */
  const handleOAuth = useCallback(async (provider) => {
    setStep('checking');
    try {
      await oauth(provider);
      setStep('success');
    } catch {
      setStep('login');
    }
  }, []);

  /* input → code (devCode appears only in pilot mode, from the API) */
  const handleIdentitySubmit = (value, pilotCode) => {
    setIdentity(value);
    setDevCode(pilotCode || null);
    setStep('code');
  };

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
      case 'splash':
        return <SplashScreen key="splash" onFinish={finishSplash} />;
      case 'login':
        return <LoginScreen key="login" onMethod={chooseMethod} onOAuth={handleOAuth} />;
      case 'input':
        return (
          <InputScreen key="input" method={method} onBack={() => setStep('login')} onSubmit={handleIdentitySubmit} />
        );
      case 'code':
        return (
          <CodeScreen
            key={`code-${errorCount}`} // remount per error → shake + clear + refocus
            method={method}
            identity={identity}
            errorCount={errorCount}
            devCode={devCode}
            onBack={() => setStep('input')}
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
        return <LoginScreen key="login" onMethod={chooseMethod} onOAuth={handleOAuth} />;
    }
  };

  return (
    <AuthLayout>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div {...MOTION.step} className="w-full">
          {renderStep()}
        </motion.div>
      </AnimatePresence>
    </AuthLayout>
  );
}
