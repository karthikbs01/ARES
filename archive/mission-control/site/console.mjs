import {astar, hazardMap, size} from './planner.mjs';

const $ = id => document.getElementById(id);
const canvas = $('map'), ctx = canvas.getContext('2d');
const width = canvas.width, cell = width / size;
const x = k => (k % size + .5) * cell;
const y = k => (Math.floor(k / size) + .5) * cell;
const coord = k => k == null ? 'Unset' : `(${k % size}, ${Math.floor(k / size)})`;
const num = i => String(i + 1).padStart(2, '0');
const tags = {false_alarm:'False alarm', missed_rock:'Missed rock', good:'Good prediction', sandy:'Sandy'};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let scenes, current, page = 0, token = 0, frame;
let raw, terrain, grid, phase, start, goal, cursor, route, progress, searchCount;

function gallery() {
  $('gallery').replaceChildren();
  for (let i = page * 8; i < page * 8 + 8; i++) {
    const b = document.createElement('button');
    b.className = 'thumb';
    b.setAttribute('aria-label', 'Scene ' + num(i) + ', selected example, ' + tags[scenes[i].tag]);
    b.setAttribute('aria-pressed', i === current);
    const img = new Image();
    img.src = 'data/' + scenes[i].id + '/photo.png';
    img.alt = '';
    const index = document.createElement('span');
    index.textContent = num(i);
    b.append(img, index);
    b.onclick = () => select(i);
    $('gallery').append(b);
  }
  $('page').textContent = `${num(page * 8)} – ${num(page * 8 + 7)} / 16`;
  $('prev').disabled = page === 0;
  $('next').disabled = page === 1;
}

$('prev').onclick = () => { page = 0; gallery(); };
$('next').onclick = () => { page = 1; gallery(); };

function surface(n) {
  const layer = document.createElement('canvas');
  layer.width = layer.height = n;
  return layer.getContext('2d');
}

async function read(id, name) {
  const img = new Image();
  img.src = `data/${id}/${name}.png`;
  await img.decode();
  const n = name === 'photo' ? 512 : 256;
  if (img.width !== n || img.height !== n) throw Error('Wrong image size');
  const layer = surface(n);
  layer.drawImage(img, 0, 0);
  const bytes = layer.getImageData(0, 0, n, n).data;
  return [name, bytes.filter((_, i) => i % 4 === 0)];
}

function layers(data) {
  // Warm display tint only. The planner always uses the unmodified PNG values.
  const photo = surface(512), mask = surface(256);
  const rgb = photo.createImageData(512,512), colors = mask.createImageData(256,256);
  const palette = ['soil','bedrock','sand','rock'].map(name => {
    const hex = getComputedStyle(document.documentElement).getPropertyValue('--' + name);
    return hex.match(/[a-f0-9]{2}/gi).map(s => parseInt(s,16));
  });
  data.photo.forEach((v,i) => {
    rgb.data.set([v*2.05+22,v*1.52+5,v*1.16+3,255], i*4);
  });
  data.pred.forEach((v,i) => colors.data.set([...palette[v],v === 3 ? 220 : 148], i*4));
  photo.putImageData(rgb, 0, 0);
  mask.putImageData(colors, 0, 0);
  raw = surface(width);
  raw.drawImage(photo.canvas, 0, 0, width, width);
  terrain = surface(width);
  terrain.drawImage(raw.canvas, 0, 0);
  terrain.imageSmoothingEnabled = false;
  terrain.drawImage(mask.canvas, 0, 0, width, width);
  terrain.beginPath();
  grid.forEach((v,k) => {
    if (!Number.isFinite(v)) terrain.rect(x(k)-8, y(k)-8, cell, cell);
  });
  terrain.save();
  terrain.clip();
  terrain.fillStyle = '#090b1288';
  terrain.fillRect(0,0,width,width);
  terrain.strokeStyle = '#ede6dc65';
  terrain.lineWidth = 1.5;
  terrain.beginPath();
  for (let i = -width; i < width; i += 13) {
    terrain.moveTo(i, width);
    terrain.lineTo(i + width, 0);
  }
  terrain.stroke();
  terrain.restore();
}

async function select(i) {
  const request = ++token;
  cancelAnimationFrame(frame);
  current = i;
  const scene = scenes[i];
  [...$('gallery').children].forEach((b,j) => b.setAttribute('aria-pressed', page*8 + j === i));
  $('scene').textContent = 'Scene ' + num(i);
  $('tag').textContent = tags[scene.tag];
  $('source').textContent = scene.image;
  $('pointer').textContent = '';
  canvas.style.cursor = 'default';
  ctx.clearRect(0,0,width,width);
  clearRoute();
  state('loading');
  try {
    const planes = Object.fromEntries(await Promise.all(
      ['photo','pred','conf','rover','range'].map(key => read(scene.id, key))));
    if (request !== token) return;
    grid = hazardMap(planes);
    layers(planes);
    state('raw');
    draw();
  } catch (e) {
    if (request === token) state('error');
    console.error(e);
  }
}

