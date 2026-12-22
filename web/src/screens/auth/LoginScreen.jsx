/**
 * Screen: LOGIN
 * Content only — logo + wordmark (rendered by AuthLayout), method buttons,
 * a tiny "Privacy · Terms" line. One flow handles both sign-in and sign-up.
 */

import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import MethodButton from '../../components/auth/MethodButton';
import { AppleIcon, GoogleIcon, MailIcon, PhoneIcon } from '../../components/ui/icons';
import { LAST_USED_KEY, MOTION } from '../../lib/constants';

/** Apple button appears only on Apple devices (per spec). */
function isAppleDevice() {
  return /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}

function readLastUsed() {
  try {
    return localStorage.getItem(LAST_USED_KEY);
  } catch {
    return null;
  }
}

export default function LoginScreen({ onMethod, onOAuth }) {
  const reduce = useReducedMotion();
  const lastUsed = useMemo(readLastUsed, []);

  const methods = [
    { id: 'phone', label: 'Continue with phone', Icon: PhoneIcon, variant: 'primary', oauth: false },
    { id: 'google', label: 'Continue with Google', Icon: GoogleIcon, variant: 'quiet', oauth: true },
    ...(isAppleDevice()
      ? [{ id: 'apple', label: 'Continue with Apple', Icon: AppleIcon, variant: 'quiet', oauth: true }]
      : []),
    { id: 'email', label: 'Continue with email', Icon: MailIcon, variant: 'quiet', oauth: false },
  ];

  return (
    <div className="w-full">
      <div className="space-y-3">
        {methods.map(({ id, label, Icon, variant, oauth }, i) => (
          <motion.div
            key={id}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * MOTION.buttonStagger, duration: 0.3 }}
          >
            <MethodButton
              icon={<Icon />}
              label={label}
              variant={variant}
              lastUsed={lastUsed === id}
              onClick={() => (oauth ? onOAuth(id) : onMethod(id))}
            />
          </motion.div>
        ))}
      </div>

      <p className="mt-7 text-center text-xs text-panel-muted">
        <a href="#privacy" className="transition-colors hover:text-panel-ink">
          Privacy
        </a>
        <span className="mx-1.5">·</span>
        <a href="#terms" className="transition-colors hover:text-panel-ink">
          Terms
        </a>
      </p>
    </div>
  );
}
