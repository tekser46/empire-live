import { Canvas } from '@react-three/fiber';
import { Component, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Hud } from './hud/Hud';
import { World } from './scene/World';

export const STAGE_W = 1080;
export const STAGE_H = 1920;

/** A fixed 1080x1920 stage, scaled to whatever window (or OBS source) it is shown in. */
function useStageScale(): number {
  const fit = () => Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H) || 1;
  const [scale, setScale] = useState(fit);
  useEffect(() => {
    const onResize = () => setScale(fit());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return scale;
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
  const scale = useStageScale();
  return (
    <div className="stage" style={{ width: STAGE_W, height: STAGE_H, transform: `translate(-50%, -50%) scale(${scale})` }}>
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
