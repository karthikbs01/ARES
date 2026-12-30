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

const enterLine = progress => ({
  display:'inline-block',opacity:progress,transform:`translateY(${12*(1-progress)}px)`,
});

export const Cover = ({zoom=1.075, pan=-14, first=1, second=1, detail=1}) =>
  <Frame chapter="Mars terrain segmentation" scene="scene_01"
  title={<>
    <span style={enterLine(first)}>Can AI tell bedrock</span><br/>
    <span style={enterLine(second)}>from a <em>boulder?</em></span>
  </>}
  tagOpacity={0}
  caption={<p style={{opacity:detail}}>Four terrain classes. One hard distinction.<br/><small>ResNet-18 U-Net on Curiosity imagery</small></p>}>
  <div className="source" style={{top:-72,transform:`translateX(${pan}px) scale(${zoom})`,transformOrigin:'50% 40%'}}>
    <Photo id="scene_01"/>
  </div>
</Frame>;

const Intro = () => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame()/fps;
  const move = smooth(t,0,4.6);
  return <Cover zoom={1.025+.05*move} pan={8-22*move}
    first={smooth(t,.32,1.08)} second={smooth(t,.78,1.55)} detail={smooth(t,1.65,2.35)}/>;
};

const FalseAlarm = ({expert,model,count}) => <Frame chapter="Failure investigation" scene="scene_00"
  title={<>Bedrock called<br/><em>large rock.</em></>}
  caption={<div className="stat" style={{opacity:count}}><strong>{layers.scene_00.errors.toLocaleString('en-US')}</strong>
    <p>bedrock pixels called large rock<br/><small>Full scene · Expert labels (min1)</small></p></div>}>
  <div className="pair">
    <MissedRock id="scene_00" plane="mistake" color="#a5dcff" fill={palette.bedrock} label="Expert: bedrock" mark={expert}/>
    <MissedRock id="scene_00" plane="mistake" color="white" fill={palette.rock} label="ARES: large rock" mark={model}/>
  </div>
</Frame>;

const FailureReveal = ({Shot}) => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame()/fps;
  return <Shot expert={smooth(t,.45,1.2)} model={smooth(t,1.48,2.2)} count={smooth(t,2.4,2.95)}/>;
};

const levels = ['min3','min1'];
const score = (value, decimals) => (value*100).toFixed(decimals)+'%';

const Results = () => <AbsoluteFill className="film resultsCard">
  <header><Wordmark/><div className="rule"/><span>Expert evaluation</span></header>
  <h1>Terrain results</h1>
  <p className="resultModel">ResNet-18 U-Net · Epoch 14</p>
  <table className="resultsScores">
    <thead><tr>
      <th scope="col">Metric</th>
      <th scope="col">min3 <small>3 expert labels</small></th>
      <th scope="col">min1 <small>1+ expert labels</small></th>
    </tr></thead>
    <tbody>
      <tr><th scope="row">Mean IoU</th>{levels.map(level =>
        <td key={level}>{score(results[level].new.mean_iou,2)}</td>)}</tr>
      <tr><th scope="row">Large-rock IoU</th>{levels.map(level =>
        <td key={level}><span className={level==='min1' ? 'accent' : undefined}>{score(results[level].new.iou.large_rock,1)}</span></td>)}</tr>
    </tbody>
  </table>
  <div className="resultNotes">
    <p>For each pixel, all available labels must agree.<br/>Mean IoU averages overlap across four classes.</p>
    <p>Same 322 images at both levels, seen previously.<br/>Only {results.min3.new.images.large_rock} min3 images contain labelled large rock.</p>
  </div>
  <footer><span>NASA AI4Mars · Curiosity</span><span>Independent student project</span></footer>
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
  {at:169, in:0, out:64, gain:3.2},
  {at:372, in:90, out:128, gain:.68},
  {at:705, in:192, out:208, gain:.55},
  {at:1581, in:270, out:355, gain:1.65},
];
const audio = name => staticFile(`audio/ARES_${name}.wav`);

const Mix = () => <AbsoluteFill>
  <Html5Audio src={audio('Soundtrack')} trimAfter={1800}
    volume={frame=>1.35*(1-smooth(frame,1740,1799))}/>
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
    <Sequence name="False alarm" from={41*fps} durationInFrames={6*fps}><Chapter seconds={6}><FailureReveal Shot={FalseAlarm}/></Chapter></Sequence>
    <Sequence name="Missed rock" from={47*fps} durationInFrames={6*fps}><Chapter seconds={6}><FailureReveal Shot={Failure}/></Chapter></Sequence>
    <Sequence name="Results and credits" from={53*fps} durationInFrames={7*fps}><Chapter seconds={7} end={false}><Results/></Chapter></Sequence>
    <Mix/>
  </AbsoluteFill>;
};
