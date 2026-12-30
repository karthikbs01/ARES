import React from 'react';
import {registerRoot, Still} from 'remotion';
import {Scanner, Confidence, Failure} from './Frames';

const Root = () => <>
  <Still id="Scanner" component={Scanner} width={1080} height={1350}/>
  <Still id="Confidence" component={Confidence} width={1080} height={1350}/>
  <Still id="Failure" component={Failure} width={1080} height={1350}/>
</>;

registerRoot(Root);
