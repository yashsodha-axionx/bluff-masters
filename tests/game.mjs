import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';import ts from 'typescript';import {DatabaseSync} from 'node:sqlite';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bluff-test-'));
function compile(src,out,replacements=[]){let code=ts.transpileModule(fs.readFileSync(src,'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;for(const [a,b]of replacements)code=code.replaceAll(a,b);fs.writeFileSync(path.join(dir,out),code);}
compile('lib/questions.ts','questions.mjs');compile('lib/game.ts','game.mjs',[["'./questions'","'./questions.mjs'"]]);compile('app/api/game/route.ts','route.mjs',[["import { env } from 'cloudflare:workers';","const env=globalThis.testEnv;"],["'../../../lib/game'","'./game.mjs'"]]);
const {bank}=await import(path.join(dir,'questions.mjs'));const {make,add,player,start,action,tick,view,parsePack,norm}=await import(path.join(dir,'game.mjs'));
assert.equal(bank.length,50);assert.equal(new Set(bank.map(q=>q.q)).size,bank.length);bank.forEach(q=>{assert(q.a.split(/\s+/).length<=3);assert(q.q.includes('____'));assert(q.source.startsWith('https://'));assert(q.fakes.every(f=>norm(f)!==norm(q.a)));});
assert.throws(()=>parsePack('Bad question | answer'),/Line 1/);assert.throws(()=>parsePack('Good ____ | a four word answer'),/Line 1/);assert.equal(parsePack('Team mascot ____ | penguin').length,1);
// Every bank question supports seven distinct bots, primary choices first.
for(const q of bank){
 assert.equal(q.fakes.length,4);assert.equal(q.reserveFakes.length,3);const all=[...q.fakes,...q.reserveFakes];assert.equal(new Set(all.map(norm)).size,7);assert(all.every(x=>norm(x)!==norm(q.a)));
 const lobby=make('Human','bank-bots-test-token-123456789',true);for(let i=0;i<5;i++)add(lobby,player('Extra Bot '+i,'',true));
 const t=Date.now();lobby.players[0].last=t;start(lobby,t);lobby.question=q;tick(lobby,t+3000);
 const bluffs=lobby.players.filter(p=>p.bot).map(p=>lobby.bluffs[p.id]);assert.equal(bluffs.length,7);assert.equal(new Set(bluffs.map(norm)).size,7);assert(bluffs.every(x=>all.includes(x)));
 const firstFour=lobby.players.filter(p=>p.bot).slice(0,4).map(p=>lobby.bluffs[p.id]);assert(firstFour.every(x=>q.fakes.includes(x)));
 const demo=make('Human','two-bots-test-token-123456789',true);demo.players[0].last=t;start(demo,t);demo.question=q;tick(demo,t+3000);assert(demo.players.filter(p=>p.bot).every(p=>q.fakes.includes(demo.bluffs[p.id])));
}

let now=100000;const r=make('Solo','host-token-abcdefghijklmnop',true);r.players.forEach(p=>p.last=now);start(r,now);const used=[];
for(let round=1;round<=5;round++){assert.equal(r.round,round);used.push(r.question.id);assert.throws(()=>action(r,r.players[0],{type:'write',text:' '+r.question.a.toUpperCase().replaceAll(' ','  ')+' '},now),/Too close/);assert(!JSON.stringify(view(r,'',now)).includes('"fact"'));assert(!view(r,'',now).roundSummary);assert(view(r,'',now).players.every(p=>typeof p.score==='number'));action(r,r.players[0],{type:'write',text:'Invented answer'},now);now+=3000;r.players[0].last=now;tick(r,now);assert(r.early);now+=2001;tick(r,now);assert.equal(r.phase,'bet');const v=view(r,'',now);assert(v.answers.every(a=>!('truth'in a)&&!('authors'in a)));const own=r.answers.find(a=>a.authors.includes(r.players[0].id));assert.throws(()=>action(r,r.players[0],{type:'bet',answer:own.id,chips:1},now),/Choose another/);const truth=r.answers.find(a=>a.truth);action(r,r.players[0],{type:'bet',answer:truth.id,chips:3},now);now+=3000;r.players[0].last=now;tick(r,now);for(const b of r.players.filter(p=>p.bot)){assert(r.bets[b.id]);assert(!r.answers.find(a=>a.id===r.bets[b.id].answer).authors.includes(b.id));}now+=2001;tick(r,now);assert.equal(r.phase,'reveal');assert(r.revealOrder.at(-1).truth);assert(view(r,'',now).answers.some(a=>a.hidden));now=r.deadline+1;r.players[0].last=now;tick(r,now);assert(view(r,'',now).roundSummary);now=r.deadline+1;r.players[0].last=now;tick(r,now);}
assert.equal(r.phase,'final');assert.equal(new Set(used).size,5);assert(r.players[0].score>=1500);action(r,r.players[0],{type:'again'},now);assert(!used.includes(r.question.id));assert(r.players.every(p=>p.score===0));
// Identical fakes merge; both authors receive bonuses; penalties floor at zero.
const m=make('A','a'.repeat(24));add(m,player('B','b'.repeat(24)));add(m,player('C','c'.repeat(24)));m.players.forEach(p=>p.last=now);start(m,now);action(m,m.players[0],{type:'write',text:'Shared lie'},now);action(m,m.players[1],{type:'write',text:' shared   LIE '},now);action(m,m.players[2],{type:'write',text:'Different lie'},now);now+=2001;tick(m,now);const merged=m.answers.find(a=>a.authors.length===2);assert(merged);action(m,m.players[2],{type:'bet',answer:merged.id,chips:3},now);now=m.deadline+1;m.players.forEach(p=>p.last=now);tick(m,now);now=m.deadline-1000;m.players.forEach(p=>p.last=now);tick(m,now);assert.equal(m.players[0].score,150);assert.equal(m.players[1].score,150);assert.equal(m.players[2].score,0);assert.deepEqual(Object.values(m.roundDeltas),[150,150,0]);assert.throws(()=>action(m,m.players[0],{type:'skip'},now),/round scores/);const scores=m.players.map(p=>p.score);tick(m,now);assert.deepEqual(m.players.map(p=>p.score),scores);
const loss=structuredClone(m);loss.scored=false;loss.players.forEach(p=>p.score=0);loss.players[2].score=200;loss.roundStart=Object.fromEntries(loss.players.map(p=>[p.id,p.score]));action(loss,loss.players[0],{type:'skip'},now);assert.equal(loss.players[2].score,50);assert.equal(loss.roundDeltas[loss.players[2].id],-150);
const timeout=make('T','t'.repeat(24),true);timeout.players.forEach(p=>p.last=now);start(timeout,now);now=timeout.deadline+1;tick(timeout,now);assert.equal(timeout.phase,'bet');assert.equal(Object.keys(timeout.bluffs).length,3);timeout.players[0].last=0;tick(timeout,now);assert.notEqual(timeout.host,timeout.players[0].id);
// Real route contract with isolated device tokens and a D1-compatible SQLite adapter.
const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE rooms(code TEXT PRIMARY KEY,data TEXT NOT NULL,version INTEGER NOT NULL DEFAULT 0)');globalThis.testEnv = {
 DB: {
  prepare(sql) {
   return {
    bind(...args) {
     return {
      async first() { return db.prepare(sql).get(...args); },
      async run() { const x=db.prepare(sql).run(...args); return {meta:{changes:Number(x.changes)}}; }
     };
    }
   };
  }
 }
};
const {POST}=await import(path.join(dir,'route.mjs'));const realNow=Date.now;Date.now=()=>now;
async function call(type,token,extra={}){const res=await POST(new Request('http://test/api/game',{method:'POST',body:JSON.stringify({type,token,...extra})}));return {status:res.status,...await res.json()};}
const tokens=['h'.repeat(24),'j'.repeat(24),'k'.repeat(24)];const made=await call('create',tokens[0],{name:'Host'});const code=made.code;assert(code.length===4);
const joined=await Promise.all(tokens.slice(1).map((t,i)=>call('join',t,{code,name:'Player '+i})));assert(joined.every(x=>x.status===200));let state=await call('poll',tokens[0],{code});assert.equal(state.players.length,3);const spectator=await call('spectate','s'.repeat(24),{code});assert(!spectator.me);assert.equal(spectator.players.length,3);assert.equal((await call('start',tokens[1],{code})).status,400);await call('start',tokens[0],{code});state=await call('poll',tokens[0],{code});assert.equal(state.phase,'write');await Promise.all(tokens.map((t,i)=>call('write',t,{code,text:'Route bluff '+i})));now+=2001;state=await call('poll',tokens[0],{code});assert.equal(state.phase,'bet');assert(state.answers.every(a=>!('truth'in a)));const tv=await call('spectate','s'.repeat(24),{code});assert(tv.answers.every(a=>!('authors'in a)&&!('truth'in a)));assert.equal((await call('join','z'.repeat(24),{code,name:'Host'})).status,400);now+=16000;const rejoin=await call('join','z'.repeat(24),{code,name:'Host'});assert.equal(rejoin.me,made.me);assert.equal(rejoin.players.length,3);await call('leave','z'.repeat(24),{code});
// Capacity, custom top-up, full API demo, and human host recovery after bot handoff.
const cap=await call('create','cap'.repeat(8),{name:'Capacity'});
const capJoins=await Promise.all(Array.from({length:7},(_,i)=>call('join',('p'+i).repeat(12),{code:cap.code,name:'P'+i})));
assert(capJoins.every(x=>x.status===200));assert.equal((await call('join','extra'.repeat(5),{code:cap.code,name:'Extra'})).status,400);
const dtoken='demo'.repeat(6);let demo=await call('create',dtoken,{name:'Demo',demo:true});const dc=demo.code;
await call('pack',dtoken,{code:dc,raw:'Our mascot is ____ | penguin'});await call('start',dtoken,{code:dc});demo=await call('poll',dtoken,{code:dc});assert.equal(demo.question,'Our mascot is ____');
Date.now=()=>now;
for(let round=1;round<=5;round++){
 assert.equal(demo.round,round);assert.equal(demo.phase,'write');
 await call('write',dtoken,{code:dc,text:'Some clever lie'});
 now+=3000;await call('poll',dtoken,{code:dc});now+=2001;demo=await call('poll',dtoken,{code:dc});assert.equal(demo.phase,'bet');
 const pick=demo.answers.find(a=>!a.own);await call('bet',dtoken,{code:dc,answer:pick.id,chips:2});
 now+=3000;await call('poll',dtoken,{code:dc});now+=2001;demo=await call('poll',dtoken,{code:dc});assert.equal(demo.phase,'reveal');
 const spectator=await call('spectate','tv'.repeat(12),{code:dc});assert(!spectator.me);assert(spectator.answers.at(-1).hidden);assert.equal(spectator.players.length,3);
 demo=await call('skip',dtoken,{code:dc});assert(demo.roundSummary);assert(demo.players.every(p=>typeof p.score==='number'));now+=5001;demo=await call('skip',dtoken,{code:dc});
}
assert.equal(demo.phase,'final');await call('again',dtoken,{code:dc});now+=16000;await call('spectate','tv'.repeat(12),{code:dc});demo=await call('poll',dtoken,{code:dc});assert.equal(demo.host,demo.me);
Date.now=realNow;
console.log(`PASS: ${bank.length} question contracts; full 5-round engine and API demo games; all 50 questions with 2 and 7 unique bots; 4 primary bluffs plus capacity reserves; signed round deltas and mandatory summary pause; custom pack top-up; eight concurrent players; fresh replay; merged scoring; truth rejection; own-answer rejection; early phases; timeouts; host transfer and recovery; spectator secrecy; nickname rejoin.`);fs.rmSync(dir,{recursive:true});
