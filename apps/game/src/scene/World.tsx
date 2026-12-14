import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { use } from 'react';
import { HalfFloatType } from 'three';
import { terrainData } from '../world';
import { Atmosphere } from './Atmosphere';
import { CameraDirector } from './CameraDirector';
import { Castles } from './Castles';
import { Effects } from './Effects';
import { Kingdoms } from './Kingdoms';
import { Quays } from './Quays';
import { Landscape } from './Landscape';
import { Life } from './Life';
import { PointScale } from './particles';
import { War } from './War';

export function World() {
  const data = use(terrainData);
  return (
    <>
      <CameraDirector />
      <Atmosphere />
      <Landscape data={data} />
      <Quays data={data} />
      <Kingdoms data={data} />
      <Castles data={data} />
      <Life data={data} />
      <War data={data} />
      <Effects />
      <PointScale />
      <EffectComposer multisampling={0} frameBufferType={HalfFloatType}>
        <N8AO aoRadius={1.6} intensity={1.8} distanceFalloff={1.2} halfRes quality="medium" />
        <Bloom mipmapBlur intensity={0.55} luminanceThreshold={1.05} luminanceSmoothing={0.2} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <Vignette offset={0.28} darkness={0.42} />
        <SMAA />
      </EffectComposer>
    </>
  );
}
