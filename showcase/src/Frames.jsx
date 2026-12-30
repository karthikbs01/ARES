import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/latin-500.css';
import layers from './layers.json';
import './style.css';

export const palette = {soil:'#C98553', bedrock:'#65a6d5', sand:'#f7df8c', rock:'#e03154'};
const number = value => value.toLocaleString('en-US');

export const Wordmark = () => <svg width="165" height="36" viewBox="0 0 165 36" fill="currentColor" aria-label="ARES">
  <path d="M0 35 20 1h8l18 34H35L24 12 11 35H0Zm17 0 5-8h7l4 8Z"/>
  <path fillRule="evenodd" d="M48 1h25q11 0 11 11 0 8-8 11l10 12H74L61 18h11q3 0 3-5t-4-4H57v26h-9Z"/>
  <path d="M90 1h32v8H90zm0 13h28v7H90zm0 13h32v8H90zM164 1v8h-24q-4 0-4 3t4 3h13q12 0 12 10 0 10-12 10h-26v-8h25q4 0 4-3t-4-3h-14q-11 0-11-10 0-10 11-10Z"/>
</svg>;

export const Frame = ({chapter, title, scene, children, caption, size = 100, tagOpacity = 1}) => {
  const info = layers[scene];
  return <AbsoluteFill className="film">
    <header><Wordmark/><div className="rule"/><span>{chapter}</span></header>
    <h1 style={{fontSize:size}}>{title}</h1>
    <div className="picture">{children}</div>
    <div className="caption">{caption}</div>
    <footer><span>AI4Mars / Curiosity</span><span>Selected example {scene.slice(-2)}<span style={{opacity:tagOpacity}}> · {info.tag.replace('_',' ')}</span></span></footer>
  </AbsoluteFill>;
};

export const Photo = ({id}) => <Img className="photo" src={staticFile(id + '.png')}/>;

export const Mask = ({id, plane, paint, opacity = 1, outline = 0}) => {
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

export const Terrain = ({id, focus = 0}) => <>
  {Object.entries(palette).map(([plane, paint]) =>
    layers[id].shares?.[plane] === 0 ? null :
    <Mask key={plane} id={id} plane={plane} paint={paint}
      opacity={plane === 'rock' ? .74 : .58 * (1-focus)}/>)}
  {layers[id].shares?.rock !== 0 && <Mask id={id} plane="edge" paint="white"/>}
</>;

// Crop the last column, which is unlabelled beside the notch but has bedrock labels elsewhere.
const scanWidth = 1080 * 256 / 255;
export const Scan = ({id, split, focus, note, glow}) => <div className="source" style={{top:-20,width:scanWidth,height:scanWidth}}>
  <Photo id={id}/>
  <AbsoluteFill style={{clipPath:`inset(0 0 0 ${split}%)`}}>
    <Terrain id={id} focus={focus}/>
  </AbsoluteFill>
  {glow > 0 && <div className="sweep" style={{left:split+'%',opacity:glow}}/>}
  <div className="scan" style={{left:split+'%'}}/>
  <svg width="1080" height="665" style={{position:'absolute',left:0,top:0,opacity:Math.min(1,note*4)}}>
    <g transform={`translate(${(layers[id].callout.x+.5)*scanWidth/256} ${(layers[id].callout.y+.5)*scanWidth/256})`}>
      <path d={`M0 0V${-158*Math.min(1,note*1.45)}`} stroke="white" strokeWidth="4"/>
      <circle r="12" stroke="#10151b" strokeWidth="4" fill="white"/>
    </g>
  </svg>
  <div className="callout" style={{opacity:Math.max(0,2*note-1),transform:`translateY(${(1-note)*24}px)`}}>
    <em>False alarm:</em> experts say bedrock
  </div>
</div>;

export const Scanner = ({split=44, focus=0, note=1, glow=0, zoom=1, intro=1, headline=0}) => <Frame chapter="Terrain scan" scene="scene_01" tagOpacity={note}
  title={<>
    <span style={{opacity:Math.max(0,1-2*headline)}}>Can AI tell bedrock<br/>from a <em>boulder?</em></span>
    {headline > .5 && <span style={{position:'absolute',inset:0,opacity:2*headline-1}}>
      ARES called it<br/><em>large rock.</em>
    </span>}
  </>}
  caption={<div className="key">{Object.entries(palette).map(([label, color],i) =>
    <div key={label} style={{opacity:Math.min(1,Math.max(0,2*intro-i/3)) * (label==='rock' ? 1 : 1-.65*focus),
      transform:`translateY(${Math.max(0,1+i/3-2*intro)*22}px)`}}>
      <i style={{background:color,border:label === 'rock' ? '3px solid white' : 'none'}}/>
      {label === 'rock' ? 'Large rock' : label}</div>)}</div>}>
  <AbsoluteFill style={{transform:`scale(${zoom})`}}>
    <Scan id="scene_01" split={split} focus={focus} note={note} glow={glow}/>
  </AbsoluteFill>
  <div className="sides">
    <span style={{opacity:Math.min(1,Math.max(0,(split-30)/12))}}>Rover photo</span>
    <span style={{opacity:Math.min(1,Math.max(0,(70-split)/10))}}>AI · labelled area</span>
  </div>
</Frame>;

// Use the same sRGB ramp for the native confidence plane and the scale.
const ramp = ['#071325','#0d233c','#173b59','#24638b','#abeafd'];
const channels = [1,3,5].map(start =>
  ramp.map(hex => parseInt(hex.slice(start,start+2),16)/255).join(' '));

const ConfidenceScale = () => <div className="scale">
  <div className="ramp" style={{background:'linear-gradient(90deg,' + ramp.join(',') + ')'}}/>
  <div className="ticks"><span>0%</span><span>50%</span><span>100%</span></div>
</div>;

export const Heatmap = ({id, blend=1, outline=1, samples}) => {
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
        width:'100%',filter:'url(#blue)',opacity:.58*blend,imageRendering:'pixelated'}}/>
      <Mask id={id} plane="mistake" paint="white" outline={4} opacity={outline}/>
    </div>
    <svg width="1080" height="670" style={{position:'absolute'}}>
      {layers[id].samples.map(({x,y,byte},i) => {
        const cx = offsetX+(x+.5)*zoom, cy = offsetY+(y+.5)*zoom;
        const anchor = i ? 872 : 204;
        return <g key={x} opacity={samples?.[i] ?? 1}>
          <path d={`M${cx} ${cy}L${anchor} 420V450`} stroke="#091421" fill="none" strokeWidth="4"/>
          <circle cx={cx} cy={cy} r="14" stroke="white" strokeWidth="9" fill="none"/>
          <circle cx={cx} cy={cy} r="14" stroke="#091421" strokeWidth="5" fill="none"/>
          <circle cx={cx} cy={cy} r="5" fill="#091421"/>
          <rect x={anchor-115} y="450" width="230" height="92" fill="#091421"/>
          <text x={anchor} y="516" fill="white" textAnchor="middle" fontSize="58" fontWeight="700">{(byte/255*100).toFixed(1)}%</text>
        </g>;
      })}
    </svg>
    <AbsoluteFill style={{opacity:blend,pointerEvents:'none'}}><ConfidenceScale/></AbsoluteFill>
  </>;
};

