// The optional language model runs in a separate worker. Its output is never executed.
let modelWorker,modelState='off',modelInfo='',dialogue=[],currentTopic='',chatRound=0,waiting=false,voiceChat=false
const chatBox=()=>$('#orynChat')
function chatScreen(){
 stop();const el=chatBox()
 el.innerHTML=`<div class="row"><h2>Oryn</h2>${btn('New','resetChat()','small alt')}${btn('Close',"chatBox().close()",'small alt')}</div>
 <details id="modelMenu"><summary id="modelStatus"></summary>
 <p>Optional Qwen3 · First download about 600–700 MB from Hugging Face and jsDelivr. Use Wi-Fi and a capable device. Response quality varies by language. Speech may use online recognition.</p>
 ${btn('Enable on-device AI','loadModel()','alt')}${btn('Cancel / unload','unloadModel()','alt')}</details>
 <div id="history" aria-live="polite"></div>
 <div id="voiceStatusChat" role="status"></div>
 <form id="chatForm"><input id="question" maxlength="450" autocomplete="off" placeholder="Ask about your craft…" aria-label="Message Oryn"><div class="row">${btn('Speak','speakChat()','alt')}<button>Send</button>${btn('Stop','endTurn()','alt')}</div></form>
 <small>Sample data only. No contact or payment details. AI replies can be inaccurate. Confirm actions on the relevant screen.</small>`
 el.onclose=()=>endTurn()
 $('#chatForm').onsubmit=e=>{e.preventDefault();const f=$('#question');if(!waiting&&f.value.trim()){let s=f.value;f.value='';ask(s,false)}}
 if(!el.open)el.showModal()
 showChat()
}
function resetChat(){endTurn();dialogue=[];currentTopic='';flow={};showChat()}
function endTurn(){chatRound++;voiceChat=false;stop();if(waiting)unloadModel();waiting=false}
function showChat(){
 if(!chatBox()?.open)return
 $('#modelStatus').textContent=({off:'Guided mode · Enable AI',loading:'Downloading AI…',ready:'On-device AI ready',error:'Guided mode · AI unavailable'})[modelState]+' '+modelInfo
 let h=$('#history')
 h.innerHTML=dialogue.length?dialogue.map(m=>`<div class="${m.role}">${esc(m.content)}${m.action?btn(m.label,m.action,'small alt'):''}</div>`).join(''):'<p>'+esc(v===1?'ఏం కావాలి? కొనడం, అమ్మడం లేదా ఫోటోల గురించి అడగండి.':'How can I help with your craft?')+'</p>'+btn('How do I sell?', "ask('How do I sell?',false)",'alt')+btn('Show clay pots',"ask('Show clay pots',false)",'alt')
 if(waiting)h.innerHTML+='<p>Oryn is thinking…</p>'
 h.scrollTop=h.scrollHeight
}
function unloadModel(){
 modelWorker?.terminate();modelWorker=null;modelState='off';modelInfo='';waiting=false;showChat()
}
function loadModel(){
 if(modelWorker)return
 modelState='loading';showChat()
 try{
 const w=modelWorker=new Worker('/model.js',{type:'module'})
 function fail(){
  if(w!==modelWorker)return
  const reply=waiting;unloadModel();modelState='error'
  if(reply)answer('Model unavailable. Try asking about photos, prices or selling.')
  showChat()
 }
 w.onerror=fail
 w.onmessage=({data:d})=>{
  if(w!==modelWorker)return
  if(d.error)return fail()
  if(d.progress!=null)modelInfo=d.progress+' MB'
  if(d.ready){modelState='ready';modelInfo=''}
  if(d.reply&&d.turn===chatRound&&waiting)answer(d.reply)
  showChat()
 }
 w.postMessage({load:true})
 }catch{unloadModel();modelState='error';showChat()}
}
function speakChat(){if(waiting)return;voiceChat=true;listen()}
function answer(content,action,label){
 waiting=false;dialogue.push({role:'assistant',content,action,label});showChat()
 if(voiceChat&&chatBox().open)say(content,()=>{if(voiceChat&&chatBox().open)speakChat()})
}
function guided(s){
 const te=v===1,reply=(a,b,action,label)=>[te?b:a,action,label]
 const open=p=>"chatBox().close();go('"+p+"')"
 if(/(?:\d[\s.-]*){7}|@/.test(s))return reply('Keep phone numbers and email private.','ఫోన్ నంబర్, ఈమెయిల్ ఇవ్వకండి.')
 if(/photo|lighting|ఫోటో|చిత్ర|enhance/.test(s)){currentTopic='photo';return reply('Add front, side, back and detail photos. In AI photo studio select an angle, compare the lighting and choose Use preview.','ముందు, పక్క, వెనుక, దగ్గరగా నాలుగు ఫోటోలు పెట్టండి. ఏఐ ఫోటో స్టూడియోలో వెలుతురు సరిచూసి నచ్చితే ఎంచుకోండి.',open('sell'),'Open studio')}
 if(/stories|కథలు/.test(s))return reply('Would you like to hear an artisan story?','కళాకారుల కథలు వింటారా?',open('stories'),'Stories')
 if(/^(how do i sell\??|sell|i want to sell|అమ్మాలి|అమ్మాలనుకుంటున్నాను|ammali)$/.test(s)){
 currentTopic='sell';return reply('Register with a test number, then add four photos. Do you want help with photos or pricing?','పరీక్ష కోసం నంబర్ ఇచ్చి నమోదు చేసుకోండి. నాలుగు ఫోటోలు పెట్టండి. ఫోటోల గురించి చెప్పనా, ధర గురించి చెప్పనా?',open('sell'),'Sell crafts')}
 if(/^(how many|ఎన్ని|enni)/.test(s)&&['sell','photo'].includes(currentTopic))return reply('Four different views are needed.','నాలుగు వేరు వేరు ఫోటోలు కావాలి.')
 if(/^(how (much|about the price)|price|ధర|cost|ఎంత|what about price)/.test(s)&&currentTopic==='sell')return reply('Add materials, labour, packing and your margin. What does it cost to make one?','ముడి సరుకు, పని, ప్యాకింగ్ ఖర్చులు కలిపి లాభం జోడించండి. ఒక్కటి చేయడానికి ఎంత ఖర్చు అవుతుంది?')
 const kind=/pot|కుండ|kunda/.test(s)?'pot':/bag|సంచి/.test(s)?'bag':null
 if(kind)currentTopic=kind
 if(kind||(['bag','pot'].includes(currentTopic)&&/price|cheap|under|below|ధర|ఎంత|how much|cost|చౌక|తక్కువ|show|వివర/.test(s))){
 const cap=/(under|below|within|లోపు|కంటే తక్కువ)/.test(s)?Number(s.match(/\d+/)?.[0]||Infinity):Infinity
 const found=products().filter(p=>p.title.toLowerCase().includes(currentTopic)&&p.price<=cap).sort((a,b)=>Number(!!a.art)-Number(!!b.art)||a.price-b.price)[0]
 if(!found)return reply('No match in this catalog. Try another budget.','ఈ ధరలో వస్తువు దొరకలేదు. ఇంకో ధర చెప్పండి.')
 const i=products().indexOf(found)
 return [(found.art?(te?'నమూనా · ':'Sample · '):'')+found.title+' · ₹'+found.price, 'chatBox().close();detail('+i+')','View item']
 }
 if(/cod|payment|upi|చెల్లింపు/.test(s))return reply('Only demo payment choices are shown. Sellers can set an advance per item. No money moves.','ఇవి నమూనా చెల్లింపులు. అమ్మేవారు ఒక్కో వస్తువుకు అడ్వాన్స్ నిర్ణయిస్తారు. డబ్బు బదిలీ కాదు.')
}
function ask(raw,spoken){
 if(waiting||!raw.trim())return
 stop();voiceChat=spoken
 const text=raw.trim().slice(0,450),s=text.toLowerCase()
 if(/^(stop|pause|ఆపు|aapu)[.!]?$/.test(s)){endTurn();return}
 if(/(?:\d[\s.-]*){7}|@/.test(s))return answer(...guided(s))
 dialogue.push({role:'user',content:text});dialogue=dialogue.slice(-20)
 const result=converse(s)||guided(s)
 if(result)return answer(...result)
 if(modelState!=='ready')return answer(v===1?'నేను ఫోటోలు, కొనడం, అమ్మడం గురించి సహాయం చేస్తాను. ఇతర ప్రశ్నలకు పైన ఏఐ ఆన్ చేయండి.':'I can guide you through buying, selling and photos. Enable on-device AI above for open questions.')
 const turn=++chatRound;waiting=true;showChat()
 const messages=dialogue.slice(-7).map(({role,content})=>({role,content}))
 modelWorker.postMessage({turn,messages,language:lang[v]})
 setTimeout(()=>{if(waiting&&turn===chatRound){unloadModel();answer('AI timed out. Guided mode is available.')}},120000)
}
