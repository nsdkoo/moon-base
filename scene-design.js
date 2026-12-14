function cladding() {
  return paint(1024, 512, (ctx,w,h) => {
    ctx.fillStyle = '#4c565b';
    ctx.fillRect(0,0,w,h);
    for (let row=0;row<4;row++) {
      for (let col=0;col<8;col++) {
        ctx.save();
        ctx.translate(col*128,row*128);
        const value = Math.floor(random(188,240));
        ctx.fillStyle = 'rgb('+value+','+value+','+(value-3)+')';
        ctx.fillRect(1,1,126,126);
        ctx.strokeStyle='#f6f6ef';
        ctx.strokeRect(2,2,124,124);
        ctx.fillStyle = '#62666a';
        for (const x of [7,121]) for (const y of [7,121]) ctx.fillRect(x-1,y-1,3,3);
        if (random() < .32) {
          ctx.fillRect(13,74,40,26);
          ctx.fillStyle = '#b4b5af';
          for (let j=0;j<6;j++) ctx.fillRect(14,75+j*4,38,1.4);
        } else if (random() < .45) {
          ctx.strokeStyle = '#929895';
          ctx.strokeRect(28,19,72,88);
          ctx.fillRect(32,60,3,12);
          ctx.fillStyle = '#b06029';
          ctx.fillRect(73,25,21,6);
        }
        ctx.fillStyle = '#858886';
        ctx.fillRect(90,111,22,2);
        ctx.fillRect(97,115,15,2);
        ctx.restore();
      }
    }
    for (let i=0;i<16000;i++) {
      ctx.fillStyle=random()<.5?'#0000000c':'#ffffff23';
      ctx.fillRect(random(0,w),random(0,h),random(1,6),random(1,3));
    }
  });
}

function windowBand() {
  return paint(2048,128,(ctx,w,h) => {
    ctx.fillStyle='#0c1921';
    ctx.fillRect(0,0,w,h);
    for (let i=0;i<48;i++) {
      const x=i*w/48;
      const litRoom = random()>.24;
      const warm = random()>.32;
      const glass = ctx.createLinearGradient(0,8,0,h-5);
      glass.addColorStop(0,litRoom ? (warm?'#fef4ce':'#d5f7ff') : '#43616d');
      glass.addColorStop(.25,litRoom ? (warm?'#f2b96e':'#87bdce') : '#1b2733');
      glass.addColorStop(.84,litRoom ? (warm?'#a58560':'#58798a') : '#1a242a');
      glass.addColorStop(1,'#253238');
      ctx.fillStyle=glass;
      ctx.fillRect(x+1,9,40,h-18);
      ctx.fillStyle='#17232b';
      ctx.fillRect(x,22,42,4);
      ctx.fillRect(x+3,random(76,107),random(22,39),34);
      if (random()<.45) ctx.fillRect(x+26,27,3,60);
      if (litRoom) {
        ctx.fillStyle=warm?'#ffeaca':'#def5ff';
        ctx.fillRect(x+5,12,32,7);
        ctx.fillStyle='#84d7de';
        ctx.fillRect(x+6,83,12,4);
      }
    }
  });
}
function initMaterials() {
  const compiler = new T.PMREMGenerator(renderer);
  if (parallelShaders) compiler.compileEquirectangularShader();
  const hull = cladding();
  const cells = paint(1024,512,(ctx,w,h) => {
    ctx.fillStyle='#738593';
    ctx.fillRect(0,0,w,h);
    for (let i=0;i<20;i++) for (let j=0;j<10;j++) {
      const x=i*51.2,y=j*51.2;
      ctx.fillStyle=['#263c57','#1d3147','#2a4359','#192f44'][Math.floor(random(0,4))];
      ctx.fillRect(x+1,y+1,49.6,49.6);
      ctx.fillStyle='#8096ad';
      for (let n=0;n<4;n++) ctx.fillRect(x+5+n*13,y,1,51);
    }
  });
  const wear = paint(512,512,(ctx,w,h)=>{
    const pixels=ctx.createImageData(w,h);
    for(let i=0;i<pixels.data.length;i+=4) {
      const value=218+Math.floor(random(-25,25));
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value;
      pixels.data[i+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    for(let i=0;i<280;i++) {
      ctx.strokeStyle=i%3?'#32312f24':'#ffffff51';
      ctx.lineWidth=random(.31,1.9);
      const x=random(0,w), y=random(0,h);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random(2,51),y+random(-9,9));ctx.stroke();
    }
  },false);
  const dark = pbr(0x273139,.56,.58);
  const windows = windowBand();
  Object.assign(mats,{
    shell:pbr(0xf1f1ec,.32,.45,{map:hull,bumpMap:hull,bumpScale:.025}),
    pearl:pbr(0xe2e4df,.26,.38), panel:pbr(0xa7b1b4,.48,.52,{map:hull}),
    gun:pbr(0x596976,.68,.37,{map:hull}), metal:pbr(0x9aa7ab,.77,.32),
    silver:pbr(0xced3d3,.71,.27), dark, tyre:pbr(0x1c2023,.11,.79),
    carbon:pbr(0x101721,.43,.41), glass:pbr(0x183446,.68,.16),
    bronze:pbr(0xa05c31,.52,.41), gold:pbr(0xe69233,.62,.34),
    orange:pbr(0xd96528,.36,.45), bone:pbr(0xbcb5a6,.42,.61),
    solar:pbr(0xe5edff,.43,.26,{map:cells}), green:pbr(0x78834d,.07,.85),
    canopy:pbr(0x86c3d4,.38,.18,{transparent:true, opacity:.24,depthWrite:false}),
    amber:lit(0xffac50,3.2), blue:lit(0x84d9ff,2.55), white:lit(0xfff3df,3.8),
    red:lit(0xff3214,4), mint:lit(0x75ffce,2.2), display:lit(0x86dcf5,.92),
    windows:lit(0xffffff,1.7), grow:lit(0xffe2a1,2.7,false)
  });
  mats.windows.map = windows;
  for(const surface of [mats.pearl,mats.gun,mats.metal,mats.silver,mats.bronze,mats.gold,mats.orange,mats.bone,mats.dark]) {
    surface.roughnessMap=wear;
    surface.roughness=Math.min(.94,surface.roughness*1.49);
    if(!surface.map) surface.map=wear;
    surface.envMapIntensity=.83;
  }
  const env = paint(512,256,(ctx,w,h) => {
    const sky = ctx.createLinearGradient(0,0,0,h);
    for (const [stop,hex] of [[0,'#0d1625'],[.34,'#243448'],[.485,'#8696a9'],[.51,'#3d4b57'],[.68,'#595c60'],[1,'#25272b']]) {
      sky.addColorStop(stop,hex);
    }
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,w,h);
    for (let i=0;i<95;i++) {
      ctx.fillStyle = i%3===0 ? '#c7b396' : '#cbd2d4';
      ctx.fillRect(random(0,512),random(108,147),random(2,14),random(1,4));
    }
    ctx.fillStyle='#fff6df';
    ctx.fillRect(306,80,13,19);
  });
  env.mapping=T.EquirectangularReflectionMapping;
  scene.environment = compiler.fromEquirectangular(env).texture;
  compiler.dispose();
  env.dispose();
}
const stencils = new Map();
function placard(parent, text, x, y, z, width, height, invert=false) {
  const key = text + invert;
  if (!stencils.has(key)) {
    const map = paint(512,128,(ctx,w,h) => {
      ctx.fillStyle=invert?'#dfe3df':'#182529';
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle=invert?'#172128':'#f2eee1';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.font='bold 88px Arial, Microsoft YaHei';
      ctx.fillText(text,273,70,410);
      ctx.fillStyle='#e8742a';
      ctx.fillRect(15,14,19,100);
    });
    stencils.set(key,pbr(0xffffff,.18,.54,{map,emissive:color(0x737e80),emissiveMap:map}));
  }
  return mesh(parent,new T.PlaneGeometry(width,height),stencils.get(key),x,y,z);
}
function band(parent, y, radius, height, mat, repeats = 1, taper = 0) {
  const geo = new T.CylinderGeometry(radius+taper,radius,height,96,1,true);
  const uv = geo.attributes.uv;
  for (let i=0;i<uv.count;i++) uv.setX(i,uv.getX(i)*repeats);
  mat.map.wrapS = T.RepeatWrapping;
  return mesh(parent,geo,mat,0,y,0);
}
function beacon(parent,x,y,z,scale=1) {
  tube(parent,mats.metal,x,y,z,.055*scale,.08*scale,.6*scale,8);
  const bulb=ball(parent,mats.red,x,y+.35*scale,z,.12*scale,.16*scale,.12*scale);
  bulb.userData.joint=true;
  const offset=random(0,3);
  updates.push(t => {bulb.visible=state.lights && (t+offset)%2.7<.63;});
}
function truss(parent,x,z,height,width,levels,material=mats.metal) {
  const tower=group(parent,x,0,z);
  const r=width/2;
  for (const sx of [-r,r]) for (const sz of [-r,r]) {
    tube(tower,material,sx,height/2,sz,width*.038,width*.054,height,8);
  }
  for (let i=0;i<levels;i++) {
    const y=height*i/levels, top=height*(i+1)/levels;
    const d=i%2===0 ? r : -r;
    for (const s of [-r,r]) {
      beam(tower,material,[-d,y,s],[d,top,s],width*.026);
      beam(tower,material,[s,y,d],[s,top,-d],width*.026);
      box(tower,material,s,top,0,width*.07,width*.07,width);
      box(tower,material,0,top,s,width,width*.07,width*.07);
    }
  }
  return tower;
}
function railing(parent,radius,y,count=48) {
  ring(parent,mats.metal,0,y+.86,0,radius,.043,96);
  ring(parent,mats.dark,0,y+.38,0,radius,.035,96);
  radial(parent,count,radius,post => box(post,mats.metal,0,y+.45,0,.065,.9,.065));
}
function antenna(parent,x,y,z,scale=1) {
  const stand=group(parent,x,y,z);
  stand.scale.setScalar(scale);
  tube(stand,mats.gun,0,.76,0,1,1.6,1.52,12);
  tube(stand,mats.shell,0,1.7,0,.7,1,.68,12);
  const pivot=joint(stand,0,3.2,0);
  tube(stand,mats.dark,0,2.45,0,.52,.71,1.52,16);
  const head=group(pivot);
  head.rotation.x=-.64;
  const bowl=new T.LatheGeometry(Array.from({length:14},(_,i)=>new T.Vector2(3.75*i/13,1.37*(i/13)**2-.49)),48);
  const lining=mesh(head,bowl,pbr(0xe2e6e6,.42,.49,{side:T.DoubleSide}));
  lining.rotation.x=Math.PI/2;
  ring(head,mats.metal,0,0,.88,3.74,.095).rotation.x=0;
  for (let i=0;i<8;i++) {
    const x=Math.sin(i*TAU/8),y=Math.cos(i*TAU/8);
    beam(head,mats.metal,[x*.61,y*.61,-.58],[x*3.7,y*3.7,.85],.066);
    if (i%2===0) beam(head,mats.dark,[x*3.4,y*3.4,.67],[0,0,2.55],.046);
  }
  tube(head,mats.bronze,0,0,2.65,.26,.22,.58,12).rotation.x=Math.PI/2;
  ball(head,mats.blue,0,0,2.97,.11);
  const offset=random(0,TAU);
  updates.push(t => {
    pivot.rotation.y=-.64+Math.sin(t*.135+offset)*.95;
    head.rotation.x=-.59+Math.sin(t*.23+offset)*.18;
  });
  seal(pivot);
  return stand;
}

