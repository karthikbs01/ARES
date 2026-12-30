import React from 'react';
import {Composition, registerRoot, Still} from 'remotion';
import {Scanner, Confidence, Failure} from './Frames';
import {ScannerPreview} from './ScannerPreview';

const Root = () => <>
  <Still id="Scanner" component={Scanner} width={1080} height={1350}/>
  <Still id="Confidence" component={Confidence} width={1080} height={1350}/>
  <Still id="Failure" component={Failure} width={1080} height={1350}/>
  <Composition id="ScannerPreview" component={ScannerPreview} width={1080} height={1350} fps={30} durationInFrames={450}/>
</>;

registerRoot(Root);
