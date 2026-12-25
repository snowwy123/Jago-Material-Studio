// SPDX-License-Identifier: MIT
// Shows the material on a solid shape while you work, and saves that shape as a 3D file (GLB).
const MaterialShape=(()=>{
 const T=Math.PI*2;
 // Meshes use the glTF convention: Y up, and V running down the picture.
 function build(kind,repeat=2){
  const pos=[],nor=[],uv=[],tan=[],idx=[];
  const sheet=(nu,nv,at)=>{const base=pos.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=at(i/nu,j/nv);pos.push(...p.p);nor.push(...p.n);uv.push(...p.uv);tan.push(...p.t,1)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=base+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d)}};
  if(kind==='block'){
   // Slightly softened edges catch the light.
   const r=.09,h=.78,n=40,faces=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,1,0],[0,0,-1]],[[0,0,-1],[0,1,0],[1,0,0]],[[0,0,1],[0,1,0],[-1,0,0]],[[1,0,0],[0,0,-1],[0,1,0]],[[1,0,0],[0,0,1],[0,-1,0]]];
   for(const [x,y,z]of faces)sheet(n,n,(u,v)=>{const a=(u*2-1)*h,b=(1-v*2)*h,raw=x.map((_,k)=>x[k]*a+y[k]*b+z[k]*h),core=raw.map(q=>Math.max(-h+r,Math.min(h-r,q))),d=raw.map((q,k)=>q-core[k]),l=Math.hypot(...d)||1,nn=d.map(q=>q/l);return{p:core.map((q,k)=>q+nn[k]*r),n:nn,uv:[u*repeat*.7,v*repeat*.7],t:x}});
  }else if(kind==='drum'){
   sheet(128,64,(u,v)=>{const a=u*T;return{p:[Math.sin(a)*.72,.85-v*1.7,Math.cos(a)*.72],n:[Math.sin(a),0,Math.cos(a)],uv:[u*Math.round(repeat*1.5),v*repeat*.6],t:[Math.cos(a),0,-Math.sin(a)]}});
   for(const s of [1,-1])sheet(96,24,(u,v)=>{const a=u*T*s,q=.72*v;return{p:[Math.sin(a)*q,.85*s,Math.cos(a)*q],n:[0,s,0],uv:[.5+Math.sin(a)*q*repeat*.32,.5+Math.cos(a)*q*repeat*.32*s],t:[1,0,0]}});
  }else if(kind==='cloth'){
   const y=(x,z)=>{const r=Math.hypot(x,z),a=Math.atan2(z,x),fall=Math.max(0,r-.55);return .62-(Math.sqrt(fall*fall+.03)-.173)*.98-Math.min(1,fall*2.2)*(.075*Math.cos(a*7+.6)+.04*Math.sin(a*11))*(1+fall)-r*r*.03};
   sheet(180,180,(u,v)=>{const x=(u-.5)*2.5,z=(v-.5)*2.5,e=.004,dx=(y(x+e,z)-y(x-e,z))/(2*e),dz=(y(x,z+e)-y(x,z-e))/(2*e),l=Math.hypot(dx,1,dz),k=1/Math.hypot(1,dx);return{p:[x*.84,y(x,z)-.05,z*.84],n:[-dx/l,1/l,-dz/l],uv:[u*repeat,v*repeat],t:[k,dx*k,0]}});
  }else if(kind==='sheet')sheet(160,160,(u,v)=>({p:[(u-.5)*1.9,(.5-v)*1.9,0],n:[0,0,1],uv:[u*repeat,v*repeat],t:[1,0,0]}));
  else sheet(192,96,(u,v)=>{const a=u*T,b=v*Math.PI,s=Math.sin(b);return{p:[Math.sin(a)*s,Math.cos(b),Math.cos(a)*s],n:[Math.sin(a)*s,Math.cos(b),Math.cos(a)*s],uv:[u*Math.max(1,Math.round(repeat*2)),v*Math.max(1,Math.round(repeat*2))/2],t:[Math.cos(a),0,-Math.sin(a)]}});
  return{pos:new Float32Array(pos),nor:new Float32Array(nor),uv:new Float32Array(uv),tan:new Float32Array(tan),idx:new Uint32Array(idx)};
 }
 // One self-contained binary glTF: mesh, material and its three pictures.
 function glb(mesh,images,{name='Material',clear=false}={}){
  const parts=[],views=[];let at=0;const put=(bytes,target)=>{views.push({buffer:0,byteOffset:at,byteLength:bytes.byteLength,...(target?{target}:{})});const pad=(4-bytes.byteLength%4)%4;parts.push(bytes,new Uint8Array(pad));at+=bytes.byteLength+pad;return views.length-1},raw=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),low=[1e9,1e9,1e9],high=[-1e9,-1e9,-1e9];
  for(let i=0;i<mesh.pos.length;i++){low[i%3]=Math.min(low[i%3],mesh.pos[i]);high[i%3]=Math.max(high[i%3],mesh.pos[i])}
  const n=mesh.pos.length/3,acc=[{bufferView:put(raw(mesh.pos),34962),componentType:5126,count:n,type:'VEC3',min:low,max:high},{bufferView:put(raw(mesh.nor),34962),componentType:5126,count:n,type:'VEC3'},{bufferView:put(raw(mesh.uv),34962),componentType:5126,count:n,type:'VEC2'},{bufferView:put(raw(mesh.tan),34962),componentType:5126,count:n,type:'VEC4'},{bufferView:put(raw(mesh.idx),34963),componentType:5125,count:mesh.idx.length,type:'SCALAR'}];
  const pictures=['colour','orm','normal'].map(k=>({name:k,mimeType:'image/png',bufferView:put(images[k])}));
  const json={asset:{version:'2.0',generator:'Jago Material Studio'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name}],meshes:[{name,primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2,TANGENT:3},indices:4,material:0}]}],materials:[{name,doubleSided:true,alphaMode:clear?'MASK':'OPAQUE',...(clear?{alphaCutoff:.5}:{}),pbrMetallicRoughness:{baseColorTexture:{index:0},metallicRoughnessTexture:{index:1},metallicFactor:1,roughnessFactor:1},normalTexture:{index:2}}],textures:[0,1,2].map(source=>({source,sampler:0})),samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],images:pictures,accessors:acc,bufferViews:views,buffers:[{byteLength:at}]};
  let text=new TextEncoder().encode(JSON.stringify(json));const pad=(4-text.length%4)%4,total=12+8+text.length+pad+8+at,out=new Uint8Array(total),d=new DataView(out.buffer);
  d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,total,true);d.setUint32(12,text.length+pad,true);d.setUint32(16,0x4e4f534a,true);out.set(text,20);out.fill(32,20+text.length,20+text.length+pad);let o=20+text.length+pad;d.setUint32(o,at,true);d.setUint32(o+4,0x004e4942,true);o+=8;for(const p of parts){out.set(p,o);o+=p.length}return out;
 }
 return{build,glb};
})();
if(typeof module!=='undefined')module.exports=MaterialShape;
else (()=>{
 const canvas=$('shapeCanvas'),state={on:false,kind:'ball',repeat:2,relief:1,light:.6,turn:.5,tilt:.25,far:3.6,spin:false,back:'#e8dfd0'};let gl,program,sky,mesh,maps={},uniform={},frame=0,serial=0,busy=null,again=false,last=0;
 const vertex=`#version 300 es
 in vec3 p;in vec3 n;in vec2 t;in vec4 g;uniform mat4 view,proj;uniform sampler2D heightMap;uniform float relief;out vec3 P,N,X;out vec2 U;
 void main(){float h=textureLod(heightMap,t,2.).r-.5;vec3 q=p+n*h*relief*.035;P=q;N=n;X=g.xyz;U=t;gl_Position=proj*view*vec4(q,1.);}`;
 const light=`
 vec3 studio(vec3 d,float rough){
  float a=lightTurn;vec3 key=normalize(vec3(sin(a)*.8,.75,cos(a)*.8)),fill=normalize(vec3(-cos(a),.2,sin(a)));float soft=mix(.03,.75,rough);
  vec3 c=mix(vec3(.16,.14,.13),vec3(.62,.66,.72),smoothstep(-1.,1.,d.y+.15));
  c+=vec3(5.2,4.8,4.2)*smoothstep(.86-soft,.96+soft*.25,dot(d,key))*mix(1.,.28,rough);
  c+=vec3(.9,1.1,1.4)*smoothstep(.7-soft,.95+soft*.3,dot(d,fill))*mix(1.,.4,rough);
  float strip=smoothstep(.09+soft*.4,.02,abs(d.x*cos(a)-d.z*sin(a)+.55))*smoothstep(-.3,.5,d.y);c+=vec3(1.5)*strip*(1.-rough);return c;}`;
 const fragment=`#version 300 es
 precision highp float;in vec3 P,N,X;in vec2 U;uniform sampler2D colourMap,heightMap,roughMap,metalMap;uniform vec3 eye,back;uniform float relief,lightTurn;out vec4 o;${light}
 vec3 lin(vec3 c){return pow(c,vec3(2.2));}
 float D(float nh,float r){float a=r*r*r*r,d=nh*nh*(a-1.)+1.;return a/(3.14159*d*d);}
 float V(float nv,float nl,float r){float k=(r+1.)*(r+1.)/8.;return 1./(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k));}
 vec3 F(vec3 f,float c){return f+(1.-f)*pow(1.-c,5.);}
 void main(){vec2 e=1./vec2(textureSize(heightMap,0));vec3 n=normalize(N),t=normalize(X-n*dot(n,X)),b=cross(n,t),v=normalize(eye-P);
  vec2 s=vec2(texture(heightMap,U+vec2(e.x,0.)).r-texture(heightMap,U-vec2(e.x,0.)).r,texture(heightMap,U+vec2(0.,e.y)).r-texture(heightMap,U-vec2(0.,e.y)).r)*relief*5.;
  if(!gl_FrontFacing){n=-n;}
  n=normalize(n-t*s.x+b*s.y);vec4 c=texture(colourMap,U);vec3 base=mix(vec3(.62,.58,.52),lin(c.rgb),c.a);float r=clamp(mix(.85,texture(roughMap,U).r,c.a),.06,1.),m=texture(metalMap,U).r*c.a;
  float nv=max(dot(n,v),.001);vec3 f0=mix(vec3(.04),base,m),l=normalize(vec3(sin(lightTurn)*.8,.75,cos(lightTurn)*.8)),h=normalize(l+v);float nl=max(dot(n,l),0.);
  vec3 k=F(f0,max(dot(h,v),0.)),direct=(D(max(dot(n,h),0.),r)*V(nv,max(nl,.001),r)*k+base*(1.-m)*(1.-k)/3.14159)*nl*3.1;
  vec3 kr=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.),refl=reflect(-v,n);float shade=.55+.45*smoothstep(.15,.6,texture(heightMap,U).r*relief+(1.-relief)*.6);
  vec3 col=direct+(studio(n,1.)*base*(1.-m)*(1.-kr)*.62+studio(refl,r)*kr)*shade;
  col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);}`;
 const make=(v,f)=>{const p=gl.createProgram();for(const [kind,text]of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const s=gl.createShader(kind);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p};
 function start(){if(gl)return;gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error('This computer cannot show 3D shapes here.');program=make(vertex,fragment);
  sky=make('#version 300 es\nin vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,.999,1.);}','#version 300 es\nprecision highp float;in vec2 q;uniform vec3 back;out vec4 o;void main(){float g=length(q-vec2(0.,.1));o=vec4(back*(1.06-g*g*.22),1.);}');
  const full=gl.createBuffer();sky.buffer=full;gl.bindBuffer(gl.ARRAY_BUFFER,full);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  for(const k of ['view','proj','relief','lightTurn','eye','back','colourMap','heightMap','roughMap','metalMap'])uniform[k]=gl.getUniformLocation(program,k);shape()}
 function shape(){const m=MaterialShape.build(state.kind,state.repeat);if(mesh)mesh.buffers.forEach(b=>gl.deleteBuffer(b));mesh={count:m.idx.length,vao:gl.createVertexArray(),buffers:[]};gl.bindVertexArray(mesh.vao);for(const [name,data,size]of [['p',m.pos,3],['n',m.nor,3],['t',m.uv,2],['g',m.tan,4]]){const b=gl.createBuffer(),at=gl.getAttribLocation(program,name);mesh.buffers.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);if(at>=0){gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,size,gl.FLOAT,false,0,0)}}const i=gl.createBuffer();mesh.buffers.push(i);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.idx,gl.STATIC_DRAW);gl.bindVertexArray(null)}
 async function load(){const ticket=++serial,doc=clone(project);if(before)doc.layers.forEach(l=>l.effects=[]);const got={};for(const channel of ['colour','height','roughness','metallic']){got[channel]=await MaterialNext.render(doc,512,{channel,time:materialTime});if(ticket!==serial||!state.on)return}
  for(const [k,c]of Object.entries(got)){const t=maps[k]||=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}draw()}
 // Edits arrive faster than four maps can be drawn, so only the newest waits.
 function refresh(){if(!state.on)return Promise.resolve();again=true;return busy||=(async()=>{try{while(again){again=false;await load()}}catch(e){status(e.message)}finally{busy=null}})()}
 const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
 function paintShape(w,h){gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.useProgram(sky);gl.bindBuffer(gl.ARRAY_BUFFER,sky.buffer);const at=gl.getAttribLocation(sky,'p');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);gl.uniform3fv(gl.getUniformLocation(sky,'back'),hex(state.back));gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(program);const cy=Math.cos(state.tilt),eye=[Math.sin(state.turn)*cy*state.far,Math.sin(state.tilt)*state.far,Math.cos(state.turn)*cy*state.far],z=eye.map(v=>v/state.far),x=[Math.cos(state.turn),0,-Math.sin(state.turn)],y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]],view=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,0,0,-state.far,1],f=2.1*Math.min(1,w/h),n=.1,q=20;
  gl.uniformMatrix4fv(uniform.view,false,view);gl.uniformMatrix4fv(uniform.proj,false,[f*h/w,0,0,0,0,f,0,0,0,0,(q+n)/(n-q),-1,0,0,2*q*n/(n-q),0]);gl.uniform3fv(uniform.eye,eye);gl.uniform1f(uniform.relief,state.relief);gl.uniform1f(uniform.lightTurn,state.light*T2);['colour','height','roughness','metallic'].forEach((k,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,maps[k]);gl.uniform1i(uniform[{colour:'colourMap',height:'heightMap',roughness:'roughMap',metallic:'metalMap'}[k]],i)});gl.activeTexture(gl.TEXTURE0);
  gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_INT,0);gl.bindVertexArray(null)}
 const T2=Math.PI*2;
 function draw(){if(frame||!state.on)return;frame=requestAnimationFrame(now=>{frame=0;if(!state.on||!maps.colour)return;const r=canvas.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}if(state.spin){state.turn+=Math.min(.05,(now-(last||now))/1000*.5);last=now}else last=0;paintShape(w,h);if(state.spin)draw()})}
 function show(on){if(on)try{start()}catch(e){return status(e.message)}state.on=on;document.body.classList.toggle('on-shape',on);$('shapeBtn').setAttribute('aria-pressed',on);$('shapeCanvas').hidden=$('shapeBar').hidden=!on;if(on){$('viewTile').disabled=$('compare').disabled=false;refresh();canvas.focus({preventScroll:true})}else{serial++;schedule()}}
 async function picture(){status('Making the picture…');await flat();await refresh();const w=canvas.width,h=canvas.height;canvas.width=canvas.height=2048;try{paintShape(2048,2048);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));download(blob,safeName(project.name)+'-on-'+state.kind+'.png');status('Picture saved, 2048 × 2048.')}finally{canvas.width=w;canvas.height=h;draw()}}
 async function model({size=1024,kind=state.kind,repeat=state.repeat,relief=state.relief}={}){const doc=clone(project),out=await SurfaceWorkbench.maps(doc,size,2*relief),images={};let clear=false;const a=out.colour.getContext('2d').getImageData(0,0,size,size).data;for(let i=3;i<a.length;i+=4)if(a[i]<250){clear=true;break}for(const k of ['colour','orm','normal']){const blob=await new Promise(r=>out[k].toBlob(r,'image/png'));images[k]=new Uint8Array(await blob.arrayBuffer())}return MaterialShape.glb(MaterialShape.build(kind,repeat),images,{name:project.name,clear})}
 $('shapeBtn').onclick=()=>show(!state.on);$('shapeLeave').onclick=()=>show(false);
 for(const b of document.querySelectorAll('[data-shape-kind]'))b.onclick=()=>{state.kind=b.dataset.shapeKind;document.querySelectorAll('[data-shape-kind]').forEach(x=>x.setAttribute('aria-pressed',x===b));shape();draw()};
 const slide=(id,key,text,after=()=>{})=>{const e=$(id),say=()=>{$(id+'Value').textContent=text(state[key])};e.value=state[key];e.oninput=()=>{state[key]=+e.value;say();after();draw()};say()};
 slide('shapeRepeat','repeat',v=>v+' ×',()=>shape());slide('shapeRelief','relief',v=>Math.round(v*100)+'%');slide('shapeLight','light',v=>Math.round(v*360)+'°');
 $('shapeBack').oninput=e=>{state.back=e.target.value;draw()};$('shapeSpin').onchange=e=>{state.spin=e.target.checked;draw()};
 $('shapePicture').onclick=()=>picture().catch(e=>status(e.message));$('shapeModel').onclick=async e=>{const b=e.currentTarget;b.disabled=true;status('Making the 3D file…');try{download(new Blob([await model()],{type:'model/gltf-binary'}),safeName(project.name)+'.glb');status('3D file saved. It opens in Blender, Windows 3D Viewer and game engines.')}catch(x){status(x.message)}finally{b.disabled=false}};
 let drag=null;canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,e.shiftKey||e.button===2];canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(!drag)return;const x=(e.clientX-drag[0])*.008,y=(e.clientY-drag[1])*.008;drag[0]=e.clientX;drag[1]=e.clientY;if(drag[2]){state.light=(state.light+x/T2+1)%1;$('shapeLight').value=state.light;$('shapeLight').dispatchEvent(new Event('input'))}else{state.turn-=x;state.tilt=Math.max(-1.4,Math.min(1.4,state.tilt+y))}draw()};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;canvas.oncontextmenu=e=>e.preventDefault();
 const zoom=k=>{state.far=Math.max(1.9,Math.min(8,state.far*k));draw()};canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?.92:1.08)},{passive:false});
 canvas.onkeydown=e=>{const step={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];if(step){e.preventDefault();e.stopPropagation();state.turn+=step[0];state.tilt=Math.max(-1.4,Math.min(1.4,state.tilt+step[1]));draw()}else if(e.key==='Escape')show(false);else if(e.key==='+'||e.key==='=')zoom(.92);else if(e.key==='-')zoom(1.08)};
 new ResizeObserver(draw).observe(canvas);
 const flat=paint;paint=async function(){await flat();if(state.on)refresh()};
 const exportFlat=exportDialog;exportDialog=function(){exportFlat();const b=document.createElement('button');b.id='exportShape';b.textContent='On a 3D shape (picture or GLB)…';($('downloadAll')||$('confirmExport')).after(b);b.onclick=()=>{closeDialog();show(true);$('shapeMenu').showPopover()}};JagoMaterial.exportDialog=exportDialog;
 window.JagoShapeView={state,show,refresh,model,get waiting(){return busy}};
})();
