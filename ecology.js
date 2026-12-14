// A vertical transfer vehicle, articulated umbilicals and independent orbital traffic.
function plume(parent,x,y,z,radius,length) {
  const shape=new T.CylinderGeometry(radius*.84, radius*1.57,length,32,1,true);
  shape.translate(0,-length*.5,0);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{clock:{value:0}},
    vertexShader:`
      varying vec2 vTex;
      void main(){
        vTex=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vTex;
      uniform float clock;
      void main(){
        float strength=pow(clamp(vTex.y,0.,1.),2.81);
        float wave=.83+.17*sin(vTex.x*69.+clock*31.+vTex.y*14.);
        vec3 fire=mix(vec3(.046,.34,1.),vec3(.82,1.06,1.46),pow(strength,1.64));
        gl_FragColor=vec4(fire*(.7+1.5*strength),strength*wave);
      }`
  });
  const jet=mesh(parent,shape,material,x,y,z);
  jet.userData.joint=true;
  updates.push(t => {material.uniforms.clock.value=t;});
  return jet;
}
function runway(parent,radius,code) {
  const m=mats;
  tube(parent,m.gun,0,.34,0,radius,radius+1,.68,64);
  tube(parent,m.dark,0,.77,0,radius-.46,radius-.26,.22,64);
  const paintMap=paint(1024,1024,(ctx,w,h) => {
    ctx.translate(w/2,h/2);
    ctx.fillStyle='#373f46';
    ctx.fillRect(-512,-512,w,h);
    for(let i=0;i<14;i++) for(let j=0;j<14;j++) {
      const value=Math.round(random(65,82));
      ctx.fillStyle='rgb('+value+','+(value+4)+','+(value+7)+')';
      ctx.fillRect(i*74-515,j*74-515,72,72);
    }
    for(let i=0;i<40000;i++) {
      ctx.fillStyle=random()<.5?'#15191b23':'#969c972c';
      ctx.fillRect(random(-512,512),random(-512,512),random(1,5),random(1,5));
    }
    ctx.strokeStyle='#dfdccd';
    ctx.lineWidth=6;
    for(const radius of [299,443,456]) {
      ctx.beginPath();
      ctx.arc(0,0,radius,0,TAU);
      ctx.stroke();
    }
    ctx.fillStyle='#d9a462';
    for(let i=0;i<80;i++) {
      ctx.rotate(TAU/80);
      ctx.fillRect(-11,383,22,42);
    }
    ctx.font='bold 135px Arial';
    ctx.textAlign='center';
    ctx.fillStyle='#d9d6c8';
    ctx.fillText(code,0,46);
  });
  const surface=mesh(parent,new T.CircleGeometry(radius-.53,72),pbr(0xffffff,.31,.76,{map:paintMap}),0,.895,0);
  surface.rotation.x=-Math.PI/2;
  radial(parent,36,radius-.4,(marker,i) => {
    box(marker,m.metal,0,.82,0,.94,.28,.47);
    box(marker,i%3===0?m.amber:m.blue,0,1.05,0,.61,.19,.25);
  });
  if(!parent.position.y) land.stamp(parent.position.x,parent.position.z,radius*1.55,radius*1.55);
}
function launchComplex() {
  const m=mats;
  const pad=group(scene,57,0,-32);
  runway(pad,20,'01');
  const tower=group(pad,10,0,-4.8);
  truss(tower,0,0,43,5.6,11,m.metal);
  box(tower,m.dark,0,19.8,0,2.86,39.6,2.86);
  for(let i=0;i<12;i++) {
    box(tower,m.panel,0,i*3.38+1.83,0,3.14,2.98,3.15);
    box(tower,i%3?m.blue:m.amber,0,i*3.38+2.91,1.61,2.35,.16,.21);
  }
  for(const side of [-1,1]) {
    tube(tower,m.bronze,side*1.77,20.55,2,.19,.19,41.1,12);
    tube(tower,m.metal,side*2.56,23,-2.56,.098,.098,46,10);
    beacon(tower,side*2.56,46.5,-2.56,1.55);
  }
  const bridges=[];
  for (const height of [12,26,37]) {
    box(tower,m.gun,0,height-.65,0,7.3,1.15,6.96);
    box(tower,m.orange,0,height-.1,0,7.5,.31,7.08);
    const arm=joint(tower,-2.6,height,1.37);
    box(arm,m.dark,-2.72,.2,0,5.81,.44,2.56);
    box(arm,m.bone,-2.72,2,0,5.81,.29,2.42);
    for(const side of [-1,1]) for(let i=0;i<5;i++) {
      beam(arm,m.gold,[-1.1*i,.26,side],[-1.1*(i+1),1.94,side],.11);
      beam(arm,m.gold,[-1.1*i,1.94,side],[-1.1*(i+1),.26,side],.093);
    }
    box(arm,m.white,-2.7,.23,1.33,4.8,.11,.08);
    bridges.push(seal(arm));
  }
  for(const side of [-1,1]) {
    const mast=truss(pad,side*13.8,-10,26,1.5,9,m.gun);
    tube(mast,m.metal,0,29,0,.048,.13,7,10);
    beacon(mast,0,32.5,0,1.65);
  }
  const ship=joint(pad,0,.91,0);
  tube(ship,m.carbon,0,5.8,0,4.47,4.86,5.5,48);
  tube(ship,m.shell,0,19.2,0,4.32,4.58,24.1,64);
  tube(ship,m.dark,0,32.02,0,4.3,4.33,2.14,64);
  tube(ship,m.pearl,0,35.1,0,4.03,4.31,4.47,64);
  tube(ship,m.glass,0,38.18,0,3.77,4.06,1.88,64);
  tube(ship,m.shell,0,40.21,0,3.15,3.78,2.25,64);
  tube(ship,m.pearl,0,42.73,0,1.61,3.15,2.81,64);
  ball(ship,m.gun,0,44.12,0,1.61,.45,1.61);
  tube(ship,m.dark,0,44.5,0,1.03,1.13,.4,40);
  for(const h of [6.7,9.3,11,22.2,29.3,31.4,33.2,36.95]) {
    const r=h>33?4.17:4.68-h*.008;
    tube(ship,h===29.3 || h===9.3 ? m.orange : m.gun,0,h,0,r,r,h===29.3?1.02:.28,64);
  }
  radial(ship,16,4.36,(rib,i) => {
    box(rib,m.metal,0,17.95,.13,.086,20.7,.13);
    box(rib,m.dark,0,23.85,.11,1.27,1.62,.16);
    for(let j=0;j<5;j++) box(rib,m.metal,0,23.23+j*.29,.21,1.14,.084,.09);
    box(rib,m.panel,0,38.18,-.42,.15,1.92,.24).rotation.x=-.15;
    if(i%2===0) box(rib,m.blue,0,36.69,-.28,.63,.16,.21);
  });
  for(const angle of [-.46,.46,Math.PI-.46,Math.PI+.46]) {
    const raceway=group(ship);
    raceway.rotation.y=angle;
    for(const side of [-1,1]) {
      tube(raceway,m.metal,side*.23,19,4.58,.098,.128,20.83,12);
      tube(raceway,m.dark,side*.28,32.7,4.33,.067,.081,6.66,10);
    }
    for(let j=0;j<13;j++) box(raceway,m.gun,0,10.22+j*1.52,4.62,.89,.18,.24);
    for(let j=0;j<8;j++) box(raceway,m.metal,0,5.1+j*.39,4.86,1.12,.09,.12);
  }
  radial(ship,32,4.45,(tile,i)=>{
    box(tile,i%4?m.gun:m.dark,0,7.7,.21,.74,1.14,.12);
    box(tile,m.metal,0,31.36,-.022,.68,.16,.11);
    if(i%4===0) box(tile,m.amber,0,10.56,.14,.26,.12,.1);
  });
  placard(ship,'T R Q',0,27.07,4.53,3.52,1.31,true);
  placard(ship,'01',0,18.85,4.53,3.2,1.94,true);
  const legs=[];
  for(let i=0;i<4;i++) {
    const a=(i+.5)*TAU/4;
    const frame=group(ship);
    frame.rotation.y=a;
    tube(frame,m.gun,0,12,4.82,1.16,1.38,15,16);
    tube(frame,m.shell,0,13.3,4.92,1.16,1.19,11,20);
    tube(frame,m.orange,0,17.68,4.92,1.21,1.21,.71,20);
    tube(frame,m.pearl,0,20.46,4.92,.13,1.17,3.15,20);
    const leg=joint(frame,0,8.3,5.4);
    beam(leg,m.dark,[0,0,0],[0,-7.81,3.25],.46);
    beam(leg,m.silver,[0,-4.21,1.81],[0,-8.04,3.32],.32);
    for(const side of [-1,1]) beam(leg,m.gun,[side*1.07,-3.76,-.61],[0,-7.82,3.25],.22);
    tube(leg,m.tyre,0,-8.05,3.27,1.02,1.44,.52,12);
    legs.push(seal(leg));
  }
  const engines=joint(ship);
  const jets=[];
  radial(engines,6,2.65,engine=>{
    tube(engine,m.dark,0,2.59,0,.72,1.21,2.56,20);
    ring(engine,m.metal,0,1.4,0,1.19,.086,24);
    jets.push(plume(engine,0,1.43,0,1.03,14.8));
  });
  const exhaust=new T.PointLight(0x84ccff,0,46,1.75);
  exhaust.position.y=1.53;
  ship.add(exhaust);
  const light=new T.PointLight(0xffb871,0,38,1.6);
  light.position.set(1,5,1);
  pad.add(light);
  seal(engines);
  seal(ship);
  seal(pad);
  const flight={ship,active:false,elapsed:0,stage:'待命',height:0, next:35, launch};
  function launch(manual=true) {
    if(!flight.active) {
      flight.active=true;
      flight.elapsed=0;
      flight.stage='撤桥';
      if(manual && state.paused) pause(false);
      announce('接驳桥撤离','TRQ 01  /  T−06');
      if(sound) sound.ping(490);
    }
    if(manual) follow(vehicle, true);
  }
  const vehicle=actor(ship,'静海一号','TRQ 01  /  ASCENT','四组支腿在离地后折叠，返航时重新放下。垂直运输船在同一个起降坪完成起飞和回收。',19,95,
    ()=>flight.stage+'  ·  甲板上方 '+Math.round(flight.height)+' m');
  vehicle.onSelect=()=>launch(true);
  site(pad,'一号发射场','PAD 01  /  TRANSFER','登船桥分三层撤离，地面灯光确认净空。点击发射场可跟随本次飞行。',18,94,()=>launch(true),()=>flight.stage);
  land.stamp(57,-21,15,13,'warm',.56);
  updates.push((t,dt) => {
    if(!flight.active && state.automatic && t >= flight.next) launch(false);
    if(flight.active) flight.elapsed+=dt;
    const s=flight.elapsed;
    const rising=s>=6 && s<22;
    const descending=s>=28 && s<48;
    const power=smooth(4.25,5.88,s)*(1-smooth(17,22,s))+smooth(27,30,s)*(1-smooth(47.95,49,s));
    const h=285*(smooth(6,22,s)-smooth(28,48,s));
    if(flight.active) {
      const phase=s<4.25?'撤桥':s<6?'点火':rising?'升空':s<28?'高空转向':descending?'返航':'接驳';
      if(phase!==flight.stage) {
        flight.stage=phase;
        announce('静海一号 · '+phase,'TRQ 01  /  '+Math.round(h)+' M');
        if(phase==='点火' && sound) sound.burn();
      }
      if(s>=54) {
        flight.active=false;
        flight.stage='待命';
        flight.elapsed=0;
        flight.next=t+36;
        announce('飞船已回收','PAD 01  /  SECURED');
      }
    }
    flight.height=h;
    ship.position.y=.91+h;
    ship.position.x=Math.sin(smooth(10,42,s)*Math.PI)*38;
    ship.rotation.y=smooth(13,37,s)*TAU;
    const retraction=smooth(.1,4.2,s)-smooth(49,54,s);
    bridges.forEach((arm,i)=>{arm.rotation.y=.45-1.96*Math.pow(retraction,1+i*.22);});
    legs.forEach(leg=>{leg.rotation.x=smooth(3,56,h)*.58;});
    jets.forEach((jet,i)=>{
      jet.visible=power>.012;
      jet.scale.y=power*(1+Math.sin(t*47+i)*.073);
    });
    exhaust.intensity=power*5.7;
    light.intensity=power*(1-smooth(0,25,h))*8;
    if(power>.02 && h<17 && dt>0) {
      eject(57,1.08,-32,Math.ceil(125*dt),.4,15,1.9);
    }
  });
  return flight;
}