function commandRing() {
  const hub=group(scene,-13,0,-20);
  const m=mats;
  land.stamp(-13,-20,40,38);
  tube(hub,m.dark,0,2.4,0,26.5,30,4.8,64);
  tube(hub,m.panel,0,4.6,0,26,27,1.2,64);
  tube(hub,m.gun,0,8,0,23.8,24.7,6.4,64);
  band(hub,7.5,24.4,2.45,m.windows,3);
  for (const [h,r] of [[5.4,25.3],[9.1,25],[11.4,23.6],[18.1,22.4],[21.7,14.4]]) {
    tube(hub,m.dark,0,h,0,r,r+.28,.63,80);
    ring(hub,m.silver,0,h+.23,0,r,.16,96);
  }
  tube(hub,m.panel,0,10.4,0,22.9,25,2.18,80);
  tube(hub,m.carbon,0,14.4,0,23.65,20.5,6.3,80);
  band(hub,14.67,21.68,3.47,m.windows,3,2.18);
  tube(hub,m.shell,0,17.2,0,25.15,24,1.32,80);
  tube(hub,m.dark,0,17.95,0,25.17,25.16,.28,80);
  tube(hub,m.shell,0,19.46,0,17.75,25.2,2.74,80);
  ring(hub,m.metal,0,20.84,0,17.76,.23,96);
  railing(hub,24.88,17.96,64);
  radial(hub,40,24.3,(part,i) => {
    const prominent=i%5===0;
    box(part,prominent?m.pearl:m.metal,0,14.39,-1.45,prominent?1.22:.25,5.32,.45).rotation.x=.55;
    box(part,m.gun,0,19.55,-2.9,.18,.19,7.54).rotation.x=.37;
    box(part,i%5===2?m.orange:m.panel,0,6.7,.57,prominent?2.6:.61,4.2,1.42).rotation.x=-.18;
    if (i%2===0) box(part,i%10?m.blue:m.amber,0,16.9,.49,2.49,.11,.31);
    if (prominent) {
      box(part,m.dark,0,5,1.4,4.1,8.6,3.53,.31).rotation.x=-.21;
      box(part,m.shell,0,4.9,2.94,3.68,8.8,1.38,.28).rotation.x=-.21;
      box(part,m.orange,0,6.49,3.43,3.7,.63,.42).rotation.x=-.21;
      for (const side of [-1,1]) {
        beam(part,m.metal,[side*1.65,1,5.5],[side*1.65,10.6,.1],.28);
        beam(part,m.gun,[side*1.65,5,3.15],[side*1.65,11,-1.3],.18);
      }
      land.stamp(-13+Math.sin(i*TAU/40)*28,-20+Math.cos(i*TAU/40)*28,6,6,'warm',.48);
    }
  });
  tube(hub,m.carbon,0,21.95,0,14.8,15.6,2.5,64);
  band(hub,22.45,15.31,1.7,m.windows,2);
  tube(hub,m.shell,0,23.8,0,12.4,16.3,1.48,64);
  tube(hub,m.gun,0,24.7,0,10.92,12.7,.77,64);
  radial(hub,24,12.15,(part,i) => {
    box(part,m.dark,0,24.72,0,2.2,.51,1.7);
    for(let j=0;j<4;j++) box(part,m.metal,0,25.04,j*.35-.54,1.96,.2,.15);
    if(i%4===0) beacon(part,0,25.5,0);
  });
  const core=group(hub,-2,24,0);
  tube(core,m.shell,0,2.6,0,6,7.55,5.18,32);
  band(core,4.46,6.37,1.04,m.windows);
  tube(core,m.dark,0,5.33,0,6.6,6.55,.62,32);
  ball(core,m.pearl,0,5.65,0,4.9,2.1,4.9);
  for (const [x,z,h,w] of [[-6,-2,18,1.9],[-3,-4,25,1.2],[5,-3,14,1.5],[7,3,9,.94]]) {
    truss(core,x,z,h,w,7);
    tube(core,m.metal,x,h+2,z,.045,.1,5,8);
    beacon(core,x,h+4.34,z,1.5);
    for(let j=1;j<4;j++) box(core,m.panel,x+w*.45,h*.54+j*1.55,z,.67,1.2,.5);
  }
  antenna(hub,4.8,24.9,6.4,.80);
  const lock=group(hub,4,0,26.4);
  box(lock,m.dark,0,3.67,0,12.9,7.54,5.95,.5);
  box(lock,m.shell,0,7.1,0,14.3,1.37,7.2,.22);
  box(lock,m.carbon,0,2.89,2.94,9,5.68,.56);
  for (const side of [-1,1]) {
    box(lock,m.panel,2.1*side,2.82,3.22,4.12,5.55,.13);
    box(lock,m.amber,4.89*side,2.96,3.05,.13,4.91,.1);
  }
  placard(lock,'TRQ  /  01',0,7.14,3.62,8.14,1.19);
  box(lock,m.white,0,6.16,3.2,9.1,.13,.15);
  seal(hub);
  site(hub,'静海指挥环','TRQ-01  /  CONTROL','上下两层环形观察廊统筹地面交通与轨道接驳。顶部天线独立俯仰，持续跟踪经过的中继器。',15,79,() => toggle('lights'),()=>state.lights?'全站照明已接通':'工作照明已关闭');
  return hub;
}

