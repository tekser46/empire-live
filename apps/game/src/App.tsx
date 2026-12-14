import { Canvas } from '@react-three/fiber';
import { Component, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Hud } from './hud/Hud';
import { World } from './scene/World';
import { useComeAndGo, useSnapshot } from './store';

interface Stage {
  width: number;
  height: number;
  /** a desktop window: the map fills it, the ranking stands at its side (hud.css, CameraDirector) */
  wide: boolean;
  scale: number;
}

/**
 * The broadcast (OBS, TikTok) is a fixed 1080x1920 stage. A window wider than it is tall gets a
 * stage 1080 high in its own proportions instead. Either way it is scaled to the window.
 */
function stageFor(w: number, h: number): Stage {
  const wide = w > h;
  const width = wide ? Math.round(Math.min(2600, Math.max(1440, (1080 * w) / h))) : 1080;
  const height = wide ? 1080 : 1920;
  return { width, height, wide, scale: Math.min(w / width, h / height) || 1 };
}

function useStage(): Stage {
  const [stage, setStage] = useState(() => stageFor(window.innerWidth, window.innerHeight));
  useEffect(() => {
    const onResize = () => setStage(stageFor(window.innerWidth, window.innerHeight));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return stage;
}

class Fallback extends Component<{ children: ReactNode }, { error?: string }> {
  state: { error?: string } = {};
  static getDerivedStateFromError(error: Error) {
    return { error: error.message };
  }
  render() {
    return this.state.error ? <div className="fatal">3D sahne yüklenemedi: {this.state.error}</div> : this.props.children;
  }
}

export function App() {
  const { width, height, wide, scale } = useStage();
  // what TikTok covers and where the camera goes matter only on the upright stream, not to web watchers
  const layout = useSnapshot((s) => (s?.screen && !s.spectator ? `${s.screen.safe ? ' safe' : ''}${s.screen.camera === 'off' ? '' : ` cam-${s.screen.camera}`}` : ''));
  // the map's labels keep time with the ranking (hud.css)
  const quiet = useComeAndGo() ? '' : ' quiet';
  return (
    <div className={(wide ? 'stage wide' : `stage${layout}`) + quiet} style={{ width, height, transform: `translate(-50%, -50%) scale(${scale})` }}>
      <Fallback>
        <Canvas
          shadows="percentage"
          dpr={1}
          resize={{ offsetSize: true }}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          camera={{ fov: 30, near: 2, far: 900, position: [0, 200, 190] }}
        >
          <Suspense fallback={null}>
            <World />
          </Suspense>
        </Canvas>
      </Fallback>
      <Hud />
    </div>
  );
}
