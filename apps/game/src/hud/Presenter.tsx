/**
 * The AI presenter: a VRM character (the streamer's own file, `data/avatar/sunucu.vrm`, made with VRoid Studio
 * or any VRM 0.x / 1.0 tool) standing in the camera frame. It breathes, blinks, looks about, moves its mouth
 * with the host's voice (`hostVoice.ts`) and reacts to the game's big moments. It only draws and animates;
 * everything it says comes from the host that already talks (`Narrator`).
 */
import { PRESENTER_URL } from '@empire/shared';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm';
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MathUtils, Object3D, PerspectiveCamera, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { followHostVoice, hostVoice, listen } from '../hostVoice';
import { onFx } from '../store';

type Mood = 'happy' | 'angry';

/** A feeling that fades in, stays a moment and fades out. */
interface Reaction {
  mood: Mood;
  until: number;
  strength: number;
}

function useModel(): VRM | null {
  const [vrm, setVrm] = useState<VRM | null>(null);
  useEffect(() => {
    let dead = false;
    let loaded: VRM | undefined;
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));
    loader.load(
      PRESENTER_URL,
      (gltf) => {
        const model = gltf.userData.vrm as VRM | undefined;
        if (!model) return void console.warn('Sunucu dosyası bir VRM modeli değil');
        VRMUtils.removeUnnecessaryVertices(gltf.scene);
        VRMUtils.combineSkeletons(gltf.scene);
        // a VRM 0.x model faces the other way
        VRMUtils.rotateVRM0(model);
        model.scene.traverse((part) => (part.frustumCulled = false));
        if (dead) return void VRMUtils.deepDispose(model.scene);
        loaded = model;
        setVrm(model);
      },
      undefined,
      (error) => console.warn('Sunucu modeli yüklenemedi', error),
    );
    return () => {
      dead = true;
      if (loaded) VRMUtils.deepDispose(loaded.scene);
    };
  }, []);
  return vrm;
}

/** The moments that make the presenter smile, or frown. */
function useReactions(): React.MutableRefObject<Reaction | null> {
  const reaction = useRef<Reaction | null>(null);
  useEffect(
    () =>
      onFx((fx) => {
        const now = performance.now();
        if (['levelup', 'throne', 'likegoal', 'thanks', 'greet', 'celebrate'].includes(fx.kind) || (fx.kind === 'castle' && fx.bey)) reaction.current = { mood: 'happy', until: now + 3200, strength: 0.85 };
        else if (fx.kind === 'war' && fx.charge) reaction.current = { mood: 'angry', until: now + 2600, strength: 0.4 };
        else if (fx.kind === 'warhour' && fx.phase === 'start') reaction.current = { mood: 'angry', until: now + 3000, strength: 0.35 };
      }),
    [],
  );
  return reaction;
}

