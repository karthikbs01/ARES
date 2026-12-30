import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/latin-500.css';
import layers from './layers.json';
import './style.css';

const palette = {soil:'#C98553', bedrock:'#65a6d5', sand:'#f7df8c', rock:'#e03154'};
const number = value => value.toLocaleString('en-US');

const Wordmark = () => <svg width="165" height="36" viewBox="0 0 165 36" fill="currentColor" aria-label="ARES">
  <path d="M0 35 20 1h8l18 34H35L24 12 11 35H0Zm17 0 5-8h7l4 8Z"/>
  <path fillRule="evenodd" d="M48 1h25q11 0 11 11 0 8-8 11l10 12H74L61 18h11q3 0 3-5t-4-4H57v26h-9Z"/>
  <path d="M90 1h32v8H90zm0 13h28v7H90zm0 13h32v8H90zM164 1v8h-24q-4 0-4 3t4 3h13q12 0 12 10 0 10-12 10h-26v-8h25q4 0 4-3t-4-3h-14q-11 0-11-10 0-10 11-10Z"/>
</svg>;

export const Frame = ({chapter, title, scene, children, caption, size = 100}) => {
  const info = layers[scene];
  return <AbsoluteFill className="film">
    <header><Wordmark/><div className="rule"/><span>{chapter}</span></header>
    <h1 style={{fontSize:size}}>{title}</h1>
    <div className="picture">{children}</div>
    <div className="caption">{caption}</div>
    <footer><span>AI4Mars / Curiosity</span><span>Selected example {scene.slice(-2)} · {info.tag.replace('_',' ')}</span></footer>
  </AbsoluteFill>;
};

const Photo = ({id}) => <Img className="photo" src={staticFile(id + '.png')}/>;

const Mask = ({id, plane, paint, opacity = 1, outline = 0}) => {
  const url = staticFile(id + '-' + plane + '.png');
  // Outline outside the mask so even a sample next to the boundary stays inside.
  const image = 'url("' + url + '")';
  const contour = outline ? {
    maskImage:Array(6).fill(image).join(','),
    maskPosition:`0 0, 0 0, ${outline}px 0, -${outline}px 0, 0 ${outline}px, 0 -${outline}px`,
    maskComposite:'exclude, add, add, add, add, add',
  } : {maskImage:image};
  return <>
    <Img src={url} style={{position:'absolute', opacity:0}}/>
    <AbsoluteFill style={{...contour, maskRepeat:'no-repeat', maskSize:'100% 100%',
      background:paint, opacity, imageRendering:'pixelated'}}/>
  </>;
};

// Crop the unlabelled final column without filling any gaps in the expert mask.
const scanWidth = 1080 * 256 / 255;
export const Scan = ({id, split}) => <div className="source" style={{top:-20,width:scanWidth,height:scanWidth}}>
  <Photo id={id}/>
  <AbsoluteFill style={{clipPath:`inset(0 0 0 ${split}%)`}}>
    {Object.entries(palette).map(([plane,paint]) =>
      <Mask key={plane} id={id} plane={plane} paint={paint} opacity={plane === 'rock' ? .74 : .58}/>)}
    <Mask id={id} plane="edge" paint="white"/>
  </AbsoluteFill>
  <div className="scan" style={{left:split+'%'}}/>
  <svg width="1080" height="665" style={{position:'absolute',left:0,top:0}}>
    <g transform={`translate(${(layers[id].callout.x+.5)*scanWidth/256} ${(layers[id].callout.y+.5)*scanWidth/256})`}>
      <path d="M0 0V-158" stroke="white" strokeWidth="4"/>
      <circle r="12" stroke="#10151b" strokeWidth="4" fill="white"/>
    </g>
  </svg>
  <div className="callout"><em>False alarm:</em> experts say bedrock</div>
</div>;

export const Scanner = () => <Frame chapter="Terrain scan" scene="scene_01"
  title={<>Can AI tell bedrock<br/>from a <em>boulder?</em></>}
  caption={<div className="key">{Object.entries(palette).map(([label, color]) =>
    <div key={label}><i style={{background:color,border:label === 'rock' ? '3px solid white' : 'none'}}/>
      {label === 'rock' ? 'Large rock' : label}</div>)}</div>}>
  <Scan id="scene_01" split={44}/>
  <div className="sides"><span>Rover photo</span><span>AI · labelled area</span></div>