function tunnel(parent, from, to, radius=1.95) {
  const mid = V().addVectors(from,to).multiplyScalar(.5);
  const tubeGroup = group(parent,mid.x,mid.y,mid.z);
  const span = to.clone().sub(from);
  tubeGroup.quaternion.setFromUnitVectors(axisY,span.clone().normalize());
  const length = span.length();
  tube(tubeGroup,mats.shell,0,0,0,radius,radius,length,20);
  for (let j=0;j<=length;j+=3.5) {
    tube(tubeGroup,mats.gun,0,j-length/2,0,radius+.13,radius+.13,.45,20);
  }
  for (const sign of [-1,1]) {
    box(tubeGroup,mats.dark,sign*radius,0,0,.22,length,.65);
    box(tubeGroup,mats.amber,sign*(radius+.12),0,0,.068,length,.086);
  }
}
function dome(x,z,radius,habitat) {
  const shell = group(scene,x,0,z), m=mats;
  land.stamp(x,z,radius*1.51,radius*1.51);
  const deck = 2.75;
  tube(shell,m.dark,0,.91,0,radius+1,radius+2,1.85,64);
  tube(shell,m.shell,0,2.05,0,radius+.79,radius+1.06,1.08,64);
  tube(shell,m.gun,0,2.61,0,radius+.81,radius+.85,.24,64);
  ring(shell,m.silver,0,deck,0,radius+.1,.22,80);
  radial(shell,32,radius+.91,(section,i) => {
    box(section,i%4===0?m.orange:m.dark,0,1.5,.24,.61,2.7,.62).rotation.x=-.26;
    if(i%2===0) box(section,habitat?m.blue:m.amber,0,2.1,.04,radius*.135,.12,.23);
  });
  const crown=group(shell,0,deck,0);
  const glass=mesh(crown,new T.SphereGeometry(radius,72,32,0,TAU,0,Math.PI*.5),m.canopy);
  glass.scale.y=.80;
  const lattice=new T.IcosahedronGeometry(1,habitat?5:4).attributes.position;
  const edges=new Set();
  function point(i) {
    const v=V().fromBufferAttribute(lattice,i);
    return [v.x*radius,v.y*radius*.8,v.z*radius];
  }
  for(let i=0;i<lattice.count;i+=3) {
    for(let j=0;j<3;j++) {
      const a=point(i+j), b=point(i+(j+1)%3);
      if(a[1]<0 && b[1]<0) continue;
      if(a[1]<0 || b[1]<0) {
        const lower=a[1]<0?a:b, upper=a[1]<0?b:a;
        const f=-lower[1]/(upper[1]-lower[1]);
        for(let k=0;k<3;k++) lower[k]=lerp(lower[k],upper[k],f);
      }
      const key=a.map((v,k)=>Math.round((v+b[k])*1000)).join(',');
      if(edges.has(key) || Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<.01) continue;
      edges.add(key);
      beam(crown,m.metal,a,b,radius*.0051);
    }
  }
  tube(crown,m.shell,0,radius*.79,0,radius*.112,radius*.158,.6,24);
  ring(crown,m.amber,0,radius*.81,0,radius*.108,.07);
  if(habitat) {
    tube(crown,m.panel,0,.09,0,radius*.86,radius*.91,.2,64);
    ring(crown,m.amber,0,.24,0,radius*.73,.081);
    projectionTable(crown);
    const screens=bridgeConsole();
    radial(crown,12,8.9,(desk,i) => {
      box(desk,m.dark,0,.83,0,3.22,1.56,1.16,.15);
      box(desk,m.pearl,0,1.67,0,3.52,.2,1.85,.085);
      box(desk,m.carbon,0,2.39,.31,3.17,1.42,.29,.09).rotation.x=.19;
      const terminal=mesh(desk,new T.PlaneGeometry(2.97,1.22),screens,0,2.42,.152);
      terminal.rotation.order='XYZ';
      terminal.rotation.x=.19;
      terminal.rotation.y=Math.PI;
      box(desk,m.dark,0,1.79,-.41,2.32,.074,.68);
      for(let k=0;k<9;k++) {
        box(desk,k===8?m.amber:m.metal,(k-4)*.24,1.84,-.56,.188,.061,.22);
        box(desk,m.panel,(k-4)*.24,1.84,-.28,.19,.052,.18);
      }
      box(desk,m.blue,1.36,1.81,-.54,.16,.05,.078);
      box(desk,m.gun,0,.79,-1.94,1.4,.47,1.32,.17);
      box(desk,m.bone,0,1.55,-2.47,1.4,1.62,.31,.14);
      tube(desk,m.metal,0,.36,-1.89,.25,.53,.71,10);
      if(i%2===0) {
        box(desk,m.shell,0,1.63,4.28,3.7,3.31,1.12,.19);
        for(let j=0;j<4;j++) box(desk,m.dark,0,.57+j*.71,3.68,3.2,.47,.16);
      }
    });
    radial(crown,8,12.6,(leg,i) => {
      beam(leg,m.pearl,[0,0,0],[0,7.7,-2.6],.19);
      beam(leg,m.white,[0,7.7,-2.6],[0,9.01,-5.05],.105);
    });
    ring(crown,m.gun,0,9,0,7.6,.25);
    ring(crown,m.white,0,8.79,0,7.64,.093);
  } else {
    hydroponicBeds(crown,radius);
  }
  const light=new T.PointLight(habitat?0xffc087:0xffd192,1.8,radius*1.68,1.4);
  light.position.set(0,deck+radius*.45,0);
  shell.add(light);
  updates.push(() => {
    light.intensity=(habitat?state.lights:state.grow) ? 1.68 : 0;
    if(!habitat) m.grow.color.copy(color(0xffe3ad)).multiplyScalar(state.grow?2.95:.02);
  });
  land.stamp(x,z+radius,16,9,'warm',.56);
  seal(shell);
  site(shell,habitat?'栖居穹顶':'水培温室',habitat?'HAB-02  /  CREW':'BIO-03  /  HYDROPONICS',
    habitat?'穹顶下的环形工作台负责交接班和巡视调度。中央投影球旁留出了一条供值班机器人通行的环路。':'七排水培床共用回水总管。点击穹顶可切换植株上方的补光灯。',
    6,radius*2.92,habitat?null:()=>toggle('grow'),habitat?null:()=>state.grow?'补光阶段':'暗周期');
  return shell;
}

