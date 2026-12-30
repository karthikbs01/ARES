import React from 'react';
import {Composition, Easing, interpolate, registerRoot, Still, useCurrentFrame, useVideoConfig} from 'remotion';
import {Scanner, Confidence, Failure} from './Frames';
import {ScannerPreview} from './ScannerPreview';
import {ComparisonPreview} from './ComparisonPreview';

const ConfidencePreview = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const reveal = (from, to) => interpolate(frame, [from*fps, to*fps], [0, 1], {
    easing:Easing.inOut(Easing.cubic),
    extrapolateLeft:'clamp',
    extrapolateRight:'clamp',
  });
  return <Confidence blend={reveal(.55, 2.25)} outline={reveal(2.25, 3.2)}
    samples={[reveal(3.5, 4.3), reveal(5, 5.8)]} takeaway={reveal(8, 8.45)}/>;
};

const Root = () => <>
  <Still id="Scanner" component={Scanner} width={1080} height={1350}/>
  <Still id="Confidence" component={Confidence} width={1080} height={1350}/>
  <Still id="Failure" component={Failure} width={1080} height={1350}/>
  <Composition id="ScannerPreview" component={ScannerPreview} width={1080} height={1350} fps={30} durationInFrames={450}/>
  <Composition id="ConfidencePreview" component={ConfidencePreview} width={1080} height={1350} fps={30} durationInFrames={330}/>
  <Composition id="ComparisonPreview" component={ComparisonPreview} width={1080} height={1350} fps={30} durationInFrames={300}/>
</>;

registerRoot(Root);
