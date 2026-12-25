import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const source=readFileSync(new URL('./web/app.js',import.meta.url),'utf8')
function session(L={}){
 const elements={},said=[],heard=[]
 const ctx={localStorage:L,setTimeout(){},clearTimeout(){},setInterval(){},addEventListener(){},scrollTo(){},navigator:{},fetch:()=>new Promise(()=>{}),document:{addEventListener(){},documentElement:{},body:{classList:{remove(){},add(){}}},querySelector(k){return elements[k]??={focus(){},querySelector(){return {insertAdjacentHTML(){}}}}}},speechSynthesis:{speak(u){said.push(u)},cancel(){}},SpeechSynthesisUtterance:class{constructor(t){this.text=t}},SpeechRecognition:class{start(){heard.push(this)}abort(){}}}
 ctx.window=ctx;vm.createContext(ctx)
 const run=s=>vm.runInContext(s,ctx)
 run(source)
 return {run,said,heard,elements,answer(s){said.at(-1).onend();heard.at(-1).onresult({results:[[{transcript:s}]]})}}
}
let a=session()
assert.equal(a.said.length,1);assert.match(a.said[0].text,/language/)
a.answer('Telugu');assert.equal(a.said.at(-1).lang,'te-IN');assert.equal(a.run('l'),0)
a.answer('అమ్మాలనుకుంటున్నాను');assert.equal(a.run('page'),'register')
let b=session({voice:'1'})
assert.match(b.said[0].text,/కొనాల/)
b.answer('నాకు కొనాలి');assert.equal(b.run('page'),'home')
b.answer('మట్టి కుండ');assert.equal(b.elements['#query'].value,'pot')
let c=session();c.said[0].onerror();assert.match(c.elements['#voiceStatus'].textContent,/Start Oryn/);assert.equal(c.heard.length,0)
c.run('beginVoice(true)');c.said.at(-1).onend();c.heard.at(-1).onerror({error:'not-allowed'});assert.match(c.elements['#voiceStatus'].textContent,/blocked/)
let d=session();d.run('silence()');d.said[0].onend();assert.equal(d.heard.length,0)
assert.equal(session({pause:'1'}).said.length,0)
console.log('Simulated greeting, Telugu, role, search, autoplay failure, denied mic and cancellation passed')
