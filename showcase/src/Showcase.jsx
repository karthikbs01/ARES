import React from 'react';
import {AbsoluteFill, Easing, Html5Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Failure, Frame, MissedRock, palette, Photo, Wordmark} from './Frames';
import {ScannerPreview} from './ScannerPreview';
import {ComparisonPreview} from './ComparisonPreview';
import {ConfidencePreview} from './ConfidencePreview';
import layers from './layers.json';
import results from '../../results/expert_results.json';

const smooth = (value, start, end) => interpolate(value, [start,end], [0,1], {
  easing:Easing.inOut(Easing.cubic), extrapolateLeft:'clamp', extrapolateRight:'clamp',
});

export const Cover = ({zoom=1}) => <Frame chapter="Mars terrain segmentation" scene="scene_01"
  title={<>Can AI tell bedrock<br/>from a <em>boulder?</em></>}
  tagOpacity={0}
  caption={<p>Four terrain classes. One hard distinction.<br/><small>ResNet-18 U-Net on Curiosity imagery</small></p>}>
  <div className="source" style={{top:-72,transform:`scale(${zoom})`,transformOrigin:'50% 40%'}}>
    <Photo id="scene_01"/>
  </div>
</Frame>;

const Intro = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <Cover zoom={1+.035*smooth(frame/fps,0,5)}/>;
};

const FalseAlarm = () => <Frame chapter="Failure investigation" scene="scene_00"
  title={<>Bedrock called<br/><em>large rock.</em></>}
  caption={<div className="stat"><strong>{layers.scene_00.errors.toLocaleString('en-US')}</strong>
    <p>bedrock pixels called large rock<br/><small>Full scene · Expert labels (min1)</small></p></div>}>
  <div className="pair">
    <MissedRock id="scene_00" plane="mistake" color="#a5dcff" fill={palette.bedrock} label="Expert: bedrock"/>
    <MissedRock id="scene_00" plane="mistake" color="white" fill={palette.rock} label="ARES: large rock"/>
  </div>
</Frame>;

const levels = ['min3','min1'];
const score = (value, decimals) => (value*100).toFixed(decimals)+'%';

const Results = () => <AbsoluteFill className="film resultsCard">
  <header><Wordmark/><div className="rule"/><span>Expert evaluation</span></header>
  <h1>Terrain results</h1>
  <p className="resultModel">ResNet-18 U-Net · Epoch 14</p>
  <table className="resultsScores">
    <thead><tr><th scope="col">Metric</th>{levels.map(level => <th scope="col" key={level}>{level}</th>)}</tr></thead>
    <tbody>
      <tr><th scope="row">Mean IoU</th>{levels.map(level =>
        <td key={level}>{score(results[level].new.mean_iou,2)}</td>)}</tr>
      <tr><th scope="row">Large-rock IoU</th>{levels.map(level =>
        <td key={level}><span className={level==='min1' ? 'accent' : undefined}>{score(results[level].new.iou.large_rock,1)}</span></td>)}</tr>
    </tbody>
  </table>
  <div className="resultNotes">
    <p>Mean IoU averages overlap across four classes.</p>
    <p>Same 322 images at both levels, seen previously.<br/>Only {results.min3.new.images.large_rock} min3 images contain labelled large rock.</p>
  </div>
  <footer><span>NASA AI4Mars · Curiosity Navcam</span><span>Independent student project</span></footer>
</AbsoluteFill>;

const Chapter = ({seconds, children, end=true}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const lastFrame = seconds*fps-1;
  const enter = smooth(frame,0,6);
  const leave = end ? 1-smooth(frame,lastFrame-6,lastFrame) : 1;
  return <AbsoluteFill style={{opacity:Math.min(enter,leave)}}>{children}</AbsoluteFill>;
};

// Source in/out (whole frames at 30 FPS), placed at the matching visual beats.
const cues = [
  {at:169, in:0, out:64, gain:2.4},
  {at:372, in:90, out:128, gain:.65},
  {at:705, in:192, out:208, gain:.58},
  {at:1581, in:270, out:355, gain:1.35},
];
const audio = name => staticFile(`audio/ARES_${name}.wav`);

const Mix = () => <AbsoluteFill>
  <Html5Audio src={audio('Soundtrack')} trimAfter={1800}
    volume={frame=>.95*(1-smooth(frame,1740,1799))}/>
  {cues.map(({at,in:start,out,gain}) => <Sequence key={at}
    from={at} durationInFrames={out-start} layout="none">
    <Html5Audio src={audio('Sound_Effects')} trimBefore={start} trimAfter={out}
      volume={frame=>gain*smooth(frame,0,1)*(1-smooth(frame,out-start-5,out-start-1))}/>
  </Sequence>)}
</AbsoluteFill>;

export const Showcase = () => {
  const {fps} = useVideoConfig();
  return <AbsoluteFill style={{background:'#090b0f'}}>
    <Sequence name="Introduction" durationInFrames={5*fps}><Chapter seconds={5}><Intro/></Chapter></Sequence>
    <Sequence name="Scanner and terrain mix" from={5*fps} durationInFrames={15*fps}><Chapter seconds={15}><ScannerPreview/></Chapter></Sequence>
    <Sequence name="Confidence" from={20*fps} durationInFrames={11*fps}><Chapter seconds={11}><ConfidencePreview/></Chapter></Sequence>
    <Sequence name="Expert comparison" from={31*fps} durationInFrames={10*fps}><Chapter seconds={10}><ComparisonPreview/></Chapter></Sequence>
    <Sequence name="False alarm" from={41*fps} durationInFrames={6*fps}><Chapter seconds={6}><FalseAlarm/></Chapter></Sequence>
    <Sequence name="Missed rock" from={47*fps} durationInFrames={6*fps}><Chapter seconds={6}><Failure/></Chapter></Sequence>
    <Sequence name="Results and credits" from={53*fps} durationInFrames={7*fps}><Chapter seconds={7} end={false}><Results/></Chapter></Sequence>
    <Mix/>
  </AbsoluteFill>;
};
