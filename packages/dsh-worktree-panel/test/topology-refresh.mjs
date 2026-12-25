// Regression tests for the generated browser topology hook.
// Executes its reload/debounce implementation from lib/client.js against
// explicitly ordered in-memory responses. No network, user workspace or git
// repository is touched. Node.js 22 or newer; no external dependencies.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,join} from 'node:path'
const root=join(dirname(fileURLToPath(import.meta.url)),'..')
const code=fs.readFileSync(root+'/lib/client.js','utf8')
const slice=(from,to)=>{const i=code.indexOf(from),j=code.indexOf(to,i);assert.ok(i>=0&&j>i,'missing '+from);return code.slice(i,j)}
const tick=async(n=12)=>{for(let i=0;i<n;i++)await Promise.resolve()}
function createHook(){
 let branch='main',dirty=0,linked=true,registered=true,ready=true,clock=0
 const pending=new Map(),timers=new Map(),requests=[]
 const waitFull=edge=>new Promise((resolve,reject)=>pending.set(edge,{resolve,reject}))
 const snapshot=()=>({worktreeRoot:ready?'':'@sibling',repos:[{name:'demo',path:'/repo',branch,dirty,sessions:[],workspaceId:'main',branches:['main','other',branch].filter((x,i,a)=>a.indexOf(x)===i),worktrees:linked?[{name:'next',path:'/wt/next',branch:'next',dirty,sessions:[],...(registered?{workspaceId:'linked'}:{})}]:[]}],workspaces:[]})
 const net={
   tree(){const id=requests.filter(r=>r.kind==='tree').length+1;requests.push({kind:'tree',id,branch});return waitFull('tree:'+id).then(snapshot)},
   groups:async()=>({groups:[]}),mutateGroups:async()=>({groups:[]}),
 }
 const api=slice('function __wtpApi() {','\t\t/** Worktree topology + actions state for the browser tree. */')
   .replace('var prefix = "/api/dsh-worktree";','var prefix = "/api/dsh-worktree"; var api = net;')
   .replace('tree: () => fetch(prefix + "/tree", { credentials: "same-origin" }).then(jsonOrThrow),','tree: () => net.tree(),')
   .replace('groups: () => fetch(prefix + "/groups", { credentials: "same-origin" }).then(jsonOrThrow),','groups: () => net.groups(),')
   .replace('mutateGroups: (body) => post("/groups", body),','mutateGroups: (body) => net.mutateGroups(body),')
 const topology=slice('function __wtpUseTopology() {','return { api, tree, setTree')
   .replace(/^function __wtpUseTopology\(\)\s*\{/,'\n')
   .replace('var api = (0, react.useMemo)(() => __wtpApi(), []);','')
   .replace('__wtpEnsureCss();','globalThis.__ensureCss();')
 let initialTree=null
 const win={setTimeout(fn,ms){const id=++clock;timers.set(id,fn);return id},clearTimeout(id){timers.delete(id)},get __wtpInitialTree(){return initialTree}}
 const states=[],refs=[],effects=[];let slot=0,first=true
 const React={useState(init){const i=slot++;if(!(i in states))states[i]=typeof init==='function'?init():init;return [states[i],n=>{states[i]=typeof n==='function'?n(states[i]):n}]},useRef(init){const i=slot++;if(!(i in refs))refs[i]={current:init};return refs[i]},useMemo:fn=>fn(),useCallback:fn=>fn,useEffect(fn){effects.push(fn)}}
 globalThis.__ensureCss=()=>{}
 const render=new Function('react','net','window',`return (function(){${api.replace('function __wtpApi() {','var createApi=function(){').replace(/\n\t\t\}$/,'};')}var api=createApi();${topology}\nreturn {get api(){return api},get tree(){return tree},setTree,applyWorktreeWorkspaceId,get reload(){return reload},get reloadDebounced(){return reloadDebounced},get error(){return actionError},setDialog};\n})()`)
 const invoke=()=> {
   slot=0;effects.length=0;const value=render(React,net,win)
   if(first){first=false;for(const effect of effects)effect()}
   return value
 }
 return {net,requests,pending,timers,invoke,async release(edge,reject){const p=pending.get(edge);assert.ok(p,'missing '+edge+' (have '+[...pending.keys()]+')');pending.delete(edge);if(reject)p.reject(Error('offline'));else p.resolve();await tick()},async fire(){for(const fn of [...timers.values()])fn();timers.clear();await tick()},async tick(){await tick()},get branch(){return branch},set branch(v){branch=v},get dirty(){return dirty},set dirty(v){dirty=v},get linked(){return linked},set linked(v){linked=v},set registered(v){registered=v}}
}
const summary=v=>({branch:v.tree.repos[0]?.branch,dirty:v.tree.repos[0]?.dirty,worktrees:v.tree.repos[0]?.worktrees.length??0})
const initial=async h=>{let v=h.invoke();await h.tick();v.reloadDebounced();await h.fire();assert.equal(h.requests.length,1,'initial tree request');await h.release('tree:1');return h.invoke()}
const tests=[]
const test=(name,run)=>tests.push([name,run])
test('stale in-flight branch response then switch -> refresh new branch and dirty status',async()=>{
 const h=createHook();let v=await initial(h)
 h.branch='other';h.dirty=2;v.reloadDebounced(true);await h.tick();assert.equal(h.requests.length,2);h.invoke().reloadDebounced();await h.tick()
 assert.deepEqual(summary(h.invoke()),{branch:'main',dirty:0,worktrees:1},'in-flight old branch must stay consistent')
 await h.release('tree:2');assert.equal(h.requests.length,3,'old snapshot must be followed by fresh tree fetch');assert.ok(h.pending.has('tree:3'))
 await h.release('tree:3');v=h.invoke();assert.deepEqual(summary(v),{branch:'other',dirty:2,worktrees:1});assert.equal(h.timers.size,0)
 // Delayed stale commit can be committed by the pending previous render, but
 // a trailing reload restores committed state before the next response.
 h.invoke().setTree(prev=>({...prev,repos:prev.repos.map(r=>({...r,branch:'main',dirty:0}))}))
 v.reload(true);await h.tick();assert.ok(h.pending.has('tree:4'));assert.deepEqual(summary(h.invoke()),{branch:'other',dirty:2,worktrees:1})
 await h.release('tree:4');assert.deepEqual(summary(h.invoke()),{branch:'other',dirty:2,worktrees:1})
})
test('removing a registered or cached worktree refreshes topology with same workspace count',async()=>{
 const h=createHook();let v=await initial(h);h.linked=false;h.branch='main';h.dirty=0;assert.equal(v.tree.repos[0].worktrees.length,1);v.reloadDebounced(true);await h.tick();await h.release('tree:2');assert.deepEqual(summary(h.invoke()),{branch:'main',dirty:0,worktrees:0})
})
test('a refresh error retains the old topology and recovers on retry',async()=>{
 const h=createHook();let v=await initial(h);v.reload(true);await h.tick();await h.release('tree:2',true);v=h.invoke();assert.deepEqual(summary(v),{branch:'main',dirty:0,worktrees:1});assert.equal(v.error,'offline');h.branch='other';h.dirty=2;v.reload(true);await h.tick();await h.release('tree:3');v=h.invoke();assert.deepEqual(summary(v),{branch:'other',dirty:2,worktrees:1});assert.equal(v.error,null)
})
test('two simultaneous triggers coalesce to at most one queued follow-up',async()=>{
 const h=createHook();let v=await initial(h);v.reloadDebounced(true);v.reloadDebounced(true);v.reloadDebounced();await h.tick();assert.equal(h.requests.length,2,'no parallel GETs');await h.release('tree:2');await h.fire();assert.equal(h.requests.length,3,'one trailing refresh');await h.release('tree:3');assert.deepEqual(summary(h.invoke()),{branch:'main',dirty:0,worktrees:1})
})
for(const [name,fn] of tests){await fn();console.log('ok',name)}
console.log('topology refresh tests:',tests.length,'passed')
