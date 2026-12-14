/** Automatic camera: a drifting overview that flies to whatever is happening. */
import { useFrame, useThree } from '@react-three/fiber';
import { KINGDOM_IDS, type KingdomId } from '@empire/shared';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { live, onFx, serverNow, useSnapshot } from '../store';
import { capitalPosition, seatOf } from '../world';
import { rig } from './rig';
import { castleAt } from './Castles';
import { armyHead, campSide } from './War';

interface Pose {
  x: number;
  y: number;
  z: number;
  azimuth: number;
  elevation: number;
  distance: number;
}

const FLIGHT = 2.4;
/** how long at most the camera stays on the walls once a followed army arrives */
const SIEGE_WATCH = 45;
/** after this long something urgent may take it away */
const SIEGE_HOLD = 16;
const HOLD = 6.5;
const OVERVIEW_GAP = 5;
const TOUR_AFTER = 22;
const FAR_AWAY = 240;
/** The HUD covers more of the bottom than the top, so the framing is shifted up. */
const VIEW_SHIFT = 190;
/** with the ranking lifted clear of TikTok's chat (hud.css, .safe) it is shifted further */
const SAFE_SHIFT = 330;
/** On a desktop window the ranking stands at the right instead (hud.css): the view shifts left by half of it. */
const SIDE_SHIFT = 300;
const FAR_AWAY_WIDE = 200;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** the whole map: seen from high up on the portrait stage, from nearer on a wide one */
function overview(t: number, wide: boolean): Pose {
  return {
    x: -18 + Math.sin(t * 0.045) * 0.6,
    y: 0,
    z: wide ? -40 : -18,
    azimuth: Math.sin(t * 0.06) * 0.03,
    elevation: 1.18,
    distance: (wide ? 250 : 440) + Math.sin(t * 0.09) * 4,
  };
}

/** Something worth flying to: a capital, or one castle of a state. */
interface Focus {
  kingdom: KingdomId;
  code?: string;
}

/** Where the action around a focus is: a named or besieged castle, else the capital. */
function locate({ kingdom, code }: Focus): { x: number; y: number; z: number; fort: boolean } {
  const y = capitalPosition(kingdom)[1];
  const named = code ? castleAt(live.snapshot, kingdom, code) : undefined;
  if (named) return { x: named.x, y, z: named.z, fort: true };
  const siege = live.snapshot?.wars.find((w) => w.target === kingdom && w.phase === 'battle' && w.castle);
  if (siege) return { x: siege.to[0], y, z: siege.to[1], fort: true };
  const [x, z] = seatOf(kingdom);
  return { x, y, z, fort: false };
}

/** Rides along with a marching army, keeping both it and its goal in the frame, then watches the assault. */
function follow(attacker: KingdomId, t: number, since: number, side: number): Pose | null {
  const snapshot = live.snapshot;
  const war = snapshot?.wars.find((w) => w.attacker === attacker);
  if (!war) return null;
  if (war.phase === 'battle') {
    // a little further back than for a visit: the ring and the ships round it belong in the picture
    const near = closeUp({ kingdom: war.target, code: war.castle }, t, since, side);
    return { ...near, elevation: 0.86, distance: near.distance + 9 };
  }
  // while an army gathers the camera stays on its camp, close enough to tell the troops apart
  if (war.phase === 'muster') {
    const z = war.to[1] + (campSide(war) > 0 ? 10 : -5.5);
    return { x: war.to[0], y: 1, z, azimuth: side * 0.08 + Math.sin(t * 0.2) * 0.03, elevation: 0.95, distance: 47 };
  }
  const head = armyHead(war);
  const left = Math.hypot(head.goal[0] - head.x, head.goal[1] - head.z);
  return {
    x: head.x + (head.goal[0] - head.x) * 0.3,
    y: 1,
    z: head.z + (head.goal[1] - head.z) * 0.3,
    azimuth: side * 0.12,
    elevation: 0.98,
    distance: Math.min(240, Math.max(92, left * 2.7)),
  };
}

function closeUp(focus: Focus, t: number, since: number, side: number): Pose {
  const at = locate(focus);
  return {
    x: at.x,
    y: at.y + 0.8,
    z: at.z + 0.6,
    azimuth: side * (0.42 - since * 0.075) + Math.sin(t * 0.2) * 0.03,
    elevation: 0.72,
    distance: (at.fort ? 46 : 70) - Math.min(since, 9) * 1.2,
  };
}

