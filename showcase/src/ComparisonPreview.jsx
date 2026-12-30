import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {Frame, Mask, palette, Photo} from './Frames';
import layers from './layers.json';

const format = value => value.toLocaleString('en-US');
const hatch = 'repeating-linear-gradient(135deg, transparent 0 11px, white 11px 14px)';

const Comparison = ({id}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {labelled, comparison} = layers[id];
  const {disagreement} = comparison;
  const split = interpolate(frame/fps,
    disagreement ? [0, .55, 2.65, 4.15] : [0, .35, 2.65],
    disagreement ? [68, 68, 34, 50] : [68, 68, 40], {
      easing:Easing.inOut(Easing.cubic), extrapolateLeft:'clamp', extrapolateRight:'clamp',
    });
  const marked = disagreement ? interpolate(frame/fps, [3.2, 4], [0, 1], {
    extrapolateLeft:'clamp', extrapolateRight:'clamp',
  }) : 0;
  const classes = Object.keys(palette).filter(key =>
    [...comparison.expert, ...comparison.prediction].some(mask => mask.key === key));

  return <Frame chapter="Expert vs ARES" scene={id}
    title={disagreement ? <>Same terrain.<br/><em>Different labels.</em></> : <>Here, both<br/><em>labelled sand.</em></>}
    caption={<div className="compareCaption">
      <div className="compareKey">
        {classes.map(key => <span key={key}><i style={{background:palette[key]}}/>{key==='rock' ? 'Large rock' : key}</span>)}
        {disagreement > 0 && <span style={{opacity:marked}}><i style={{background:hatch}}/>Disagreement</span>}
      </div>
      <p>{disagreement
        ? `${format(disagreement)} of ${format(labelled)} labelled pixels differ`
        : `All ${format(labelled)} labelled pixels match`} <small>· Full scene</small></p>
    </div>}>
    <div className="source" style={{top:disagreement ? -58 : -205}}>
      <Photo id={id}/>
      {['expert','prediction'].map(side => <AbsoluteFill key={side} style={{
        clipPath:side==='expert' ? `inset(0 ${100-split}% 0 0)` : `inset(0 0 0 ${split}%)`,
      }}>
        {comparison[side].map(({plane,key}) => <Mask key={plane} id={id} plane={plane}
          paint={palette[key]} opacity={.58}/>)}
      </AbsoluteFill>)}
      {disagreement > 0 && <Mask id={id} plane="compare-disagreement" paint={hatch} opacity={.65*marked}/>}
    </div>
    <div className="scan" style={{left:split+'%',boxShadow:'none'}}/>
    <div className="sides"><span>Expert · min1</span><span>ARES prediction</span></div>
  </Frame>;
};

export const ComparisonPreview = () => {
  const {fps} = useVideoConfig();
  return <>
    <Sequence name="Label disagreement" durationInFrames={6.5*fps}><Comparison id="scene_00"/></Sequence>
    <Sequence name="Sand agreement" from={6.5*fps}><Comparison id="scene_14"/></Sequence>
  </>;
};