function pressureModule(parent,x,z,length,text,angle=0) {
  const unit=group(parent,x,0,z), m=mats;
  unit.rotation.y=angle;
  box(unit,m.dark,0,.72,0,9.1,1.44,length+.2,.37);
  tube(unit,m.shell,0,4.32,0,4.16,4.16,length,24).rotation.x=Math.PI/2;
  for(const side of [-1,1]) {
    ball(unit,m.panel,0,4.32,side*length*.5,4.14,4.14,1.9);
    box(unit,m.gun,side*3.59,3.24,0,1.14,3.55,length-.51);
    for(let i=-length/2+2;i<length/2;i+=3.15) {
      box(unit,m.dark,side*4.135,4.6,i,.39,1.69,2.35,.17);
      box(unit,i>1?m.amber:m.blue,side*4.36,4.59,i,.1,.92,1.8);
    }
  }
  for(let i=-length/2;i<=length/2;i+=length/4) {
    ring(unit,m.metal,0,4.32,i,4.18,.23,28).rotation.x=0;
  }
  box(unit,m.gun,0,8.35,0,3.73,.65,length-.83,.16);
  for(let i=0;i<6;i++) box(unit,m.metal,0,8.75,(i-2.5)*length*.123,3,.21,.58);
  tube(unit,m.dark,0,4.04,length/2+1.39,2.69,2.69,1.8,24).rotation.x=Math.PI/2;
  tube(unit,m.panel,0,4.04,length/2+2.33,2.26,2.26,.17,24).rotation.x=Math.PI/2;
  placard(unit,text,0,4.31,length/2+2.43,3.58,1.15);
  land.stamp(x,z,9,length*.82,'ao',.87,-angle);
  return unit;
}
function buildDistricts() {
  commandRing();
  dome(-49,17,16.5,true);
  dome(-78,8,11,false);
  const district=group(scene);
  for(const [x,z,len,text,a] of [[-71,-17,18,'LAB 04',-.12],[-53,-28,23,'MED 06',-.17],[-87,-18,16,'H2O',-.10],[-30,25,15,'HAB 07',.02],[-67,32,14,'HAB 05',-.72]]) {
    pressureModule(district,x,z,len,text,a);
  }
  for(const [x,z,dx,dz] of [[-13,-20,-49,17],[-49,17,-78,8],[-78,8,-71,-17],[-53,-28,-13,-20],[-53,-28,-87,-18],[-49,17,-67,32],[-49,17,-30,25],[-30,25,-18,1]]) {
    const start=V(x,3.23,z), end=V(dx,3.23,dz);
    const axis=end.clone().sub(start).normalize();
    function setback(px,pz) {
      if(px===-49 && pz===17) return 15.3;
      if(px===-78 && pz===8) return 9.88;
      if(px===-13 && pz===-20) return 22;
      return 0;
    }
    start.addScaledVector(axis,setback(x,z));
    end.addScaledVector(axis,-setback(dx,dz));
    tunnel(district,start,end);
  }
  seal(district);
  const research = site(district,'联合科研区','LAB-04  /  MED-06','封闭的连廊把水循环站、样本舱、诊疗舱和温室接在同一条加压通道上。',7,57);
  research.anchor=V(-70,5,-18);
  const ridge=group(scene);
  for (const [x,z,s] of [[-96,0,2.25],[-87,24,1.4],[26,-7,1.87],[18,-3,1.05],[-102,-33,1.34]]) {
    antenna(ridge,x,0,z,s);
    land.stamp(x,z,4*s,3*s);
  }
  seal(ridge);
  const comm=site(ridge,'深空测控阵列','COM-05  /  RELAY','主碟跟踪高轨中继，短基线天线组交替扫过着陆走廊。',8,42);
  comm.anchor=V(26,5,-7);
}

