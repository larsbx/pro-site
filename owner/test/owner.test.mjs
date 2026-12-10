import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createOwnerApp } from '../server.mjs';

test('owner enrollment, session, revisioned overlays and separate handoff', async t=>{
  const root=mkdtempSync(join(tmpdir(),'owner-test-')),site=join(root,'site'),data=join(root,'state');mkdirSync(site);writeFileSync(join(site,'index.html'),'<h1>Original</h1>');
  const origin='http://localhost:8888',secret='a'.repeat(32);
  let challenge=0;
  const webauthn={
    async generateRegistrationOptions(){return {challenge:'reg-'+(++challenge)}},
    async verifyRegistrationResponse(opts){assert.equal(opts.expectedOrigin,origin);assert.equal(opts.expectedRPID,'localhost');assert.equal(opts.requireUserVerification,true);return {verified:true,registrationInfo:{credential:{id:'owner-key',publicKey:new Uint8Array([1,2,3]),counter:0}}}},
    async generateAuthenticationOptions(opts){assert.equal(opts.userVerification,'required');assert.equal(opts.allowCredentials[0].id,'owner-key');return {challenge:'login-'+(++challenge)}},
    async verifyAuthenticationResponse(opts){assert.equal(opts.requireUserVerification,true);assert.equal(opts.credential.id,'owner-key');return {verified:true,authenticationInfo:{newCounter:opts.credential.counter+1}}}
  };
  const app=createOwnerApp({origin,siteDir:site,dataDir:data,enrollmentSecret:secret,terminalUrl:'https://workspace.example/terminal'},webauthn);
  const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));t.after(()=>{server.close();rmSync(root,{recursive:true,force:true});});
  const base='http://127.0.0.1:'+server.address().port;
  let cookie='';
  async function request(path,body,options={}){
    const res=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json',Origin:options.origin??origin}),...(cookie&&!options.anonymous?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)});
    const set=res.headers.get('set-cookie');if(set)cookie=set.split(';')[0];return res;
  }
  assert.equal((await request('/api/workspace')).status,401);
  assert.equal((await request('/index.html')).status,401);
  assert.equal((await request('/api/enroll/options',{secret:'wrong'})).status,400);
  assert.equal((await request('/api/enroll/options',{secret},{origin:'http://wrong.example'})).status,403);
  assert.equal((await request('/api/enroll/options',{secret})).status,200);
  assert.equal((await request('/api/enroll/verify',{id:'owner-key'})).status,200);
  assert.equal((await request('/api/enroll/options',{secret})).status,400);
  assert.equal((await request('/api/workspace')).status,200);
  assert.equal((await (await request('/api/workspace')).json()).terminalUrl,'https://workspace.example/terminal');
  const read=await (await request('/api/edits?page=%2Findex.html')).json();
  const edit={page:'/index.html',revision:read.revision,path:[0],original:'Original',text:'Private overlay',mode:'text',version:read.version};
  assert.equal((await request('/api/edits',edit,{anonymous:true})).status,401);
  assert.equal((await request('/api/edits',edit)).status,200);
  assert.equal((await request('/api/edits',edit)).status,409);
  assert.equal(readFileSync(join(site,'index.html'),'utf8'),'<h1>Original</h1>');
  assert.equal(JSON.parse(readFileSync(join(data,'owner-state.json'),'utf8')).edits.length,1);
  assert.equal((await request('/api/logout',{})).status,200);
  assert.equal((await request('/api/workspace')).status,401);
  assert.equal((await request('/api/login/options',{})).status,200);
  assert.equal((await request('/api/login/verify',{id:'wrong-key'})).status,400);
  assert.equal((await request('/api/login/verify',{id:'owner-key'})).status,400);
  assert.equal((await request('/api/login/options',{})).status,200);
  assert.equal((await request('/api/login/verify',{id:'owner-key'})).status,200);
  assert.equal((await request('/api/workspace')).status,200);
  assert.equal(JSON.parse(readFileSync(join(data,'owner-state.json'),'utf8')).credential.counter,1);
});
test('refuses public-origin configuration and same-origin terminal',()=>{
  assert.throws(()=>createOwnerApp({origin:'http://example.com'}),/HTTPS/);
  const root=mkdtempSync(join(tmpdir(),'owner-test-'));try{
    const site=join(root,'site'),data=join(root,'data');mkdirSync(site);
    assert.throws(()=>createOwnerApp({origin:'https://owner.example',siteDir:site,dataDir:data,enrollmentSecret:'a'.repeat(32),terminalUrl:'https://owner.example/terminal'}),/separately authenticated/);
  }finally{rmSync(root,{recursive:true,force:true});}
});
