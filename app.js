// 静海基地 TRQ-1 · one world unit is one metre
(function () {
'use strict';

const byId = id => document.getElementById(id);
function loadingFailed(message) {
  byId('loading').classList.add('failed');
  byId('pstat').textContent=message;
}
if(!window.THREE) {
  loadingFailed('渲染引擎加载失败，请检查网络连接');
  return;
}
const T = THREE;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (a, b, t) => a + (b - a) * t;
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
let seed = 19690720;
function random(min = 0, max = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return lerp(min, max, seed / 4294967296);
}
const color = hex => new T.Color(hex).convertSRGBToLinear();
const canvas = byId('c');
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(38, innerWidth / innerHeight, .26, 6900);
let renderer;
try {
  renderer = new T.WebGLRenderer({canvas, powerPreference: 'high-performance', alpha: false});
} catch(error) {
  loadingFailed('无法启动 3D 场景，请检查浏览器的 WebGL 支持');
  window.__errors.push(String(error));
  return;
}
const parallelShaders = renderer.extensions.has('KHR_parallel_shader_compile');
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.info.autoReset = false;
const sun = new T.DirectionalLight(0xffe7c8, 2);
const skyLight = new T.HemisphereLight(0xadcfff, 0x756f70, .22);
const earthLight = new T.DirectionalLight(0x83bbff, .15);
scene.add(sun, sun.target, skyLight, earthLight);
sun.castShadow = true;
const shadowSize = Math.min(renderer.capabilities.maxTextureSize, innerWidth < 700 ? 1536 : 3072);
sun.shadow.mapSize.set(shadowSize, shadowSize);
Object.assign(sun.shadow.camera, {left: -148, right: 148, top: 124, bottom: -124, near: 20, far: 530});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -.000085;
sun.shadow.normalBias = .055;

const state = {
  time: 0, day: .27, sol: 1, speed: 1, paused: false, cycle: true, lights: true,
  automatic: true, patrol: true, labels: false, dust: true, storm: false, grow: true,
  shadows: true, orbit: false, tour: false, clean: false, sound: false, high: false
};
const assets = {};
const mats = {};
const emissives = [];
const sites = [];
const actors = [];
const updates = [];
const axisY = V(0, 1, 0);
const cube = new T.BoxGeometry();
const sphere = new T.SphereGeometry(1, 24, 14);
const tubeShapes = new Map();
const beamShape = new T.CylinderGeometry(1, 1, 1, 6);
const beamsUp = V();
let land, optics, flight, freight, life, region, jump, sound, backdrop;
let frame = 0;
let actualFps = 60;
let lastEvent = '';
let lastEventAt = -100;
let automaticScale=1;
let sampleDuration=0, sampleFrames=0;
function sceneScale() {
  const ratio=state.high ? clamp(devicePixelRatio,1.5,2) : Math.min(devicePixelRatio,1.35);
  const pixelLimit=state.high ? 5100000 : 2800000;
  const nativeScale=Math.min(ratio,Math.sqrt(pixelLimit/(innerWidth*innerHeight)));
  return nativeScale*(state.high ? 1 : automaticScale);
}

// Measure sustained load. The wide gap between thresholds avoids resize oscillation.
function balanceResolution(elapsed) {
  if(state.high || state.paused || document.hidden || !elapsed || elapsed>.25) return;
  sampleDuration+=elapsed;
  sampleFrames++;
  if(sampleDuration<2.4) return;
  const rate=sampleFrames/sampleDuration;
  sampleDuration=0;
  sampleFrames=0;
  let next=automaticScale;
  if(rate<23) next=Math.max(.74,automaticScale*.86);
  if(rate>42) next=Math.min(1,automaticScale+.08);
  if(next!==automaticScale) {
    automaticScale=next;
    optics.resize();
  }
}

function group(parent, x = 0, y = 0, z = 0) {
  const obj = new T.Group();
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function joint(parent, x, y, z) {
  const obj = group(parent, x, y, z);
  obj.userData.joint = true;
  return obj;
}
function mesh(parent, shape, mat, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(shape, mat);
  obj.position.set(x, y, z);
  obj.castShadow = obj.receiveShadow = !!mat.isMeshStandardMaterial && !mat.transparent;
  parent.add(obj);
  return obj;
}
function box(parent, mat, x, y, z, w, h, d, fillet = 0) {
  if (!fillet) {
    const obj = mesh(parent, cube, mat, x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  }
  // Project the corners of a subdivided box onto a rounded inner shell.
  const size = V(w, h, d);
  const radius = Math.min(fillet, w * .49, h * .49, d * .49);
  const limit = size.multiplyScalar(.5).addScalar(-radius);
  const low = limit.clone().negate();
  const shape = new T.BoxGeometry(w, h, d, 3, 3, 3);
  const {position, normal} = shape.attributes;
  const point = V(), center = V();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    for (const key of ['x', 'y', 'z']) {
      if (Math.abs(point[key]) < (limit[key] + radius) * .9) {
        point[key] = Math.sign(point[key]) * limit[key];
      }
    }
    center.copy(point).clamp(low, limit);
    point.sub(center).normalize();
    normal.setXYZ(i, point.x, point.y, point.z);
    point.multiplyScalar(radius).add(center);
    position.setXYZ(i, point.x, point.y, point.z);
  }
  return mesh(parent, shape, mat, x, y, z);
}
function tube(parent, mat, x, y, z, top, bottom, height, segments = 32) {
  if (top === bottom) {
    if (!tubeShapes.has(segments)) tubeShapes.set(segments, new T.CylinderGeometry(1, 1, 1, segments));
    const obj = mesh(parent, tubeShapes.get(segments), mat, x, y, z);
    obj.scale.set(top, height, top);
    return obj;
  }
  return mesh(parent, new T.CylinderGeometry(top, bottom, height, segments), mat, x, y, z);
}
function ball(parent, mat, x, y, z, w, h = w, d = w) {
  const obj = mesh(parent, sphere, mat, x, y, z);
  obj.scale.set(w, h, d);
  return obj;
}
function beam(parent, mat, from, to, radius = .1) {
  const obj = mesh(parent, beamShape, mat);
  obj.position.set((from[0]+to[0])/2, (from[1]+to[1])/2, (from[2]+to[2])/2);
  beamsUp.set(to[0]-from[0], to[1]-from[1], to[2]-from[2]);
  obj.scale.set(radius, beamsUp.length(), radius);
  obj.quaternion.setFromUnitVectors(axisY, beamsUp.normalize());
  return obj;
}
function ring(parent, mat, x, y, z, radius, thickness, segments = 64) {
  const obj = mesh(parent, new T.TorusGeometry(radius, thickness, 6, segments), mat, x, y, z);
  obj.rotation.x = Math.PI / 2;
  return obj;
}
function radial(parent, count, radius, callback, offset = 0) {
  for (let i = 0; i < count; i++) {
    const a = offset + TAU * i / count;
    const segment = group(parent, Math.sin(a) * radius, 0, Math.cos(a) * radius);
    segment.rotation.y = a;
    callback(segment, i, a);
  }
}

// Batch static layers in local space. Hinges, axles and independent lights stay movable.
function seal(root) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const buckets = new Map();
  function collect(node) {
    for (const item of node.children) {
      if (item.userData.joint || item.isInstancedMesh) continue;
      if (item.isMesh && item.geometry.attributes.normal && !item.material.transparent) {
        if (!buckets.has(item.material)) buckets.set(item.material, []);
        buckets.get(item.material).push(item);
      }
      collect(item);
    }
  }
  collect(root);
  const point = V(), transform = new T.Matrix4(), normalMatrix = new T.Matrix3();
  for (const [mat, pieces] of buckets) {
    if (pieces.length < 2) continue;
    let vertices = 0, elements = 0;
    for (const {geometry} of pieces) {
      vertices += geometry.attributes.position.count;
      elements += geometry.index ? geometry.index.count : geometry.attributes.position.count;
    }
    const pos = new Float32Array(vertices * 3), norm = new Float32Array(vertices * 3);
    const uv = new Float32Array(vertices * 2);
    const indices = vertices > 65535 ? new Uint32Array(elements) : new Uint16Array(elements);
    let start = 0, cursor = 0;
    for (const part of pieces) {
      const {attributes, index} = part.geometry;
      transform.multiplyMatrices(inverse, part.matrixWorld);
      normalMatrix.getNormalMatrix(transform);
      for (let i = 0; i < attributes.position.count; i++) {
        point.fromBufferAttribute(attributes.position, i).applyMatrix4(transform).toArray(pos, (start + i) * 3);
        point.fromBufferAttribute(attributes.normal, i).applyNormalMatrix(normalMatrix).toArray(norm, (start + i) * 3);
        if (attributes.uv) {
          uv[2 * (start + i)] = attributes.uv.getX(i);
          uv[2 * (start + i) + 1] = attributes.uv.getY(i);
        }
      }
      const length = index ? index.count : attributes.position.count;
      for (let i = 0; i < length; i++) indices[cursor++] = start + (index ? index.getX(i) : i);
      start += attributes.position.count;
      part.parent.remove(part);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(pos, 3));
    geometry.setAttribute('normal', new T.BufferAttribute(norm, 3));
    geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geometry.setIndex(new T.BufferAttribute(indices, 1));
    mesh(root, geometry, mat);
  }
  function prune(node) {
    for (let i = node.children.length - 1; i >= 0; i--) {
      const child = node.children[i];
      if (child.userData.joint || !child.isGroup) continue;
      prune(child);
      if (!child.children.length) node.remove(child);
    }
  }
  prune(root);
  return root;
}
function paint(width, height, draw, srgb = true) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  draw(surface.getContext('2d'), width, height);
  const map = new T.CanvasTexture(surface);
  if (srgb) map.encoding = T.sRGBEncoding;
  map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return map;
}
function pbr(hex, metalness = .32, roughness = .53, options = {}) {
  return new T.MeshStandardMaterial({color: color(hex), metalness, roughness, ...options});
}
function lit(hex, energy = 1, controlled = true) {
  const tint = color(hex).multiplyScalar(energy);
  const mat = new T.MeshBasicMaterial({color: tint});
  if (controlled) emissives.push({mat, tint});
  return mat;
}
function site(obj, label, code, description, height, distance, action, status) {
  const data = {obj, label, code, description, height, distance, action, status};
  obj.name = label;
  obj.userData.site = data;
  sites.push(data);
  return data;
}
function actor(obj, label, code, description, height, distance, status) {
  const data = {obj, label, code, description, height, distance, status, moving: true};
  obj.name = label;
  obj.userData.actor = data;
  actors.push(data);
  return data;
}

/*__SCENE_DESIGN__*/

const view = {target:V(),yaw:.19,pitch:.086,distance:190,follow:null,move:null,number:1};
let current = null;
let tourClock = 0;
let tourIndex = 0;
let nightLast = false;
const shots = new Map([
  [1,['基地全景','MARE TRANQUILLITATIS',.19,.064,177,[0,20,0],'bOverview']],
  [2,['发射场','ASCENT  /  PAD 01',-.48,.116,99,[57,20,-32],'bPad']],
  [3,['指挥环','COMMAND  /  TRQ-1',.54,.171,81,[-13,18,-20],'bTower']],
  [4,['栖居穹顶','HABITAT  /  02',-.12,.219,49,[-49,7,17],'bHabitat']],
  [5,['矿运列车','FREIGHT  /  06',-.91,.263,22,null,'bFreight']],
  [6,['联合科研区','RESEARCH  /  04',-.57,.37,66,[-69,5,-18],'bExpansion']],
  [7,['机器人维护港','ROBOTICS  /  08',.4,.147,23,[2,2.17,28],'bLife']],
  [8,['月面车队','SURFACE  /  01',1.04,.314,18,null,'bRover']],
  [9,['穹顶内部','HABITAT  /  INTERIOR',.22,.256,13.52,[-49,5.85,17],'bInside']],
  [0,['垂直俯瞰','TRQ-1  /  SURVEY',.004,1.528,325,[0,0,0],'bSurvey']],
  ['v',['水培温室','BIO  /  HYDROPONICS',.018,.047,8.11,[-76.97,4.75,7],'bBotany']],
  ['k',['远航补给舰','ORBIT  /  01',.42,.205,115,null,'bSupply']],
  ['u',['阀组检修','MRO  /  UNIT 11',-.69,.287,3.88,[3.9,2.10,31.94],'bValve']],
  ['y',['货运龙门吊','LOGISTICS  /  04',.54,.369,35,[50,5.42,58],'bYard']]
]);
const tourShots=[1,'k',5,2,8,'y',7,'u',4,9,'v',6,3,0];
function setViewName(name,code) {
  byId('viewName').textContent=name;
  byId('viewCode').textContent=code;
}
function updateButtons() {
  for(const el of document.querySelectorAll('[data-flag]')) {
    el.setAttribute('aria-pressed', String(state[el.dataset.flag]));
  }
  byId('bTour').setAttribute('aria-pressed',String(state.tour));
  for(const [key,shot] of shots) byId(shot[6]).classList.toggle('active',key===view.number);
}
function stopCamera() {
  if(view.follow && !view.move) {
    const offset=camera.position.clone().sub(view.target);
    const framing=clamp(Math.pow(1.18/camera.aspect,.52),1,1.54);
    view.yaw=Math.atan2(offset.x,offset.z);
    view.pitch=Math.asin(offset.y/offset.length());
    view.distance=offset.length()/framing;
  }
  view.follow=null;
  view.move=null;
  state.tour=false;
  state.orbit=false;
  updateButtons();
}
function fly(target,yaw,pitch,distance,immediate=false) {
  if(immediate) {
    view.target.copy(target);
    Object.assign(view,{yaw,pitch,distance,move:null});
    return;
  }
  const delta=yaw-view.yaw;
  view.move={from:view.target.clone(),target,origin:view.yaw,yaw:view.yaw+Math.atan2(Math.sin(delta),Math.cos(delta)),
    startPitch:view.pitch,pitch,startDistance:view.distance,distance,elapsed:0};
}
function actorPosition(item) {
  if(item.focus) {
    item.obj.updateWorldMatrix(true,false);
    return item.obj.localToWorld(item.focus.clone());
  }
  const pos=item.anchor?item.anchor.clone():item.obj.getWorldPosition(V());
  pos.y+=item.height;
  return pos;
}
function closeInspection() {
  current=null;
  byId('inspect').hidden=true;
}
function inspect(item) {
  current=item;
  byId('insName').textContent=item.label;
  byId('insEn').textContent=item.code;
  byId('insDesc').textContent=item.description;
  byId('insStat').hidden=!item.status;
  byId('inspect').hidden=false;
}
function trackingHeading(item,offset) {
  if(item.obj===jump.vessels[0]) {
    const {x,z}=item.obj.position;
    return Math.atan2(x,z)+offset;
  }
  return item.obj.rotation.y+offset;
}
function preset(number,immediate=false,fromTour=false) {
  const cut=['k','v','u',9].includes(number) || ['k','v',9].includes(view.number);
  if(!fromTour) stopCamera();
  closeInspection();
  closeMenus();
  const [title,code,yaw,pitch,distance,coords]=shots.get(number);
  view.number=number;
  const subjects={5:freight.userData.actor,8:life.trucks[0].item,k:jump.vessels[0].userData.actor};
  if(fromTour && number===2 && state.automatic) {
    if(!flight.active) flight.launch(false);
    subjects[2]=flight.ship.userData.actor;
  }
  view.follow=subjects[number] || null;
  const target=view.follow?actorPosition(view.follow):V(...coords);
  const heading=view.follow && number!==2 ? trackingHeading(view.follow,yaw) : yaw;
  if(cut && !immediate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.animate([{opacity:.08},{opacity:1}],{duration:380,easing:'ease-out'});
  }
  fly(target,heading,pitch,distance,immediate || cut);
  setViewName(title,code);
  updateButtons();
}
function follow(item,ascent=false) {
  stopCamera();
  view.number=-1;
  view.follow=item;
  const target=actorPosition(item);
  const direction=item.obj.getWorldDirection(V());
  const yaw=ascent?-.64:Math.atan2(direction.x,direction.z)+(item.code.startsWith('RV-')?1.04:-.84);
  fly(target,yaw,ascent ? .098 : .28,item.distance);
  setViewName(item.label,item.code);
  updateButtons();
  inspect(item);
  if(item.greet) item.greet();
}
// Raise the tracking crane over the tank farm, maintenance dock and northern hangar.
function trackingPitch() {
  if(!view.follow) return 0;
  const {x,z}=view.target;
  if(view.follow.code.startsWith('ORE')) {
    return .64*smooth(42,18,Math.hypot(x+44,z+73));
  }
  if(view.follow.code.startsWith('RV-')) {
    const tanks=smooth(31,14,Math.hypot(x-83,z-21));
    const dock=smooth(28,12,Math.hypot(x+3,z-15));
    const bridge=smooth(20,7,Math.hypot(x-34,z+21));
    const tower=smooth(18,7,Math.hypot(x-83,z+46));
    return Math.max(tanks*.84,dock*.51,bridge*.72,tower*.39);
  }
  return 0;
}
function placeCamera(dt) {
  if(state.tour && !state.paused) {
    tourClock+=dt;
    const duration=view.number===2 && view.follow ? 18 : 11;
    if(tourClock>=duration) {
      tourClock-=duration;
      tourIndex=(tourIndex+1)%tourShots.length;
      preset(tourShots[tourIndex],true,true);
    }
    if(!view.follow && view.number!=='v') view.yaw+=dt*(view.number===1 ? .0075 : .021);
    view.distance*=Math.exp(-dt*(view.number===1 ? .005 : .013));
  }
  if(state.orbit && !state.paused) view.yaw+=dt*.047;
  const dest=view.follow?actorPosition(view.follow):null;
  if(view.move) {
    const move=view.move;
    move.elapsed+=dt;
    const k=smooth(0,1.36,move.elapsed);
    view.yaw=lerp(move.origin,move.yaw,k);
    view.pitch=lerp(move.startPitch,move.pitch,k);
    view.distance=lerp(move.startDistance,move.distance,k);
    view.target.lerpVectors(move.from,dest || move.target,k);
    if(k===1) view.move=null;
  } else if(dest) {
    view.target.copy(dest);
  }
  if(view.follow && !view.move && view.number!==2 && shots.has(view.number)) {
    const desiredYaw=trackingHeading(view.follow,shots.get(view.number)[2]);
    const delta=desiredYaw-view.yaw;
    view.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*3.75));
  }
  const aspect=innerWidth/innerHeight;
  const interior=view.number===9 || view.number==='v';
  const framing=interior ? 1 : clamp(Math.pow(1.18/aspect,.52),1,1.54);
  // Aim back towards the pad as the vehicle clears its tower.
  const ascending=view.follow?.obj===flight.ship;
  const lift=ascending ? smooth(0,175,flight.height) : 0;
  const pitch=Math.min(1.56,view.pitch+lift*.78+trackingPitch());
  const yaw=view.yaw+lift*2.69;
  const d=view.distance*framing*(1+lift*.38), cp=Math.cos(pitch);
  camera.position.set(view.target.x+d*cp*Math.sin(yaw),view.target.y+d*Math.sin(pitch),view.target.z+d*cp*Math.cos(yaw));
  camera.position.y=Math.max(camera.position.y,land.elevation(camera.position.x,camera.position.z)+.78);
  camera.lookAt(view.target);
  camera.updateMatrixWorld();
}
function resize() {
  camera.aspect=innerWidth/innerHeight;
  camera.fov=clamp(38+(1.25-camera.aspect)*21,38,60);
  camera.updateProjectionMatrix();
  optics.resize();
}

