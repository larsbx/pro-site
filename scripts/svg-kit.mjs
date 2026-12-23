// Small SVG vocabulary shared by the fold and twist scenes.
export const C={back:'#fffaf0',lift:'#e6bd22',paper:'#f4cf34',edge:'#a8860c',crease:'#26307a',acc:'#c8371b',ok:'#11805a',muted:'currentColor'};
export const r2=x=>Math.round(x*100)/100;
export const text=(x,y,v,{size=15,anchor='start',weight=500,opacity=1,fill='currentColor'}={})=>
  `<text x="${r2(x)}" y="${r2(y)}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${fill}"${opacity<1?` opacity="${opacity}"`:''}>${v}</text>`;
export const line=(a,b,{stroke=C.crease,width=2,dash='',opacity=1,motion=''}={})=>
  `<line${motion?` data-motion="${motion}"`:''} x1="${r2(a[0])}" y1="${r2(a[1])}" x2="${r2(b[0])}" y2="${r2(b[1])}" stroke="${stroke}" stroke-width="${width}"${dash?` stroke-dasharray="${dash}"`:''}${opacity<1?` stroke-opacity="${opacity}"`:''} stroke-linecap="round"/>`;
export const dot=(p,{r=5,fill=C.acc,motion=''}={})=>`<circle${motion?` data-motion="${motion}"`:''} cx="${r2(p[0])}" cy="${r2(p[1])}" r="${r}" fill="${fill}"/>`;
export const poly=(pts,{fill='none',stroke='currentColor',width=1.5,opacity=1}={})=>
  `<polyline points="${pts.map(p=>p.map(r2).join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"${opacity<1?` stroke-opacity="${opacity}"`:''} stroke-linejoin="round"/>`;
export const sheet=(x,y,w,h)=>`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" fill="${C.paper}" stroke="${C.edge}" stroke-width="1.2"/>`;
export const panel=(x,y,lines)=>lines.filter(l=>l!=null).map((l,i)=>text(x,y+i*22,l,{size:i===0?16:14,weight:i===0?650:500})).join('');
export const need=(ok,what)=>{if(!ok)throw Error(what+' specimen no longer shows its point');};
export const frame=(svg,description)=>({svg,description});