export function CameraDirector() {
  const { camera, size } = useThree();
  const safe = useSnapshot((s) => Boolean(s?.screen?.safe && !s.spectator));
  const wide = size.width > size.height;
  const state = useRef({
    queue: [] as (Focus & { priority: number; at: number })[],
    focus: null as Focus | null,
    since: 0,
    elapsed: 0,
    idle: 0,
    side: 1,
    tour: 0,
    march: null as { attacker: KingdomId; arrived: number } | null,
    from: overview(0, wide),
    current: overview(0, wide),
  });

  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    perspective.setViewOffset(size.width, size.height, wide ? SIDE_SHIFT : 0, wide ? 0 : safe ? SAFE_SHIFT : VIEW_SHIFT, size.width, size.height);
    return () => perspective.clearViewOffset();
  }, [camera, size, safe]);

  useEffect(
    () =>
      onFx((fx) => {
        // a declared war takes the camera at once
        if (fx.kind === 'war') {
          const s = state.current;
          s.march = { attacker: fx.attacker, arrived: 0 };
          s.from = { ...s.current };
          s.focus = null;
          s.since = 0;
          s.queue = [];
          return;
        }
        if (fx.kind !== 'focus' && fx.kind !== 'castle') return;
        // a viewer founding a principality is shown even if the camera is already on that state
        const founded = fx.kind === 'castle' && Boolean(fx.bey);
        const priority = fx.kind === 'focus' ? fx.priority : founded ? 4 : 3;
        const code = fx.kind === 'castle' ? fx.code : undefined;
        const s = state.current;
        if ((!founded && s.focus?.kingdom === fx.kingdom) || s.queue.some((q) => q.kingdom === fx.kingdom && q.priority >= priority)) return;
        s.queue.push({ kingdom: fx.kingdom, code, priority, at: s.elapsed });
        s.queue.sort((a, b) => b.priority - a.priority);
        s.queue.length = Math.min(s.queue.length, 5);
      }),
    [],
  );

  useFrame((_, delta) => {
    const s = state.current;
    s.elapsed += delta;
    s.since += delta;
    const cut = (focus: Focus | null) => {
      s.from = { ...s.current };
      s.focus = focus;
      s.since = 0;
      s.side = -s.side;
    };

    s.queue = s.queue.filter((q) => s.elapsed - q.at < 14 || q.priority >= 4);
    let riding: Pose | null = null;
    if (s.march) {
      const war = live.snapshot?.wars.find((w) => w.attacker === s.march!.attacker);
      if (war?.phase === 'battle') s.march.arrived ||= s.elapsed;
      // the snapshot with the new war may lag behind the news of it by a moment
      // a gathered army may wait a while: only something urgent takes the camera from its camp
      const waiting = war?.phase === 'muster' && serverNow() > war.arrivesAt + 8000 && s.queue[0]?.priority >= 4;
      const watched = s.elapsed - s.march.arrived;
      const called = watched > SIEGE_HOLD && s.queue[0]?.priority >= 4 && s.queue[0]?.kingdom !== war?.target;
      const over = s.march.arrived ? !war || watched > SIEGE_WATCH || called : waiting || (!war && s.since > 1.5);
      if (over) {
        s.march = null;
        cut(null);
      } else riding = follow(s.march.attacker, s.elapsed, s.since, s.side);
    }
    if (s.march) {
      // nothing else moves the camera while an army is being followed
    } else if (s.focus) {
      const urgent = s.queue[0]?.priority >= 4 && s.since > FLIGHT + 2.5;
      if (s.since > HOLD + FLIGHT || urgent) cut(null);
    } else if (s.since > OVERVIEW_GAP && s.queue.length) {
      cut(s.queue.shift()!);
    } else if (s.since > TOUR_AFTER && !live.snapshot?.wars.length) {
      // while armies are on the move the overview is the show
      cut({ kingdom: KINGDOM_IDS[s.tour++ % KINGDOM_IDS.length] });
    }

    const goal = riding ?? (s.focus ? closeUp(s.focus, s.elapsed, s.since, s.side) : overview(s.elapsed, wide));
    const k = ease(Math.min(1, s.since / FLIGHT));
    const mix = (a: number, b: number) => a + (b - a) * k;
    const pose = (s.current = {
      x: mix(s.from.x, goal.x),
      y: mix(s.from.y, goal.y),
      z: mix(s.from.z, goal.z),
      azimuth: mix(s.from.azimuth, goal.azimuth),
      elevation: mix(s.from.elevation, goal.elevation),
      distance: mix(s.from.distance, goal.distance),
    });

    const flat = Math.cos(pose.elevation) * pose.distance;
    camera.position.set(
      pose.x + Math.sin(pose.azimuth) * flat,
      pose.y + Math.sin(pose.elevation) * pose.distance,
      pose.z + Math.cos(pose.azimuth) * flat,
    );
    camera.lookAt(pose.x, pose.y, pose.z);
    rig.target.set(pose.x, pose.y, pose.z);
    rig.distance = pose.distance;
    // zoomed out, the map's name plates shrink (see hud.css)
    document.body.classList.toggle('far', pose.distance > (wide ? FAR_AWAY_WIDE : FAR_AWAY));
  });

  return null;
}
