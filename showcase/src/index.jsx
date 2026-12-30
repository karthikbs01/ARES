import React from 'react';
import {Composition, registerRoot, Still} from 'remotion';
import {Scanner, Confidence, Failure} from './Frames';
import {ScannerPreview} from './ScannerPreview';
import {ComparisonPreview} from './ComparisonPreview';
import {ConfidencePreview} from './ConfidencePreview';
import {Cover, Showcase} from './Showcase';

const Root = () => <>
  <Still id="Scanner" component={Scanner} width={1080} height={1350}/>
  <Still id="Confidence" component={Confidence} width={1080} height={1350}/>
  <Still id="Failure" component={Failure} width={1080} height={1350}/>
  <Composition id="ScannerPreview" component={ScannerPreview} width={1080} height={1350} fps={30} durationInFrames={450}/>
  <Composition id="ConfidencePreview" component={ConfidencePreview} width={1080} height={1350} fps={30} durationInFrames={330}/>
  <Composition id="ComparisonPreview" component={ComparisonPreview} width={1080} height={1350} fps={30} durationInFrames={300}/>
  <Still id="Cover" component={Cover} width={1080} height={1350}/>
  <Composition id="Showcase" component={Showcase} width={1080} height={1350} fps={30} durationInFrames={1800}/>
</>;

registerRoot(Root);
