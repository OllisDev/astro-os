import { useCallback, useEffect, useState } from 'react';
import { Boot } from './components/Boot';
import { Desktop } from './components/Desktop';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

export function App() {
  const [booted, setBooted] = useState(false);
  const [cleanMode, setCleanMode] = useState(() => window.matchMedia(REDUCED_MOTION).matches);
  const finishBoot = useCallback(() => setBooted(true), []);

  // Si el sistema pasa a pedir menos movimiento con la app abierta, se respeta.
  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION);
    const onChange = () => {
      if (query.matches) setCleanMode(true);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return (
    <div className="crt" data-clean-mode={cleanMode}>
      {booted ? (
        <Desktop cleanMode={cleanMode} onToggleCleanMode={() => setCleanMode((on) => !on)} />
      ) : (
        <Boot onDone={finishBoot} />
      )}
    </div>
  );
}