export const Confidence = ({blend, outline, samples, takeaway=0}) => <Frame chapter="Model confidence" scene="scene_00" size={91}
  title={<>
    <span style={{opacity:Math.max(0,1-2*takeaway)}}>Same mistake.<br/><em>Different confidence.</em></span>
    {takeaway > .5 && <span style={{position:'absolute',inset:0,fontSize:78,opacity:2*takeaway-1}}>
      High confidence<br/><em>doesn’t mean correctness.</em>
    </span>}
  </>}
  caption={<p style={{opacity:outline}}>Inside the outline, ARES predicted large rock.<br/>Experts labelled it bedrock <small>(min1)</small>.</p>}>
  <Heatmap id="scene_00" blend={blend} outline={outline} samples={samples}/>
</Frame>;

export const MissedRock = ({id, label, color, fill, plane='focus', mark=1}) => {
  const {x,y,width,height} = layers[id].crop;
  const scale = 536/width;
  return <div className="comparison">
    <div className="crop" style={{height:height*scale}}>
      <div className="source" style={{left:-x*scale,top:-y*scale,width:256*scale,height:256*scale}}>
        <Photo id={id}/>
        <Mask id={id} plane={plane} paint={fill} opacity={.21*mark}/>
        <Mask id={id} plane={plane} paint={color} outline={2} opacity={mark}/>
      </div>
    </div>
    <div className="comparisonLabel"><span style={{opacity:mark}}>{label}</span></div>
  </div>;
};

export const Failure = ({expert=1, model=1, count=1}) => <Frame chapter="Missed detection" scene="scene_04"
  title={<>When a rock<br/>looks like <em>bedrock.</em></>}
  caption={<div className="stat" style={{opacity:count}}><strong>{number(layers.scene_04.errors)}</strong>
    <p>large-rock pixels classified as bedrock<br/><small>Full scene · Expert labels (min1)</small></p></div>}>
  <div className="pair">
    <MissedRock id="scene_04" color="white" fill={palette.rock} label="Expert: large rock" mark={expert}/>
    <MissedRock id="scene_04" color="#a5dcff" fill={palette.bedrock} label="ARES: bedrock" mark={model}/>
  </div>
</Frame>;
