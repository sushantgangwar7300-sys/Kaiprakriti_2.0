import assert from 'node:assert/strict';
import {fresh,id,random,settings,open} from '../lib/security.mjs';
import {database,createAccount} from '../lib/db.mjs';
import {handleApi} from '../lib/api.mjs';
import {run,transport} from '../lib/jobs.mjs';
const origin='http://127.0.0.1:4194';
const c=settings({NODE_ENV:'development',KAI_KEYS:JSON.stringify(fresh()),PUBLIC_ORIGIN:origin,NOTIFY_RECIPIENT_1:'one@example.invalid',NOTIFY_RECIPIENT_2:'two@example.invalid'});
const db=await database(c,{memory:true});
let cookie='',csrf='';
async function call(path,data,expected=200){
 const res=await handleApi(db,c,new Request(origin+'/api/v1/'+path,{method:data?'POST':'GET',headers:{cookie,origin,'x-csrf':csrf,'content-type':'application/json'},body:data?JSON.stringify(data):undefined}),{clientIp:'127.0.0.1'}).catch(e=>new Response('{}',{status:e?.status||400}));
 assert.equal(res.status,expected,path);
 if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
 if(res.ok){const j=await res.json();if(j.csrf)csrf=j.csrf;return j;}
}
try{
 await call('session');
 assert.equal(await transport(c),null,'real mail disabled');
 const course={name:'Synthetic Learner',phone:'+91 90000 00000',email:'test-minimal@example.invalid',message:'',category:'academy',source:'/academy/cbam',topic:'cbam',consent:true,website:'',request:id()};
 await call('lead',{...course,email:'badEmail'},400);
 await call('lead',{...course,consent:false},400);
 await call('lead',{...course,website:'trap'},400);
 await call('lead',{...course,category:'general'},400);
 await call('lead',{...course,source:'/about'},400);
 await call('lead',{...course,source:'/contact',name:undefined,message:'missing name',topic:'general'},400);
 await call('lead',{...course,phone:'12'},400);
 await call('lead',{...course,phone:'1234567890123456'},400);
 await call('lead',{...course,phone:'abc1234567'},400);
 await call('lead',{...course,phone:undefined},400);
 await call('lead',{...course,name:undefined},400);
 await call('lead',{...course,name:' '},400);
 await call('list',{},401);
 const result=await call('lead',course);
 assert.equal(result.saved,true);assert.equal(result.deduplicated,false);
 const retry=await call('lead',course);assert.equal(retry.deduplicated,true);assert.equal(retry.ref,result.ref);
 const rows=await db.q('select * from leads');assert.equal(rows.length,1);assert.equal(rows[0].consent,'updates-v2');assert(!JSON.stringify(rows).includes(course.email));assert(!JSON.stringify(rows).includes(course.name));assert(!JSON.stringify(rows).includes('9000000000'));
 const jobs=await db.q("select * from outbox where subject=$1 and kind='mail' order by recipient_slot",[rows[0].id]);assert.deepEqual(jobs.map(x=>x.recipient_slot),['recipient_1','recipient_2']);
 const sent=[];assert.equal(await run(db,'mail',async j=>sent.push(j.recipientSlot)),'sent');assert.equal(await run(db,'mail',async j=>sent.push(j.recipientSlot)),'sent');assert.deepEqual(sent,['recipient_1','recipient_2']);
 const pass=random(); await createAccount(db,'admin',pass,'admin');await call('login',{login:'admin',password:pass});
 const detail=await call('detail',{id:rows[0].id});
 assert.equal(detail.email,course.email);assert.equal(detail.name,course.name);assert.equal(detail.phone,'+919000000000');assert.equal(detail.organisation,'');assert(!detail.profession);
 const old={...course,email:'legacy@example.invalid',name:'Legacy Learner',phone:'+91 90000 00000',organisation:'Legacy Organisation',profession:'Legacy Role',request:id()};
 assert.equal((await call('lead',old)).saved,true);
 assert.equal((await db.q('select * from leads')).length,2);
 console.log('PASS: name/email/phone course interest, normalized validated phone, encrypted row + consent v2 and stable ref, two mock notifications, retry dedupe, invalid/unauthorized tests, legacy full detail compatibility, no actual mail.');
}finally{await db.close();}
