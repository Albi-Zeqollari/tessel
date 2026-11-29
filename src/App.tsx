import { useEffect, useState } from 'react';
import { Game, type GameMode } from './components/Game';
import { Home } from './components/Home';
import { Levels } from './components/Levels';
import { useDocumentMeta } from './lang';
import { useProgress } from './progress';
import { setSoundEnabled } from './sound';

type Screen = { name: 'home' } | { name: 'levels' } | { name: 'game'; mode: GameMode };

/*
 * Three screens, no router. Leaving the home screen pushes one history entry,
 * so the phone's back button (and Android's back gesture) returns to the menu.
 */
export function App() {
  useDocumentMeta('meta.title', 'meta.description');
  const { progress } = useProgress();
  const [screen, setScreen] = useState<Screen>({ name: 'home' });

  useEffect(() => setSoundEnabled(progress.sound), [progress.sound]);

  useEffect(() => {
    const onPop = () => setScreen({ name: 'home' });
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const open = (next: Screen) => {
    if (screen.name === 'home') window.history.pushState({ tessel: true }, '');
    setScreen(next);
    window.scrollTo(0, 0);
  };
  const home = () => {
    if (window.history.state?.tessel) window.history.back();
    else setScreen({ name: 'home' });
  };

  if (screen.name === 'levels') {
    return <Levels onBack={home} onPlay={(level) => open({ name: 'game', mode: { kind: 'level', level } })} />;
  }
  if (screen.name === 'game') {
    const { mode } = screen;
    return (
      <Game
        // A new key resets the board for every level.
        key={mode.kind === 'daily' ? `d-${mode.date}` : `l-${mode.level}`}
        mode={mode}
        onExit={home}
        onNextLevel={(level) => open({ name: 'game', mode: { kind: 'level', level } })}
      />
    );
  }
  return (
    <Home
      onPlay={(level) => open({ name: 'game', mode: { kind: 'level', level } })}
      onDaily={(date) => open({ name: 'game', mode: { kind: 'daily', date } })}
      onLevels={() => open({ name: 'levels' })}
    />
  );
}