let toastTimer=0;
function notice(message) {
  clearTimeout(toastTimer);
  const toast=byId('toast');
  toast.textContent=message;
  toast.hidden=false;
  toastTimer=setTimeout(()=>{toast.hidden=true;},2400);
}
function announce(text,code) {
  lastEvent=text;
  lastEventAt=state.time;
  byId('mission').textContent=text;
  byId('telemetry').textContent=code;
}
const icons={
  home:'M3 10.5 12 3l9 7.5 M5 9v12h5v-7h4v7h5V9',
  camera:'M3 6h5l2-3h4l2 3h5v14H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  tour:'M4 5l6 3v12l-6-3z M10 8l6-3 5 3v12l-5-3-6 3 M16 5v12',
  moon:'M20.8 14.1A9 9 0 0 1 9.9 3.2 9 9 0 1 0 20.8 14.1z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5',
  rocket:'M9 16l-1-4C12 5 16 3 21 3c0 5-2 9-9 13z M9 11L4 12l-2 4 6 0 M13 15l-1 5-4 2v-6 M5 19l-2 2 M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  pause:'M8 5v14 M16 5v14',play:'M7 4l13 8-13 8z',
  settings:'M3 6h5m4 0h9 M3 12h10m4 0h4 M3 18h4m4 0h10 M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  close:'M6 6l12 12 M18 6L6 18',full:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
  clean:'M2 12Q12 -3 22 12Q12 27 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 2.8Q12 12 12 14 M12 17v.15'
};
function setIcon(element,key) {
  element.querySelector('svg')?.remove();
  element.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>');
  element.setAttribute('aria-label',element.title);
}
function pause(value) {
  state.paused=value;
  byId('bPause').title=value?'继续模拟 (空格)':'暂停模拟 (空格)';
  setIcon(byId('bPause'),value?'play':'pause');
  byId('connection').textContent=value?'模拟暂停':'基地在线';
  byId('signal').style.background=value?'#ebbd77':'';
  if(sound) sound.setLevel();
}
function toggle(key) {
  state[key]=!state[key];
  if(key==='clean') document.body.classList.toggle('clean',state.clean);
  if(key==='orbit' && state.orbit) {
    stopCamera();
    state.orbit=true;
    closeMenus();
  }
  if(key==='labels') byId('labels').hidden=!state.labels;
  if(key==='high') {
    sampleDuration=0;
    sampleFrames=0;
    optics.resize();
  }
  if(key==='shadows') {
    renderer.shadowMap.enabled=state.shadows;
    sun.castShadow=state.shadows;
    renderer.shadowMap.needsUpdate=true;
  }
  if(key==='sound') {
    if(!sound) sound=createAudio();
    if(sound) sound.setLevel();
  }
  if(key==='lights') notice(state.lights?'基地照明已开启':'基地照明已关闭');
  if(key==='grow') notice(state.grow?'温室补光已开启':'温室进入暗周期');
  updateButtons();
}
function setTime(fraction) {
  state.day=clamp(fraction,0,.999);
  state.cycle=false;
  renderer.shadowMap.needsUpdate=true;
  updateButtons();
}
function closeMenus() {
  for(const id of ['cameras','sceneSettings','help']) byId(id).hidden=true;
  for(const id of ['bCameras','bSettings']) byId(id).setAttribute('aria-expanded','false');
}
function menu(id,trigger) {
  const opening=byId(id).hidden;
  closeMenus();
  if(opening) {
    closeInspection();
    byId(id).hidden=false;
    if(trigger) byId(trigger).setAttribute('aria-expanded','true');
  }
}
function tour() {
  const shouldStart=!state.tour;
  stopCamera();
  if(shouldStart) {
    tourClock=0;
    tourIndex=0;
    state.tour=true;
    if(state.paused) pause(false);
    preset(1,false,true);
  }
  updateButtons();
}
function createAudio() {
  const AC=window.AudioContext || window.webkitAudioContext;
  if(!AC) return null;
  const context=new AC(), gain=context.createGain();
  gain.gain.value=0;
  gain.connect(context.destination);
  for(const frequency of [44,66.2,88.15,132.3]) {
    const oscillator=context.createOscillator(), volume=context.createGain();
    oscillator.type='sine';
    oscillator.frequency.value=frequency;
    volume.gain.value=.016;
    oscillator.connect(volume).connect(gain);
    oscillator.start();
  }
  function ping(frequency) {
    const tone=context.createOscillator(), level=context.createGain();
    tone.frequency.value=frequency;
    level.gain.setValueAtTime(.068,context.currentTime);
    level.gain.exponentialRampToValueAtTime(.0001,context.currentTime+.65);
    tone.connect(level).connect(gain);
    tone.start();
    tone.stop(context.currentTime+.66);
  }
  function burn() {
    const buffer=context.createBuffer(1,context.sampleRate*7,context.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/samples.length)*.58;
    const source=context.createBufferSource(),filter=context.createBiquadFilter();
    source.buffer=buffer;
    filter.type='lowpass';
    filter.frequency.value=183;
    source.connect(filter).connect(gain);
    source.start();
  }
  function setLevel() {
    if(state.sound && context.state==='suspended') context.resume();
    gain.gain.setTargetAtTime(state.sound && !state.paused ? .41 : 0,context.currentTime,.105);
  }
  return {ping,burn,setLevel};
}
function makeLabels() {
  for(const item of sites) {
    const label=document.createElement('div');
    label.className='label';
    label.textContent=item.label;
    item.labelElement=label;
    byId('labels').appendChild(label);
  }
  byId('labels').hidden=true;
}
function updateHud() {
  const night=state.day<.25 || state.day>=.75;
  if(nightLast!==night) {
    nightLast=night;
    byId('bNight').querySelector('span').textContent=night?'月昼':'月夜';
    setIcon(byId('bNight'),night?'sun':'moon');
  }
  const hh=String(Math.floor(state.day*24)).padStart(2,'0');
  const mm=String(Math.floor(state.day*1440)%60).padStart(2,'0');
  const stamp=(night?'月夜':'月昼')+'  '+hh+':'+mm;
  if(byId('clock').textContent!==stamp) byId('clock').textContent=stamp;
  if(state.cycle || document.activeElement!==byId('time')) byId('time').value=Math.round(state.day*1000);
  const label=flight.active?'跟踪':'发射';
  const launchButton=byId('bLaunch').querySelector('span');
  if(launchButton.textContent!==label) launchButton.textContent=label;
  if(current?.status) byId('insStat').textContent=current.status();
  if(flight.active && !state.clean) {
    byId('mission').textContent='静海一号 · '+flight.stage;
    const altitude=flight.elapsed<6 ? 'T−'+Math.ceil(6-flight.elapsed).toString().padStart(2,'0') :
      Math.round(flight.height)+' M';
    byId('telemetry').textContent='TRQ 01  /  '+altitude;
  } else if(!lastEvent || state.time-lastEventAt>8) {
    const brief='静海东部 · 月球正面';
    if(byId('mission').textContent!==brief) byId('mission').textContent=brief;
    byId('telemetry').textContent='0.674° N   23.473° E';
    lastEvent='idle';
  }
  if(!state.labels) return;
  const occupied=[];
  for(const item of sites) {
    const point=actorPosition(item);
    point.y+=4;
    point.project(camera);
    const x=(point.x+1)*innerWidth/2, y=(1-point.y)*innerHeight/2;
    const visible=point.z<1 && point.z>0 && x>56 && x<innerWidth-56 && y>102 && y<innerHeight-88 &&
      !occupied.some(p=>Math.abs(x-p.x)<108 && Math.abs(y-p.y)<40);
    const label=item.labelElement;
    label.hidden=!visible;
    if(visible) {
      occupied.push({x,y});
      label.style.left=x+'px';
      label.style.top=y+'px';
    }
  }
}

