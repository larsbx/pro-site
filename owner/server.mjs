import express from 'express';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, realpathSync, statSync } from 'node:fs';
import { resolve, relative, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server';

const HERE=dirname(fileURLToPath(import.meta.url));
const token=()=>randomBytes(32).toString('base64url');
const digest=v=>createHash('sha256').update(v).digest('hex');
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&timingSafeEqual(Buffer.from(digest(a)),Buffer.from(digest(b)));
const contains=(root,path)=>{const r=relative(root,path);return r===''||(!r.startsWith('..'+sep)&&r!=='..'&&!r.startsWith(sep));};

export function createOwnerApp(config, webauthn={generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse}){
  const origin=new URL(config.origin);
  if(origin.origin!==config.origin || (origin.protocol!=='https:' && !(origin.protocol==='http:'&&origin.hostname==='localhost')))throw Error('Exact HTTPS origin required (localhost HTTP for development only)');
  if(!config.dataDir||!config.siteDir)throw Error('Explicit dataDir and siteDir required');
  const site=realpathSync(config.siteDir);
  mkdirSync(config.dataDir,{recursive:true,mode:0o700});
  const data=realpathSync(config.dataDir);
  if(contains(site,data)||contains(data,site))throw Error('State must be outside site tree');
  const file=resolve(data,'owner-state.json');
  let state=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{version:0,credential:null,edits:[]};
  if(!state.credential && (!config.enrollmentSecret||config.enrollmentSecret.length<32))throw Error('First enrollment requires an offline-generated secret of at least 32 characters');
  let terminal=null;
  if(config.terminalUrl){
    const u=new URL(config.terminalUrl);
    if(u.protocol!=='https:'||u.origin===origin.origin||u.username||u.password||u.search||u.hash)throw Error('Terminal must be a separately authenticated HTTPS workspace URL without credentials or query parameters');
    terminal=u.href;
  }
  function persist(next){
    const tmp=file+'.tmp';
    writeFileSync(tmp,JSON.stringify(next,null,2)+'\n',{mode:0o600,flag:'w'});
    renameSync(tmp,file);state=next;
  }
  const app=express();app.disable('x-powered-by');
  const sessions=new Map(), cookieName=origin.protocol==='https:'?'__Host-owner':'owner-local';
  const maxSessions=500;
  const now=()=>Date.now();
  function removeExpired(){for(const [id,s] of sessions)if(s.expires<=now())sessions.delete(id);}
  function newSession(res,authenticated=false){
    removeExpired();if(sessions.size>=maxSessions)throw Error('Session capacity reached');
    const id=token(), s={id,authenticated,expires:now()+(authenticated?30*60_000:5*60_000),challenge:null};
    sessions.set(id,s);res.cookie(cookieName,id,{httpOnly:true,secure:origin.protocol==='https:',sameSite:'strict',path:'/',maxAge:s.expires-now()});return s;
  }
  function current(req){
    removeExpired();const value=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
    return sessions.get(value);
  }
  function owner(req,res,next){const s=current(req);if(!s?.authenticated)return res.status(401).json({error:'Owner authentication required'});req.owner=s;next();}
  function take(req,kind){const s=current(req);if(!s||s.authenticated||s.challenge?.kind!==kind||s.challenge.expires<=now())throw Error('No valid challenge');const value=s.challenge.value;s.challenge=null;return {s,value};}
  function authError(res){return res.status(400).json({error:'Authentication refused'});}
  let attempts=[];
  function throttle(req,res,next){attempts=attempts.filter(t=>now()-t<60_000);if(attempts.length>=30)return res.status(429).json({error:'Try later'});attempts.push(now());next();}
  app.use((req,res,next)=>{res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'SAMEORIGIN','Permissions-Policy':'publickey-credentials-get=(self), publickey-credentials-create=(self)'});next();});
  app.use('/api',express.json({limit:'32kb'}),(req,res,next)=>{
    if(req.method!=='GET'&&(req.get('Origin')!==origin.origin||!req.is('application/json')))return res.status(403).json({error:'Origin or content type refused'});
    next();
  });
  app.get('/api/status',(req,res)=>res.json({authenticated:!!current(req)?.authenticated,enrolled:!!state.credential}));
  app.post('/api/enroll/options',throttle,async(req,res)=>{
    if(state.credential||!equal(req.body?.secret,config.enrollmentSecret))return authError(res);
    try{
      const options=await webauthn.generateRegistrationOptions({rpName:'open workspace',rpID:origin.hostname,userName:'owner',userID:new TextEncoder().encode('owner'),attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}});
      const s=newSession(res);s.challenge={kind:'registration',value:options.challenge,expires:now()+120_000};res.json(options);
    }catch{return authError(res);}
  });
  app.post('/api/enroll/verify',throttle,async(req,res)=>{
    if(state.credential)return authError(res);
    try{
      const {s,value}=take(req,'registration');
      const result=await webauthn.verifyRegistrationResponse({response:req.body,expectedChallenge:value,expectedOrigin:origin.origin,expectedRPID:origin.hostname,requireUserVerification:true});
      if(!result.verified||!result.registrationInfo||state.credential)return authError(res);
      const c=result.registrationInfo.credential;
      persist({...state,credential:{id:c.id,publicKey:Buffer.from(c.publicKey).toString('base64url'),counter:c.counter,transports:c.transports||[]}});
      sessions.delete(s.id);newSession(res,true);res.json({verified:true});
    }catch{return authError(res);}
  });
  app.post('/api/login/options',throttle,async(req,res)=>{
    if(!state.credential)return authError(res);
    try{
      const options=await webauthn.generateAuthenticationOptions({rpID:origin.hostname,userVerification:'required',allowCredentials:[{id:state.credential.id,transports:state.credential.transports}]});
      const s=newSession(res);s.challenge={kind:'login',value:options.challenge,expires:now()+120_000};res.json(options);
    }catch{return authError(res);}
  });
  app.post('/api/login/verify',throttle,async(req,res)=>{
    try{
      const {s,value}=take(req,'login'), c=state.credential;
      if(!c||req.body?.id!==c.id)return authError(res);
      const result=await webauthn.verifyAuthenticationResponse({response:req.body,expectedChallenge:value,expectedOrigin:origin.origin,expectedRPID:origin.hostname,requireUserVerification:true,credential:{...c,publicKey:Buffer.from(c.publicKey,'base64url')}});
      if(!result.verified||state.credential.counter!==c.counter)return authError(res);
      persist({...state,credential:{...c,counter:result.authenticationInfo.newCounter}});
      sessions.delete(s.id);newSession(res,true);res.json({verified:true});
    }catch{return authError(res);}
  });
  app.post('/api/logout',(req,res)=>{const s=current(req);if(s)sessions.delete(s.id);res.clearCookie(cookieName,{path:'/',httpOnly:true,secure:origin.protocol==='https:',sameSite:'strict'});res.json({ok:true});});
  function pageInfo(page){
    if(typeof page!=='string'||!/^\/(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+\.html$/.test(page))throw Error('Invalid page');
    const target=realpathSync(resolve(site,'.'+page));
    if(!contains(site,target)||!statSync(target).isFile())throw Error('Invalid page');
    return digest(readFileSync(target));
  }
  app.get('/api/workspace',owner,(req,res)=>res.json({terminalUrl:terminal}));
  app.get('/api/edits',owner,(req,res)=>{
    try{const revision=pageInfo(req.query.page);res.json({version:state.version,revision,edits:state.edits.filter(x=>x.page===req.query.page)});}catch{res.status(400).json({error:'Unknown page'});}
  });
  app.post('/api/edits',owner,(req,res)=>{
    try{
      const {page,revision,path,original,text,mode,version}=req.body||{};
      if(!Number.isSafeInteger(version)||version!==state.version||revision!==pageInfo(page))return res.status(409).json({error:'Source or edit revision changed; reload'});
      if(!Array.isArray(path)||!path.length||path.length>64||!path.every(n=>Number.isInteger(n)&&n>=0&&n<10000)||typeof original!=='string'||original.length>8000||typeof text!=='string'||text.length>8000||!['annotation','text'].includes(mode)||state.edits.length>=10000)throw Error('Invalid edit');
      const entry={id:token(),page,revision,path,original,text,mode,version:version+1,at:new Date().toISOString()};
      persist({...state,version:entry.version,edits:[...state.edits,entry]});res.json({version:state.version,entry});
    }catch{res.status(400).json({error:'Edit refused'});}
  });
  app.use('/owner',(req,res,next)=>{res.set('Content-Security-Policy',"default-src 'self'; frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'self'");next();},express.static(resolve(HERE,'public'),{index:'index.html',fallthrough:false,dotfiles:'deny'}));
  app.use(owner,express.static(site,{index:'index.html',dotfiles:'deny',fallthrough:false}));
  app.use((err,req,res,next)=>{if(!res.headersSent)res.status(err.status===404?404:400).json({error:'Request refused'});});
  return app;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const app=createOwnerApp({origin:process.env.OWNER_ORIGIN,siteDir:process.env.OWNER_SITE_DIR,dataDir:process.env.OWNER_DATA_DIR,enrollmentSecret:process.env.OWNER_ENROLLMENT_SECRET,terminalUrl:process.env.OWNER_TERMINAL_URL});
  app.listen(Number(process.env.PORT||8080),'127.0.0.1',()=>console.log('Owner service listening on loopback'));
}
