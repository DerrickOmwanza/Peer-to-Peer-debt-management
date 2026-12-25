/**
 * FaceIdScanner — React wrapper around the createFaceID engine
 * (lib/faceIdAnimation.js).
 *
 * Lifecycle:
 *  - mount: create the animation instance in the host div
 *  - active: run an attempt — authFactory() produces the outcome promise
 *    (resolves {status:'success'} only after server verification, or
 *    {status:'failed', reason}); the engine loops its scanning animation
 *    until that settles, then plays success/failure
 *  - failed state: the card's "Try again" button re-runs the factory from
 *    that tap (fresh challenge, device prompt again); a busy guard blocks
 *    double taps while an attempt is in flight
 *  - unmount: face.stop() (cancels rAF; late results are ignored)
 *  - the card's Cancel / "Use password" button calls onCancel
 */

import { useEffect, useRef } from 'react';
import { createFaceID } from '../../lib/faceIdAnimation';

export default function FaceIdScanner({ active = true, authFactory, onDone, onCancel, cancelLabel = 'Use password', speed = 1 }) {
  const hostRef = useRef(null);
  const faceRef = useRef(null);
  const cbRef = useRef({ onDone, onCancel });
  const speedRef = useRef(speed);
  const factoryRef = useRef(authFactory);
  const busyRef = useRef(false);

  cbRef.current = { onDone, onCancel };
  speedRef.current = speed;
  factoryRef.current = authFactory;

  /* One attempt: factory promise → engine. Busy guard blocks double taps;
     the busy flag clears as soon as the attempt settles (success or
     failure), so "Try again" can start the next attempt from its tap. */
  const runAttemptRef = useRef(() => {});
  runAttemptRef.current = () => {
    if (busyRef.current || !faceRef.current || !factoryRef.current) return;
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
    faceRef.current.start(tracked);
  };

  /* Create once; tear down on unmount. */
  useEffect(() => {
    if (!hostRef.current) return undefined;
    const face = createFaceID(hostRef.current, {
      onDone: () => cbRef.current.onDone?.(),
      onCancel: () => cbRef.current.onCancel?.(),
      onRetry: () => runAttemptRef.current(),
      cancelLabel,
      speed: () => speedRef.current,
    });
    faceRef.current = face;
    return () => {
      face.stop();
      faceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Start when activated; the factory produces the outcome promise. */
  useEffect(() => {
    if (active) runAttemptRef.current();
  }, [active, authFactory]);

  return <div ref={hostRef} />;
}
