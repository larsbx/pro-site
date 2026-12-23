// Procedural paper and cutting-mat textures shared by the paper views.
import {CanvasTexture,SRGBColorSpace,RepeatWrapping} from 'three';

// Deterministic fibres: the same paper every load.
export const rng=seed=>()=>((seed=Math.imul(seed^seed>>>15,1|seed)+0x6d2b79f5|0)>>>0)/2**32;

export function fibres(ctx,W,H,base,ink,seed){
  const r=rng(seed);ctx.fillStyle=base;ctx.fillRect(0,0,W,H);
  for(let i=0;i<W*H/90;i++){const x=r()*W,y=r()*H,a=r()*Math.PI,l=3+r()*14;
    ctx.strokeStyle=ink(r());ctx.lineWidth=.4+r()*.8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);ctx.stroke();}
}
export function canvas(W,H){const c=document.createElement('canvas');c.width=W;c.height=H;return c;}
export function grain(){
  const c=canvas(256,256),g=c.getContext('2d'),img=g.createImageData(256,256),r=rng(7);
  for(let i=0;i<img.data.length;i+=4){const v=200+r()*55;img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=255;}
  g.putImageData(img,0,0);fibres(g,256,256,'rgba(0,0,0,0)',k=>`rgba(${k<.5?90:255},${k<.5?90:255},${k<.5?90:255},.35)`,11);
  const t=new CanvasTexture(c);t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(3,3);return t;
}
export function mat(){
  const c=canvas(1024,1024),g=c.getContext('2d');g.fillStyle='#2c5a4c';g.fillRect(0,0,1024,1024);
  for(let i=0;i<=32;i++){const p=i*32,major=i%4===0;g.strokeStyle=major?'rgba(225,240,230,.32)':'rgba(225,240,230,.13)';g.lineWidth=major?2:1;
    g.beginPath();g.moveTo(p,0);g.lineTo(p,1024);g.moveTo(0,p);g.lineTo(1024,p);g.stroke();}
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.wrapS=t.wrapT=RepeatWrapping;return t;
}
