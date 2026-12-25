// Small nearest-example intent model. Synthetic marketplace phrases only.
const examples={
 sell:['ammali','nenu ammali anukuntunna','naa products ammudam','oka item ammali','sell my crafts','i make clay pots','nenu kundalu chestanu','i am an artisan','నేను అమ్మాలి','అమ్మాలనుకుంటున్నాను','నేను కుండలు తయారు చేస్తాను'],
 buy:['konali','konnali anukuntunna','naku konali','nenu buyer ni','i want to buy','shopping cheddam','నేను కొనాలి','కొనాలనుకుంటున్నాను'],
 photo:['photo ela teeyali','photos enni kavali','how to take pictures','photo lighting','photo enhancement','ఫోటో ఎలా తీయాలి','ఎన్ని ఫోటోలు కావాలి'],
 price:['price entha pettali','rate ela decide cheyyali','entha ki ammachu','how to price this','what price should i set','ధర ఎలా పెట్టాలి'],
 hello:['hello','hi oryn','hi','namaste','namaskaram','ela unnav','నమస్కారం','హలో'],
 change:['kaadu','kadhu','no change it','marchali','malli cheptha','అది కాదు','మార్చాలి'],
 repeat:['malli cheppu','repeat that','say that again','మళ్ళీ చెప్పు','ardham kaledhu'],
 cancel:['cancel','vaddu','oddu','vaddhu','వద్దు','రద్దు']
}
function grams(s){
 const parts=new Set()
 for(const word of s.toLowerCase().replace(/[.,!?]/g,'').split(/\s+/).filter(Boolean)){
 const a=' '+word+' ';parts.add(word)
 for(let i=0;i<a.length-2;i++)parts.add(a.slice(i,i+3))
 }
 return parts
}
const trainingSet=Object.entries(examples).flatMap(([intent,rows])=>rows.map(x=>[intent,grams(x)]))
function intentOf(s){
 const q=grams(s);let best=.64,name=''
 for(const [intent,row] of trainingSet){
 let same=0;for(const k of row)if(q.has(k))same++
 const score=2*same/(q.size+row.size)
 if(score>best){best=score;name=intent}
 }
 return name
}
let flow={}
function converse(s){
 const intent=intentOf(s),te=v===1||/[\u0c00-\u0c7f]|naku|nenu|entha|konali|ammali|kadhu|kaadu|cheppu|kavali|kunda/.test(s)
 if(te)flow.telugu=true
 const line=(en,tel)=>flow.telugu?tel:en
 const sell=()=>["chatBox().close();go('sell');guide()",'Sell crafts']
 const number=Number(s.replace(/[౦-౯]/g,c=>String(c.charCodeAt(0)-3174)).replace(/,/g,'').match(/\d{1,6}/)?.[0])
 const item=/కుండ|kunda|pots?\b/.test(s)?'pot':/బ్యాగ్|సంచి|bags?\b/.test(s)?'bag':''
 if(intent==='cancel'){flow={};currentTopic='';voiceChat=false;return [line('Stopped. Your draft is unchanged.','ఆపేశాను. డ్రాఫ్ట్ అలాగే ఉంది.')]}
 if(intent==='repeat')return [dialogue.filter(m=>m.role==='assistant').at(-1)?.content||roleQ[v]]
 if(intent==='hello')return [line('Hi, I’m Oryn. Would you like to buy or sell?','నమస్తే! నేను ఓరిన్. మీరు కొనాలనుకుంటున్నారా, అమ్మాలనుకుంటున్నారా?')]
 if(intent==='sell'||/అమ్మాలి|అమ్మాలనుకుంటున్న|ammali|ammaali|want to sell/.test(s)){
 flow.role='sell';flow.step='craft';currentTopic='sell'
 if(!item)return [line('What do you make?','మీరు ఏం తయారు చేస్తారు?'),...sell()]
 }
 if(intent==='buy'||/కొనాలి|konali|want to buy/.test(s)){
 flow.role='buy';flow.step='';currentTopic=''
 if(!item)return [line('What are you looking for?','మీకు ఏం కావాలి?')]
 }
 if(intent==='change'&&!number&&!item)return [line('What should I change?','ఏం మార్చాలో చెప్పండి.')]
 if(intent==='photo'||/ఫోటో|photos?|lighting/.test(s))return guided('photo')
 if(intent==='price'||/ధర పెట్ట|price pettali/.test(s)){
 flow.step='cost';flow.role='sell';return [line('What does one item cost including your labour, materials and packaging?','మీ కష్టం, సరుకు, ప్యాకింగ్ అన్నీ కలిపి ఒక్కదానికి ఎంత ఖర్చవుతుంది?')]
 }
 if(flow.step==='cost'&&number>0){
 flow.cost=number;flow.step='profit';return [line('Cost ₹'+number+'. How many rupees profit would you like per item?','ఖర్చు '+number+' రూపాయలు. ఒక్కదానికి ఎంత లాభం కావాలి?')]
 }
 if((flow.step==='profit'||flow.step==='quote')&&number>0){
 if(/cost|ఖర్చు|kharch/.test(s))flow.cost=number
 else flow.profit=number
 if(!flow.profit)return [line('How much profit?','లాభం ఎంత కావాలి?')]
 flow.step='quote';const total=flow.cost+flow.profit
 return [line('₹'+flow.cost+' cost plus ₹'+flow.profit+' profit gives ₹'+total+' before extra fees. Want to change either amount?',flow.cost+' ఖర్చు, '+flow.profit+' లాభం కలిపితే '+total+' రూపాయలు. అదనపు ఛార్జీలు ఉంటే వేరుగా కలపాలి. ఏమైనా మార్చాలా?'),...sell()]
 }
 if(flow.step==='craft'&&s.length<90&&!s.includes('?')){
 flow.step='';flow.craft=s
 return [line('For '+s+', take front, side, back and detail photos. Would you like help with lighting or pricing?',s+' కోసం ముందు, పక్క, వెనుక, దగ్గరగా నాలుగు ఫోటోలు తీయండి. ఫోటోల గురించి చెప్పనా, ధర గురించి చెప్పనా?'),...sell()]
 }
 if(item)currentTopic=item
 if(['pot','bag'].includes(currentTopic)&&(!item||flow.role!=='sell')&&(/adhi|adi |దాని|అది|entha|ధర|ఎంత|cost|cheaper|budget|lopu|లోపు|below|under|price/.test(s)||item&&s.length<40)){
 const result=guided(currentTopic+(number?' under '+number:''))
 if(result&&flow.telugu&&result[1]){const amount=result[0].split('₹').pop();result[0]=(result[0].startsWith('Sample')||result[0].startsWith('నమూనా')?'నమూనా మాత్రమే. ':'')+(currentTopic==='pot'?'కుండ':'సంచి')+' ధర '+amount+' రూపాయలు. వివరాలు చూడాలా?'}
 return result
 }
}
