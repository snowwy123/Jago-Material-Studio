// SPDX-License-Identifier: MIT
const test=require('node:test'),assert=require('node:assert/strict'),Shape=require('../Web/shape-view.js');
for(const kind of ['ball','block','drum','cloth','sheet'])test(kind+' faces outwards with unit normals and tangents along the picture',()=>{
 const m=Shape.build(kind,2),n=m.pos.length/3;assert.equal(m.nor.length/3,n);assert.equal(m.uv.length/2,n);assert.ok(Math.max(...m.idx.subarray(0,1000))<n);
 for(let i=0;i<n;i+=97){const N=[...m.nor.subarray(i*3,i*3+3)],X=[...m.tan.subarray(i*4,i*4+3)];assert.ok(Math.abs(Math.hypot(...N)-1)<1e-4);assert.ok(Math.abs(Math.hypot(...X)-1)<1e-4)}
 let ok=0,all=0;for(let i=0;i<m.idx.length;i+=3*53){const [a,b,c]=[0,1,2].map(k=>[...m.pos.subarray(m.idx[i+k]*3,m.idx[i+k]*3+3)]),u=b.map((q,k)=>q-a[k]),v=c.map((q,k)=>q-a[k]),x=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],N=m.nor.subarray(m.idx[i]*3,m.idx[i]*3+3),d=x.reduce((s,q,k)=>s+q*N[k],0);if(Math.hypot(...x)<1e-9)continue;all++;if(d>0)ok++}
 assert.equal(ok,all);
});
test('the 3D file is a valid container',()=>{const m=Shape.build('sheet',1),x=Shape.glb(m,{colour:new Uint8Array(5),orm:new Uint8Array(6),normal:new Uint8Array(7)},{name:'Oak'}),d=new DataView(x.buffer);assert.equal(d.getUint32(0,true),0x46546c67);assert.equal(d.getUint32(8,true),x.length);const n=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(x.subarray(20,20+n)));assert.equal(j.buffers[0].byteLength,d.getUint32(20+n,true));for(const v of j.bufferViews){assert.equal(v.byteOffset%4,0);assert.ok(v.byteOffset+v.byteLength<=j.buffers[0].byteLength)}assert.equal(j.materials[0].alphaMode,'OPAQUE')});
