import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {Frame, palette, Photo, Scanner, Terrain} from './Frames';
import layers from './layers.json';

const ease = (time, start, end) => interpolate(time, [start, end], [0, 1], {
  easing: Easing.bezier(.36, 0, .24, 1),
  extrapolateLeft:'clamp', extrapolateRight:'clamp',
});

const Sweep = () => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const pass = interpolate(t, [.65, 4.35], [104, -4], {
    easing:Easing.bezier(.32, 0, .68, 1),
    extrapolateLeft:'clamp', extrapolateRight:'clamp',
  });
  // Return to the approved split before identifying the confirmed false alarm.
  return <AbsoluteFill style={{opacity:1-ease(t,10.8,11)}}>
    <Scanner
      intro={ease(t,.1,1.2)}
      zoom={1.04-.04*ease(t,0,5.6)+.025*ease(t,8.1,11)}
      split={pass+48*ease(t,5.65,7.2)}
      glow={ease(t,.65,1.05)-ease(t,3.95,4.35)}
      focus={ease(t,4.45,5.15)-ease(t,6.45,7.2)}
      note={ease(t,7.25,8.25)}
      headline={ease(t,7.5,8.15)}
    />
  </AbsoluteFill>;
};

const Breakdown = () => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const id = 'scene_06';
  const {valid,shares} = layers[id];
  const reveal = ease(t,0,.85);
  return <AbsoluteFill style={{opacity:ease(t,-.05,.18)}}>
    <Frame chapter="Terrain mix" scene={id}
      title={<>ARES predicted<br/>mostly <em>bedrock.</em></>}
      caption={<p>Model predictions across {valid.toLocaleString('en-US')} unmasked pixels<br/>
        <small>ARES predicted zero large-rock pixels.</small></p>}>
      <div className="mixPhoto">
        <Photo id={id}/>
        <AbsoluteFill style={{clipPath:`inset(0 0 ${100-reveal*100}% 0)`}}>
          <Terrain id={id}/>
        </AbsoluteFill>
      </div>
      <div className="shares">
        {Object.entries(shares).map(([name, percent], i) => {
          const amount = percent * ease(t,.07*i,.77+.07*i);
          return <div key={name}>
            <div className="shareText">
              <span>{name === 'rock' ? 'Large rock' : name}</span>
              <span>{percent.toFixed(1)}%</span>
            </div>
            <div className="track"><div style={{background:palette[name],width:amount+'%'}}/></div>
          </div>;
        })}
      </div>
    </Frame>
  </AbsoluteFill>;
};

export const ScannerPreview = () => {
  const {fps} = useVideoConfig();
  return <AbsoluteFill style={{background:'#090b0f'}}>
    <Sequence name="Scan and isolate large rock" durationInFrames={11*fps}><Sweep/></Sequence>
    <Sequence name="Predicted terrain shares" from={11*fps}><Breakdown/></Sequence>
  </AbsoluteFill>;
};