function tank(parent,x,z,radius,height) {
  const vessel=group(parent,x,0,z), m=mats;
  const r=radius;
  tube(vessel,m.dark,0,.59,0,r*1.11,r*1.25,1.18,20);
  tube(vessel,m.shell,0,height/2+.67,0,r,r,height,24);
  ball(vessel,m.pearl,0,height+.64,0,r,r*.51,r);
  for (const h of [.09,.23,.74,.97]) {
    tube(vessel,h===.74?m.orange:m.metal,0,.7+height*h,0,r+.045,r+.045,h===.74?.52:.19,24);
  }
  tube(vessel,m.gun,0,height+.58+r*.53,0,r*.35,r*.4,.5,16);
  for(const side of [-1,1]) box(vessel,m.metal,side*.42,height*.5+.6,r+.17,.081,height,.074);
  for(let i=1;i<height;i+=.58) box(vessel,m.gun,0,i,r+.2,.87,.06,.06);
  beam(vessel,m.bronze,[r+.35,.4,0],[r+.35,height+1.1,0],.14);
  beam(vessel,m.bronze,[r+.35,height+1,0],[0,height+1,0],.14);
}
function solarFarm(x,z,rows,cols,angle) {
  const field=group(scene,x,0,z), m=mats;
  field.rotation.y=angle;
  const hinges=[];
  for(let j=0;j<rows;j++) {
    const pz=(j-(rows-1)/2)*7.9;
    const axle=joint(field,0,2.74,pz);
    hinges.push(axle);
    for(let i=0;i<cols;i++) {
      const px=(i-(cols-1)/2)*9.93;
      box(axle,m.metal,px,0,0,9.72,.23,6.43);
      box(axle,m.solar,px,.15,0,9.55,.1,6.23);
      for(const side of [-1,1]) {
        const foot=px+side*3.4;
        box(axle,m.metal,px+side*1.59,.21,0,.079,.071,6.42);
        box(field,m.gun,foot,1.02,pz,.29,3.13,.4);
        beam(field,m.metal,[foot,.03,pz-1.54],[foot,2.47,pz],.12);
        tube(field,m.bronze,foot,2.54,pz,.28,.28,.78,12).rotation.z=Math.PI/2;
      }
    }
    seal(axle);
  }
  let tilt=-.61;
  let collection=0;
  updates.push((t,dt)=>{
    const sunAngle=(state.day-.25)*TAU;
    const altitude=Math.sin(sunAngle);
    const localZ=Math.cos(sunAngle)*(.286*Math.sin(angle)-.958*Math.cos(angle));
    const target=altitude>0 ? clamp(Math.atan2(localZ,altitude),-.68,.68) : -.08;
    tilt+=clamp(target-tilt,-.3*dt,.3*dt);
    for(const axle of hinges) axle.rotation.x=tilt;
    collection=altitude>0 ? Math.max(0,Math.cos(tilt)*altitude+Math.sin(tilt)*localZ) : 0;
  });
  seal(field);
  land.stamp(x,z,cols*6,rows*5,'ao',.56,-angle);
  site(field,'光伏翼阵','PWR  /  SOLAR','每排光伏板绕共轴支架跟踪太阳，日落后收平。余电储存起来，供月夜的生命保障系统使用。',3,57,null,
    ()=>'倾角 '+Math.round(tilt*360/TAU)+'°  ·  相对受光 '+Math.round(collection*100)+'%');
}
function hangar(x,z,angle,sign) {
  const hall=group(scene,x,0,z),m=mats;
  hall.rotation.y=angle;
  box(hall,m.gun,0,4.5,0,26,9,17,.91);
  box(hall,m.shell,0,9.34,0,27.3,1.74,18.52,.72);
  for(const side of [-1,1]) {
    box(hall,m.panel,side*11.7,4.5,0,3.5,9.2,18.3,.52);
    box(hall,m.orange,side*11.63,5.86,9.24,3.03,.71,.22);
    for(let i=-3;i<=3;i++) box(hall,m.dark,side*13.4,4.85,i*2.55,.38,8,.5);
    for(let i=0;i<4;i++) box(hall,m.gun,side*8.2,10.3,-6+i*3.8,7.7,.58,3.11,.14);
  }
  for(let i=0;i<2;i++) {
    const px=i?5:-5;
    box(hall,m.carbon,px,3.98,8.41,9.46,7.41,.48);
    for(let j=0;j<12;j++) box(hall,m.panel,px,.61+j*.56,8.71,8.97,.505,.27);
    box(hall,m.white,px,7.95,9.03,8.95,.19,.32);
    box(hall,m.amber,px-4.68,3.9,8.9,.072,7.08,.11);
  }
  placard(hall,sign,0,9.37,9.35,10.4,1.47);
  for(let i=0;i<9;i++) box(hall,m.metal,0,10.29,i*1.76-7,6,.27,.68);
  land.stamp(x,z,20,16);
  land.stamp(x,z+10,15,7,'cool',.69);
  return seal(hall);
}
const cargoPort={x:-55,z:-92};
function industrialZone() {
  const m=mats;
  const refinery=group(scene,-36,0,-55);
  for(let i=0;i<6;i++) tank(refinery,(i%3)*8-8,Math.floor(i/3)*9,3.25,8+(i%2)*3);
  for(let i=0;i<3;i++) {
    const height=21+i*4;
    const stack=group(refinery,18+i*6,0,0);
    tube(stack,m.gun,0,height*.5,0,1.76,2.52,height,24);
    for(let j=0;j<5;j++) {
      tube(stack,m.metal,0,2+j*height*.19,0,2.82,2.84,.37,24);
      box(stack,j%2?m.amber:m.blue,0,2.25+j*height*.19,2.16,1.05,.2,.24);
    }
    tube(stack,m.shell,0,height,0,1.81,1.83,2.4,24);
    beacon(stack,0,height+1.64,0,1.26);
    for(let j=0;j<4;j++) beam(stack,m.bronze,[j*.54-1,1,2.53],[j*.54-1,height-1,2.09],.13);
  }
  for(let j=0;j<4;j++) beam(refinery,m.silver,[-12,1.85+j*.41,5.22],[42,1.85+j*.41,5.22],.17);
  land.stamp(-29,-52,41,14);
  seal(refinery);
  site(refinery,'制氧与储能站','O₂  /  ISRU','运抵的月壤进入预处理线。分离塔连接低温储罐，回收的氧进入生命保障与飞行补给管网。',10,63,null,
    ()=>'已接收 '+oreDelivery.batches+' 批月壤  ·  '+(oreDelivery.unloading?'正在卸料':'等待下一班列车'));
  const depot=hangar(54,8,-.16,'07   LOGISTICS');
  site(depot,'重型维修库','BAY 07  /  GARAGE','大型气闸接收月面车，屋顶换热器带走维护区的热量。点击车库调度巡视车。',5,48,()=>toggle('patrol'));
  const port=hangar(cargoPort.x,cargoPort.z,.18,'09   FREIGHT');
  const rooftop=group(port,0,10.22,0);
  runway(rooftop,7.7,'09');
  seal(rooftop);
  site(port,'货运空港','CARGO  /  09','自动货船沿外环补给各处前哨，点击可调度下一次运输。',6,53,() => jump.dispatchCargo());
  const tanks=group(scene,84,0,0);
  for(let i=0;i<6;i++) tank(tanks,(i%3)*6.3-6.3,Math.floor(i/3)*7,2.63,9+(i%3)*1.42);
  seal(tanks);
  land.stamp(84,4,17,12);
  site(tanks,'低温补给站','LQ  /  12','独立的低温储罐通过隔热管桥为停机坪补给。高位阀组和检修梯沿罐壁排列。',6,41);
  solarFarm(-99,-77,3,5,-.17);
  solarFarm(-82,91,3,6,.16);
  solarFarm(86,90,3,5,-.24);
  solarFarm(6,-102,3,8,.09);

  // Survey masts and small modular outposts carry the industrial scale to the foothills.
  const outer=group(scene);
  for(let i=0;i<19;i++) {
    const a=(i+.35)*TAU/19;
    const r=random(165,249);
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    if (z>74 && Math.abs(x)<137) continue;
    const outpost=group(outer,x,land.elevation(x,z)-1.4,z);
    outpost.rotation.y=random(-.38,.38);
    const count=Math.floor(random(3,8));
    for(let j=0;j<count;j++) {
      const px=j*7, pz=random(-8,8), height=random(6,14);
      box(outpost,m.gun,px,(height-9)/2,pz,6.62,height+9,12.86);
      box(outpost,m.panel,px,height,pz,6.9,1.32,13.8);
      for(const side of [-1,1]) {
        box(outpost,m.metal,px+side*2.72,height*.44,pz+6.57,.38,height+2,.53);
        box(outpost,m.gun,px+side*2.44,height*.51,pz+6.83,.29,height,.39);
      }
      for(let k=0;k<5;k++) box(outpost,m.metal,px,height-2.93-k*.48,pz+6.52,4.53,.23,.39);
      if(j%2===0) {
        tube(outpost,m.gun,px,height+1.87,pz,.18,.32,3.7,8);
        box(outpost,m.blue,px,height+3.83,pz,.19,.22,.19);
      }
      for(let n=0;n<4;n++) box(outpost,n%3?m.metal:m.dark,px,height+.98,pz-5+n*3.3,5.94,.84,2.61);
      for(let k=0;k<4;k++) box(outpost,k%3?m.amber:m.blue,px-2.31+k*1.54,height-1.25,pz+6.46,1.1,.38,.12);
    }
    const h=random(18,42);
    truss(outpost,0,-7,h,2.6,8,m.gun);
    beacon(outpost,0,h+.5,-7,2);
    for(let k=0;k<4;k++) tube(outpost,m.shell,-5.6,1.8,k*5,2.2,2.2,18.6,12);
  }
  seal(outer);
}

