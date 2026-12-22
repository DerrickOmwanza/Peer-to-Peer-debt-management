/**
 * Screen: SUCCESS — parts settle into the mark, checkmark draws itself,
 * then auto-continue to the app after 1s.
 */

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import SuccessBadge from '../../components/auth/SuccessBadge';
import { TIMING } from '../../lib/constants';

export default function SuccessScreen({ onNext }) {
  useEffect(() => {
    const t = setTimeout(onNext, TIMING.successHold);
    return () => clearTimeout(t);
  }, [onNext]);

  return (
    <div className="flex flex-col items-center py-12">
      <SuccessBadge />
      <motion.p
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.3 }}
        className="mt-6 text-[15px] text-panel-muted"
      >
        You're signed in.
      </motion.p>
    </div>
  );
}