function transport(parent,large=false) {
  const craft=group(parent),m=mats;
  // The bow faces +Z. Cruise jets and lift jets have separate duty cycles.
  box(craft,m.gun,0,0,0,3.24,2.5,10,.93);
  box(craft,m.shell,0,.52,1.62,3.73,2.48,6.88,.91);
  box(craft,m.glass,0,.92,4.35,3.27,1.46,2.84,.57);
  box(craft,m.pearl,0,.28,5.57,3.36,.87,1.7,.32);
  box(craft,m.dark,0,-.97,.11,2.86,.93,9.8,.24);
  box(craft,m.metal,0,1.75,-1.92,2.56,.47,5.5,.14);
  for(let i=0;i<7;i++) box(craft,m.gun,0,2.03,-4.14+i*.53,2.1,.2,.24);
  for(const side of [-1,1]) {
    box(craft,m.gun,side*2.88,.16,-1.07,3.11,.71,5.93,.24).rotation.y=-side*.36;
    box(craft,m.panel,side*3.35,.56,-.74,2.64,.26,3.78,.09).rotation.y=-side*.36;
    for(let i=0;i<3;i++) {
      const engineZ=-4.37+i*2.56;
      tube(craft,i===2?m.pearl:m.panel,side*4.37,.26,engineZ,1,1,2.42,16).rotation.x=Math.PI/2;
      tube(craft,m.dark,side*4.37,.26,engineZ-.95,1.08,1.08,.48,16).rotation.x=Math.PI/2;
    }
    tube(craft,m.dark,side*4.37,.26,-6.14,.91,1.09,1.33,16).rotation.x=Math.PI/2;
    tube(craft,m.blue,side*4.37,.26,-6.83,.8,.8,.14,16).rotation.x=Math.PI/2;
    const jet=plume(craft,side*4.37,.26,-6.86,.68,4.82);
    jet.rotation.x=Math.PI/2;
    box(craft,m.orange,side*4.37,1.49,-3.86,.24,3.13,2.06).rotation.z=-side*.28;
    for(let k=0;k<4;k++) box(craft,m.amber,side*1.85,.69,3.28-k*.8,.12,.32,.5);
    for(const z of [-2.4,3]) {
      beam(craft,m.metal,[side*1.12,-.58,z],[side*2.32,-2.04,z],.13);
      box(craft,m.dark,side*2.32,-2.1,z,.77,.24,1.46);
    }
    box(craft,side===1?m.red:m.mint,side*5.32,.36,-1.65,.36,.23,.54);
  }
  if(large) {
    for(let i=0;i<6;i++) {
      const z=-6-i*2.8;
      box(craft,m.dark,0,.22,z,3.54,2.63,2.93,.29);
      for(const side of [-1,1]) {
        box(craft,i%3===1?m.bronze:m.shell,side*1.61,.17,z,2.44,3.44,2.43,.27);
        beam(craft,m.metal,[side*2.92,-1.74,z-1.22],[side*2.92,1.92,z+1.22],.105);
        box(craft,m.amber,side*2.92,.21,z,.08,.18,1.54);
      }
    }
    for (const side of [-1,1]) {
      box(craft,m.gun,side*3,0,-21.92,7,1.4,3);
      for(let i=0;i<2;i++) {
        const x=side*(1.54+3.23*i);
        tube(craft,m.panel,x,0,-22,1.59,1.5,5.8,20).rotation.x=Math.PI/2;
        tube(craft,m.dark,x,0,-25.3,1.13,1.46,1.53,20).rotation.x=Math.PI/2;
        tube(craft,m.blue,x,0,-26.1,1.15,1.15,.18,20).rotation.x=Math.PI/2;
        plume(craft,x,0,-26.23,1.06,9).rotation.x=Math.PI/2;
      }
      for(const z of [-19.26,-5.11]) {
        box(craft,m.gun,side*2.42,0,z,1.38,4.63,.42,.12);
        tube(craft,m.metal,side*2.76,1.8,z,.62,.62,.98,16).rotation.x=Math.PI/2;
        tube(craft,m.gold,side*2.76,1.8,z+.53,.49,.49,.13,16).rotation.x=Math.PI/2;
      }
      for(let i=0;i<6;i++) {
        const z=-6-i*2.8;
        for(const y of [-1.46,1.79]) {
          box(craft,m.metal,side*2.94,y,z,.22,.18,2.85);
          box(craft,m.dark,side*2.93,y,z,.35,.42,.31);
        }
        box(craft,m.panel,side*1.87,2.04,z,1.88,.38,1.87,.14);
        for(let j=0;j<4;j++) box(craft,m.gun,side*1.87,2.24,z-.62+j*.38,1.51,.08,.19);
        tube(craft,m.bone,side*.51,2.23,z,.44,.44,2.65,12).rotation.x=Math.PI/2;
      }
      for(let i=0;i<2;i++) {
        const x=side*(1.54+3.23*i);
        for(let j=0;j<5;j++) ring(craft,m.metal,x,0,-24.25+.93*j,1.58,.081,24).rotation.x=0;
        for(const y of [-1.62,1.62]) {
          box(craft,m.dark,x,y,-21.9,1.05,.31,3.5,.11);
          box(craft,m.orange,x,y*1.08,-22.94,.85,.14,.69);
          box(craft,m.blue,x,y*1.06,-20.92,.64,.14,.21);
        }
      }
      // The long radiator spars support two independently hinged solar wings.
      const wing=joint(craft,side*3.18,.27,-12.68);
      beam(wing,m.gun,[0,0,0],[side*11.4,0,0],.24);
      tube(wing,m.bronze,0,0,0,.53,.53,1.58,12).rotation.z=Math.PI/2;
      for(let i=0;i<3;i++) for(const axis of [-1,1]) {
        const x=side*(2.77+i*3.49), z=axis*2.78;
        box(wing,m.metal,x,0,z,3.39,.1,5.33);
        box(wing,m.solar,x,0,z,3.25,.136,5.14);
        for(const rib of [-1,0,1]) box(wing,m.silver,x+rib*1.61,.066,z,.047,.054,5.24);
        beam(wing,m.gun,[x,-.16,0],[x,-.11,z*1.93],.064);
      }
      box(wing,side<0?m.red:m.mint,side*11.49,0,0,.24,.17,.3);
      seal(wing);
      updates.push(t=>{wing.rotation.x=-.6+Math.sin(.09*t)*.28;});
      for(const y of [-1,1]) {
        beam(craft,m.gun,[side*2.87,y*1.61,-18],[side*4.82,y*1.23,-21.42],.21);
        beam(craft,m.metal,[side*2.67,y*1.66,-19.2],[side*3.67,y*1.48,-21.12],.12);
      }
    }
    antenna(craft,0,2.36,-7.31,.54);
    const mast=truss(craft,0,-18.38,4.74,.62,6,m.silver);
    mast.position.y=1.3;
    beacon(craft,0,6.18,-18.38,.9);
    for(const z of [-3.9,-17.8]) {
      tube(craft,m.gun,0,-2.08,z,1.29,1.29,.93,24);
      tube(craft,m.metal,0,-2.63,z,1.01,1.12,.31,24);
      ring(craft,m.blue,0,-2.81,z,.89,.034,24);
    }
    placard(craft,'KAIS  /  11',0,.39,6.431,2.27,.42);
  }
  return seal(craft);
}