const steps = {
  loading: ['01 / Scan','Loading scene…','Loading'],
  error: ['01 / Scan','Could not load this scene. Check the data folder.','Retry'],
  raw: ['01 / Scan','Reveal the predicted terrain and blocked cells before routing.','Scan terrain'],
  scanning: ['01 / Scan','Revealing the terrain map…','Scanning…'],
  start: ['02 / Waypoints','Click an unhatched cell to set the start.','Select start'],
  goal: ['02 / Waypoints','Click another unhatched cell to set the goal.','Select goal'],
  ready: ['03 / Plan','Waypoints set. Watch A* search for the lowest-cost route.','Plan route'],
  searching: ['03 / Plan','A* is exploring reachable cells.','Searching…'],
  failed: ['03 / Plan','No route connects these cells. Choose a new goal.','Change goal'],
  driving: ['04 / Traverse','The simulated rover is following the A* route.','Pause rover'],
  paused: ['04 / Traverse','Rover animation paused.','Resume rover'],
  done: ['04 / Complete','Goal reached. Replay or select a waypoint to change it.','Replay route'],
};

function state(next) {
  phase = next;
  const [step, message, label] = steps[phase];
  $('step').textContent = step.toUpperCase();
  $('status').textContent = message;
  $('action').querySelector('span').textContent = label;
  $('action').querySelector('use').setAttribute('href',step.startsWith('01') ? '#scan' : '#route');
  $('action').disabled = ['loading','scanning','start','goal','searching'].includes(phase);
  $('resetBtn').disabled = ['loading','error'].includes(phase);
  for (const id of ['start','goal']) {
    $(id).disabled = step.startsWith('01') || (id === 'goal' && start == null);
    $(id).setAttribute('aria-pressed',phase === id);
  }
  $('start').querySelector('output').textContent = coord(start);
  $('goal').querySelector('output').textContent = coord(goal);
  $('view').textContent = step.startsWith('01') ? 'Navcam' : 'Terrain';
  canvas.style.cursor = ['start','goal','ready','failed','done'].includes(phase) ? 'crosshair' : 'default';
}

function clearRoute() {
  cancelAnimationFrame(frame);
  start = goal = cursor = route = null;
  searchCount = progress = 0;
  $('visited').textContent = $('cost').textContent = '—';
  $('pointer').textContent = '';
}

function marker(k, isGoal) {
  if (k == null) return;
  ctx.save();
  ctx.translate(x(k), y(k));
  ctx.fillStyle = '#101519';
  ctx.strokeStyle = isGoal ? '#ff8548' : '#86ffce';
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (isGoal) {
    ctx.rotate(Math.PI/4);
    ctx.rect(-13,-13,26,26);
  } else ctx.arc(0,0,16,0,2*Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fillRect(-5,-5,10,10);
  ctx.restore();
}

function rover(path) {
  const t = progress*(path.length-1);
  const i = Math.min(Math.floor(t),path.length-2), a = path[i], b = path[i+1];
  const dx = x(b)-x(a), dy = y(b)-y(a);
  ctx.save();
  ctx.translate(x(a)+dx*(t-i),y(a)+dy*(t-i));
  ctx.rotate(Math.atan2(dy,dx));
  ctx.shadowColor = '#000a';
  ctx.shadowBlur = 7;
  ctx.fillStyle = '#13151b';
  ctx.fillRect(-18,-15,36,30);
  for (const sx of [-17,0,17]) for (const sy of [-17,17]) {
    ctx.fillRect(sx-7,sy-5,14,10);
    ctx.fillStyle = '#787e82';
    ctx.fillRect(sx-3,sy-4,2,8);
    ctx.fillStyle = '#13151b';
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6dc';
  ctx.fillRect(-19,-12,38,24);
  ctx.fillStyle = '#e96a2e';
  ctx.fillRect(-13,-9,16,18);
  ctx.fillStyle = '#202632';
  ctx.fillRect(8,-8,7,16);
  ctx.fillRect(16,-3,10,6);
  ctx.restore();
}

function draw(scan = 1) {
  ctx.drawImage(raw.canvas,0,0);
  if (phase !== 'raw') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,width,scan*width);
    ctx.clip();
    ctx.drawImage(terrain.canvas,0,0);
    ctx.restore();
  }
  ctx.fillStyle = '#fff6df2b';
  for (let i = 128; i < width; i += 128) {
    ctx.fillRect(0,i,width,1);
    ctx.fillRect(i,0,1,width);
  }
  if (phase === 'raw') {
    ctx.fillStyle = '#fff8debf';
    ctx.fillRect(490,511,44,2);
    ctx.fillRect(511,490,2,44);
  }
  if (scan < 1) {
    const line = scan * width;
    const glow = ctx.createLinearGradient(0,line-96,0,line);
    glow.addColorStop(0,'#ff944000');
    glow.addColorStop(1,'#ff944090');
    ctx.fillStyle = glow;
    ctx.fillRect(0,line-96,width,96);
    ctx.fillStyle = '#ffe5a9';
    ctx.fillRect(0,line-3,width,6);
  }
  if (route) {
    ctx.fillStyle = phase === 'searching' ? '#6ce9e192' : '#6ce9e139';
    for (let i = 0; i < searchCount; i++) {
      const k = route.visited[i];
      ctx.fillRect(x(k)-7,y(k)-7,14,14);
    }
    if (route.path.length && phase !== 'searching') {
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const k of route.path) ctx.lineTo(x(k), y(k));
      ctx.strokeStyle = '#121823';
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.strokeStyle = '#fff6cb';
      ctx.lineWidth = 6;
      ctx.stroke();
    }
  }
  marker(start,false);
  marker(goal,true);
  if (['driving','paused','done'].includes(phase)) rover(route.path);
  if (cursor != null && ['start','goal','ready','failed','done'].includes(phase)) {
    ctx.strokeStyle = Number.isFinite(grid[cursor]) ? '#fff' : '#ff5540';
    ctx.lineWidth = 3;
    ctx.strokeRect(x(cursor)-8,y(cursor)-8,16,16);
  }
}

