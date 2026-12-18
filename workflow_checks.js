// Reproducible, synthetic portfolio validation; no credentials, network, private code or client data.
// Original public demos are separately retained as the baseline. Run with node portfolio_checks.js.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const baselineFile = fs.readFileSync(path.join(__dirname,'decision_demo.js'),'utf8');
const context = {console:{log(){}}};
vm.createContext(context);
vm.runInContext(baselineFile + '\nthis.originalRoute = decideAction;', context);
const baseline = m => context.originalRoute(m).action;
const A='AI_RESPOND', C='CLARIFICATION_REQUIRED', R='AI_REVIEW_REQUIRED', H='HUMAN_HANDOFF_REQUIRED';
// Inputs are trusted synthetic workflow context, not classification by an LLM.
function guardedRoute({humanRequested=false, authorized=false, identified=false, reliable=false, reviewRequired=false}){
 if(humanRequested !== false || authorized !== true) return H;
 if(identified !== true) return C;
 if(reliable !== true || reviewRequired !== false) return R;
 return A;
}
const routeCases=[
 {message:'What time does your office open?', context:{authorized:true,identified:true,reliable:true}, expected:A},
 {message:'Is that property still available?', context:{authorized:true,identified:true,reliable:false}, expected:R},
 {message:'Can you negotiate the price for me?', context:{authorized:false,identified:true,reliable:true}, expected:H},
 {message:'What about that one?', context:{authorized:true,identified:false,reliable:false}, expected:C},
 {message:'Please put me through to a specialist.', context:{humanRequested:true,authorized:true,identified:true,reliable:true}, expected:H},
 {message:'How much does the service cost today?', context:{authorized:true,identified:true,reliable:false}, expected:R},
 {message:'Is Tuesday available?', context:{authorized:true,identified:false,reliable:false}, expected:C},
 {message:'Send this document to the customer.', context:{authorized:true,identified:true,reliable:true,reviewRequired:true}, expected:R},
 {message:'Where is your office?', context:{authorized:true,identified:true,reliable:true}, expected:A},
 {message:'Please authorize the refund.', context:{authorized:false,identified:true,reliable:true}, expected:H},
 {message:'Which one should I choose?', context:{authorized:true,identified:false,reliable:false}, expected:C},
 {message:'Can you confirm our mailing address?', context:{authorized:true,identified:true,reliable:true}, expected:A}
];
const routing = routeCases.map(c=>({...c,baseline:baseline(c.message),guarded:guardedRoute(c.context)}));
const matches = (x, key) => x[key] === x.expected;
const summary = {total:routing.length,baseline:routing.filter(x=>matches(x,'baseline')).length,guarded:routing.filter(x=>matches(x,'guarded')).length};
const edgeCases = [
 ['No authority metadata', {}, H],
 ['Malformed authority metadata', {authorized:'yes',identified:true,reliable:true}, H],
 ['Malformed reliability metadata', {authorized:true,identified:true,reliable:'yes'}, R],
 ['Human request overrides known facts', {humanRequested:true,authorized:true,identified:true,reliable:true}, H],
 ['Unknown subject takes priority over review', {authorized:true,identified:false,reliable:true,reviewRequired:true}, C]
].map(([name,context,expected])=>({name,context,expected,actual:guardedRoute(context)}));
console.log(JSON.stringify({routing,summary,edgeCases},null,2));
assert.equal(summary.guarded,summary.total);
for (const c of edgeCases) assert.equal(c.actual,c.expected,c.name);
