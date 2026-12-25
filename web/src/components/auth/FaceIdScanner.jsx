/**
 * FaceIdScanner — React wrapper around the ported createFaceID engine
 * (lib/faceIdAnimation.js, verbatim from amani-faceid.html).
 *
 * Lifecycle:
 *  - mount: create the animation instance in the host div
 *  - active && authFactory: face.start(promise) — pass a promise that
 *    resolves true ONLY after the server has verified the passkey;
 *    any rejection/false becomes the failure path inside the animation
 *  - unmount: face.stop() (cancels rAF, collapses the card)
 *  - the card's own Cancel / "Use password" button calls onCancel
 *    (the engine stops itself first)
 */

import { useEffect, useRef } from 'react';
import { createFaceID } from '../../lib/faceIdAnimation';

export default function FaceIdScanner({ active = true, authFactory, onDone, onCancel, speed = 1 }) {
  const hostRef = useRef(null);
  const faceRef = useRef(null);
  const cbRef = useRef({ onDone, onCancel });
  const speedRef = useRef(speed);

  cbRef.current = { onDone, onCancel };
  speedRef.current = speed;

  /* Create once; tear down on unmount. */
  useEffect(() => {
    if (!hostRef.current) return undefined;
    const face = createFaceID(hostRef.current, {
      onDone: () => cbRef.current.onDone?.(),
      onCancel: () => cbRef.current.onCancel?.(),
      speed: () => speedRef.current,
    });
    faceRef.current = face;
    return () => {
      face.stop();
      faceRef.current = null;
    };
  }, []);

  /* Start when activated; the factory produces the server-verified promise. */
  useEffect(() => {
    if (!active || !authFactory || !faceRef.current) return;
    let promise;
    try {
      promise = authFactory();
    } catch (e) {
      promise = Promise.reject(e);
    }
    faceRef.current.start(Promise.resolve(promise).then((ok) => ok === true));
  }, [active, authFactory]);

  return <div ref={hostRef} />;
}