function airTraffic() {
  const vessels=[];
  for(let i=0;i<3;i++) {
    const ship=transport(scene,i===0);
    ship.scale.setScalar([2.35,.84,1.05][i]);
    vessels.push(ship);
    actor(ship,i===0?'远航补给舰':'轨道接驳船','ORBIT  /  0'+(i+1),'分段式货舱沿中央桁架排列，两侧姿态喷口负责航向修正。',0,i===0?127:40,
      ()=>'相对高度 '+Math.floor(ship.position.y)+' m');
    if(i===0) ship.userData.actor.focus=V(0,0,-9.4);
  }
  const docks=[[-99,23],[32,22]];
  docks.forEach(([x,z],i) => {
    const pad=group(scene,x,0,z);
    runway(pad,10.5,i?'B':'A');
    seal(pad);
    site(pad,'转运坪 '+(i?'B':'A'),'HOP  /  0'+(i+1),'货艇在东西两处起降坪间接力，起降时使用垂直喷口。',2,38,()=>jump.dispatch());
  });
  const hopper=transport(scene);
  const freightShip=transport(scene);
  function liftJets(unit) {
    const nozzles=[];
    for(const x of [-3.42,3.42]) for(const z of [-2.67,.48]) {
      tube(unit,mats.gun,x,-.62,z,.46,.65,.95,16);
      const jet=plume(unit,x,-1.07,z,.48,3.88);
      jet.userData.lift=true;
      nozzles.push(jet);
    }
    return (height,throttle) => {
      for(const child of unit.children) {
        if(child.material?.isShaderMaterial && !child.userData.lift) child.visible=height>4;
      }
      for(const jet of nozzles) {
        jet.visible=height>.025;
        jet.scale.y=throttle;
      }
    };
  }
  const hover=liftJets(hopper), cargoHover=liftJets(freightShip);
  const transfer={elapsed:0,flying:false,from:1,next:9};
  const cargo={elapsed:0,flying:false,next:21};
  function dispatch() {
    if(transfer.flying) return notice('转运艇正在飞行');
    transfer.elapsed=0;
    transfer.flying=true;
    announce('转运艇离港','HOP  /  '+(transfer.from?'B → A':'A → B'));
  }
  function dispatchCargo() {
    if(cargo.flying) return notice('货船正在执行补给任务');
    cargo.elapsed=0;
    cargo.flying=true;
    announce('货运空港放行','CARGO  /  09');
  }
  actor(hopper,'弧光转运艇','HOP  /  RELAY','艇身保持水平，升至建筑上空后再加速，抵达另一端时垂直下降。',0,31,()=>transfer.flying?'转场中':'停靠 '+(transfer.from?'B':'A'));
  actor(freightShip,'短程货船','CARGO  /  SUPPLY','从北侧空港起飞，沿山口巡回，返回机库顶层停机坪。',0,36,()=>cargo.flying?'执行补给':'停靠空港');
  const direction=V();
  updates.push((t,dt)=>{
    vessels.forEach((ship,i)=>{
      const rate=[.020,-.045,.031][i];
      const a=t*rate+[.055,1.41,-1.57][i];
      const distance=[464,338,516][i];
      ship.position.set(Math.sin(a)*distance, [134,81,146][i]+Math.sin(a*2)*8, -Math.cos(a)*distance);
      direction.set(Math.cos(a)*distance,Math.cos(2*a)*16,Math.sin(a)*distance).multiplyScalar(Math.sign(rate)).normalize();
      ship.rotation.set(-Math.asin(direction.y),Math.atan2(direction.x,direction.z),-.27,'YXZ');
    });
    if(!transfer.flying && state.automatic && t>=transfer.next) dispatch();
    if(!cargo.flying && state.automatic && t>=cargo.next) dispatchCargo();
    if(transfer.flying) transfer.elapsed+=dt;
    const s=transfer.elapsed;
    const h=32*(smooth(0,5.5,s)-smooth(13.5,19,s));
    const fraction=smooth(3.6,15.4,s);
    const a=docks[transfer.from], b=docks[1-transfer.from];
    hopper.position.set(lerp(a[0],b[0],fraction),3.13+h,lerp(a[1],b[1],fraction)+Math.sin(Math.PI*fraction)*18);
    const turn=smooth(.4,4.7,s)*(1-smooth(14.4,18.7,s));
    hopper.rotation.y=(transfer.from?-1:1)*(Math.PI/2-.34*Math.cos(Math.PI*fraction))*turn;
    hopper.rotation.x=-.08*Math.sin(TAU*fraction);
    hover(h,1.12-.72*smooth(3,26,h));
    if(h>.02 && h<7.6 && dt>0 && state.dust) {
      eject(hopper.position.x,.92,hopper.position.z,Math.ceil(dt*66),3,9.2,1.06);
    }
    if(s>=19) {
      transfer.flying=false;
      transfer.elapsed=0;
      transfer.from=1-transfer.from;
      transfer.next=t+17;
    }
    if(cargo.flying) cargo.elapsed+=dt;
    const u=smooth(0,32,cargo.elapsed);
    const arc=Math.sin(Math.PI*u);
    freightShip.position.set(cargoPort.x+Math.sin(TAU*u)*65,13.34+arc*54,cargoPort.z-arc*94);
    const tangent=Math.atan2(130*Math.cos(TAU*u),-94*Math.cos(Math.PI*u));
    const align=smooth(0,.06,u)*(1-smooth(.94,1,u));
    freightShip.rotation.y=lerp(Math.PI*.54,tangent,align);
    cargoHover(arc*54,1.12-.72*smooth(3,26,arc*54));
    if(cargo.elapsed>=32) {
      cargo.elapsed=0;
      cargo.flying=false;
      cargo.next=t+34;
    }
  });
  return {dispatch,dispatchCargo,hopper,freightShip,vessels};
}
