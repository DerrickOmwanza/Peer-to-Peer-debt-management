/**
 * BiometricSheet — centred overlay with a dimmed background; the ported
 * Face ID card (createFaceID) runs inside it. The card grows from a dot
 * (its own scale transition); on success the engine calls onDone, on
 * Cancel/"Use password" it calls onCancel.
 *
 * Props:
 *   authFactory  () => Promise  — resolves true only after server verification
 *   onDone       () => void     — verified → proceed (home)
 *   onCancel     () => void     — cancelled / use password → password flow
 *   speed        number         — animation clock multiplier (preview slow-mo)
 */

import { motion } from 'framer-motion';
import FaceIdScanner from './FaceIdScanner';

export default function BiometricSheet({ authFactory, onDone, onCancel, speed = 1 }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
    >
      <FaceIdScanner
        active
        authFactory={authFactory}
        onDone={onDone}
        onCancel={onCancel}
        speed={speed}
      />
    </motion.div>
  );
}