function Actor({ vrm }: { vrm: VRM }) {
  const camera = useThree((three) => three.camera) as PerspectiveCamera;
  const gaze = useMemo(() => new Object3D(), []);
  const reaction = useReactions();
  const state = useRef({ nextBlink: 1.5, blinkAt: -1, smile: 0, anger: 0 });
  const look = useMemo(() => new Vector3(), []);
  const scratch = useMemo(() => new Vector3(), []);
  // which way each arm points in the rest pose differs between VRM 0.x and 1.0 models: lower it from there
  const sides = useMemo(() => {
    const out = (name: 'leftLowerArm' | 'rightLowerArm', fallback: number) => Math.sign(vrm.humanoid.getNormalizedBoneNode(name)?.position.x ?? fallback) || fallback;
    return { left: out('leftLowerArm', 1), right: out('rightLowerArm', -1) };
  }, [vrm]);

  // stand the bust in the frame: the head sits a little above the middle, the shoulders below
  useEffect(() => {
    vrm.scene.updateMatrixWorld(true);
    const head = vrm.humanoid.getNormalizedBoneNode('head');
    const headY = head ? head.getWorldPosition(scratch).y : 1.45;
    const seen = Math.max(0.35, headY * 0.5);
    camera.fov = 26;
    const distance = seen / (2 * Math.tan(MathUtils.degToRad(camera.fov) / 2));
    const middle = headY - seen * 0.06;
    camera.position.set(0, middle, distance);
    camera.lookAt(0, middle, 0);
    camera.updateProjectionMatrix();
    look.set(0, middle + 0.06, distance);
    gaze.position.copy(look);
    vrm.lookAt && (vrm.lookAt.target = gaze);
  }, [vrm, camera, gaze, look, scratch]);

  useFrame((frame, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = frame.clock.elapsedTime;
    const now = performance.now();
    const s = state.current;
    listen(now);
    const talk = hostVoice.level;
    const humanoid = vrm.humanoid;
    const bone = (name: Parameters<typeof humanoid.getNormalizedBoneNode>[0]) => humanoid.getNormalizedBoneNode(name);

    // arms down from the T-pose, a slow breath, a little sway
    const breath = Math.sin(t * 1.5);
    const leftArm = bone('leftUpperArm');
    const rightArm = bone('rightUpperArm');
    if (leftArm) leftArm.rotation.z = -sides.left * (1.2 - breath * 0.01);
    if (rightArm) rightArm.rotation.z = -sides.right * (1.2 + breath * 0.01);
    const leftLower = bone('leftLowerArm');
    const rightLower = bone('rightLowerArm');
    if (leftLower) leftLower.rotation.y = -sides.left * 0.12;
    if (rightLower) rightLower.rotation.y = -sides.right * 0.12;
    const chest = bone('chest') ?? bone('spine');
    if (chest) {
      chest.rotation.x = breath * 0.012;
      chest.rotation.y = Math.sin(t * 0.45) * 0.03;
    }

    // the head follows the talk: small nods on the stresses, a slow drift in between
    const head = bone('head');
    const neck = bone('neck');
    const nod = talk * 0.07 * Math.sin(t * 6.2);
    const turn = Math.sin(t * 0.55) * 0.07 + Math.sin(t * 1.3) * 0.02;
    const tilt = Math.sin(t * 0.4 + 1) * 0.035;
    if (neck) {
      neck.rotation.x = nod * 0.4 + 0.015;
      neck.rotation.y = turn * 0.4;
      neck.rotation.z = tilt * 0.4;
    }
    if (head) {
      head.rotation.x = nod * 0.6 + Math.sin(t * 0.5) * 0.02;
      head.rotation.y = turn * 0.6;
      head.rotation.z = tilt * 0.6;
    }

    // the eyes stay on the viewers, with a little wandering
    gaze.position.set(look.x + Math.sin(t * 0.8) * 0.12 + Math.sin(t * 2.3) * 0.02, look.y + Math.sin(t * 0.6 + 2) * 0.07, look.z);

    const faces = vrm.expressionManager;
    if (faces) {
      // blink: a quick close and open every few seconds
      if (t >= s.nextBlink && s.blinkAt < 0) s.blinkAt = t;
      let blink = 0;
      if (s.blinkAt >= 0) {
        const phase = (t - s.blinkAt) / 0.18;
        blink = phase >= 1 ? 0 : Math.sin(Math.PI * phase);
        if (phase >= 1) {
          s.blinkAt = -1;
          s.nextBlink = t + 2 + Math.random() * 3.5;
        }
      }
      faces.setValue('blink', blink);

      // the mouth: wide for the loud parts, with the odd round or narrow shape between
      const flutter = 0.5 + 0.5 * Math.sin(t * 7.3);
      faces.setValue('aa', Math.min(0.8, talk * 0.8));
      faces.setValue('oh', talk * 0.3 * flutter);
      faces.setValue('ih', talk * 0.22 * (1 - flutter));

      // a feeling comes and goes; between them a faint smile
      const feeling = reaction.current && now < reaction.current.until ? reaction.current : null;
      const happy = feeling?.mood === 'happy' ? feeling.strength : 0.1;
      const angry = feeling?.mood === 'angry' ? feeling.strength : 0;
      s.smile += (happy - s.smile) * Math.min(1, dt * 5);
      s.anger += (angry - s.anger) * Math.min(1, dt * 5);
      faces.setValue('happy', s.smile * (1 - talk * 0.5));
      faces.setValue('angry', s.anger);
    }
    vrm.update(dt);
  });

  return (
    <>
      <primitive object={vrm.scene} />
      <primitive object={gaze} />
    </>
  );
}

/** A model that fails to load, or a graphics card that refuses, must not take the broadcast screen with it. */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.warn('Sunucu çizilemedi', error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Bust({ vrm }: { vrm: VRM }) {
  return (
    <Canvas flat dpr={[1, 2]} resize={{ offsetSize: true }} gl={{ antialias: true, alpha: true }} camera={{ fov: 26, near: 0.05, far: 30, position: [0, 1.4, 1.6] }}>
      <ambientLight intensity={0.85} />
      <directionalLight position={[0.7, 1.4, 2]} intensity={1.5} />
      <Actor vrm={vrm} />
    </Canvas>
  );
}

/** Stands in the camera frame; nothing is drawn, not even the label, until the model is really there. */
export default function Presenter() {
  const vrm = useModel();
  if (!vrm) return null;
  return (
    <Guard>
      <Bust vrm={vrm} />
      <span className="presenter-tag">🤖 Yapay zekâ sunucu</span>
    </Guard>
  );
}

/** The presenter's own window (`/?sunucu`): the whole page is the card, in the camera frame's proportions. */
export function PresenterWindow() {
  useEffect(() => {
    document.title = 'Empire Live Sunucu';
    // a window of the camera frame's proportions, so that LIVE Studio takes it whole (a second window of a running Chrome
    // ignores the size the launcher asks for)
    if (Math.abs(window.innerWidth / window.innerHeight - 290 / 380) > 0.05) {
      window.resizeTo(420 + window.outerWidth - window.innerWidth, 550 + window.outerHeight - window.innerHeight);
    }
    return followHostVoice();
  }, []);
  const vrm = useModel();
  return (
    <div className="presenter-window">
      <div className="presenter-card">
        {vrm && (
          <Guard>
            <Bust vrm={vrm} />
            <span className="presenter-tag">🤖 Yapay zekâ sunucu</span>
          </Guard>
        )}
      </div>
    </div>
  );
}
