import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const source=readFileSync(new URL('./web/app.js',import.meta.url),'utf8')
function session(L={}){
 const elements={},said=[],heard=[],jobs=new Map();let now=0,seq=0
 const ctx={localStorage:L,setTimeout(f,ms){jobs.set(++seq,{f,time:now+ms});return seq},clearTimeout(id){jobs.delete(id)},setInterval(){},addEventListener(){},scrollTo(){},navigator:{},fetch:()=>new Promise(()=>{}),document:{addEventListener(){},documentElement:{},body:{classList:{remove(){},add(){}}},querySelector(k){return elements[k]??={focus(){},querySelector(){return {insertAdjacentHTML(){}}}}}},speechSynthesis:{speak(u){said.push(u)},cancel(){}},SpeechSynthesisUtterance:class{constructor(t){this.text=t}},SpeechRecognition:class{start(){heard.push(this)}abort(){}}}
 ctx.window=ctx;vm.createContext(ctx)
 const run=s=>vm.runInContext(s,ctx)
 run(source)
 return {tick(ms){now+=ms;for(let [id,j] of jobs)if(j.time<=now){jobs.delete(id);j.f()}},run,said,heard,elements,answer(s){said.at(-1).onend();heard.at(-1).onresult({results:[[{transcript:s}]]})}}
}
function intro(test){
 const greeting=test.said.at(-1)
 assert.match(greeting.text,/Hi, I/)
 greeting.onstart();greeting.onend();test.tick(319)
 assert.equal(test.said.at(-1),greeting)
 test.tick(1);assert.match(test.said.at(-1).text,/language/)
 test.said.splice(-2,1)
 return test
}
let a=intro(session())
assert.equal(a.said.length,1);assert.match(a.said[0].text,/language/)
a.answer('Telugu');assert.equal(a.said.at(-1).lang,'te-IN');assert.equal(a.run('l'),0)
a.answer('అమ్మాలనుకుంటున్నాను');assert.equal(a.run('page'),'register')
let b=intro(session({voice:'1'}))
assert.equal(b.said[0].lang,'en-IN');b.answer('తెలుగు');assert.match(b.said.at(-1).text,/కొనాల/)
b.answer('నాకు కొనాలి');assert.equal(b.run('page'),'home')
b.answer('మట్టి కుండ');assert.equal(b.elements['#query'].value,'pot')
let c=session();c.said[0].onerror();assert.match(c.elements['#voiceStatus'].textContent,/Start Oryn/);assert.equal(c.heard.length,0)
c.run('beginVoice(true)');intro(c);c.said.at(-1).onend();c.heard.at(-1).onerror({error:'not-allowed'});assert.match(c.elements['#voiceStatus'].textContent,/blocked/)
let d=session();d.run('silence()');d.said[0].onend();assert.equal(d.heard.length,0)
assert.equal(session({pause:'1'}).said.length,0)
console.log('Simulated greeting, Telugu, role, search, autoplay failure, denied mic and cancellation passed')
let silent=intro(session())
for(const [i,code] of ['en-IN','te-IN','hi-IN','ta-IN','kn-IN'].entries()){
 const u=silent.said[i]
 assert.equal(u.lang,code);u.onstart();silent.tick(5000)
 assert.equal(silent.heard.length,i);u.onend()
 const mic=silent.heard.at(-1);assert.equal(mic.lang,code);mic.onstart()
 silent.tick(1999);assert.equal(silent.said.length,i+1)
 silent.tick(1)
}
assert.equal(silent.said.length,5)
assert.match(silent.elements['#voiceStatus'].textContent,/Choose/)
let mid=intro(session())
mid.said[0].onend();mid.heard[0].onstart();mid.tick(2000)
mid.said[1].onend();mid.heard[1].onstart();mid.tick(1900);mid.heard[1].onspeechstart()
mid.tick(5000);assert.equal(mid.said.length,2)
mid.heard[1].onresult({results:[[{transcript:'ನಮಸ್ಕಾರ'}]]})
assert.equal(mid.said[2].lang,'kn-IN')
mid.heard[0].onresult({results:[[{transcript:'English'}]]})
assert.equal(mid.said.length,3)
let manual=intro(session())
manual.said[0].onend();manual.heard[0].onstart();manual.run("setLang('voice',1)");manual.tick(2200)
assert.equal(manual.said.length,2)
assert.equal(manual.said[1].lang,'te-IN')
console.log('5 prompts, 2000 ms silence intervals, late speech, language switch and manual interruption passed')
