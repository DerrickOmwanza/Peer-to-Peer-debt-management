/**
 * FingerprintScanner — React wrapper around the ported createFingerprintID
 * engine (lib/fingerprintAnimation.js, verbatim from amani-fingerprint.html).
 * Same lifecycle as FaceIdScanner: start(authPromise) gated on server
 * verification, stop() on cancel/unmount.
 */

import { useEffect, useRef } from 'react';
import { createFingerprintID } from '../../lib/fingerprintAnimation';

export default function FingerprintScanner({ active = true, authFactory, onDone, onCancel, speed = 1 }) {
  const hostRef = useRef(null);
  const animRef = useRef(null);
  const cbRef = useRef({ onDone, onCancel });
  const speedRef = useRef(speed);

  cbRef.current = { onDone, onCancel };
  speedRef.current = speed;

  useEffect(() => {
    if (!hostRef.current) return undefined;
    const anim = createFingerprintID(hostRef.current, {
      onDone: () => cbRef.current.onDone?.(),
      onCancel: () => cbRef.current.onCancel?.(),
      speed: () => speedRef.current,
    });
    animRef.current = anim;
    return () => {
      anim.stop();
      animRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!active || !authFactory || !animRef.current) return;
    let promise;
    try {
      promise = authFactory();
    } catch (e) {
      promise = Promise.reject(e);
    }
    animRef.current.start(Promise.resolve(promise).then((ok) => ok === true));
  }, [active, authFactory]);

  return <div ref={hostRef} />;
}
