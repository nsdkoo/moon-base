// Surface operations. Motion is expressed in metres per simulation second.
const dustCount=720;
const grains=[];
let dustPoints;
function buildDust() {
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(dustCount*3),3));
  geo.setAttribute('energy',new T.BufferAttribute(new Float32Array(dustCount),1));
  dustPoints=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute float energy;
      varying float alpha;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        alpha=energy;
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(360./max(1.,-p.z),1.,16.);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.54,.52,.49,alpha*(1.-smoothstep(.0,.49,d)));
      }`
  }));
  dustPoints.frustumCulled=false;
  scene.add(dustPoints);
  updates.push((t,dt)=>{
    if(state.storm && dt>0) eject(random(-85,85),.05,random(-69,84),4,.08,1.32,2.41);
    const {position,energy}=geo.attributes;
    let remaining=0;
    for(const p of grains) {
      p.vy-=1.62*dt;
      p.x+=dt*p.vx;
      p.y+=dt*p.vy;
      p.z+=dt*p.vz;
      if(p.y<=0) continue;
      grains[remaining]=p;
      position.setXYZ(remaining,p.x,p.y,p.z);
      energy.setX(remaining,Math.min(.36,p.y*.58));
      remaining++;
    }
    grains.length=remaining;
    geo.setDrawRange(0,remaining);
    position.needsUpdate=energy.needsUpdate=true;
  });
}
function eject(x,y,z,count,minSpeed,maxSpeed,lift) {
  for(let i=0;i<count && grains.length<dustCount;i++) {
    const a=random(0,TAU), velocity=random(minSpeed,maxSpeed);
    grains.push({x,y,z,vx:Math.cos(a)*velocity,vz:Math.sin(a)*velocity,vy:random(.16,lift)});
  }
}
function container(parent,x,y,z,w,h,d,finish) {
  const m=mats, load=group(parent,x,y,z);
  box(load,finish,0,0,0,w,h,d,.09);
  for(const side of [-1,1]) {
    for(let k=0;k<10;k++) box(load,finish,side*(w*.5+.042),0,(k-4.5)*d*.092,.14,h*.92,d*.036);
    for(const top of [-1,1]) {
      box(load,m.dark,side*w*.49,top*h*.48,0,.15,.15,d+.06);
      box(load,m.metal,0,top*h*.48,side*d*.5,w+.13,.15,.13);
      box(load,m.gun,side*w*.47,0,top*d*.5,.14,h,.13);
    }
    box(load,m.silver,side*w*.22,0,d*.5+.03,.063,h*.88,.08);
    box(load,m.bone,side*(w*.5+.13),0,d*.29,.05,.64,.9);
  }
  return load;
}
function wheelAssembly() {
  const m=mats, tire=new T.Group();
  tube(tire,m.tyre,0,0,0,.864,.864,.63,32).rotation.z=Math.PI/2;
  for(let i=0;i<24;i++) {
    const a=i*TAU/24;
    const cleat=box(tire,m.dark,0,.864*Math.cos(a),.864*Math.sin(a),.68,.093,.114);
    cleat.rotation.order='XYZ';
    cleat.rotation.x=a;
    cleat.rotation.y=i%2?.14:-.14;
  }
  tube(tire,m.metal,0,0,0,.57,.57,.72,24).rotation.z=Math.PI/2;
  tube(tire,m.gun,0,0,0,.421,.421,.76,24).rotation.z=Math.PI/2;
  tube(tire,m.bronze,0,0,0,.20,.20,.83,16).rotation.z=Math.PI/2;
  for(let i=0;i<8;i++) tube(tire,m.silver,0,.32*Math.cos(i*TAU/8),.32*Math.sin(i*TAU/8),.04,.04,.81,6).rotation.z=Math.PI/2;
  return seal(tire);
}
function rover(index,prototype) {
  const unit=group(scene),m=mats;
  const wheels=[];
  box(unit,m.gun,0,1.26,0,2.84,.88,6.72,.22);
  box(unit,m.shell,0,1.98,0,3.03,.91,7.26,.34);
  box(unit,m.shell,0,2.95,1.97,3.22,2.38,3.28,.49);
  cabHardware(unit,false);
  box(unit,m.glass,0,3.35,2.21,3.34,1.32,3.17,.41);
  box(unit,m.panel,0,4.01,1.97,3.46,.31,3.28,.145);
  box(unit,m.gun,0,4.26,1.48,2.5,.2,1.66,.08);
  box(unit,m.dark,0,1.55,3.75,3.42,.45,.47,.12);
  box(unit,m.orange,0,2.56,3.54,3.15,.31,.26);
  placard(unit,'RV  0'+(index+1),0,2.16,3.72,1.64,.55);
  for(const side of [-1,1]) {
    box(unit,m.red,1.26*side,1.66,-3.649,.47,.15,.12);
    box(unit,m.metal,side*1.47,3.34,3.53,.17,1.39,.18).rotation.z=.13*side;
    box(unit,m.orange,side*1.58,2.58,2.07,.2,.28,2.65);
    box(unit,m.metal,side*1.57,1.99,.67,.32,1.4,.26);
    tube(unit,m.dark,side*1.12,4.91,.71,.038,.058,1.72,8);
    box(unit,m.amber,side*1.37,4.29,2.74,.4,.17,.21);
    for(const z of [-2.6,0,2.6]) {
      const wheel=prototype.clone();
      wheel.userData.joint=true;
      wheel.position.set(1.67*side,.91,z);
      unit.add(wheel);
      wheels.push(wheel);
      beam(unit,m.metal,[side*.91,1.57,z-.69],[side*1.6,.91,z],.13);
      beam(unit,m.dark,[side*.91,1.57,z+.69],[side*1.6,.91,z],.15);
      box(unit,m.panel,side*1.66,1.98,z,.93,.19,1.79,.084);
    }
  }
  if(index%2===0) {
    container(unit,0,3.3,-1.62,2.84,1.79,3.67,index?m.bone:m.orange);
  } else {
    for(const side of [-1,1]) {
      tube(unit,m.panel,side*.72,3.14,-1.65,.66,.66,3.51,16).rotation.x=Math.PI/2;
      for(const z of [-2.96,-.32]) ring(unit,m.gun,side*.72,3.14,z,.69,.11,16).rotation.x=0;
    }
  }
  const eye=joint(unit,0,4.7,1.66);
  tube(unit,m.metal,0,4.54,1.66,.11,.16,.5,12);
  box(eye,m.dark,0,0,0,.78,.49,.63,.14);
  ball(eye,m.blue,0,0,.28,.124);
  seal(eye);
  seal(unit);
  const item=actor(unit,'六轮巡视车 '+(index+1),'RV-0'+(index+1)+'  /  SURFACE','独立轮组跨过碎石路基，桅杆相机左右扫查。后甲板可装载标准货箱或低温气瓶。',2.18,17,
    ()=>state.patrol?'沿补给线巡视':'已停车待命');
  return {unit,wheels,eye,item};
}
function driveConvoy(road) {
  const model=wheelAssembly();
  const length=road.getLength();
  const trucks=[];
  for(let i=0;i<4;i++) {
    const vehicle=rover(i,model);
    let position=[.182,.129,.483,.754][i]*length;
    let speed=3.6;
    let trail=0;
    updates.push((t,dt)=>{
      speed=lerp(speed,state.patrol?3.72:0,1-Math.exp(-dt*2.6));
      position=(position+speed*dt)%length;
      const u=position/length;
      const tangent=road.getTangentAt(u);
      const p=road.getPointAt(u);
      vehicle.unit.position.copy(p);
      land.uniforms.rovers.value[i].set(p.x,p.z,tangent.x,tangent.z);
      vehicle.unit.rotation.y=Math.atan2(tangent.x,tangent.z);
      vehicle.eye.rotation.y=Math.sin(t*1.27+i)*1.19;
      vehicle.wheels.forEach((wheel,k)=>{
        wheel.rotation.x+=dt*speed/.91;
        wheel.position.y=.91+.027*Math.sin(position*3.1+k);
      });
      trail+=dt*speed;
      if(trail>.54 && state.dust) {
        trail=0;
        eject(p.x-tangent.x*2.92,.18,p.z-tangent.z*2.92,3,.2,1.28,.78);
      }
    });
    trucks.push(vehicle);
  }
  return trucks;
}

const oreDelivery={batches:0,unloading:false};

// Each telescopic sleeve seats on one hopper while the train is at rest.
function loadingLine(track,stop,spacing,count) {
  const m=mats, frame=group(scene);
  const heads=[];
  let previous;
  for(let i=0;i<count;i++) {
    const u=stop-spacing*(i+1);
    const p=track.getPointAt(u), tangent=track.getTangentAt(u);
    const bay=group(frame,p.x,0,p.z);
    bay.rotation.y=Math.atan2(tangent.x,tangent.z);
    const feed=[p.x+tangent.z*3.9,8.64,p.z-tangent.x*3.9];
    if(previous) beam(frame,m.panel,previous,feed,.49);
    previous=feed;
    if(i===2 || i===4) {
      truss(bay,3.9,0,8.38,.85,5,m.gun);
      box(bay,m.dark,3.9,.57,0,1.52,1.13,1.94);
    }
    box(bay,m.dark,1.87,8.59,0,4.86,.7,1.19,.1);
    box(bay,m.orange,3.89,8.61,0,1.29,1.39,1.37,.13);
    box(bay,m.amber,2.31,8.51,.62,1.68,.09,.048);
    tube(bay,m.gun,0,8.12,0,.98,.7,1.3,16);
    const head=joint(bay,0,7.88,0);
    for(let k=0;k<4;k++) tube(head,k%2?m.panel:m.dark,0,-.11-k*.16,0,.69,.7,.18,16);
    tube(head,m.bronze,0,-.71,0,.76,.8,.21,16);
    ring(head,m.mint,0,-.84,0,.74,.029,16);
    seal(head);
    const hose=tube(bay,m.metal,0,7.94,0,.57,.57,1,12);
    hose.userData.joint=true;
    heads.push({head,hose});
  }
  seal(frame);
  return heads;
}

function mineRail() {
  const m=mats, rail=group(scene);
  const track=new T.CatmullRomCurve3(Array.from({length:48},(_,i)=>{
    const a=i*TAU/48;
    return V(Math.sin(a)*117,2.27,Math.cos(a)*79);
  }),true);
  track.arcLengthDivisions=800;
  const length=track.getLength();
  for(let i=0;i<240;i++) {
    const p=track.getPointAt(i/240), v=track.getTangentAt(i/240);
    const span=group(rail,p.x,p.y,p.z);
    span.rotation.y=Math.atan2(v.x,v.z);
    const step=length/240+.058;
    box(span,m.dark,0,0,0,3.12,.64,step);
    for(const side of [-1,1]) {
      box(span,m.metal,side*1.24,.41,0,.22,.22,step);
      box(span,m.gun,side*1.53,-.25,0,.27,.34,step);
      if(i%3===0) box(span,i%6?m.amber:m.blue,side*1.68,-.18,0,.082,.12,.94);
    }
    if(i%4===0) {
      box(span,m.panel,0,-1.38,0,2.33,2.6,1.5);
      box(span,m.gun,0,-.69,0,3.46,.55,2.02);
      box(span,m.dark,0,-2.08,0,3.49,.58,2.33);
      land.stamp(p.x,p.z,3.66,2.88);
    }
  }
  seal(rail);
  const cars=[], loads=[];
  const oreShape=new T.DodecahedronGeometry(.35,0);
  const oreMat=pbr(0xa8a49f,.07,.86,{map:assets.rock,normalMap:assets.rockNormal});
  const spacing=7.46;
  let position=length-.5;
  let hold=0;
  for(let i=0;i<6;i++) {
    const car=group(scene);
    box(car,m.carbon,0,.68,0,3.2,.47,7.08,.15);
    for(const side of [-1,1]) {
      box(car,m.gun,side*1.47,.91,0,.43,.83,6.79,.09);
      for(let k=0;k<6;k++) box(car,m.metal,side*1.7,.93,(k-2.5)*1.03,.17,.26,.61);
    }
    if(i===0) {
      box(car,m.shell,0,2.41,0,3.38,2.65,6.86,.52);
      cabHardware(car,true);
      box(car,m.glass,0,3.17,1.78,3.51,1.18,3.41,.42);
      box(car,m.pearl,0,3.76,1.65,3.47,.29,3.59,.13);
      box(car,m.orange,0,2.29,0,3.46,.52,6.68,.21);
      for(const side of [-1,1]) box(car,m.red,side*1.12,1.8,-3.45,.56,.24,.14);
      for(let k=0;k<9;k++) box(car,m.gun,0,3.8,-.5-k*.31,2.58,.21,.16);
      for(const side of [-1,1]) placard(car,'TRQ  06',side*1.75,2.84,-1.32,2.73,.69,true).rotation.y=side*Math.PI/2;
    } else {
      box(car,m.dark,0,1.66,0,3.45,1.31,6.61);
      for(const side of [-1,1]) {
        box(car,i%3?m.bronze:m.panel,side*1.76,2.03,0,.19,1.85,6.68).rotation.z=-.15*side;
        box(car,m.metal,side*1.91,2.99,0,.22,.22,6.86);
        box(car,m.gun,0,2.13,side*3.3,3.79,1.67,.21);
        for(let k=0;k<7;k++) box(car,m.gun,side*1.87,2.07,(k-3)*1.02,.16,1.79,.13).rotation.z=-side*.15;
        box(car,m.amber,side*1.83,1.29,2.78,.15,.19,.38);
      }
      const ore=joint(car);
      for(let k=0;k<110;k++) {
        const x=random(-1.42,1.42),z=random(-2.88,2.88);
        const stone=mesh(ore,oreShape,oreMat,x,2.78-.23*Math.abs(x)+random(-.26,.29),z);
        stone.scale.setScalar(random(.68,1.67));
        stone.rotation.set(random(),random(),random());
      }
      ore.visible=false;
      loads.push(seal(ore));
    }
    seal(car);
    actor(car,i?'矿料车厢 '+i:'静海矿运列车','ORE  /  RAIL 06','六节编组把月壤运往处理区。车厢按轨道弧长保持间距，抵达货站后停车交接。',2,20,()=>(hold>0?'停靠装卸':'环线运行')+' · 载荷 '+Math.round(fill*100)+'%');
    cars.push(car);
  }
  let nextStop=length*.061;
  const velocity=6.8;
  const station=group(scene,30,0,76.37);
  station.rotation.y=.174;
  for(const side of [-1,1]) {
    truss(station,side*5.6,0,9.11,1.17,4);
    box(station,m.orange,side*5.6,7.6,0,1.4,1.1,2.5);
  }
  station.rotation.y+=Math.PI/2;
  box(station,m.gun,0,9.16,0,13.38,.83,3.1);
  box(station,m.amber,0,8.7,1.57,9.96,.14,.11);
  placard(station,'ORE / 06',0,9.32,1.59,5.16,.79);
  for(const side of [-1,1]) {
    box(station,m.panel,side*5.6,1.23,0,1.72,2.46,2.14,.14);
    box(station,m.gun,side*5.6,2.51,0,1.85,.29,2.35);
    box(station,m.white,side*2.96,8.59,0,1.52,.16,1.67);
  }
  seal(station);
  const north=station.clone();
  north.position.set(-30,0,-76.37);
  north.rotation.y+=Math.PI;
  scene.add(north);
  const outfeed=loadingLine(track,nextStop/length,spacing/length,loads.length);
  const intake=loadingLine(track,nextStop/length+.5,spacing/length,loads.length);
  let filling=true;
  let fill=0;
  updates.push((t,dt)=>{
    if(hold>0) {
      hold=Math.max(0,hold-dt);
      const elapsed=5-hold;
      const bays=filling ? outfeed : intake;
      fill=0;
      for(let i=0;i<loads.length;i++) {
        const {head,hose}=bays[i];
        const shift=i*.14;
        const drop=1.51*(smooth(shift,.79+shift,elapsed)-smooth(3.51+shift,4.38+shift,elapsed));
        head.position.y=7.88-drop;
        hose.position.y=7.94-.5*drop;
        hose.scale.y=.56+drop;
        const progress=smooth(.81+shift,3.42+shift,elapsed);
        const content=filling ? progress : 1-progress;
        loads[i].position.y=lerp(-1.42,.11,content);
        loads[i].visible=content>.012;
        fill+=content/loads.length;
      }
      if(hold===0 && !filling) {
        oreDelivery.unloading=false;
        oreDelivery.batches++;
      }
    }
    else {
      const remaining=(length+nextStop-position)%length;
      const travel=Math.min(remaining,dt*Math.min(velocity,1.21+remaining*.51));
      position=(position+travel)%length;
      if(remaining-travel<.015) {
        hold=5;
        filling=nextStop<length*.5;
        oreDelivery.unloading=!filling;
        nextStop=(nextStop+length*.5)%length;
        announce(filling?'矿运列车 · 装入月壤':'制氧站 · 接收月壤','ORE 06  /  TRANSFER');
      }
    }
    cars.forEach((car,i)=>{
      const u=(position-i*spacing+length)%length;
      car.position.copy(track.getPointAt(u/length));
      const v=track.getTangentAt(u/length);
      car.rotation.y=Math.atan2(v.x,v.z);
    });
  });
  return cars[0];
}

function cargoCrane() {
  const yard=group(scene,50,0,58), m=mats;
  box(yard,m.gun,0,.22,0,29,.44,13.5);
  for(const side of [-1,1]) {
    truss(yard,side*12.28,0,10.55,1.88,5,m.gold);
    box(yard,m.dark,side*12.28,.64,0,2.9,.62,6.21);
    box(yard,m.orange,side*12.28,9.94,0,2.65,2.5,3.6,.19);
    box(yard,m.gold,0,11.25,side*1.24,28.35,1.37,.53);
    box(yard,m.metal,0,11.99,side*1.24,28.47,.13,.67);
    beacon(yard,side*13.6,12.33,1.24);
    for(let i=0;i<6;i++) {
      const x=i*4.53-11.25;
      container(yard,x,1.65,side*4.53,3.89,2.41,2.95,[m.panel,m.bronze,m.gun,m.bone][(i+(side>0?2:0))%4]);
    }
  }
  const trolley=joint(yard,0,10.3,0);
  box(trolley,m.dark,0,.51,0,3.5,1.71,3.6,.21);
  box(trolley,m.gold,0,.51,1.79,3.69,1.42,.34);
  box(trolley,m.white,0,-.31,1.64,2.41,.13,.22);
  const lift=joint(trolley);
  box(lift,m.orange,0,0,0,4.21,.56,2.6,.14);
  container(lift,0,-1.49,0,3.89,2.42,2.87,m.bone);
  const cables=[];
  for(const side of [-1,1]) for(const z of [-.78,.78]) {
    const wire=tube(trolley,m.tyre,side*1.32,-2,z,.047,.047,1,8);
    wire.userData.joint=true;
    cables.push(wire);
  }
  seal(lift);
  seal(trolley);
  seal(yard);
  land.stamp(50,58,22,9);
  let phase='';
  updates.push(t=>{
    const phaseTime=t%28;
    const leg=phaseTime%14;
    const fraction=smooth(3.4,10.6,leg);
    trolley.position.x=(phaseTime<14?1:-1)*lerp(-8.9,8.9,fraction);
    const drop=lerp(7.16,2.08,smooth(.62,3.43,leg)-smooth(10.59,13.48,leg));
    lift.position.y=-drop;
    for(const cable of cables) {
      cable.position.y=-drop*.5;
      cable.scale.y=drop;
    }
    phase=leg<.62?'锁箱':leg<3.4?'起升':leg<10.6?'横移':'下降';
  });
  site(yard,'货运龙门吊','GANTRY  /  04','卷扬机先收绳起升，待集装箱高出堆场后再沿桥架横移，到位后减速放下。',6.3,43,null,()=>phase);
}

const serviceBench={operatorZ:31.72,handwheelZ:32.405,handwheelY:2.11};
function valveAngle(t,index,side) {
  return .89*Math.sin(t*1.87+index*1.38+side*.79);
}

// Solve the two-link arm against the moving pin on the handwheel.
function turnValve(arm,t,index,side) {
  const swing=valveAngle(t,index,side);
  const dx=side*(.56-.14*Math.cos(swing)-.415);
  const dz=serviceBench.handwheelZ-serviceBench.operatorZ+.14*Math.sin(swing);
  const dy=serviceBench.handwheelY-(.38+1.06+.495);
  const reach=Math.hypot(dx,dy,dz);
  const upper=.439, lower=.429;
  const bend=Math.acos(clamp((reach*reach-upper*upper-lower*lower)/(2*upper*lower),-1,1));
  const shoulder=Math.atan2(-Math.hypot(dx,dz),-dy)-Math.atan2(lower*Math.sin(bend),upper+lower*Math.cos(bend));
  arm.shoulder.rotation.set(shoulder,Math.atan2(dx,dz),0,'YXZ');
  arm.elbow.rotation.x=bend;
}

function serviceRobot(index,inside=false) {
  const m=mats, robot=new T.LOD();
  scene.add(robot);
  const suit=index%4===0?m.orange:m.pearl;
  const near=new T.Group(), distant=new T.Group();
  robot.addLevel(near,0);
  robot.addLevel(distant,88);
  // At a distance of 88 m a wrist occupies just a few pixels.
  box(distant,suit,0,1.36,0,.68,.72,.47,.14);
  box(distant,m.dark,0,1.16,-.07,.78,.26,.56);
  tube(distant,suit,0,2,0,.256,.31,.51,10);
  box(distant,m.dark,0,2.01,.214,.55,.24,.19);
  box(distant,m.blue,0,2.04,.319,.27,.068,.05);
  const silhouettes=[];
  for(const side of [-1,1]) {
    const arm=joint(distant,.41*side,1.56,0);
    const leg=joint(distant,.18*side,1,0);
    box(arm,suit,0,-.38,0,.24,.8,.24);
    box(leg,suit,0,-.45,0,.245,.91,.26);
    box(leg,m.dark,0,-.91,.07,.26,.16,.44);
    silhouettes.push({arm,leg});
  }
  seal(distant);
  const body=joint(near,0,1.06,0);
  box(body,m.dark,0,.05,0,.53,.46,.41,.12);
  box(body,suit,0,.37,0,.66,.58,.48,.16);
  box(body,m.gun,0,.38,-.25,.54,.69,.33,.09);
  box(body,m.dark,0,.49,.231,.42,.21,.056,.027);
  box(body,m.blue,-.077,.49,.267,.18,.042,.015);
  tube(body,m.metal,0,.7,0,.17,.19,.21,14);
  const head=joint(body,0,.94,0);
  ball(head,suit,0,0,0,.30,.29,.29);
  box(head,m.carbon,0,.022,.167,.55,.258,.25,.118);
  for(const sign of [-1,1]) {
    tube(head,m.gun,sign*.28,.012,0,.123,.123,.091,14).rotation.z=Math.PI/2;
    ball(head,m.glass,sign*.117,.026,.283,.092,.095,.048);
    ball(head,sign===1?m.blue:m.amber,sign*.117,.026,.319,.036);
  }
  const arms=[],legs=[];
  for(const side of [-1,1]) {
    const shoulder=joint(body,side*.415,.495,0);
    ball(shoulder,m.gun,0,0,0,.14);
    tube(shoulder,suit,0,-.215,0,.137,.101,.32,12);
    const elbow=joint(shoulder,0,-.439,0);
    ball(elbow,m.dark,0,0,0,.126);
    tube(elbow,m.panel,0,-.212,0,.115,.097,.32,12);
    for(const sign of [-1,1]) box(elbow,m.gun,sign*.06,-.429,.03,.071,.164,.151,.03);
    arms.push({shoulder,elbow});
    const hip=joint(near,side*.184,.99,0);
    tube(hip,m.dark,0,-.212,0,.145,.126,.41,12);
    box(hip,suit,0,-.228,.073,.248,.355,.22,.081);
    const knee=joint(hip,0,-.439,0);
    ball(knee,m.gun,0,0,0,.146);
    tube(knee,suit,0,-.208,0,.134,.11,.332,12);
    box(knee,m.dark,0,-.428,.06,.274,.179,.47,.067);
    legs.push({hip,knee});
  }
  dressRobot(body,head,arms,legs);
  for(const {elbow,shoulder} of arms) {seal(elbow);seal(shoulder);}
  for(const {knee,hip} of legs) {seal(knee);seal(hip);}
  seal(head);seal(body);
  if(inside) robot.scale.setScalar(1.03);
  let role='巡检';
  const data=actor(robot,'检修单元 '+String(index+1).padStart(2,'0'),'MRO  /  '+String(index+1).padStart(2,'0'),
    '双目相机先确认目标，肩、肘与腕部依次就位。交班后回到感应底座充电。',1.21,6.85,()=>role);
  let greetUntil=-1;
  data.greet=()=>{greetUntil=state.time+2.8;};
  function pose(t,duty,walk) {
    role=duty;
    const step=Math.sin(t*4.85+index);
    const greeting=t<greetUntil;
    body.position.y=1.06+.044*Math.abs(step)*walk;
    body.rotation.x=walk*.087;
    head.rotation.y=greeting?0:Math.sin(t*1.37+index)*.47;
    head.rotation.x=.13+.15*Math.sin(t*1.13+index);
    for(let i=0;i<2;i++) {
      const amount=walk*(i?1:-1)*step;
      legs[i].hip.rotation.x=.38*amount-.08;
      legs[i].knee.rotation.x=.13+.4*Math.max(0,amount);
      const work=duty==='操作终端';
      arms[i].shoulder.rotation.x=work?-.9+.24*Math.sin(t*2.7+i):-.1-.38*amount;
      arms[i].elbow.rotation.x=work?-.73+.15*Math.sin(t*3+i):-.29;
      if(duty==='校准阀组') turnValve(arms[i],t,index,i?1:-1);
      if(i===0 && greeting) {
        arms[i].shoulder.rotation.set(-2.47,0,0);
        arms[i].elbow.rotation.x=-.23;
        arms[i].elbow.rotation.z=Math.sin(t*8)*.47;
        role='收到呼叫';
      } else arms[i].elbow.rotation.z=0;
      silhouettes[i].arm.rotation.x=arms[i].shoulder.rotation.x+.39*arms[i].elbow.rotation.x;
      silhouettes[i].leg.rotation.x=legs[i].hip.rotation.x;
    }
  }
  return {robot,pose};
}
function maintenance() {
  const station=group(scene,2,0,28), m=mats;
  box(station,m.dark,0,.17,0,22,.34,13,.15);
  for(let i=0;i<12;i++) box(station,m.gun,0,.35,-5.61+i*1.03,21.8,.05,.94);
  box(station,m.shell,0,2.51,-5.92,21.6,4.32,.94,.26);
  box(station,m.gun,0,4.76,-4.38,22.43,.55,4.39,.22);
  box(station,m.white,0,4.41,-2.31,20,.13,.13);
  placard(station,'MRO  /  08',0,4.74,-2.16,5.21,.52);
  for(let i=0;i<5;i++) {
    const x=i*4.12-8.24;
    for(const side of [-1,1]) {
      const px=x+side*1.45;
      cable(station,[[px,3.54,-4.84],[px+.19,2.6,-4.67],[px-.09,1.1,-4.5],[px,1,-4.13],[px,.59,-3.49]],.045,m.tyre);
      for(let j=0;j<4;j++) box(station,m.metal,px,1.02+j*.64,-4.95,.19,.11,.33);
      box(station,m.orange,px,2.82,-4.98,.14,.41,.24);
    }
    placard(station,'R–0'+(i+1),x,3.94,-5.39,1.24,.37);
    box(station,m.dark,x,2.07,-5.43,3.47,3.3,.4,.12);
    box(station,m.panel,x,1.42,-5.09,1.26,1.86,.44,.1);
    box(station,m.mint,x,3.48,-5.16,1.86,.085,.1);
    for(const side of [-1,1]) box(station,m.metal,x+side*.99,1.61,-5.13,.16,1.87,.46);
    tube(station,m.metal,x,.44,-4.12,1.09,1.21,.16,20);
    ring(station,m.blue,x,.54,-4.12,1.03,.029,24);
    const unit=serviceRobot(i);
    updates.push(t=>{
      const cycle=(t+i*6)%34;
      const motion=smooth(6,13,cycle)-smooth(21,28,cycle);
      const travel=(cycle>=6 && cycle<13)||(cycle>=21 && cycle<28);
      unit.robot.position.set(2+x,.52-.14*motion,23.88+motion*6.77);
      unit.robot.rotation.y=Math.PI*(smooth(19.5,21,cycle)-smooth(29,30.5,cycle));
      unit.pose(t,travel?'巡视':motion<.1?'底座充电':'检查管线',travel?1:0);
    });
  }
  for(let i=0;i<4;i++) {
    const a=i*TAU/4+.29;
    const unit=serviceRobot(5+i,true);
    unit.robot.position.set(-49+Math.sin(a)*7.48,2.94,17+Math.cos(a)*7.48);
    unit.robot.rotation.y=a;
    updates.push(t=>unit.pose(t,'操作终端',0));
  }
  for(let i=0;i<3;i++) {
    const unit=serviceRobot(9+i);
    const x=-4.7+i*6.6;
    box(station,m.panel,x,1.08,4.76,3.45,1.38,1.52,.16);
    box(station,m.dark,x,1.74,4.76,3.62,.15,1.64,.059);
    placard(station,'O₂    /    '+(i+1),x,.97,5.535,1.18,.36);
    for(const side of [-1,1]) {
      for(let j=0;j<7;j++) box(station,m.gun,x+side*1.13,.69+j*.11,5.537,.67,.056,.051);
      cable(station,[[x+side*.55,1.45,5.48],[x+side*.63,1.01,5.77],[x+side*.34,.56,5.95],[x,.42,5.7]],.033,side>0?m.bronze:m.dark);
    }
    for(const side of [-1,1]) {
      const xValve=x+side*.56;
      const zValve=serviceBench.handwheelZ-station.position.z;
      tube(station,m.gun,xValve,1.87,zValve,.21,.26,.18,16);
      tube(station,m.bronze,xValve,1.99,zValve,.097,.097,.22,12);
      const valve=joint(station,xValve,serviceBench.handwheelY,zValve);
      ring(valve,m.orange,0,0,0,.184,.028,24);
      tube(valve,m.metal,0,.01,0,.063,.062,.091,6);
      tube(valve,m.gun,-side*.14,.031,0,.038,.041,.097,10);
      for(let k=0;k<3;k++) {
        const angle=k*TAU/3;
        beam(valve,m.orange,[0,0,0],[.18*Math.sin(angle),0,.18*Math.cos(angle)],.023);
      }
      seal(valve);
      updates.push(t=>{valve.rotation.y=side*valveAngle(t,9+i,side);});
      cable(station,[[xValve,1.9,zValve],[xValve,1.91,4.91],[x+side*.68,1.91,5.08],[x+side*1.35,1.91,5.08],[x+side*1.41,1.76,5.03]],.057,m.bronze);
      for(let k=0;k<5;k++) {
        box(station,m.gun,x+side*1.27,1.855,4.19+k*.147,.57,.072,.1);
      }
      for(const offset of [-.19,.19]) tube(station,m.silver,xValve+offset,1.844,4.81,.046,.046,.054,6);
    }
    box(station,m.gun,x,1.87,5.09,.79,.22,.5,.051);
    box(station,m.carbon,x,2.031,5.06,.74,.19,.39,.048).rotation.x=.39;
    for(let j=0;j<6;j++) box(station,j===5?m.amber:m.mint,x-.252+j*.101,2.159,5.107,.066,.029,.09).rotation.x=.39;
    unit.robot.position.set(2+x,.38,serviceBench.operatorZ);
    updates.push(t=>unit.pose(t,'校准阀组',0));
  }
  const workLight=new T.PointLight(0xd1eafa,1.23,8.6,1.65);
  workLight.position.set(1.36,4.35,5.29);
  station.add(workLight);
  updates.push(()=>{workLight.intensity=state.lights?1.23:0;});
  land.stamp(2,28,16,9);
  land.stamp(2,31,14,8,'cool',.78);
  seal(station);
  site(station,'机器人维护港','MRO  /  08','五个充电位按班次放行检修单元。外侧操作台负责检查气路，穹顶内的伙伴同步值班。',2.4,29);
  return station;
}

function miningArm() {
  const m=mats, digger=group(scene,-28,0,61);
  const base=joint(digger,0,2.1,0);
  for (const s of [-1,1]) {
    box(digger,m.tyre,s*1.91,.95,0,1.22,1.83,6.52,.51);
    for(let j=0;j<7;j++) tube(digger,m.gun,s*2.53,.95,-2.54+j*.84,.51,.51,.12,16).rotation.z=Math.PI/2;
  }
  tube(digger,m.metal,0,1.93,0,2.48,2.74,.57,24);
  box(base,m.orange,0,1.01,-.58,4.42,2.15,4.76,.42);
  box(base,m.dark,1.11,2.27,-.31,1.91,1.11,2.52,.22);
  const boom=joint(base,0,1.92,1.18);
  box(boom,m.gold,0,0,3.2,1.14,1.04,6.7,.22);
  beam(boom,m.metal,[0,.71,.01],[0,.83,5.48],.18);
  const stick=joint(boom,0,0,6.4);
  tube(stick,m.gun,0,0,0,.75,.75,1.6,16).rotation.z=Math.PI/2;
  box(stick,m.orange,0,0,2.97,.82,.83,6.03,.26);
  beam(stick,m.metal,[0,.69,.05],[0,.69,4.85],.14);
  const bucket=joint(stick,0,0,5.96);
  box(bucket,m.gun,0,-.22,.44,2.83,1.47,1.82,.31);
  for(let i=0;i<6;i++) box(bucket,m.metal,(i-2.5)*.44,-1,.91,.25,.75,.51);
  seal(digger);seal(base);seal(boom);seal(stick);seal(bucket);
  const tip=V();
  updates.push((t,dt)=>{
    const phase=(t%13)/13;
    const grab=smooth(.01,.16,phase)-smooth(.21,.36,phase);
    const drop=smooth(.52,.65,phase)-smooth(.72,.94,phase);
    base.rotation.y=.68+1.44*(smooth(.26,.5,phase)-smooth(.73,.99,phase));
    boom.rotation.x=-.84+.592*grab+.2*drop;
    stick.rotation.x=1.67-.54*grab;
    bucket.rotation.x=-.36-.73*grab+.78*drop;
    if((grab>.95 || drop>.92) && dt>0 && state.dust) {
      bucket.getWorldPosition(tip);
      eject(tip.x,Math.max(.18,tip.y-.41),tip.z,2,.3,1.4,.89);
    }
  });
  actor(digger,'月壤采掘机','EX-02  /  MINING','动臂抬升后回转，铲斗在卸料端翻转。月壤颗粒沿弹道落回地面。',3.7,25,()=>'采样与回转');
  return digger;
}
function surveyDrones() {
  const m=mats;
  for(let i=0;i<8;i++) {
    const drone=group(scene);
    box(drone,m.shell,0,0,0,1.62,.82,1.65,.28);
    box(drone,m.dark,0,.06,.74,1.28,.5,.31,.14);
    ball(drone,m.blue,0,.06,.91,.13);
    for(const side of [-1,1]) {
      box(drone,m.gun,side*1.04,0,0,.71,.31,1.04,.12);
      for(const z of [-.58,.58]) {
        tube(drone,m.metal,side*1.26,0,z,.31,.37,.59,12);
        tube(drone,m.blue,side*1.26,-.32,z,.28,.29,.071,12);
      }
      box(drone,side>0?m.red:m.mint,side*1.57,.05,.42,.13,.12,.3);
    }
    if(i%2) box(drone,m.bronze,0,-.72,0,1.24,.81,1.12,.11);
    seal(drone);
    actor(drone,i%2?'轻载运输机':'巡检无人机','UAV  /  0'+(i+1),'四只定向喷口调整姿态，沿设备外围检查天线、储罐与廊桥。',0,9,()=>'相对高度 '+drone.position.y.toFixed(1)+' m');
    updates.push(t=>{
      const a=t*(.117+i*.009)+i*2.17;
      const x=i%2?44:-49;
      drone.position.set(x+Math.sin(a)*26,16+5*Math.cos(a*2)+i*.75,16+Math.cos(a)*23);
      drone.rotation.set(.07*Math.sin(2*a),a+Math.PI/2,-.11*Math.sin(a),'YXZ');
    });
  }
}
function buildOperations(road) {
  buildDust();
  cargoCrane();
  const trucks=driveConvoy(road);
  const crew=maintenance();
  const excavator=miningArm();
  surveyDrones();
  freight=mineRail();
  return {trucks,crew,excavator};
}

// Shared pressure-cab fittings for the freight locomotive and the six-wheel carrier.
function cabHardware(root,isRail) {
  const m=mats;
  const cab=group(root,0,isRail?-.15:0,isRail?-.29:0);
  for(const side of [-1,1]) {
    // Window seals, handholds, running boards, skid protection and electrical raceways.
    box(cab,m.gun,side*1.55,3.39,3.61,.16,1.28,.23).rotation.z=side*.088;
    box(cab,m.silver,side*1.67,3.32,2.94,.13,1.24,.15).rotation.x=.21;
    box(cab,m.dark,side*1.693,3.39,1.01,.16,1.27,.17);
    box(cab,m.gun,side*1.68,2.79,2.09,.18,.14,2.67);
    box(cab,m.dark,side*1.695,3.9,2.15,.19,.15,2.57);
    box(cab,m.bone,side*1.69,3.16,1.21,.19,.76,.44,.08);
    box(cab,m.orange,side*1.79,3.16,1.21,.06,.31,.45);
    box(cab,m.panel,side*1.618,2.27,2.09,.17,.49,1.84);
    for(let i=0;i<3;i++) {
      box(cab,m.dark,side*1.706,2.13+i*.109,1.79,.052,.045,.85);
      box(cab,m.metal,side*1.706,2.13+i*.109,2.48,.064,.046,.34);
    }
    const handle=side*1.86;
    beam(cab,m.metal,[handle,2.02,.69],[handle,3.72,.69],.036);
    for(const y of [2,2.86,3.74]) beam(cab,m.gun,[side*1.57,y,.69],[handle,y,.69],.046);
    box(cab,m.dark,side*1.19,2.12,3.695,.87,.54,.24,.091);
    for(const x of [.995,1.34]) {
      tube(cab,m.metal,side*x,2.12,3.86,.151,.151,.12,12).rotation.x=Math.PI/2;
      tube(cab,m.white,side*x,2.12,3.93,.105,.105,.042,12).rotation.x=Math.PI/2;
    }
    box(cab,m.gun,side*1.5,1.65,3.88,.51,.48,.28,.063);
    for(const x of [1.34,1.52,1.7]) box(cab,m.gold,side*x,1.67,4.035,.071,.39,.041).rotation.z=-.43;
    beam(cab,m.metal,[side*1.64,1.38,3.84],[side*1.64,1.38,3.08],.073);
    box(cab,m.amber,side*1.7,3.96,3.12,.16,.082,.31);
    box(cab,m.silver,side*1.08,4.18,2.87,.14,.14,1.36);
    for(let j=0;j<4;j++) {
      box(cab,m.dark,side*(.59+j*.17),4.18,2.24,.064,.12,.51);
    }
    if(isRail) {
      for(let j=0;j<8;j++) {
        box(cab,m.dark,side*1.725,2.01,-2.65+j*.355,.1,.36,.13);
        box(cab,m.metal,side*1.71,3.64,-2.63+j*.356,.093,.21,.18);
      }
      beam(cab,m.metal,[side*1.87,1.31,-2.9],[side*1.87,1.31,.67],.065);
      box(cab,m.orange,side*1.73,2.43,-1.14,.13,.13,3.41);
    }
  }
  box(cab,m.gun,0,3.37,3.78,.14,1.21,.18);
  box(cab,m.metal,0,2.74,3.73,3.01,.12,.19);
  box(cab,m.dark,0,3.96,3.61,3.08,.17,.53,.071);
  box(cab,m.panel,0,4.09,3.61,2.98,.124,.58);
  for(let k=0;k<8;k++) box(cab,m.gun,0,1.48+k*.041,3.985,1.53,.021,.08);
  if(isRail) {
    box(cab,m.panel,0,4.06,1.83,3.48,.15,3.34,.07);
    box(cab,m.gun,0,4.19,1.51,2.77,.24,1.45,.1);
    for(let k=0;k<6;k++) box(cab,m.metal,0,4.34,.99+k*.201,2.34,.087,.093);
    box(cab,m.gun,0,2.07,3.63,3.27,.64,.3,.11);
    placard(cab,'OR  /  06',0,2.1,3.81,1.52,.53);
    box(cab,m.dark,0,1.46,3.72,3.51,.62,.54,.14);
    for(const side of [-1,1]) box(cab,m.blue,side*1.2,4.22,2.76,.36,.12,.14);
  }
}
function cable(parent,points,diameter,mat) {
  const curve=new T.CatmullRomCurve3(points.map(point=>V(...point)));
  return mesh(parent,new T.TubeGeometry(curve,points.length*3,diameter,6,false),mat);
}
function dressRobot(body,head,arms,legs) {
  const m=mats;
  for(const side of [-1,1]) {
    box(body,m.metal,side*.238,.4,.182,.055,.41,.11);
    tube(body,m.gun,side*.174,.42,-.432,.061,.061,.508,10);
    box(head,m.dark,side*.138,.243,-.012,.093,.045,.216);
    tube(head,m.metal,side*.335,.011,0,.092,.092,.033,16).rotation.z=Math.PI/2;
    tube(head,m.gun,side*.356,.011,0,.058,.059,.025,6).rotation.z=Math.PI/2;
    ring(head,m.metal,side*.117,.026,.314,.079,.012,16).rotation.x=0;
    ring(head,m.gun,side*.117,.026,.329,.055,.009,16).rotation.x=0;
    box(head,m.orange,side*.193,-.131,.197,.073,.022,.049);
    for(let k=0;k<4;k++) box(head,m.gun,side*(.038+k*.033),.176,.217,.015,.038,.022);
    for(let j=0;j<3;j++) box(body,m.gun,.056*side,.203+j*.048,.242,.079,.018,.026);
  }
  for(const {shoulder,elbow} of arms) {
    tube(shoulder,m.gun,0,-.18,0,.146,.141,.066,12);
    tube(elbow,m.orange,0,-.163,0,.121,.124,.049,12);
    box(elbow,m.dark,0,-.256,.092,.127,.14,.043,.019);
    tube(elbow,m.metal,0,-.37,0,.085,.093,.045,10);
  }
  for(const {hip,knee} of legs) {
    box(hip,m.gun,0,-.22,.178,.127,.142,.056,.02);
    tube(knee,m.metal,0,-.291,0,.123,.12,.052,12);
    box(knee,m.gun,0,-.406,.208,.244,.113,.132,.028);
  }
}
