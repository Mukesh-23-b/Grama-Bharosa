import assert from 'node:assert/strict'
import worker from './worker.js'
const m=new Map(),env={BUCKET:{put:(k,v)=>m.set(k,v),get:k=>m.has(k)?{json:()=>JSON.parse(m.get(k))}:null,head:k=>m.has(k),list:({prefix})=>({objects:[...m.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))})}}
const call=async (who,path,d={},status=200)=>{
const r=await worker.fetch(new Request('https://example.org/'+path,{method:'POST',headers:{Origin:'https://example.org',cookie:'gb='+who.repeat(36),'Content-Type':'application/json'},body:JSON.stringify(d)}),env)
assert.equal(r.status,status,path);return r.json()}
const phone='9000000000'
await call('a','register',{phone,again:'8000000000'},400)
await call('a','register',{phone,again:phone})
let keys=[]
for(let i=0;i<4;i++)keys.push((await call('a','photo',{photo:'data:image/jpeg;base64,/9j/AAAAAAA'+i})).key)
let d={id:'test',keys,title:'Pot',desc:'Red',price:500,advance:100,cod:true,confirm:true}
await call('a','publish',{...d,keys:keys.slice(1)},400)
await call('a','publish',d);await call('a','publish',d)
const {products}=await call('b','list');assert.equal(products.length,1)
let o={pid:products[0].id,qty:3,offer:450,method:'COD',note:'Blue please'}
await call('b','request',{...o,note:phone},400)
await call('b','request',o)
const a=(await call('a','list')).requests[0]
assert.equal(a.advance,300);assert.equal((await call('c','list')).requests.length,0)
const reply={id:a.id,status:'Accepted',reply:'Yes'}
await call('b','reply',reply,400);await call('a','reply',reply)
assert.equal((await call('b','list')).requests[0].status,'Accepted')
console.log('Sessions, phone mismatch, photos, publish retry, offers, contact filter, advance, reply and access checks passed')
