import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Confidence} from './Frames';

export const ConfidencePreview = () => {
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