const ray=new T.Raycaster();
function pick(x,y) {
  ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
  const targets=[...actors,...sites].map(item=>item.obj);
  const hits=ray.intersectObjects(targets,true);
  const floor=ray.intersectObject(land.surface)[0];
  for(const hit of hits) {
    if(floor && hit.distance>floor.distance) break;
    let node=hit.object;
    if(node.material?.transparent) continue;
    while(node && !node.userData.actor && !node.userData.site) node=node.parent;
    if(!node) continue;
    if(node.userData.actor) {
      const item=node.userData.actor;
      if(item.onSelect) item.onSelect();
      else follow(item);
      return;
    }
    const item=node.userData.site;
    stopCamera();
    view.number=-1;
    inspect(item);
    updateButtons();
    setViewName(item.label,item.code);
    fly(actorPosition(item),view.yaw,.26,item.distance);
    if(item.action) item.action();
    return;
  }
  if(floor && !state.paused) eject(floor.point.x,floor.point.y+.08,floor.point.z,44,.36,2.1,1.75);
}
function resetView() {
  preset(1,true);
}
function bindControls() {
  document.querySelectorAll('[data-icon]').forEach(el=>setIcon(el,el.dataset.icon));
  document.querySelectorAll('[data-flag]').forEach(el=>{el.onclick=()=>toggle(el.dataset.flag);});
  document.querySelectorAll('[data-close]').forEach(el=>{el.onclick=closeMenus;});
  shots.forEach(([label,code,yaw,pitch,distance,coords,id],number)=>{
    const button=document.createElement('button');
    button.id=id;
    button.innerHTML=label+'<kbd>'+String(number).toUpperCase()+'</kbd>';
    button.onclick=()=>preset(number);
    byId('cameraList').appendChild(button);
  });
  const events={
    bTour:tour, bPause:()=>pause(!state.paused), bNight:()=>setTime(nightLast ? .27 : .86),
    bCameras:()=>menu('cameras','bCameras'), bSettings:()=>menu('sceneSettings','bSettings'),
    bLaunch:()=>flight.launch(true), bHelp:()=>menu('help'), bGuide:()=>menu('help'), helpClose:closeMenus,
    bClean:()=>toggle('clean'), restore:()=>toggle('clean'), bHome:resetView, bReset:resetView,
    bHopper:()=>{jump.dispatch();closeMenus();follow(jump.hopper.userData.actor);},
    bCargo:()=>{jump.dispatchCargo();closeMenus();follow(jump.freightShip.userData.actor);},
    bMeteor:()=>{region.shower();closeMenus();}, inspectX:()=>{closeInspection();stopCamera();},
    bSpeed:()=>{
      state.speed=state.speed===4?1:state.speed*2;
      byId('bSpeed').querySelector('span').textContent=state.speed+'×';
    },
    bFull:async()=>{
      try {
        if(document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {notice('当前窗口无法切换全屏');}
    }
  };
  for(const [id,listener] of Object.entries(events)) byId(id).onclick=listener;
  byId('time').oninput=event=>setTime(+event.target.value/1000);
  const keys={g:'bLaunch',c:'bTour',j:'bHopper',s:'bSpeed',t:'bCycle',b:'bLabels',m:'bMeteor',
    l:'bLights',p:'bPatrol',r:'bReset',h:'bHelp','?':'bHelp',f:'bClean',' ':'bPause'};
  addEventListener('keydown',event=>{
    if(event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
    const k=event.key.toLowerCase();
    if(k==='escape') {
      closeMenus();
      closeInspection();
      stopCamera();
      if(state.clean) toggle('clean');
    } else if(/^\d$/.test(k)) preset(Number(k));
    else if(shots.has(k)) preset(k);
    else if(keys[k]) {
      event.preventDefault();
      byId(keys[k]).click();
    }
  });
  const pointers=new Map();
  let dragLength=0, pan=false, dismissed=false;
  canvas.addEventListener('pointerdown',e=>{
    dismissed=['cameras','sceneSettings','help'].some(id=>!byId(id).hidden);
    closeMenus();
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('drag');
    pan=e.button===1 || e.button===2 || e.shiftKey;
    dragLength=pointers.size>1?99:0;
  });
  function takeControl() {
    if(view.move || state.tour || state.orbit || view.follow) stopCamera();
    if(view.number!==-1) {
      view.number=-1;
      setViewName('自由视角','FREE CAMERA');
      updateButtons();
    }
  }
  canvas.addEventListener('pointermove',e=>{
    const prev=pointers.get(e.pointerId);
    if(!prev) return;
    const dx=e.clientX-prev[0],dy=e.clientY-prev[1];
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    dragLength+=Math.abs(dx)+Math.abs(dy);
    if(dragLength<4) return;
    takeControl();
    if(pointers.size>1) {
      const other=Array.from(pointers).find(([id])=>id!==e.pointerId)[1];
      const before=Math.hypot(prev[0]-other[0],prev[1]-other[1]);
      const now=Math.hypot(e.clientX-other[0],e.clientY-other[1]);
      view.distance=clamp(view.distance*before/Math.max(1,now),2,740);
    } else if(pan) {
      const amount=view.distance*.00129;
      view.target.x=clamp(view.target.x+amount*(-Math.cos(view.yaw)*dx+Math.sin(view.yaw)*dy),-370,370);
      view.target.z=clamp(view.target.z+amount*(Math.sin(view.yaw)*dx+Math.cos(view.yaw)*dy),-370,370);
    } else {
      view.yaw-=dx*.0052;
      view.pitch=clamp(view.pitch+dy*.004,-.44,1.562);
    }
  });
  function release(e) {
    pointers.delete(e.pointerId);
    if(!pointers.size) canvas.classList.remove('drag');
  }
  canvas.addEventListener('pointerup',e=>{
    release(e);
    if(!dismissed && !pan && dragLength<5 && !pointers.size) pick(e.clientX,e.clientY);
  });
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('dblclick',resetView);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    if(state.tour || view.move) takeControl();
    view.distance=clamp(view.distance*Math.exp(clamp(e.deltaY,-135,135)*.00096),2,740);
  },{passive:false});
  addEventListener('resize',resize);
}
function meteorField() {
  let timer=14,until=0;
  const tracks=[];
  const material=lit(0xc5deff,2.86,false);
  for(let i=0;i<7;i++) {
    const streak=mesh(scene,beamShape,material);
    streak.visible=false;
    tracks.push({streak,age:2,start:V(),delta:V()});
  }
  updates.push((t,dt)=>{
    timer-=dt;
    if(timer<=0) {
      const shot=tracks.find(item=>item.age>1.6);
      if(shot) {
        shot.age=0;
        const direction=camera.getWorldDirection(V());
        const a=Math.atan2(direction.x,direction.z)+random(-.59,.59);
        shot.start.set(Math.sin(a)*2270,random(460,730),Math.cos(a)*2270);
        shot.delta.set(Math.cos(a)*random(270,510),-265,-Math.sin(a)*360);
        shot.streak.quaternion.setFromUnitVectors(axisY,shot.delta.clone().normalize());
      }
      timer=t<until?.32:random(26,47);
    }
    for(const item of tracks) {
      item.age+=dt;
      item.streak.visible=item.age<1.45;
      if(item.streak.visible) {
        item.streak.position.copy(item.start).addScaledVector(item.delta,item.age);
        item.streak.scale.set(.66,87*Math.sin(item.age/1.45*Math.PI),.66);
      }
    }
  });
  return {shower(){timer=0;until=state.time+8;announce('高空流星群','SKY  /  TRANSIT');}};
}

function simulate(dt) {
  const tick=state.paused?0:dt*state.speed;
  state.time+=tick;
  if(state.cycle) {
    state.day+=tick/1600;
    if(state.day>=1) {state.day-=1;state.sol++;}
  }
  for(const update of updates) update(state.time,tick);
}
function draw(dt) {
  // Use cached originals immediately. During playback, spread uploads over frames.
  const upgrading=detailQueue.length>0;
  if(upgrading) {
    do { applyDetail(); } while(frame===0 && detailQueue.length);
  }
  if(!window.__freeze) placeCamera(dt);
  const day=updateLight();
  updateHud();
  optics.render(day);
  if((frame===0 || upgrading) && !remainingDetails) performance.mark('full-quality');
  frame++;
}
let previous=0;
function animate(now) {
  const elapsed=previous?(now-previous)/1000:0;
  previous=now;
  const dt=Math.min(.2,elapsed);
  if(elapsed>0) actualFps=lerp(actualFps,1/elapsed,.075);
  balanceResolution(elapsed);
  simulate(dt);
  draw(dt);
  requestAnimationFrame(animate);
}
// Reassemble the larger maps from parallel requests. Elevations are lossless
// because the terrain, rocks and camera floor need the exact same samples.
async function loadStrips(urls,manager) {
  const loader=new T.ImageLoader(manager);
  const strips=await Promise.all(urls.map(url=>loader.loadAsync(url)));
  const atlas=document.createElement('canvas');
  atlas.width=strips[0].width;
  atlas.height=strips.length*strips[0].height;
  const ctx=atlas.getContext('2d');
  strips.forEach((strip,i)=>ctx.drawImage(strip,0,i*strip.height));
  return new T.CanvasTexture(atlas);
}

const detailQueue=[];
let remainingDetails=0;
async function fetchDetail(key,url) {
  const loader=new T.ImageLoader();
  // A dropped HTTP/2 connection can interrupt several in-flight textures.
  // Back off on the affected URLs and wait out an offline period before retrying.
  let lastError;
  for(const delay of [0,1500,5000,15000,30000]) {
    if(delay) {
      await new Promise(resolve=>setTimeout(resolve,delay));
      if(!navigator.onLine) await new Promise(resolve=>addEventListener('online',resolve,{once:true}));
    }
    try {
      const image=await loader.loadAsync(url);
      if(image.decode) await image.decode();
      detailQueue.push({key,image});
      return;
    } catch(error) {
      lastError=error;
    }
  }
  console.warn('保留预览纹理',key,lastError);
}

// Replace pixels in place. The terrain shader, rocks, orrery and sky keep
// their original texture references, filtering and wrapping modes.
function applyDetail() {
  const {key,image}=detailQueue.shift();
  const map=assets[key];
  map.image=image;
  map.format=T.RGBFormat;
  map.needsUpdate=true;
  remainingDetails--;
}

function showProgress(percent,message) {
  const track=byId('track');
  // A failed preview can add a fallback request or finish after its replacement.
  if(percent<=Number(track.getAttribute('aria-valuenow')) || byId('loading').classList.contains('failed')) return;
  track.setAttribute('aria-valuenow',percent);
  byId('pfill').style.width=percent+'%';
  byId('pvalue').textContent=percent+'%';
  if(byId('pstat').textContent!==message) byId('pstat').textContent=message;
}

async function loadTextures() {
  const {images,previews={}}=Object.assign(/*__ASSETS__*/);
  // Count only the images needed to open the scene, including individual terrain strips.
  const manager=new T.LoadingManager();
  showProgress(8,'载入月面影像');
  manager.onProgress=(_url,done,total)=>showProgress(8+Math.round(56*done/total),'载入月面影像');
  const loader=new T.TextureLoader(manager);
  const details=new Set();
  const keys=Object.keys(images);
  await Promise.all(keys.map(async key=>{
    const urls=previews[key];
    let map;
    if(urls) {
      try {
        map=urls.length===1 ? await loader.loadAsync(urls[0]) : await loadStrips(urls,manager);
        if(key!=='height') details.add(key);
      } catch {
        // The originals also cover browsers without WebP support.
        map=await loader.loadAsync(images[key]);
      }
    } else {
      map=await loader.loadAsync(images[key]);
    }
    if(!['height','ridges'].includes(key)) map.wrapS=map.wrapT=T.RepeatWrapping;
    if(key==='soil' || key==='rock') map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    assets[key]=map;
  }));
  remainingDetails=details.size;
  for(const key of keys) {
    if(details.has(key)) fetchDetail(key,images[key]);
  }
}

async function load() {
  async function stage(percent,message) {
    showProgress(percent,message);
    await new Promise(resolve=>requestAnimationFrame(resolve));
  }
  const textures=loadTextures();
  initMaterials();
  await textures;
  await stage(68,'生成静海地形');
  backdrop=buildSpace();
  land=buildTerrain();
  await stage(77,'接通栖居区与空港');
  buildDistricts();
  industrialZone();
  const route=buildRoutes();
  serviceInfrastructure();
  await stage(86,'调度地面车辆与轨道交通');
  flight=launchComplex();
  jump=airTraffic();
  life=buildOperations(route);
  region=meteorField();
  // Lighting determines program variants. Queue links once all lights exist
  // so the driver can compile them while the camera and render targets are set up.
  if(parallelShaders) renderer.compile(scene,camera);
  await stage(94,'校准光照与镜头');
  optics=createOptics();
  resize();
  bindControls();
  makeLabels();
  preset(1,true);
  simulate(0);
  draw(0);
  window.__three={THREE:T,scene,camera,renderer};
  window.__setTime=setTime;
  window.__dbg=()=>({
    errors:window.__errors.slice(0,8), ready:!!window.__ready, fps:Math.round(actualFps),
    draws:renderer.info.render.calls,tris:renderer.info.render.triangles,pois:sites.length,actors:actors.length,
    textures:Object.keys(assets).length,fullQuality:remainingDetails===0,hdr:optics.hdr,time:state.time,day:state.day,paused:state.paused,
    stage:flight.stage,height:flight.height,vehicle:life.trucks[0].unit.position.toArray(),
    batches:oreDelivery.batches,unloading:oreDelivery.unloading,
    train:freight.position.toArray(),camera:view.number,tour:state.tour
  });
  await stage(100,'已连接静海基地');
  byId('loading').style.opacity='0';
  setTimeout(()=>{byId('loading').hidden=true;window.__ready=true;},520);
  requestAnimationFrame(animate);
}
load().catch(error=>{
  loadingFailed('场景加载失败 · '+(error.message || '请检查网络连接后重试'));
  console.error(error);
  window.__errors.push(String(error));
});
})();