function buildRoutes() {
  const m=mats, markers=group(scene);
  const waypoints=[[-83.4,0,48],[-79,0,52.8],[-70,0,54],[-37,0,53],[-7,0,54],[30,0,49],[61,0,42],[78,0,25],[100,0,8],[96,0,-29],[73,0,-53],[22,0,-61],[21,0,-41],[32,0,-29],[32,0,-10],[14,0,7],[-9,0,17],[-16,0,37],[-41,0,42],[-70,0,43.9],[-78,0,43.2]];
  const road = new T.CatmullRomCurve3(waypoints.map(p=>V(...p)),true);
  road.arcLengthDivisions=900;
  const ctx=land.ctx;
  for(const [offset,width,tone] of [[0,7.05,'rgba(0,0,0,.26)'],[-1.55,.78,'rgba(0,0,0,.42)'],[1.55,.78,'rgba(0,0,0,.42)']]) {
    ctx.beginPath();
    for(let i=0;i<=560;i++) {
      const point=road.getPointAt(i/560), t=road.getTangentAt(i/560);
      ctx.lineTo(point.x+t.z*offset, point.z-t.x*offset);
    }
    ctx.strokeStyle=tone;
    ctx.lineWidth=width;
    ctx.stroke();
  }
  for(let i=0;i<58;i++) {
    const point=road.getPointAt(i/58), t=road.getTangentAt(i/58);
    for(const side of [-1,1]) {
      const x=point.x+side*t.z*3.75,z=point.z-side*t.x*3.75;
      tube(markers,m.dark,x,.32,z,.11,.19,.64,8);
      tube(markers,i%4?m.blue:m.amber,x,.67,z,.12,.12,.2,8);
      if(i%3===0) land.stamp(x,z,2.6,2.6,'cool',.39);
    }
  }
  for(const [x,z,h] of [[-62,33,8],[-23,34,8],[19,35,8],[49,23,9],[40,-10,12],[84,-9,11],[-92,19,10],[0,11,8],[-29,-43,12],[70,17,8],[-58,61,8],[40,68,9],[-6,71,9]]) {
    const post=group(markers,x,0,z);
    tube(post,m.metal,0,h*.5,0,.093,.23,h,8);
    tube(post,m.gun,0,.8,0,.4,.55,1.64,8);
    box(post,m.gun,0,h,0,2.76,.45,.63);
    for(const side of [-1,1]) box(post,m.white,.62*side,h-.1,.31,.96,.4,.33).rotation.x=.52;
    land.stamp(x,z+2,8,7,'cool',.61);
  }
  seal(markers);
  return road;
}

