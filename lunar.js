// Sky and relief are lit by the same moving sun as the launch apron.
function buildSpace() {
  const sky = group(scene);
  const uniforms = {
    sunlight: {value: V()}, daylight: {value: 1}, clock: {value: 0},
    galaxy: {value: assets.galaxy}, dayMap: {value: assets.earth}, weather: {value: assets.clouds}, lights: {value: assets.cities}
  };
  const skyMaterial = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms,
    vertexShader: `
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 sunlight;
      uniform sampler2D galaxy;
      uniform float daylight;
      void main(){
        vec3 dir=normalize(direction);
        float d=length(dir-sunlight);
        vec3 sky=vec3(.0017,.0039,.0073)*(.49+.35*daylight);
        vec3 north=normalize(vec3(.47,.85,.083));
        vec3 right=normalize(cross(vec3(0.,0.,-1.),north));
        vec3 center=cross(north,right);
        vec2 gal=vec2(atan(dot(dir,right),dot(dir,center))/6.2831853+.541,asin(clamp(dot(dir,north),-1.,1.))/3.1415926+.5);
        vec3 stars=texture2D(galaxy,gal).rgb;
        sky+=pow(stars,vec3(2.47))*vec3(.131,.165,.208)*(1.-daylight*.57);
        sky+=vec3(.004,.007,.012)*exp(-abs(dir.y)*11.);
        vec3 sun=vec3(1.,.84,.65)*(22.*(1.-smoothstep(.006,.008,d))
          +.00037/(d*d+.00004)+.047*exp(-d*6.5));
        gl_FragColor=vec4(sky+sun*daylight,1.);
      }`
  });
  const vault = mesh(sky, new T.SphereGeometry(5500, 48, 24), skyMaterial);
  // Fill only sky pixels after the opaque terrain and buildings have written depth.
  vault.renderOrder = 20;
  const positions = [], sizes = [], colors = [];
  for (let i = 0; i < 16700; i++) {
    const a = random(0, TAU);
    const h = i < 11100 ? random(-.22, 1) : Math.sin(a + .93) * .31 + (random()+random()+random()-1.5)*.19;
    const r = Math.sqrt(1 - h*h);
    positions.push(r*Math.cos(a)*4980, h*4980, r*Math.sin(a)*4980);
    const size = Math.pow(random(), 8);
    const cold = random(.68, 1.22);
    const energy = random(.03, .24) * (.35 + size * 4);
    colors.push(energy/cold, energy, energy*cold*1.2);
    sizes.push(random(.55, 1.28) + size * 1.48);
  }
  const stars = new T.BufferGeometry();
  stars.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  stars.setAttribute('tint', new T.Float32BufferAttribute(colors, 3));
  stars.setAttribute('size', new T.Float32BufferAttribute(sizes, 1));
  const points = new T.Points(stars, new T.ShaderMaterial({
    uniforms, blending: T.AdditiveBlending, transparent: true, depthWrite: false,
    vertexShader: `
      attribute float size; attribute vec3 tint;
      varying vec3 light;
      uniform float daylight;
      void main(){
        light=tint*(1.-.43*daylight);
        gl_PointSize=size;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 light;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(light*(1.-smoothstep(0.,.52,d)),1.);
      }`
  }));
  points.frustumCulled = false;
  points.renderOrder = -5;
  sky.add(points);

  const earth = mesh(sky, new T.SphereGeometry(339, 112, 80), new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 tex;
      varying vec3 N, eye;
      void main(){
        tex=uv;
        N=mat3(modelMatrix)*normal;
        eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 tex;
      varying vec3 N,eye;
      uniform sampler2D dayMap,weather,lights;
      uniform vec3 sunlight;
      uniform float clock;
      void main(){
        vec3 n=normalize(N), v=normalize(eye);
        vec3 l=normalize(sunlight+vec3(.24,.28,.58));
        float facing=max(0.,dot(n,v)), cosine=dot(n,l);
        float irradiance=smoothstep(-.13,.32,cosine);
        vec3 land=texture2D(dayMap,tex).rgb;
        float water=smoothstep(.025,.21,land.b-land.r);
        vec3 blue=mix(vec3(.012,.062,.19),vec3(.031,.21,.40),land.g);
        vec3 albedo=mix(pow(land,vec3(2.08))*.70,blue,water);
        vec2 flow=vec2(clock*.00019,0.);
        float cloud=texture2D(weather,tex+flow).r;
        cloud+=.28*texture2D(weather,tex*2.72+flow*.7).r;
        cloud+=.15*texture2D(weather,tex*4.11-flow*.52).r;
        cloud=smoothstep(.012,.70,cloud);
        float shadow=texture2D(weather,tex+flow-vec2(.0015,.001)).r;
        vec3 surface=mix(albedo*(1.-shadow*.7),vec3(.87,.925,1.),cloud);
        float reflection=pow(max(0.,dot(reflect(-l,n),v)),45.)*water*(1.-cloud);
        vec3 day=(surface*(.25+1.59*sqrt(max(0.,cosine)))+reflection*.42)*irradiance;
        float city=pow(max(0.,texture2D(lights,tex).r-.096),1.6);
        vec3 night=(vec3(.002,.005,.014)+albedo*.016+city*vec3(1.25,.61,.18)*(1.-cloud*.67))*(1.-irradiance);
        vec3 rim=vec3(.038,.27,.70)*pow(1.-facing,3.8)*(.17+1.84*irradiance);
        rim+=vec3(.38,.78,1.)*pow(1.-facing,15.)*(.08+1.75*irradiance);
        gl_FragColor=vec4(day+night+rim,1.);
      }`
  }));
  earth.rotation.order = 'ZXY';
  earth.rotation.z = -.23;
  earth.rotation.x = .02;
  const halo = mesh(sky, new T.SphereGeometry(359, 96, 64), new T.ShaderMaterial({
    uniforms, side: T.BackSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    vertexShader: `
      varying vec3 N,eye;
      void main(){
        N=normal;
        eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 sunlight;
      varying vec3 N,eye;
      void main(){
        vec3 n=normalize(N);
        float edge=abs(dot(n,normalize(eye)));
        float scattering=pow(min(1.,edge/.333),8.);
        float phase=smoothstep(-.35,.55,dot(n,sunlight));
        gl_FragColor=vec4(vec3(.055,.31,.75)*scattering*(.07+.98*phase),1.);
      }`
  }));
  return {sky, uniforms, earth, halo};
}

function updateLight() {
  const angle = (state.day - .25) * TAU;
  const altitude = Math.sin(angle);
  const day = smooth(-.075, .105, altitude);
  const direction = backdrop.uniforms.sunlight.value;
  direction.set(.286*Math.cos(angle), altitude, -.958*Math.cos(angle)).normalize();
  sun.position.copy(direction).multiplyScalar(288);
  sun.intensity = day * (2.52 + Math.max(altitude, 0) * .26);
  sun.color.copy(color(0xfff2df)).lerp(color(0xffc292), 1-smooth(0, .34, altitude));
  skyLight.intensity = lerp(.053, .16, day);
  earthLight.position.set(-160, 156, 110);
  earthLight.intensity = .24;
  earthLight.color.copy(color(0x76afff));
  const {uniforms, sky, earth, halo} = backdrop;
  uniforms.daylight.value = day;
  uniforms.clock.value = state.time;
  sky.position.copy(camera.position);
  earth.position.copy(camera.aspect < .9 ? V(-.307,.221,-1) : V(-.495,.151,-1)).normalize().multiplyScalar(3830);
  halo.position.copy(earth.position);
  earth.rotation.y = -3.05 + state.time * .003;
  for (const {mat, tint} of emissives) {
    mat.color.copy(tint).multiplyScalar(state.lights ? 1 - .28*day : .026);
  }
  land.uniforms.workLight.value = state.lights ? 1 - .77*day : 0;
  land.uniforms.morning.value = smooth(0,.24,altitude) * smooth(.73,.43,altitude) * smooth(.55,.46,state.day);
  return day;
}

// A nested grid preserves the foreground's resolution without a seam at the crater rim.
function buildTerrain() {
  const image = assets.height.image;
  const temp = document.createElement('canvas');
  temp.width = image.width;
  temp.height = image.height;
  const context = temp.getContext('2d');
  context.drawImage(image, 0, 0);
  const data = context.getImageData(0, 0, image.width, image.height).data;
  function read(x, z) {
    const offset = (z * image.width + x) * 4;
    return (data[offset] * 256 + data[offset + 1]) / 96 - 64;
  }
  function elevation(x, z) {
    const dist = Math.hypot(x, z);
    if (dist < 115) return 0;
    const u = clamp((x / 3600 + .5) * image.width - .5, 0, image.width - 1.01);
    const v = clamp((z / 3600 + .5) * image.height - .5, 0, image.height - 1.01);
    const i = Math.floor(u), j = Math.floor(v);
    const h = lerp(lerp(read(i,j),read(i+1,j),u-i), lerp(read(i,j+1),read(i+1,j+1),u-i),v-j);
    return smooth(115,146,dist) * h;
  }
  const steps = 370;
  const geo = new T.PlaneGeometry(1, 1, steps, steps);
  geo.rotateX(-Math.PI/2);
  const pos = geo.attributes.position;
  function spread(x) {
    const s = Math.abs(x)*2;
    return Math.sign(x) * (340*s + 1460*Math.pow(s, 3.6));
  }
  for (let i = 0; i < pos.count; i++) {
    const x = spread(pos.getX(i)), z = spread(pos.getZ(i));
    pos.setXYZ(i, x, elevation(x,z), z);
  }
  geo.computeVertexNormals();
  const imprint = paint(1536, 1536, (ctx, w, h) => {
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(0,0,w,h);
  }, false);
  const uniforms = {
    soil: {value: assets.soil}, basalt: {value: assets.rock},
    sandNormal: {value: assets.soilNormal}, rockNormal: {value: assets.rockNormal},
    contours: {value: assets.ridges}, imprint: {value: imprint},
    workLight: {value: 0}, morning: {value: 1},
    rovers: {value: Array.from({length:4},()=>new T.Vector4())}
  };
  const material = pbr(0xffffff, .015, .92);
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader = 'varying vec3 terrainPoint;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nterrainPoint = position;');
    shader.fragmentShader = `
      varying vec3 terrainPoint;
      uniform sampler2D soil, basalt, sandNormal, rockNormal, contours, imprint;
      uniform float workLight, morning;
      uniform vec4 rovers[4];
    ` + shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 p=terrainPoint.xz;
        float range=length(p);
        vec2 atlas=p*vec2(1.,-1.)/3600.+.5;
        vec3 hill=texture2D(contours,atlas).rgb;
        vec3 shade=texture2D(imprint,p*vec2(1.,-1.)/350.+.5).rgb;
        vec2 grit=p*vec2(1.,-1.)*.063;
        vec2 crag=p*vec2(1.,-1.)*.016+hill.xy*.056;
        float farRange=smoothstep(128.,380.,range);
        float blend=min(.94,.10+smoothstep(70.,260.,range)*.52+length(hill.xy-.5));
        float gravel=texture2D(soil,grit).r;
        float rock=texture2D(basalt,crag).r;
        float macroNoise=texture2D(soil,crag*.46).r;
        float dust=mix(gravel,rock,blend)*.78+macroNoise*.22;
        float ao=mix(1.,hill.b,mix(.48,1.,morning))*shade.r;
        diffuseColor.rgb=mix(vec3(.50,.505,.526),vec3(.43,.46,.51),farRange)
          *pow(vec3(max(.08,dust*.98)),vec3(1.54))*ao;
        totalEmissiveRadiance+=workLight*(shade.g*vec3(.77,.33,.085)+shade.b*vec3(.19,.43,.63))*dust;
        // Project the lit road and the shadow of each chassis into the local wheel frame.
        if(range<131.) {
          for(int i=0;i<4;i++) {
            vec4 rover=rovers[i];
            vec2 delta=p-rover.xy;
            float forward=dot(delta,rover.zw);
            float lateral=abs(dot(delta,vec2(rover.w,-rover.z)));
            float under=1.-smoothstep(.45,1.32,length(vec2(forward*.24,lateral*.42)));
            diffuseColor.rgb*=1.-under*.75;
            float litLane=smoothstep(3.68,6.73,forward)*(1.-smoothstep(7.,21.,forward));
            float spread=max(1.,forward*.25);
            float beam=1.-smoothstep(.18,1.16,abs(lateral-1.34)/spread);
            totalEmissiveRadiance+=vec3(.83,.83,.74)*dust*workLight*litLane*beam*.56;
          }
        }
      `)
      .replace('#include <normal_fragment_maps>', `
        vec2 a=texture2D(sandNormal,grit).rg*2.-1.;
        vec2 b=texture2D(rockNormal,crag).rg*2.-1.;
        vec2 slopes=(hill.xy*2.-1.)*smoothstep(120.,175.,range);
        vec3 up=vec3(slopes.x,sqrt(max(.015,1.-dot(slopes,slopes))),slopes.y);
        vec2 detail=mix(a*.75,b*.69,blend);
        up.xz+=detail*vec2(1.,-1.);
        normal=normalize(mat3(viewMatrix)*normalize(up));
      `)
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
        outgoingLight=mix(outgoingLight,vec3(.041,.054,.078),smoothstep(220.,1600.,range)*.69);
        gl_FragColor = vec4( outgoingLight, diffuseColor.a );
      `);
  };
  const surface = mesh(scene, geo, material);
  surface.castShadow = false;
  const ctx = imprint.image.getContext('2d');
  ctx.translate(768,768);
  ctx.scale(1536/350,1536/350);
  function stamp(x,z,rx,rz,type = 'ao',amount = .84,angle = 0) {
    ctx.save();
    ctx.translate(x,z);
    ctx.rotate(angle);
    ctx.scale(rx,rz);
    const gradient = ctx.createRadialGradient(0,0,0,0,0,1);
    const rgb = {ao:'0,0,0',warm:'0,255,0',cool:'0,0,255'}[type];
    gradient.addColorStop(0, 'rgba('+rgb+','+amount+')');
    gradient.addColorStop(type === 'ao' ? .62 : .28, 'rgba('+rgb+','+amount*.53+')');
    gradient.addColorStop(1, 'rgba('+rgb+',0)');
    ctx.globalCompositeOperation = type === 'ao' ? 'source-over' : 'lighter';
    ctx.fillStyle = gradient;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
    imprint.needsUpdate = true;
  }
  const gravel = pbr(0x868384,.04,.93, {map:assets.rock, normalMap:assets.rockNormal});
  const dummy = new T.Object3D();
  const pebbles=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),gravel,3800);
  pebbles.receiveShadow=true;
  pebbles.count=0;
  for (let n=0;n<5;n++) {
    const shape = new T.DodecahedronGeometry(1, n%2);
    const points = shape.attributes.position;
    for (let i=0;i<points.count;i++) {
      const x=points.getX(i), y=points.getY(i), z=points.getZ(i);
      const radius=1+.19*Math.sin(3*x+7*y+n)*Math.cos(z*5-n);
      points.setXYZ(i,(x+.19*y)*radius,y*radius,z*radius);
    }
    shape.computeVertexNormals();
    const stones = new T.InstancedMesh(shape,gravel,760);
    stones.receiveShadow = true;
    stones.castShadow = n < 3;
    stones.count=0;
    for (let i=0;i<760;i++) {
      const a=random(0,TAU), distance=random(93,345);
      const x=Math.sin(a)*distance, z=Math.cos(a)*distance;
      const r=.06 + (distance < 124 ? .65 : 2.9)*Math.pow(random(),5);
      dummy.position.set(x, elevation(x,z)+r*.09,z);
      dummy.rotation.set(random(-.35,.35), random(0,TAU), random(-.45,.45));
      dummy.scale.set(r*random(.85,1.65), r*random(.38,.89), r);
      dummy.updateMatrix();
      const batch=r<.45 ? pebbles : stones;
      batch.setMatrixAt(batch.count++,dummy.matrix);
      if (distance<154 && r>.15) stamp(x,z,2*r,1.72*r);
    }
    scene.add(stones);
  }
  scene.add(pebbles);
  return {surface, elevation, stamp, ctx, uniforms};
}

// Linear scene colour, depth-aware contact shading and a three-scale highlight pyramid.
function createOptics() {
  const hdr = renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
  const depth = renderer.capabilities.isWebGL2 || renderer.extensions.has('WEBGL_depth_texture');
  function target(withDepth = false) {
    const Target = withDepth && renderer.capabilities.isWebGL2 ? T.WebGLMultisampleRenderTarget : T.WebGLRenderTarget;
    const out = new Target(1, 1, {
      type: hdr ? T.HalfFloatType : T.UnsignedByteType, depthBuffer: withDepth,
      minFilter: T.LinearFilter, magFilter: T.LinearFilter
    });
    if (out.isWebGLMultisampleRenderTarget) out.samples = 2;
    if (withDepth && depth) out.depthTexture = new T.DepthTexture(1,1,T.UnsignedIntType);
    return out;
  }
  const frameBuffer = target(true);
  const layers = [target(), target(), target()];
  const screen = new T.Scene(), lens = new T.Camera();
  const vertexShader = `
    varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
  `;
  function pass(uniforms, fragmentShader) {
    return new T.ShaderMaterial({uniforms, vertexShader, fragmentShader, depthTest:false, depthWrite:false});
  }
  const blur = pass({image:{value:null}, stepUV:{value:new T.Vector2()}, cut:{value:1}}, `
    varying vec2 st;
    uniform sampler2D image;
    uniform vec2 stepUV;
    uniform float cut;
    vec3 hot(vec2 p) {
      vec3 s=texture2D(image,p).rgb;
      float energy=max(s.r,max(s.g,s.b));
      return min(s,vec3(3.35))*mix(1.,smoothstep(.54,1.48,energy),cut);
    }
    void main(){
      vec2 d=stepUV;
      vec3 sum=hot(st)*4.;
      sum+=(hot(st+d.xy)+hot(st-d.xy)+hot(st+vec2(d.x,-d.y))+hot(st+vec2(-d.x,d.y)))*2.;
      sum+=hot(st+vec2(d.x*2.,0.))+hot(st-vec2(d.x*2.,0.))+hot(st+vec2(0.,d.y*2.))+hot(st-vec2(0.,d.y*2.));
      gl_FragColor=vec4(sum/16.,1.);
    }
  `);
  const composite = pass({
    original:{value:frameBuffer.texture}, nearGlow:{value:layers[0].texture},
    farGlow:{value:layers[1].texture}, veil:{value:layers[2].texture},
    zmap:{value:frameBuffer.depthTexture || frameBuffer.texture}, texel:{value:new T.Vector2()},
    exposure:{value:1}, grainSeed:{value:0}, sunSpot:{value:V()}, focusDistance:{value:0}
  },`
    varying vec2 st;
    uniform sampler2D original,nearGlow,farGlow,veil,zmap;
    uniform float exposure,grainSeed,focusDistance;
    uniform vec3 sunSpot;
    uniform vec2 texel;
    float viewZ(vec2 p) {
      return .26/(1.-texture2D(zmap,p).r*(1.-.26/6900.));
    }
    // Small aperture blur in the wide shots, selective focus on close passes.
    vec3 lensFocus(vec3 centre,float z) {
      float aperture=1.-smoothstep(18.,69.,focusDistance);
      float coc=abs(1.-focusDistance/max(z,.1));
      float radius=aperture*min(.0036,max(0.,coc-.18)*.0047);
      if(aperture<=0.) return centre;
      vec2 disk=vec2(texel.x/texel.y,1.)*radius;
      vec2 spoke=vec2(.915,.403);
      vec3 sum=centre*2.;
      for(int i=0;i<10;i++) {
        vec2 stepUV=disk*spoke*sqrt(.1+float(i)*.1);
        sum+=texture2D(original,st+stepUV).rgb;
        spoke=mat2(-.7374,.6755,-.6755,-.7374)*spoke;
      }
      return mix(centre,sum/12.,smoothstep(.36,1.,radius/texel.y));
    }
    float contact(float z) {
      vec2 stepSize=texel*clamp(550./z,1.8,12.);
      float sum=0.;
      vec2 axis=vec2(.857,.515);
      for(int i=0;i<5;i++){
        vec2 delta=stepSize*axis*(.4+float(i)*.41);
        vec2 d=(vec2(z)-vec2(viewZ(st+delta),viewZ(st-delta)))/(.28+z*.009);
        vec2 side=clamp(d*1.8,-1.,1.)*(1.-smoothstep(vec2(.85),vec2(3.8),abs(d)));
        sum+=max(0.,side.x+side.y-.12);
        axis=mat2(.362,.932,-.932,.362)*axis;
      }
      return mix(max(.48,1.-sum*.091),1.,smoothstep(390.,460.,z));
    }
    vec3 film(vec3 x){
      x=max(x,vec3(0.));
      vec3 result=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
      return pow(clamp(result,0.,1.),vec3(.455));
    }
    float luma(vec3 s){return dot(s,vec3(.299,.587,.114));}
    void main(){
      vec3 rgb=texture2D(original,st).rgb;
      vec3 n=texture2D(original,st+vec2(0.,texel.y)).rgb;
      vec3 s=texture2D(original,st-vec2(0.,texel.y)).rgb;
      vec3 e=texture2D(original,st+vec2(texel.x,0.)).rgb;
      vec3 w=texture2D(original,st-vec2(texel.x,0.)).rgb;
      vec2 grad=vec2(luma(n-s),luma(w-e));
      float edge=length(grad);
      vec2 along=grad/(edge+.001)*texel*.64;
      vec3 soft=(texture2D(original,st+along).rgb+texture2D(original,st-along).rgb)*.5;
      rgb=mix(rgb,soft,.64*smoothstep(.018,.28,edge));
      ${depth ? 'float z=viewZ(st); rgb=lensFocus(rgb,z)*contact(z);' : ''}
      vec3 bloom=texture2D(nearGlow,st).rgb*.16+texture2D(farGlow,st).rgb*.13+texture2D(veil,st).rgb*.12;
      vec2 dx=vec2(texel.x*8.,0.);
      bloom+=(texture2D(farGlow,st+dx).rgb+texture2D(farGlow,st-dx).rgb)*.032;
      vec2 q=st-.5;
      vec2 offset=st-sunSpot.xy;
      offset.x*=texel.y/texel.x;
      float radius=length(offset);
      float visible=sunSpot.z*smoothstep(.65,1.9,texture2D(original,sunSpot.xy).r);
      float star=atan(offset.y,offset.x);
      float flare=pow(abs(cos(star*5.)),105.)*.39*exp(-radius*28.);
      flare+=.48*exp(-abs(offset.y)*630.-abs(offset.x)*8.);
      flare+=.18*exp(-radius*9.);
      vec2 ghost=st-.5+(sunSpot.xy-.5)*.66;
      ghost.x*=texel.y/texel.x;
      flare+=.006*exp(-35.*abs(length(ghost)-.058));
      rgb+=visible*vec3(1.,.74,.46)*flare;
      rgb=(rgb+bloom)*exposure*(1.-.56*dot(q,q));
      vec3 col=film(rgb);
      col=mix(col, col*vec3(.80,.95,1.09),.62*(1.-smoothstep(.04,.61,luma(col))));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy+grainSeed,vec2(.06711,.005837))));
      gl_FragColor=vec4(col+(grain-.5)*.012,1.);
    }
  `);
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),blur);
  quad.frustumCulled = false;
  screen.add(quad);
  if (parallelShaders) {
    renderer.compile(screen,lens);
    quad.material = composite;
    renderer.compile(screen,lens);
    quad.material = blur;
  }
  const pixel = new T.Vector2();
  function resize() {
    renderer.setPixelRatio(sceneScale());
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.getDrawingBufferSize(pixel);
    frameBuffer.setSize(pixel.x,pixel.y);
    layers.forEach((item,i) => {
      const divisor = [2,4,10][i];
      item.setSize(Math.max(1,Math.floor(pixel.x/divisor)), Math.max(1,Math.floor(pixel.y/divisor)));
    });
    composite.uniforms.texel.value.set(1/pixel.x,1/pixel.y);
  }
  resize();
  function render(day) {
    renderer.info.reset();
    const refresh=flight.active && flight.height<65 ? 2 : 3;
    renderer.shadowMap.needsUpdate = state.shadows && day>0 &&
      (renderer.shadowMap.needsUpdate || (!state.paused && frame%refresh===0) || frame<2);
    renderer.setRenderTarget(frameBuffer);
    renderer.render(scene,camera);
    quad.material = blur;
    let source = frameBuffer;
    for (const layer of layers) {
      blur.uniforms.image.value = source.texture;
      blur.uniforms.stepUV.value.set(1.3/source.width,1.3/source.height);
      blur.uniforms.cut.value = source === frameBuffer ? 1 : 0;
      renderer.setRenderTarget(layer);
      renderer.render(screen,lens);
      source = layer;
    }
    const solarPoint=composite.uniforms.sunSpot.value;
    solarPoint.copy(backdrop.uniforms.sunlight.value).multiplyScalar(1200).add(camera.position).project(camera);
    const fade=1-smooth(.96,1,Math.max(Math.abs(solarPoint.x),Math.abs(solarPoint.y)));
    solarPoint.set(solarPoint.x*.5+.5,solarPoint.y*.5+.5,solarPoint.z<1?day*fade:0);
    composite.uniforms.exposure.value = lerp(1.24, 1.02, day);
    composite.uniforms.grainSeed.value = Math.floor(state.time*24)%47;
    composite.uniforms.focusDistance.value = camera.position.distanceTo(view.target);
    quad.material = composite;
    renderer.setRenderTarget(null);
    renderer.render(screen,lens);
  }
  return {render, resize, hdr};
}
