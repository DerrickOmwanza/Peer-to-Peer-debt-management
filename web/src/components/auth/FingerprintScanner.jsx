/**
 * FingerprintScanner — React wrapper around the createFingerprintID engine
 * (lib/fingerprintAnimation.js). Same lifecycle as FaceIdScanner:
 * start(outcomePromise) gated on server verification, "Try again" re-runs
 * the factory from its tap, busy guard blocks double taps, stop() on
 * cancel/unmount (late results ignored).
 */

import { useEffect, useRef } from 'react';
import { createFingerprintID } from '../../lib/fingerprintAnimation';

export default function FingerprintScanner({ active = true, authFactory, onDone, onCancel, cancelLabel = 'Use password', speed = 1 }) {
  const hostRef = useRef(null);
  const animRef = useRef(null);
  const cbRef = useRef({ onDone, onCancel });
  const speedRef = useRef(speed);
  const factoryRef = useRef(authFactory);
  const busyRef = useRef(false);

  cbRef.current = { onDone, onCancel };
  speedRef.current = speed;
  factoryRef.current = authFactory;

  const runAttemptRef = useRef(() => {});
  runAttemptRef.current = () => {
    if (busyRef.current || !animRef.current || !factoryRef.current) return;
    busyRef.current = true;
    let promise;
    try {
      promise = factoryRef.current();
    } catch (e) {
      promise = Promise.reject(e);
    }
    const tracked = Promise.resolve(promise).then(
      (v) => {
        busyRef.current = false;
        return v;
      },
      (e) => {
        busyRef.current = false;
        throw e;
      }
    );
    animRef.current.start(tracked);
  };

  useEffect(() => {
    if (!hostRef.current) return undefined;
    const anim = createFingerprintID(hostRef.current, {
      onDone: () => cbRef.current.onDone?.(),
      onCancel: () => cbRef.current.onCancel?.(),
      onRetry: () => runAttemptRef.current(),
      cancelLabel,
      speed: () => speedRef.current,
    });
    animRef.current = anim;
    return () => {
      anim.stop();
      animRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (active) runAttemptRef.current();
  }, [active, authFactory]);

  return <div ref={hostRef} />;
}
