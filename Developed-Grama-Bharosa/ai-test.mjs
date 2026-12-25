import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const ctx=vm.createContext({v:1,dialogue:[],roleQ:['Buy or sell?','కొనాలి?'],products:()=>items})
const items=[{art:'pot',title:'Clay pot',price:650},{art:'bag',title:'Woven bag',price:850}]
for(const name of ['exposure','studio','conversation','chat'])vm.runInContext(readFileSync(new URL('./web/'+name+'.js',import.meta.url),'utf8'),ctx)
const ask=s=>ctx.converse(s)?.[0]
assert.match(ask('nenu ammali'),/తయారు/)
assert.match(ask('clay pots'),/clay pots/)
assert.match(ask('price entha pettali'),/ఖర్చ/)
assert.match(ask('450'),/450/)
assert.match(ask('100'),/550/)
assert.match(ask('kaadu 150'),/600/)
ask('konali')
assert.match(ask('kunda kavali'),/650/)
assert.match(ask('adhi entha'),/650/)
assert.match(ask('bag kavali'),/850/)
const dark=new Uint8ClampedArray([15,35,22,255,60,60,60,255,0,0,0,255,255,255,255,255])
const old=dark.slice()
ctx.adjustLight(dark,0);assert.deepEqual(dark,old)
const g=ctx.adjustLight(dark)
assert.ok(g<1&&dark[0]>15&&dark[4]>60&&dark[5]===dark[4]&&dark[8]===0&&dark[12]===255)
console.log('Conversation follow-ups, price corrections and light curve passed')
