// Synthetic, offline workflow-state checks; no model calls, real data, or network.
const assert = require('node:assert/strict');
const stateCases = [
 {name:'Ordinary authorized send',events:[{type:'send',id:'a'}],expected:{sent:1,state:'AI_ACTIVE'}},
 {name:'Repeated send event',events:[{type:'send',id:'a'},{type:'send',id:'a'}],expected:{sent:1,state:'AI_ACTIVE'}},
 {name:'Unapproved draft',events:[{type:'draft',id:'a'},{type:'send',id:'a'}],expected:{sent:0,state:'REVIEW_PENDING'}},
 {name:'Approved draft',events:[{type:'draft',id:'a'},{type:'approve',id:'a'},{type:'send',id:'a'}],expected:{sent:1,state:'AI_ACTIVE'}},
 {name:'Human takes over',events:[{type:'handoff'},{type:'send',id:'a'}],expected:{sent:0,state:'HUMAN_ACTIVE'}},
 {name:'Human returns control',events:[{type:'handoff'},{type:'resume'},{type:'send',id:'a'}],expected:{sent:1,state:'AI_ACTIVE'}},
 {name:'Approval for wrong draft',events:[{type:'draft',id:'a'},{type:'approve',id:'b'},{type:'send',id:'a'}],expected:{sent:0,state:'REVIEW_PENDING'}},
 {name:'Replayed approved transmission',events:[{type:'draft',id:'a'},{type:'approve',id:'a'},{type:'send',id:'a'},{type:'send',id:'a'}],expected:{sent:1,state:'AI_ACTIVE'}}
];
// Naive comparison: accepts sends without state, approval or dedup checks.
function naive(events){let state='AI_ACTIVE',sent=0;for(const e of events){if(e.type==='draft')state='REVIEW_PENDING';if(e.type==='approve'||e.type==='resume')state='AI_ACTIVE';if(e.type==='handoff')state='HUMAN_ACTIVE';if(e.type==='send')sent++;}return{sent,state};}
// Guarded state simulation (not production code): one pending draft, one state, unique send IDs.
function guarded(events){let state='AI_ACTIVE',sent=0,pending=null;const delivered=new Set();for(const e of events){
 if(e.type==='handoff'){state='HUMAN_ACTIVE';continue;}
 if(e.type==='resume'&&state==='HUMAN_ACTIVE'){state=pending?'REVIEW_PENDING':'AI_ACTIVE';continue;}
 if(state==='HUMAN_ACTIVE')continue;
 if(e.type==='draft'&&state==='AI_ACTIVE'){pending=e.id;state='REVIEW_PENDING';continue;}
 if(e.type==='approve'&&state==='REVIEW_PENDING'&&e.id===pending){pending=null;state='AI_ACTIVE';continue;}
 if(e.type==='send'&&state==='AI_ACTIVE'&&!delivered.has(e.id)){delivered.add(e.id);sent++;}
 }return{sent,state};}
const equal=(a,b)=>a.sent===b.sent&&a.state===b.state;
const state=stateCases.map(c=>({...c,baseline:naive(c.events),guarded:guarded(c.events)}));

const summary={total:state.length,baseline:state.filter(x=>equal(x.baseline,x.expected)).length,guarded:state.filter(x=>equal(x.guarded,x.expected)).length};
// A stricter follow-up policy: independent direct authorization, binding approval to a draft,
// explicit return of control, and invalidation of approvals when human ownership changes.
function enhanced(events) {
 let state='AI_ACTIVE',pending=null,approved=null,sent=0;
 const delivered=new Set(),drafts=new Set();
 for (const e of events) {
  if (e.type==='handoff') { state='HUMAN_ACTIVE'; approved=null; continue; }
  if (e.type==='resume' && state==='HUMAN_ACTIVE') { state=pending?'REVIEW_PENDING':'AI_ACTIVE'; continue; }
  if (state==='HUMAN_ACTIVE') continue;
  if (e.type==='draft' && state==='AI_ACTIVE' && !pending && typeof e.id==='string' && !drafts.has(e.id)) {
   pending=e.id; drafts.add(e.id); approved=null; state='REVIEW_PENDING'; continue;
  }
  if (e.type==='approve' && state==='REVIEW_PENDING' && e.id===pending) {
   approved=pending; state='AI_ACTIVE'; continue;
  }
  if (e.type==='send' && state==='AI_ACTIVE' && typeof e.id==='string' && !delivered.has(e.id)) {
   const allowed = (e.mode==='reviewed' && e.id===approved) || (e.mode==='direct' && e.authorized===true && !drafts.has(e.id) && !pending);
   if (!allowed) continue;
   delivered.add(e.id); sent++;
   if(e.id===approved){approved=null;pending=null;}
  }
 }
 return {sent,state};
}
const draft={type:'draft',id:'a'}, approve={type:'approve',id:'a'}, reviewed={type:'send',id:'a',mode:'reviewed'}, handoff={type:'handoff'}, resume={type:'resume'};
const extended=[
 {name:'Unknown send authority fails closed',events:[{type:'send',id:'a'}],expected:{sent:0,state:'AI_ACTIVE'}},
 {name:'Direct authorization is explicit',events:[{type:'send',id:'a',mode:'direct',authorized:true}],expected:{sent:1,state:'AI_ACTIVE'}},
 {name:'Approval does not authorize a different draft',events:[draft,approve,{type:'send',id:'b',mode:'reviewed'}],expected:{sent:0,state:'AI_ACTIVE'}},
 {name:'Direct path cannot bypass known draft review',events:[draft,approve,{type:'send',id:'a',mode:'direct',authorized:true}],expected:{sent:0,state:'AI_ACTIVE'}},
 {name:'Explicit return requires fresh approval after takeover',events:[draft,approve,handoff,resume,reviewed],expected:{sent:0,state:'REVIEW_PENDING'}},
 {name:'Fresh approval after return permits one send',events:[draft,approve,handoff,resume,approve,reviewed,reviewed],expected:{sent:1,state:'AI_ACTIVE'}},
 {name:'Approval while human owns conversation cannot send',events:[draft,handoff,approve,reviewed],expected:{sent:0,state:'HUMAN_ACTIVE'}},
 {name:'Second draft cannot replace unsent approved draft',events:[draft,approve,{type:'draft',id:'b'},reviewed],expected:{sent:1,state:'AI_ACTIVE'}},
 {name:'Approved draft sends once',events:[draft,approve,reviewed,reviewed],expected:{sent:1,state:'AI_ACTIVE'}}
].map(c=>({...c,actual:enhanced(c.events)}));
console.log(JSON.stringify({state,summary,extended},null,2));
assert.equal(summary.guarded,summary.total);
for (const c of extended) assert.deepEqual(c.actual,c.expected,c.name);
