// Numerical display-aid functions adapted from the pinned math-vizops template.
// Ray polylines come from data/wake-lab-rays.json via src/generated/wake-rays.json.
const RAY_INK=['#e3b341','#79c0ff'];
export function wakeBackground(canvas){
const ctx=canvas.getContext("2d"),W=canvas.width,H=canvas.height;
var xmin=-2.15,xmax=0.8,ymin=-1.15,ymax=1.15;
function sx(x){return(x-xmin)/(xmax-xmin)*W}function sy(y){return(ymax-y)/(ymax-ymin)*H}
var background=null;
function drawBackground(){
 var img=ctx.createImageData(W,H),d=img.data,max=85;
 for(var yy=0;yy<H;yy++){var ci=ymax-(yy/H)*(ymax-ymin);for(var xx=0;xx<W;xx++){var cr=xmin+(xx/W)*(xmax-xmin),zr=0,zi=0,it=0;while(it<max&&zr*zr+zi*zi<=4){var nr=zr*zr-zi*zi+cr;zi=2*zr*zi+ci;zr=nr;it++}var k=4*(yy*W+xx),v=it===max?18:Math.floor(30+150*it/max);d[k]=v;d[k+1]=v;d[k+2]=v+4;d[k+3]=255}}
 ctx.putImageData(img,0,0);background=ctx.getImageData(0,0,W,H)
}
drawBackground();return background;
}
export function drawWake(canvas,row,background,rays){
const ctx=canvas.getContext("2d"),W=canvas.width,H=canvas.height;
var xmin=-2.15,xmax=0.8,ymin=-1.15,ymax=1.15;
function sx(x){return(x-xmin)/(xmax-xmin)*W}function sy(y){return(ymax-y)/(ymax-ymin)*H}
if(!ctx)return;if(background)ctx.putImageData(background,0,0);
 var p=row.p,q=row.q,nums=row.cycle,M=row.den,lo=row.lo,hi=row.hi,t=2*Math.PI*p/q;
 var lr=Math.cos(t),li=Math.sin(t),l2r=Math.cos(2*t),l2i=Math.sin(2*t);
 var cr=lr/2-l2r/4,ci=li/2-l2i/4,rx=sx(cr),ry=sy(ci);
 ctx.save();ctx.lineWidth=2.5;ctx.lineJoin='round';
 rays.forEach(function(ray,k){ctx.strokeStyle=RAY_INK[k];ctx.beginPath();ray.forEach(function(z,i){i?ctx.lineTo(sx(z[0]),sy(z[1])):ctx.moveTo(sx(z[0]),sy(z[1]))});ctx.lineTo(rx,ry);ctx.stroke()});ctx.restore();ctx.shadowColor='rgba(0,0,0,.9)';ctx.shadowBlur=4;
 ctx.fillStyle='#f85149';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(rx,ry,7,0,2*Math.PI);ctx.fill();ctx.stroke();
 ctx.font='bold 15px system-ui';ctx.fillStyle='#fff';ctx.fillText(p+'/'+q+' root',Math.min(W-110,rx+12),Math.max(20,ry-12));
 ctx.font='12px system-ui';ctx.fillStyle='#c9d1d9';var label='c ≈ '+cr.toFixed(6)+(ci<0?' − ':' + ')+Math.abs(ci).toFixed(6)+'i',lw=ctx.measureText(label).width,fits=rx+12+lw<=W-6;ctx.fillText(label,fits?rx+12:rx-12-lw,fits?Math.max(38,ry+7):ry+24);
 ctx.fillStyle=RAY_INK[0];ctx.fillText('θ₋ = '+lo+'/'+M,12,24);ctx.fillStyle=RAY_INK[1];ctx.fillText('θ₊ = '+hi+'/'+M,12,42);ctx.fillStyle='#c9d1d9';ctx.fillText('Newton-traced rays',12,60);

}
