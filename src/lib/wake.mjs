// Numerical display-aid functions adapted from the pinned math-vizops template.
export function wakeBackground(canvas){
const ctx=canvas.getContext("2d"),W=canvas.width,H=canvas.height;
var xmin=-2.15,xmax=.8,ymin=-1.15,ymax=1.15;
function sx(x){return(x-xmin)/(xmax-xmin)*W}function sy(y){return(ymax-y)/(ymax-ymin)*H}
var background=null;
function drawBackground(){
 var img=ctx.createImageData(W,H),d=img.data,max=85;
 for(var yy=0;yy<H;yy++){var ci=ymax-(yy/H)*(ymax-ymin);for(var xx=0;xx<W;xx++){var cr=xmin+(xx/W)*(xmax-xmin),zr=0,zi=0,it=0;while(it<max&&zr*zr+zi*zi<=4){var nr=zr*zr-zi*zi+cr;zi=2*zr*zi+ci;zr=nr;it++}var k=4*(yy*W+xx),v=it===max?18:Math.floor(30+150*it/max);d[k]=v;d[k+1]=v;d[k+2]=v+4;d[k+3]=255}}
 ctx.putImageData(img,0,0);background=ctx.getImageData(0,0,W,H)
}
drawBackground();return background;
}
export function drawWake(canvas,row,background){
const ctx=canvas.getContext("2d"),W=canvas.width,H=canvas.height;
var xmin=-2.15,xmax=.8,ymin=-1.15,ymax=1.15;
function sx(x){return(x-xmin)/(xmax-xmin)*W}function sy(y){return(ymax-y)/(ymax-ymin)*H}
if(!ctx)return;if(background)ctx.putImageData(background,0,0);
 var p=row.p,q=row.q,nums=row.cycle,M=row.den,lo=row.lo,hi=row.hi,t=2*Math.PI*p/q;
 var lr=Math.cos(t),li=Math.sin(t),l2r=Math.cos(2*t),l2i=Math.sin(2*t);
 var cr=lr/2-l2r/4,ci=li/2-l2i/4,rx=sx(cr),ry=sy(ci);
 ctx.save();ctx.lineWidth=3;ctx.setLineDash([9,7]);ctx.strokeStyle='#e3b341';
 ctx.beginPath();ctx.moveTo(W-28,35);ctx.bezierCurveTo(W*.78,H*.12,W*.70,H*.18,rx,ry);ctx.stroke();
 ctx.beginPath();ctx.moveTo(W-20,H-45);ctx.bezierCurveTo(W*.78,H*.82,W*.66,H*.55,rx,ry);ctx.stroke();ctx.restore();
 ctx.fillStyle='#f85149';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(rx,ry,7,0,2*Math.PI);ctx.fill();ctx.stroke();
 ctx.font='bold 15px system-ui';ctx.fillStyle='#fff';ctx.fillText(p+'/'+q+' root',Math.min(W-110,rx+12),Math.max(20,ry-12));
 ctx.font='12px system-ui';ctx.fillStyle='#c9d1d9';ctx.fillText('c ≈ '+cr.toFixed(6)+(ci<0?' − ':' + ')+Math.abs(ci).toFixed(6)+'i',Math.min(W-205,rx+12),Math.max(38,ry+7));
 ctx.fillStyle='#e3b341';ctx.fillText('θ₋ = '+lo+'/'+M,W-155,31);ctx.fillText('θ₊ = '+hi+'/'+M,W-155,H-26);

}