</Frame>;

// Use the same sRGB ramp for the native confidence plane and the scale.
const ramp = ['#071325','#0d233c','#173b59','#24638b','#abeafd'];
const channels = [1,3,5].map(start =>
  ramp.map(hex => parseInt(hex.slice(start,start+2),16)/255).join(' '));

const ConfidenceScale = () => <div className="scale">
  <div className="ramp" style={{background:'linear-gradient(90deg,' + ramp.join(',') + ')'}}/>
  <div className="ticks"><span>0%</span><span>50%</span><span>100%</span></div>
</div>;

export const Heatmap = ({id}) => {
  const zoom = 6;
  const offsetX = -190;
  // Keep the first-row coverage boundary above the displayed crop.
  const offsetY = -2 * zoom;
  return <>
    <svg width="0" height="0" style={{position:'absolute'}}>
      <filter id="blue" colorInterpolationFilters="sRGB">
        <feComponentTransfer>
          <feFuncR type="table" tableValues={channels[0]}/>
          <feFuncG type="table" tableValues={channels[1]}/>
          <feFuncB type="table" tableValues={channels[2]}/>
        </feComponentTransfer>
      </filter>
    </svg>
    <div className="source" style={{left:offsetX,top:offsetY,width:256*zoom,height:256*zoom}}>
      <Photo id={id}/>
      <Img src={staticFile(id+'-conf.png')} style={{position:'absolute',inset:0,
        width:'100%',filter:'url(#blue)',opacity:.58,imageRendering:'pixelated'}}/>
      <Mask id={id} plane="mistake" paint="white" outline={4}/>
    </div>
    <svg width="1080" height="670" style={{position:'absolute'}}>
      {layers[id].samples.map(({x,y,byte},i) => {
        const cx = offsetX+(x+.5)*zoom, cy = offsetY+(y+.5)*zoom;
        const anchor = i ? 872 : 204;
        return <g key={x}>
          <path d={`M${cx} ${cy}L${anchor} 420V450`} stroke="#091421" fill="none" strokeWidth="4"/>
          <circle cx={cx} cy={cy} r="14" stroke="white" strokeWidth="9" fill="none"/>
          <circle cx={cx} cy={cy} r="14" stroke="#091421" strokeWidth="5" fill="none"/>
          <circle cx={cx} cy={cy} r="5" fill="#091421"/>
          <rect x={anchor-115} y="450" width="230" height="92" fill="#091421"/>
          <text x={anchor} y="516" fill="white" textAnchor="middle" fontSize="58" fontWeight="700">{(byte/255*100).toFixed(1)}%</text>
        </g>;
      })}
    </svg>
    <ConfidenceScale/>
  </>;
};

export const Confidence = () => <Frame chapter="Model confidence" scene="scene_00" size={91}
  title={<>Same mistake.<br/><em>Different confidence.</em></>}
  caption={<p>Inside the outline, ARES predicted large rock.<br/>Experts labelled it bedrock <small>(min1)</small>.</p>}>
  <Heatmap id="scene_00"/>
</Frame>;

export const MissedRock = ({id, label, color, fill}) => {
  const {x,y,width,height} = layers[id].crop;
  const scale = 536/width;
  return <div className="comparison">
    <div className="crop" style={{height:height*scale}}>
      <div className="source" style={{left:-x*scale,top:-y*scale,width:256*scale,height:256*scale}}>
        <Photo id={id}/>
        <Mask id={id} plane="focus" paint={fill} opacity={.21}/>
        <Mask id={id} plane="focus" paint={color} outline={2}/>
      </div>
    </div>
    <div className="comparisonLabel">{label}</div>
  </div>;
};

export const Failure = () => <Frame chapter="Missed detection" scene="scene_04"
  title={<>When a rock<br/>looks like <em>bedrock.</em></>}
  caption={<div className="stat"><strong>{number(layers.scene_04.errors)}</strong>
    <p>large-rock pixels classified as bedrock<br/><small>Full scene · Expert labels (min1)</small></p></div>}>
  <div className="pair">
    <MissedRock id="scene_04" color="white" fill={palette.rock} label="Expert: large rock"/>
    <MissedRock id="scene_04" color="#a5dcff" fill={palette.bedrock} label="ARES: bedrock"/>
  </div>
</Frame>;