function animate(ms, update, finish, from = 0) {
  const begin = performance.now();
  function tick(now) {
    const t = reduced.matches ? 1 : Math.min(1,from + Math.max(0,now-begin)/ms);
    update(t);
    if (t < 1) frame = requestAnimationFrame(tick);
    else finish();
  }
  frame = requestAnimationFrame(tick);
}

function drive() {
  state('driving');
  animate(Math.max(2200,route.path.length*80), t => {
    progress = t;
    draw();
  }, () => state('done'), progress);
}

function plan() {
  route = astar(grid,start,goal);
  progress = searchCount = 0;
  $('cost').textContent = '—';
  state('searching');
  animate(Math.min(3500,1100 + route.visited.length*2), t => {
    searchCount = Math.ceil(route.visited.length*t);
    $('visited').textContent = searchCount;
    draw();
  }, () => {
    if (!route.path.length) {
      state('failed');
      draw();
      return;
    }
    $('cost').textContent = route.cost.toFixed(2);
    drive();
  });
}

$('action').onclick = () => {
  switch (phase) {
    case 'error': select(current); break;
    case 'raw':
      state('scanning');
      animate(1850, draw, () => state('start'));
      break;
    case 'done': case 'ready': plan(); break;
    case 'failed': edit('goal'); break;
    case 'driving': cancelAnimationFrame(frame); state('paused'); break;
    case 'paused': drive(); break;
  }
};

$('resetBtn').onclick = () => { clearRoute(); state('raw'); draw(); };
function edit(which) {
  const a = start, b = goal;
  clearRoute();
  if (which === 'goal') start = a;
  else goal = b;
  state(which);
  draw();
}
$('start').onclick = () => edit('start');
$('goal').onclick = () => edit('goal');

function place(k) {
  if (!['start','goal','ready','failed','done'].includes(phase)) return;
  const first = phase === 'start';
  if (!Number.isFinite(grid[k]) || k === (first ? goal : start)) {
    $('status').textContent = !Number.isFinite(grid[k]) ?
      'Blocked cell. Pick an unhatched area.' : 'Choose two distinct cells.';
    return;
  }
  if (route) edit('goal');
  if (first) start = k;
  else goal = k;
  state(goal == null ? 'goal' : 'ready');
  draw();
}

function indexAt(e) {
  const box = canvas.getBoundingClientRect();
  const index = v => Math.max(0,Math.min(size-1,Math.floor(v*size)));
  return index((e.clientY-box.top)/box.height)*size + index((e.clientX-box.left)/box.width);
}
function indicate(k) {
  cursor = k;
  $('pointer').textContent = k == null ? '' : coord(k) + (Number.isFinite(grid[k]) ? '' : ' blocked');
  draw();
}
canvas.onclick = e => place(indexAt(e));
canvas.onpointermove = e => {
  if (e.pointerType === 'mouse' && ['start','goal','ready','failed','done'].includes(phase)) indicate(indexAt(e));
};
canvas.onpointerleave = () => {
  if (cursor != null && ['start','goal','ready','failed','done'].includes(phase)) indicate(null);
  else $('pointer').textContent = '';
};
canvas.onkeydown = e => {
  if (!['start','goal','ready','failed','done'].includes(phase)) return;
  let k = cursor ?? 32*size+32;
  switch (e.key) {
    case 'ArrowUp': if (k >= size) k -= size; break;
    case 'ArrowDown': if (k < size*(size-1)) k += size; break;
    case 'ArrowLeft': if (k % size) k--; break;
    case 'ArrowRight': if (k % size < size-1) k++; break;
    case 'Enter': case ' ': place(k); break;
    default: return;
  }
  e.preventDefault();
  indicate(k);
};

try {
  const manifest = await (await fetch('data/scenes.json')).json();
  scenes = manifest.scenes;
  if (scenes.length !== 16 || scenes.some((s,i) => s.id !== 'scene_' + num(i-1))) throw Error('Invalid manifest');
  gallery();
  await select(0);
} catch (e) {
  $('status').textContent = 'Scene data unavailable. Serve the site folder over HTTP.';
  $('resetBtn').disabled = $('prev').disabled = $('next').disabled = true;
  console.error(e);
}