// The bridge displays read the same clock and trajectories as the exterior.
function bridgeConsole() {
  const map = paint(640,256,()=>{});
  const c = map.image.getContext('2d');
  const material = lit(0xc9eeff,1.65);
  material.map = map;
  let lastUpdate = -10;
  updates.push(t=>{
    if(t-lastUpdate<.24 || (lastUpdate>=0 && camera.position.distanceToSquared(V(-49,6,17))>3200)) return;
    lastUpdate=t;
    c.fillStyle='#071824';
    c.fillRect(0,0,640,256);
    c.strokeStyle='#194658';
    c.lineWidth=1;
    for(let j=0;j<12;j++){
      c.beginPath();
      c.moveTo(j*41+210,57);
      c.lineTo(j*41+210,222);
      c.stroke();
    }
    for(let j=0;j<6;j++) {
      c.beginPath();
      c.moveTo(210,58+j*32);
      c.lineTo(624,58+j*32);
      c.stroke();
    }
    c.strokeStyle='#437887';
    c.beginPath();
    for(let r=18;r<88;r+=21) {
      c.moveTo(110+r,139);
      c.arc(110,139,r,0,TAU);
    }
    c.moveTo(110,53);c.lineTo(110,223);c.moveTo(24,139);c.lineTo(196,139);
    c.stroke();
    for(const vessel of jump.vessels) {
      const p=vessel.position;
      c.fillStyle='#ffc17a';
      c.fillRect(107+p.x*.153,136+p.z*.153,6,6);
    }
    const a=t*.72;
    c.strokeStyle='#75ebda';
    c.lineWidth=2;
    c.beginPath();c.moveTo(110,139);c.lineTo(110+81*Math.cos(a),139+81*Math.sin(a));c.stroke();
    for(let j=0;j<2;j++) {
      c.beginPath();
      c.strokeStyle=j?'#e7b378':'#96dbea';
      for(let k=0;k<208;k++) {
        const u=k*.045+t*.24;
        c.lineTo(210+k*2,106+j*70+Math.sin(u+j)*23+Math.sin(u*3.2)*8+Math.sin(21*u)*3);
      }
      c.stroke();
    }
    c.fillStyle='#baeafa';
    c.font='bold 18px Consolas,monospace';
    c.fillText('TRQ  /  ORBITAL TRACKING',17,28);
    c.fillText('ALT  '+flight.height.toFixed(1)+' M',432,28);
    c.fillStyle='#69acae';
    c.font='14px Consolas,monospace';
    c.fillText('RELAY  /  03',54,245);
    c.fillText('FLIGHT MET  '+flight.elapsed.toFixed(1).padStart(5,'0')+' S',215,245);
    c.fillText('SURFACE   '+Math.floor(state.day*1440)+' MIN',454,245);
    map.needsUpdate=true;
  });
  return material;
}
function projectionTable(parent) {
  const m=mats;
  tube(parent,m.dark,0,.95,0,2.59,2.16,1.74,64);
  tube(parent,m.metal,0,1.78,0,3.23,2.6,.41,72);
  tube(parent,m.carbon,0,2.03,0,3.21,3.23,.19,72);
  ring(parent,m.blue,0,2.02,0,3.23,.033,96);
  for(const radius of [1.29,1.51,2.43,2.89]) ring(parent,m.display,0,2.14,0,radius,.013,96);
  radial(parent,96,2.7,(tick,i)=>box(tick,i%8?m.metal:m.amber,0,2.144,0,.03,.02,i%8?.12:.28));
  radial(parent,12,2.96,(block,i)=>{
    box(block,m.gun,0,1.65,0,.49,.64,.43,.055);
    box(block,i%3?m.display:m.amber,0,1.78,.228,.28,.058,.04);
  });
  const globe=joint(parent,0,4.28,0);
  const uniforms={earth:{value:assets.earth},clock:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 tex;
      varying float facing;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        facing=dot(normalMatrix*normal,normalize(-p.xyz));
        tex=uv;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D earth;
      uniform float clock;
      varying vec2 tex;
      varying float facing;
      void main(){
        vec3 rgb=texture2D(earth,tex).rgb;
        float land=1.-smoothstep(.035,.21,rgb.b-rgb.r);
        vec2 grid=abs(fract(tex*vec2(36.,18.)+.5)-.5);
        float line=1.-smoothstep(.009,.037,min(grid.x,grid.y));
        float scan=.5+.5*sin(tex.y*500.-clock*3.);
        float rim=pow(1.-max(0.,facing),2.6);
        vec3 hue=mix(vec3(.006,.055,.096),vec3(.084,.62,.74),land);
        vec3 signal=hue*(.5+.5*scan)+vec3(.09,.48,.65)*(line*.6+rim*2.);
        gl_FragColor=vec4(signal,.81);
      }`
  });
  mesh(globe,new T.SphereGeometry(1.42,80,56),material);
  const orbitTracks=[];
  for(let i=0;i<3;i++) {
    const pivot=joint(parent,0,4.28,0);
    pivot.rotation.z=[.24,-.42,.79][i];
    pivot.rotation.x=.21*i;
    const orbit=joint(pivot);
    ring(orbit,i===1?m.amber:m.display,0,0,0,1.72+i*.11,.007,96);
    ball(orbit,i===1?m.amber:m.blue,1.72+i*.11,0,0,.052);
    orbitTracks.push(orbit);
  }
  const light=new T.PointLight(0x50cafb,1.65,9.5,1.5);
  light.position.set(0,3.51,0);
  parent.add(light);
  updates.push(t=>{
    uniforms.clock.value=t;
    globe.rotation.y=-1.89+t*.085;
    globe.rotation.z=.16;
    globe.visible=state.lights;
    light.intensity=state.lights?1.38+.17*Math.sin(t*1.84):0;
    orbitTracks.forEach((orbit,i)=>{orbit.rotation.y=t*(.66-.13*i)+2.7*i;});
  });
}

function serviceInfrastructure() {
  const m=mats;
  const plant=group(scene);
  // The liquid feed clears the rover lane and descends inside the pad perimeter.
  for(let i=0;i<3;i++) {
    const z=-20.8-i*.77;
    cable(plant,[[7,4.2,z],[16,4.2,z],[19,5.8,z],[22,7.72,z],[36.8,7.72,z],[38.6,6.3,z],[39,.8,z],[44,.76,z]],.24,i===1?m.bronze:m.metal);
  }
  for(const x of [20,38.4]) {
    truss(plant,x,-21.5,7.06,1.22,4,m.gun);
    box(plant,m.metal,x,7.16,-21.5,1.72,.49,3.05);
    box(plant,m.amber,x,7.17,-19.94,.74,.11,.09);
  }
  for(let i=0;i<13;i++) {
    const x=21.75+i*1.22;
    box(plant,m.dark,x,7.42,-21.55,.16,.14,2.59);
    for(const side of [-1,1]) box(plant,m.gun,x,7.72,-21.55+side*1.06,.16,.78,.12);
  }
  // Closed-loop surface plumbing, instrument bays and insulated runs.
  for(const [x,z,length,angle] of [[-54,-8,18,-.19],[-70,-3,18,.21],[73,-18,17,-.33],[81,-18,20,-.51],[-44,31,16,-1.58],[18,60,24,1.48]]) {
    const network=group(plant,x,0,z);
    network.rotation.y=angle;
    for(let i=0;i<3;i++) {
      const pipeX=(i-1)*.63;
      const end=length*.5;
      cable(network,[[pipeX,-.28,-end],[pipeX,.78,-end+.48],[pipeX,.83,-end+2],[pipeX,.83,0],[pipeX,.83,end-2],[pipeX,.78,end-.48],[pipeX,-.28,end]],.21,i===1?m.bronze:m.silver);
      for(let j=-end+2;j<end-1;j+=3.45) tube(network,m.dark,pipeX,.84,j,.26,.26,.22,10).rotation.x=Math.PI/2;
    }
    for(let j=-length/2+2;j<length/2-1;j+=3.45) box(network,m.gun,0,.34,j,2.28,.68,.47);
    box(network,m.panel,0,.86,0,2.76,1.7,1.55,.19);
    box(network,m.dark,0,1.71,0,2.53,.19,1.37);
    for(let j=0;j<6;j++) box(network,m.metal,(j-2.5)*.34,1.84,0,.14,.13,1.18);
    land.stamp(x,z,3.4,length*.64,'ao',.74,-angle);
  }
  for(const [x,z,a] of [[-59,37,.18],[-80,-34,.19],[-41,59,.38],[21,36,-.33],[71,9,.12],[92,-13,-.51],[-20,-60,.05]]) {
    const bay=group(plant,x,0,z);
    bay.rotation.y=a;
    box(bay,m.dark,0,.21,0,6.84,.42,4.74);
    for(let i=0;i<3;i++){
      const px=i*2.07-2.07;
      box(bay,i===1?m.bone:m.panel,px,1.52,0,1.96,2.33,3.66,.16);
      box(bay,m.gun,px,1.44,1.82,1.66,1.86,.18,.07);
      box(bay,m.amber,px,2.13,1.92,1.11,.089,.06);
      for(let j=0;j<5;j++) box(bay,m.metal,px,.77+j*.232,1.95,1.32,.073,.19);
      tube(bay,m.gun,px,2.8,0,.65,.7,.26,16);
      ring(bay,m.metal,px,2.98,0,.53,.05,18);
    }
    land.stamp(x,z,6.1,4.87);
  }
  const gallery=group(plant,-13,0,-20);
  radial(gallery,40,23.1,(section,i)=>{
    box(section,m.dark,0,10.54,1.14,3.07,.66,.57);
    for(let j=0;j<5;j++) box(section,m.metal,(j-2)*.48,10.52,1.48,.16,.59,.25);
    if(i%5!==0) {
      box(section,m.gun,0,3.49,4.65,3.02,1.64,1.04);
      for(let j=0;j<5;j++) box(section,m.metal,0,2.96+j*.25,5.28,2.69,.077,.36);
    }
    if(i%2===0) {
      box(section,m.panel,0,19.92,-2.56,2.19,.79,1.34).rotation.x=.36;
      box(section,m.dark,0,20.31,-2.47,1.8,.16,1.06).rotation.x=.36;
      for(let j=0;j<6;j++) box(section,m.metal,(j-2.5)*.267,20.43,-2.42,.12,.14,1.05).rotation.x=.36;
    }
  });
  ring(gallery,m.gun,0,12.09,0,22.41,.15,96);
  ring(gallery,m.metal,0,11.82,0,22.61,.095,96);
  for(const [x,z,r] of [[-49,17,16.5],[-78,8,11]]) {
    const hub=group(plant,x,0,z);
    radial(hub,24,r+.97,(panel,i)=>{
      if(i%3===0) return;
      box(panel,m.dark,0,1.08,.52,1.98,1.34,.87,.11);
      box(panel,m.metal,0,1.17,1.02,1.67,.89,.14);
      for(let n=0;n<4;n++) box(panel,m.gun,0,.92+n*.18,1.15,1.45,.074,.2);
    });
  }
  seal(plant);
  // Rows of buried power and water services change the surface's wear and colour.
  const ctx=land.ctx;
  ctx.save();
  for(const [x,z,w,h] of [[-13,11,16,6],[53,21,26,7],[0,38,24,5],[-6,64,21,7],[74,-9,11,6]]) {
    ctx.fillStyle='#00000055';
    ctx.fillRect(x-w/2,z-h/2,w,h);
    ctx.strokeStyle='#00000062';
    ctx.lineWidth=.17;
    for(let k=0;k<=w;k+=2.35) ctx.strokeRect(x-w/2+k,z-h/2,2.21,h);
    for(const side of [-1,1]) {
      ctx.fillStyle='#00000073';
      for(let k=0;k<w-1;k+=2) ctx.fillRect(x-w/2+k,z+(h*.5-.28)*side,1.22,.23);
    }
  }
  ctx.restore();
  land.uniforms.imprint.value.needsUpdate=true;
}

function hydroponicBeds(crown,radius) {
  const m=mats;
  const leafMap=paint(128,256,(ctx,w,h)=>{
    const gradient=ctx.createLinearGradient(0,0,0,h);
    gradient.addColorStop(0,'#f7ffc7');
    gradient.addColorStop(.6,'#c6dfb6');
    gradient.addColorStop(1,'#586d49');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#ecffc9b5';
    ctx.lineWidth=2.3;
    ctx.beginPath();
    ctx.moveTo(64,256);
    ctx.lineTo(64,8);
    ctx.stroke();
    for(const side of [-1,1]) for(let i=0;i<12;i++) {
      const y=242-17.6*i;
      ctx.lineWidth=1.3;
      ctx.strokeStyle='#feffce67';
      ctx.beginPath();
      ctx.moveTo(64,y);
      ctx.bezierCurveTo(64+side*23,y-7,64+side*43,y-17,64+side*62,y-36);
      ctx.stroke();
    }
  });
  function leafGeometry(across,along) {
    const leafShape=new T.PlaneGeometry(.33,.76,across,along);
    const p=leafShape.attributes.position;
    for(let i=0;i<p.count;i++) {
      const h=p.getY(i)+.38;
      const u=h/.76;
      const r=p.getX(i)/.165;
      const x=p.getX(i)*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.43)*(.74+u*.53);
      const ripple=.021*r*r*Math.sin(u*26+r);
      p.setXYZ(i,x+.034*u*u,h*(.98-.24*u)+ripple,.46*u*u+Math.abs(x)*.4+ripple);
    }
    leafShape.computeVertexNormals();
    return leafShape;
  }
  const leafMat=pbr(0xffffff,.02,.71,{map:leafMap,side:T.DoubleSide,emissiveMap:leafMap});
  const greenery=new T.InstancedMesh(leafGeometry(4,9),leafMat,7*2*15*7);
  greenery.castShadow=greenery.receiveShadow=true;
  const leaf=new T.Object3D();
  let index=0;
  for(let row=-3;row<=3;row++) {
    const px=row*radius*.213;
    const length=Math.sqrt(radius*radius-px*px)*1.43;
    box(crown,m.gun,px,.62,0,radius*.17,1.23,length);
    box(crown,m.dark,px,1.19,0,radius*.157,.24,length-.34);
    for(let j=0;j<15;j++) for(const side of [-1,1]) {
      const z=length*((j+.5)/15-.5);
      const x=px+side*.37;
      tube(crown,m.bone,x,1.29,z,.252,.226,.14,16);
      tube(crown,m.green,x,1.362,z,.211,.21,.02,16);
      const size=random(.56,1.1);
      for(let k=0;k<7;k++) {
        leaf.position.set(x,1.32,z);
        leaf.rotation.set(random(-.41,.56),k*2.39+random(-.42,.42),random(-.22,.22),'YXZ');
        leaf.scale.set(size,random(.66,1.17)*size,size);
        leaf.updateMatrix();
        greenery.setMatrixAt(index,leaf.matrix);
        greenery.setColorAt(index++,color([0x72a447,0x648c32,0x4b8330,0x95b959,0x8eae42][Math.floor(random(0,5))]));
      }
    }
    for(const side of [-1,1]) {
      box(crown,m.metal,px+side*.87,1.22,0,.13,.17,length);
      beam(crown,m.bronze,[px+side*.77,1.34,-length*.49],[px+side*.77,1.34,length*.49],.043);
      beam(crown,m.metal,[px,.6,side*(length/2-.42)],[px,3.41,side*(length/2-.42)],.064);
      box(crown,m.gun,px,2.92,side*(length/2-.42),.67,.24,.22);
    }
    box(crown,m.gun,px,3.42,0,.33,.13,length);
    box(crown,m.grow,px,3.34,0,.22,.049,length);
    box(crown,m.bronze,px,.46,length*.5,.91,.18,.25);
    placard(crown,'BIO  0'+(row+4),px,.89,length*.5+.013,1.24,.39);
  }
  const distant=new T.InstancedMesh(leafGeometry(2,3),leafMat,greenery.count);
  distant.instanceMatrix=greenery.instanceMatrix;
  distant.instanceColor=greenery.instanceColor;
  distant.receiveShadow=distant.castShadow=true;
  const crop=new T.LOD();
  crop.addLevel(greenery,0);
  crop.addLevel(distant,58);
  crown.add(crop);
  const scanner=joint(crown,0,2.84,0);
  box(scanner,m.panel,0,0,0,15.85,.12,.2);
  for(let row=-3;row<=3;row++) {
    const x=row*radius*.213;
    box(scanner,m.dark,x,-.07,0,.87,.24,.42,.06);
    box(scanner,m.mint,x,-.2,0,.65,.039,.16);
    box(scanner,m.bone,x,.079,0,.78,.056,.33);
    for(let i=-2;i<=2;i++) box(scanner,m.metal,x+i*.128,-.02,.213,.067,.055,.013);
    for(const side of [-1,1]) {
      tube(scanner,m.dark,x+side*.27,-.198,.1,.071,.085,.076,12);
      ball(scanner,m.blue,x+side*.27,-.24,.1,.048,.031,.048);
    }
  }
  seal(scanner);
  for(const side of [-1,1]) {
    beam(crown,m.metal,[side*7.77,2.84,-5.8],[side*7.77,2.84,5.8],.08);
    for(const z of [-5.8,5.8]) beam(crown,m.gun,[side*7.77,.03,z],[side*7.77,2.84,z],.11);
  }
  const leafTint=color(0x8ed246);
  let scanTime=0;
  updates.push((t,dt)=>{
    if(state.grow) scanTime+=dt;
    scanner.position.z=Math.sin(scanTime*.239)*5.36;
    leafMat.emissive.copy(leafTint).multiplyScalar(state.grow ? .083 : .002);
  });
}
