import { forwardRef, useImperativeHandle, useRef } from 'react';

const ShutterFlash = forwardRef(function ShutterFlash(_, ref) {
  const elRef = useRef(null);

  useImperativeHandle(ref, () => ({
    trigger() {
      const el = elRef.current;
      if (!el) return;
      el.classList.remove('flash-active');
      void el.offsetWidth;
      el.classList.add('flash-active');
      setTimeout(() => el.classList.remove('flash-active'), 200);
    },
  }));

  return <div id="shutter-flash" ref={elRef} aria-hidden />;
});

export default ShutterFlash;
