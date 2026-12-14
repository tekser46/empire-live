/**
 * The streamer's hand on the camera: drag and wheel over the preview, or jump to a state. Whatever is
 * done here shows on the broadcast screen too.
 */
import { CAMERA_LIMITS, KINGDOMS, KINGDOM_IDS, cameraElevation, type CameraHold } from '@empire/shared';
import { useEffect, useRef, type RefObject } from 'react';
import type { Send } from './balance';

interface Look {
  x: number;
  z: number;
  distance: number;
}
const WHOLE: Look = { x: -18, z: -18, distance: CAMERA_LIMITS.far };

/** where the preview's camera is looking; the game page tells (same origin only) */
function read(frame: HTMLIFrameElement | null): Look {
  try {
    const rig = (frame?.contentWindow as unknown as { empireCamera?: { target: { x: number; z: number }; distance: number } } | null)?.empireCamera;
    if (rig) return { x: rig.target.x, z: rig.target.z, distance: rig.distance };
  } catch {
    // another origin (development): start from the whole map
  }
  return WHOLE;
}

/** The glass over the preview. */
export function Steer({ frame, send }: { frame: RefObject<HTMLIFrameElement | null>; send: Send }) {
  const glass = useRef<HTMLDivElement>(null);
  const drag = useRef<(Look & { px: number; py: number }) | null>(null);
  /** what was last asked for: the camera itself lags a little behind it */
  const asked = useRef<{ look: Look; at: number }>({ look: WHOLE, at: 0 });
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sender = useRef(send);
  sender.current = send;

  const now = (): Look => (Date.now() - asked.current.at < 1500 ? asked.current.look : read(frame.current));
  // a dozen messages a second are plenty, and the last one always goes
  const put = (look: Look): void => {
    asked.current = { look, at: Date.now() };
    waiting.current ??= setTimeout(() => {
      waiting.current = undefined;
      sender.current('admin:camera', asked.current.look);
    }, 80);
  };

  useEffect(() => {
    const element = glass.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const look = now();
      const distance = Math.min(CAMERA_LIMITS.far, Math.max(CAMERA_LIMITS.near, look.distance * Math.exp(e.deltaY * 0.0012)));
      put({ x: look.x, z: look.z, distance });
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, []);

  return (
    <div
      ref={glass}
      className="steer"
      onPointerDown={(e) => {
        drag.current = { ...now(), px: e.clientX, py: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const from = drag.current;
        if (!from) return;
        // the camera sees 30 degrees from top to bottom
        const per = (2 * from.distance * Math.tan(Math.PI / 12)) / e.currentTarget.clientHeight;
        put({ x: from.x - (e.clientX - from.px) * per, z: from.z - ((e.clientY - from.py) * per) / Math.sin(cameraElevation(from.distance)), distance: from.distance });
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    />
  );
}

export function CameraBar({ held, steer, onSteer, send }: { held: CameraHold | null; steer: boolean; onSteer(): void; send: Send }) {
  return (
    <div className="camerabar">
      <div className="buttons">
        <button type="button" className={steer ? 'on' : 'ghost'} onClick={onSteer}>
          🖱 Sürükle / tekerlek: {steer ? 'açık' : 'kapalı'}
        </button>
        <button type="button" className={held ? 'on' : 'ghost'} onClick={() => send('admin:camera', { auto: true })} disabled={!held}>
          {held ? 'Otomatik kameraya dön' : 'Kamera otomatik'}
        </button>
      </div>
      <div className="places">
        <button type="button" className="ghost" onClick={() => send('admin:camera', WHOLE)}>
          Tüm harita
        </button>
        {KINGDOM_IDS.map((id) => (
          <button key={id} type="button" className="ghost" style={{ borderColor: KINGDOMS[id].color }} onClick={() => send('admin:camera', { kingdom: id, distance: 75 })}>
            {KINGDOMS[id].short}
          </button>
        ))}
      </div>
      <p className="note">
        Burada yaptığınız yayın ekranında da görünür. 3 dakika dokunmazsanız kamera kendine döner. Oyun ekranını doğrudan açtıysanız orada da fareyle
        sürükleyip yaklaştırabilirsiniz (çift tık bırakır).
      </p>
    </div>
  );
}
