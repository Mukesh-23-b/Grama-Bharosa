const $=s=>document.querySelector(s),main=$('main'),foot=$('footer'),L=localStorage
const lang=['English','Telugu','Hindi','Tamil','Kannada'],codes=['en-IN','te-IN','hi-IN','ta-IN','kn-IN']
let v=+L.voice||0,l=+L.ui||0,page='start',idx=0,auto=false,rec,timer,active=false,profile=L.nameGB||'',data={products:[],requests:[]},draft={photos:[],online:true},db
const words=[
'Home|Stories|Sell|Requests|Buy crafts|Sell crafts|Read aloud|Next|Stop|Search crafts|Save draft|Review listing|Confirm & publish|Your price|Name|Phone|Repeat phone|Continue|Description|Product name|Ask Oryn|Send request|Quantity|Offer per item|Play|Previous|Products|Settings',
'హోమ్|కథలు|అమ్మండి|వినతులు|కొనాలి|అమ్మాలి|చదవండి|తర్వాత|ఆపు|వెతకండి|భద్రపరచు|సరిచూడండి|ప్రచురించు|మీ ధర|పేరు|ఫోన్|మళ్ళీ ఫోన్|కొనసాగించు|వివరణ|వస్తువు పేరు|ఓరిన్|పంపండి|సంఖ్య|మీ బేరం|ప్రారంభించు|ముందు|వస్తువులు|సెట్టింగులు',
'होम|कहानियाँ|बेचें|अनुरोध|खरीदें|बेचें|पढ़ें|अगला|रोकें|खोजें|सहेजें|समीक्षा|प्रकाशित करें|कीमत|नाम|फ़ोन|फिर फ़ोन|जारी रखें|विवरण|उत्पाद|ओरिन|भेजें|संख्या|प्रस्ताव|चलाएँ|पिछला|उत्पाद|सेटिंग्स',
'முகப்பு|கதைகள்|விற்க|கோரிக்கை|வாங்க|விற்க|படி|அடுத்து|நிறுத்து|தேடு|சேமி|சரிபார்|வெளியிடு|விலை|பெயர்|பேசி|மீண்டும்|தொடரவும்|விவரம்|பொருள்|ஓரின்|அனுப்பு|எண்ணிக்கை|பேரம்|தொடங்கு|முன்|பொருட்கள்|அமைப்புகள்',
'ಮನೆ|ಕಥೆಗಳು|ಮಾರಿ|ವಿನಂತಿ|ಖರೀದಿ|ಮಾರಿ|ಓದಿ|ಮುಂದೆ|ನಿಲ್ಲಿಸಿ|ಹುಡುಕಿ|ಉಳಿಸಿ|ಪರಿಶೀಲಿಸಿ|ಪ್ರಕಟಿಸಿ|ಬೆಲೆ|ಹೆಸರು|ಫೋನ್|ಮತ್ತೆ|ಮುಂದುವರಿ|ವಿವರಣೆ|ಉತ್ಪನ್ನ|ಓರಿನ್|ಕಳುಹಿಸಿ|ಸಂಖ್ಯೆ|ಕೊಡುಗೆ|ಆರಂಭ|ಹಿಂದೆ|ಉತ್ಪನ್ನಗಳು|ಸೆಟ್ಟಿಂಗ್ಸ್'].map(x=>x.split('|'))
const t=i=>words[l][i],esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>', '&gt;')
const samples=[{title:'Hand-painted clay pot',author:'Lakshmi',district:'West Godavari',price:650,art:'pot',desc:'Terracotta with hand-painted borders',story:'Lakshmi draws each white border with a fine brush. The lines follow the curve of the pot, so she turns the vessel slowly instead of moving her wrist. She learned this rhythm from her mother. Today, she teaches it to two apprentices in her village.',te:'లక్ష్మి కుండను నెమ్మదిగా తిప్పుతూ తెల్లని గీతలు గీస్తుంది. అమ్మ దగ్గర నేర్చుకున్న ఈ కళను ఇప్పుడు తన ఊరిలో ఇద్దరికి నేర్పుతోంది.'},{title:'Woven market bag',author:'Anita',district:'Krishna',price:850,art:'bag',desc:'Handwoven carry bag with a diamond motif',story:'Anita sorts coloured strands by the window before beginning a bag. Each row locks the previous one in place. Her latest design uses small diamonds inspired by the patterns drawn outside her home at dawn.',te:'అనిత రంగుల దారాలను కిటికీ దగ్గర వేరు చేసి సంచి అల్లుతుంది. ఇంటి ముందరి ముగ్గులను చూసి ఈ కొత్త డిజైన్ తయారు చేసింది.'}]
const products=()=>[...data.products,...samples],stories=()=>products().filter(p=>p.story)
function msg(s){$('#toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',4500)}
async function api(path,d={}){
 const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d),signal:AbortSignal.timeout(25000)})
 if(!r.ok)throw Error('Check details and remove contact information.')
 return r.json()
}
const btn=(text,action,c='')=>`<button type="button" class="${c}" onclick="${action}">${text}</button>`
const nav=(i,p,c='')=>btn(t(i),`go('${p}')`,c)
const input=(k,label,value='',type='text')=>`<label>${label}<input id="${k}" name="${k}" type="${type}" value="${esc(value)}" autocomplete="off"></label>`
const pic=p=>p.art?`<div class="pic ${p.art}"></div>`:`<img loading="lazy" alt="${esc(p.title)}" src="${esc(p.photos[0])}">`
const opt=(key,i)=>`<select aria-label="${key}" onchange="setLang('${key}',+this.value)">${key==='voice'&&!selectedVoice?'<option disabled selected>Choose language</option>':''}${lang.map((x,j)=>`<option value="${j}" ${(key==='ui'||selectedVoice)&&i===j?'selected':''}>${x}</option>`).join('')}</select>`
function setLang(key,i){L[key]=i;if(key==='voice'){v=i;selectedVoice=true}else l=i;go('start');if(key==='voice'){L.pause='0';say(roleQ[v],listen)}}
let voiceRound=0,watchdog,autoGuide=false
const hello=[
 "Hi, I’m Oryn. Which language would you like me to speak?",
 "నేను మీతో ఏ భాషలో మాట్లాడాలి?",
 "मैं आपसे किस भाषा में बात करूँ?",
 "நான் உங்களிடம் எந்த மொழியில் பேசட்டும்?",
 "ನಾನು ನಿಮ್ಮ ಜೊತೆ ಯಾವ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಲಿ?"
]
let choosing=false,languageTimer,selectedVoice=false
function bestVoice(synth,i){
 const code=codes[i].toLowerCase(),base=code.split('-')[0]
 const score=a=>(/natural|neural|premium|enhanced/i.test(a.name)?15:0)+(a.lang.replace('_','-').toLowerCase()===code?10:0)+(a.localService?2:0)
 return (synth.getVoices?.()||[]).filter(a=>a.lang.toLowerCase().split(/[-_]/)[0]===base).sort((a,b)=>score(b)-score(a))[0]
}
function askLanguage(i){
 if(page!=='start'||document.hidden||L.pause==='1')return
 if(i>=hello.length){
  stop();feedback('Choose your language below or tap Start Oryn to try again.');return
 }
 selectedVoice=false
 say(hello[i],()=>waitForAnswer(i),i)
 choosing=true
}
function waitForAnswer(i){
 stop();choosing=true
 const turn=voiceRound,R=window.SpeechRecognition||window.webkitSpeechRecognition
 let replied=false,started=false,armed=false
 const valid=()=>turn===voiceRound&&choosing&&!document.hidden&&page==='start'
 function advance(){if(valid()&&!replied)askLanguage(i+1)}
 function arm(){
  if(armed||!valid())return
  armed=true;document.body.classList.add('hearing')
  feedback(hello[i])
  languageTimer=setTimeout(advance,2000)
 }
 function speech(){
  if(!valid())return
  started=true;clearTimeout(languageTimer)
 }
 function nextTry(){
  if(!valid())return
  stop();feedback('I missed that. Tap Start Oryn or choose your language.')
 }
 if(!R){arm();return}
 try{
  const mic=rec=new R();mic.lang=codes[i];mic.interimResults=true;mic.maxAlternatives=3
  mic.onstart=arm;mic.onspeechstart=speech
  mic.onresult=e=>{
   if(!valid())return
   speech()
   const result=e.results[e.resultIndex||0]
   if(result.isFinal===false)return
   replied=true
   const spoken=result[0].transcript.trim().toLowerCase()
   if(/^(stop|cancel|ఆపు|रुको|நிறுத்து|ನಿಲ್ಲಿಸಿ)[.!]?$/.test(spoken))return silence()
   const explicit=pickLanguage(spoken)
   const detected=[/\b(hello|speak|please|prefer|yes|hi|want)\b/,/[\u0c00-\u0c7f]|namaskaram|matlad|cheppu|naaku/,/[\u0900-\u097f]/,/[\u0b80-\u0bff]/,/[\u0c80-\u0cff]/].findIndex(r=>r.test(spoken))
   const selected=explicit>=0?explicit:detected
   if(selected<0)return nextTry()
   setLang('voice',selected)
  }
  mic.onerror=e=>{
   if(!valid())return
   if(e.error==='not-allowed'||e.error==='service-not-allowed'){stop();feedback('Microphone blocked · Choose a language below.');return}
   if(started)return nextTry()
   arm()
  }
  mic.onend=()=>{if(!valid()||replied)return;if(started)nextTry();else arm()}
  mic.start()
 }catch{arm()}
}
const roleQ=['Would you like to buy or sell?','సరే, తెలుగులో మాట్లాడుకుందాం. మీరు ఏదైనా కొనాలనుకుంటున్నారా, లేక అమ్మాలనుకుంటున్నారా?','आप खरीदना चाहते हैं या बेचना?','வாங்க வேண்டுமா விற்க வேண்டுமா?','ಖರೀದಿಸಲು ಅಥವಾ ಮಾರಲು ಬಯಸುವಿರಾ?']
const searchQ=['What would you like to buy?','మీరు ఏం కొనాలనుకుంటున్నారు?','आप क्या खरीदना चाहते हैं?','என்ன வாங்க விரும்புகிறீர்கள்?','ಏನು ಖರೀದಿಸಲು ಬಯಸುತ್ತೀರಿ?']
function feedback(s){if($('#orynChat')?.open){$('#voiceStatusChat').textContent=s;return}const el=$('#voiceStatus');if(el)el.textContent=s;else if(s)msg(s)}
function stop(){
 voiceRound++;choosing=false;clearTimeout(languageTimer);clearTimeout(watchdog);auto=false
 const last=rec;rec=null
 try{last?.abort()}catch{}
 window.speechSynthesis?.cancel()
 document.body.classList.remove('talk','hearing')
 feedback('')
}
function silence(){L.pause='1';autoGuide=false;stop();feedback('Voice paused · Tap Start to resume')}
function say(text,next,locale=v){
 stop()
 const turn=voiceRound,synth=window.speechSynthesis
 const failed=e=>{if(turn!==voiceRound)return
 if(text===hello[locale]&&['language-unavailable','voice-unavailable','synthesis-failed'].includes(e?.error)){next();return}
 stop();feedback('Tap Start Oryn or use manual controls.')}
 if(!synth&&text===hello[locale]){next();return}
 if(!synth){feedback('Speech unavailable · Use the buttons');return}
 try{
 const phrases=text===hello[0]?['Hi, I’m Oryn.','Which language would you like me to speak?']:[text]
 const u=new SpeechSynthesisUtterance(phrases[0]);u.lang=codes[locale]
 u.rate=locale===0 ? 0.94 : 0.91
 const voice=bestVoice(synth,locale)
 if(voice)u.voice=voice
 else if(text===hello[locale]&&synth.getVoices?.().length){next();return}
 feedback(text)
 watchdog=setTimeout(failed,4000)
 u.onstart=()=>{if(turn!==voiceRound)return;clearTimeout(watchdog);document.body.classList.add('talk')}
 u.onend=()=>{if(turn!==voiceRound)return;clearTimeout(watchdog);document.body.classList.remove('talk');if(!document.hidden)next?.()}
 u.onerror=failed
 if(phrases.length>1){
  const done=u.onend
  u.onend=()=>{
   if(turn!==voiceRound||document.hidden)return
   clearTimeout(watchdog)
   watchdog=setTimeout(()=>{
    if(turn!==voiceRound||document.hidden)return
    const question=new SpeechSynthesisUtterance(phrases[1])
    question.lang=u.lang;question.rate=0.94
    if(voice)question.voice=voice
    question.onstart=u.onstart;question.onerror=failed;question.onend=done
    watchdog=setTimeout(failed,4000)
    synth.speak(question)
   },320)
  }
 }
 synth.speak(u)
 }catch{failed()}
}
function beginVoice(manual=false){
 if(manual)L.pause='0'
 if(page!=='start'||document.hidden||L.pause==='1')return
 autoGuide=true
 selectedVoice=false;askLanguage(0)
}
function listen(){
 stop();let R=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!R)return feedback('Voice input unavailable · Choose a button')
 const turn=voiceRound
 const target=document.activeElement?.matches('input,textarea')?document.activeElement:null
 let handled=false
 function finish(message){if(turn!==voiceRound)return;handled=true;document.body.classList.remove('hearing');feedback(message)}
 try{
 let mic=rec=new R();mic.lang=codes[v]
 mic.onstart=()=>{if(turn!==voiceRound)return;document.body.classList.add('hearing');feedback(['Listening…','వింటున్నాను…','सुन रहा हूँ…','கேட்கிறேன்…','ಕೇಳುತ್ತಿದ್ದೇನೆ…'][v])}
 mic.onresult=e=>{if(turn!==voiceRound||handled)return;finish('');command(e.results[0][0].transcript,target)}
 mic.onerror=e=>finish(e.error==='not-allowed'?'Microphone blocked · Use manual controls':'Try again or use the buttons')
 mic.onend=()=>{if(!handled)finish('Tap the microphone to try again')}
 mic.start()
 }catch{finish('Tap Start Oryn to try again')}
}
function pickLanguage(s){
 return [/english|ఇంగ్లి|ఇంగ్లీ|अंग्रेज|इंग्लिश|ஆங்கில|ಇಂಗ್ಲಿ/,/telugu|telgu|telegu|తెలుగు|తెల్గు|तेलुग|தெலுங்கு|ತೆಲುಗು/,/hindi|హిందీ|హింది|हिंदी|हिन्दी|இந்தி|ಹಿಂದಿ/,/tamil|తమిళ|तमिल|தமிழ்|ತಮಿಳ/,/kannada|కన్నడ|कन्नड़|கன்னட|ಕನ್ನಡ/].findIndex(r=>r.test(s))
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
window.addEventListener('pagehide',stop)
function command(raw,target){
 if($('#orynChat')?.open)return ask(raw,true)
 if(/^(chat|talk to oryn|oryn|మాట్లాడు|చాట్)$/i.test(raw.trim())){chatScreen();return speakChat()}
 const s=raw.toLowerCase().trim()
 if(/stop|aapu|ఆపు|रोक|நிறுத்து|ನಿಲ್ಲಿ/.test(s)){stop();return}
 if(target&&target.id!=='cmd'){target.value=target.type==='tel'||target.type==='number'?s.replace(/\D/g,''):raw;target.dispatchEvent(new Event('input',{bubbles:true}));return}
 if(page==='start'){
 const i=pickLanguage(s)
 if(i>=0)return setLang('voice',i)
 }
 if(/story|stories|katha|కథ|వార్త|कहान|கதை|ಕಥೆ/.test(s)&&!/read|chadu|చద/.test(s))return go('stories')
 if(/next|tarva|తర్వ|అగల|अगल|அடுத்து|ಮುಂದೆ/.test(s))return move(1)
 if(/previous|mundu|ముందు|पिछला|முன்|ಹಿಂದೆ/.test(s))return move(-1)
 if(/read|chadu|చద|पढ़|படி|ಓದಿ/.test(s))return readStory()
 if(/product|వస్తు|ప్రొడక్ట్/.test(s)&&page==='stories')return detail(products().indexOf(stories()[idx]))
 if(/sell|seller|artisan|ammaali|ammali|ammala|అమ్మ|విక్రయ|సెల్|बेच|விற்க|ಮಾರ/.test(s)){autoGuide=true;go('sell');guide();return}
 if(/buy|buyer|kona|కొన|కావాలి|బయ్యర్|खरीद|வாங்க|ಖರೀ/.test(s)){go('home');say(searchQ[v],listen);return}
 if(/home/.test(s))return go('home')
 if(/review|చూపించు/.test(s)&&page==='sell')return review()
 if(/^(publish|confirm and publish|ప్రచురించు)[.!]?$/.test(s)&&page==='review')return publish()
 if(page==='home'){let q=/కుండ|pot|घड़ा|பானை|ಮಡಕೆ/.test(s)?'pot':/bag|సంచి|बैग|பை|ಚೀಲ/.test(s)?'bag':raw;$('#query').value=q;filter(q);return}
 if(page==='start'){chatScreen();return ask(raw,true)}msg('Try Home, Stories, Read, Next, Products or Sell')
}
function go(p){
 stop();if(p==='sell'&&!profile)p='register'
 page=p;window.scrollTo(0,0);document.body.className=p==='start'?'dark':''
 main.className=p;document.documentElement.lang=codes[l]
 main.innerHTML=`<header><span>✤ Grama Bharosa</span>${p==='start'?nav(0,'home','small'):nav(27,'start','small alt')}</header><div id="view"></div>`
 foot.innerHTML=nav(0,'home')+nav(1,'stories')+btn(t(20),'listen()','mic')+nav(2,'sell')+nav(3,'requests')
 foot.onmousedown=e=>e.preventDefault()
 const view=$('#view')
 if(p==='start')view.innerHTML=`<div class="aura" aria-hidden="true"><div class="orb"></div></div><h1>Namaste, I’m Oryn.</h1><div class="waves">▂ ▃ ▅ ▇ ▄ ▆ ▂</div><p id="voiceStatus" aria-live="polite">${L.pause==='1'?'Voice paused':hello[0]}</p><div class="row">${btn('Start Oryn','beginVoice(true)','gold')}${btn(t(8),'silence()')}</div>${btn('Talk to Oryn','chatScreen()')}<small>Allow microphone for guidance. Speech may be processed online.</small><div class="grid"><label>Display${opt('ui',l)}</label><label>Oryn voice${opt('voice',v)}</label></div><div class="grid">${nav(4,'home')}${nav(5,'sell')}</div>${nav(1,'stories')}<small>Demo · Use sample details only. Camera access is requested when adding photos.</small><details><summary>Type a command</summary><input id="cmd" onkeydown="if(event.key==='Enter')command(this.value)" placeholder="Stories, buy, sell…"></details>`
 if(p==='home'){view.innerHTML=`<input type="search" id="query" placeholder="${t(9)}" oninput="filter(this.value)"><section class="hero"><h1>From their<br>hands. To<br>the world.</h1>${nav(1,'stories','small')}</section><div class="row"><h2>Featured crafts</h2>${btn('Refresh','refresh()','small alt')}</div><div class="grid" id="items"></div>`;filter('')}
 if(p==='stories')paper()
 if(p==='register')view.innerHTML=`<form onsubmit="register(event)"><h2>Artisan · Demo</h2><p>Use test data only. No OTP. Session belongs to this browser. Tap a field then Ask Oryn to dictate.</p>${btn('Guide me','guide()','alt')}${input('who',t(14))}${input('phone',t(15),'','tel')}${input('again',t(16),'','tel')}<button>${t(17)}</button></form>`
 if(p==='sell')seller()
 if(p==='requests')inbox()
 if(p!=='start')main.querySelector('header').insertAdjacentHTML('beforeend',btn('Oryn','chatScreen()','small'))
 
 if(draft.confirm&&p!=='review')view.insertAdjacentHTML('afterbegin',btn('Queued · Stop retry','cancelQueue()','alt'))
}
function filter(s){$('#items').innerHTML=products().map((p,i)=>[p.title,p.desc,p.district].join(' ').toLowerCase().includes(s.toLowerCase())?`<button class="tile" onclick="detail(${i})">${pic(p)}<h3>${esc(p.title)}</h3>₹${p.price} ${p.art?' · Sample':''}</button>`:'').join('')||'No matches'}
function paper(){
 const a=stories();idx=Math.min(idx,a.length-1)
 $('#view').innerHTML=`<div class="paper"><div class="tag">Grama Bharosa · Journal</div><h1>Artisan Stories</h1><small>${new Date().toLocaleDateString(codes[l],{dateStyle:'long'})}</small></div><div class="row bar">${btn(t(25),'move(-1)','alt')}${btn(t(6),'readStory()')}${btn(t(8),'stop()','alt')}${btn(t(7),'move(1)','alt')}</div>${btn(t(24)+' · Auto scroll','auto=!auto','link')}${a.map((p,i)=>`<article id="story${i}"><div class="tag">${p.art?'Illustrative story':'From the maker'} · ${esc(p.district)}</div><h2>${esc(p.author)} · ${esc(p.title)}</h2>${pic(p)}<p class="story">${esc(l===1&&p.te||p.story)}</p><div class="row">${btn(t(6),`idx=${i};readStory()`,'alt')}${btn(t(26),`detail(${products().indexOf(p)})`)}</div><a target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.district+', India')}">District map</a></article>`).join('')}`
}
function move(n){stop();if(page!=='stories')go('stories');idx=(idx+n+stories().length)%stories().length;window.scrollTo(0,$('#story'+idx).offsetTop-75)}
function readStory(){if(page!=='stories')go('stories');let p=stories()[idx];say(p.author+'. '+(v===1&&p.te||p.story))}
onscroll=()=>{if(page==='stories')document.querySelectorAll('article').forEach((a,i)=>{if(a.getBoundingClientRect().top<innerHeight*.5)idx=i})}
setInterval(()=>{if(auto&&page==='stories'){scrollBy(0,1);if(scrollY+innerHeight>=document.documentElement.scrollHeight-1)auto=false}},45)
let touch;ontouchstart=e=>{touch=e.touches[0];auto=false}
ontouchend=e=>{if(!touch)return;let a=e.changedTouches[0],x=a.clientX-touch.clientX;if(Math.abs(x)>85&&Math.abs(a.clientY-touch.clientY)<60){if(page==='home'&&x>0)go('stories');else if(page==='stories'&&x<0)go('home')}}
async function register(e){
 e.preventDefault();let d=Object.fromEntries(new FormData(e.target))
 if(!d.who.trim()||!/^[6-9]\d{9}$/.test(d.phone)||d.phone!==d.again)return msg('Enter a name and the same 10 digits twice.')
 try{await api('register',d);profile=L.nameGB=d.who;go('sell');if(autoGuide)guide()}catch{msg('Connect and retry registration')}
}
function local(key,value){
 return new Promise((resolve,reject)=>{if(!db)return reject();let tr=db.transaction('cache','readwrite'),s=tr.objectStore('cache'),r=value===undefined?s.get(key):s.put(value,key);tr.oncomplete=()=>resolve(r.result);tr.onabort=reject})
}
function save(){return local('draft',draft).catch(()=>msg('Device storage unavailable. Keep this tab open.'))}
function seller(){
 const d=draft
 $('#view').innerHTML=`<form id="seller"><div class="row"><h2>${t(2)} · ${esc(profile)}</h2>${btn('Guide me','guide()','small alt')}</div><p>Four different photos required. Tap a field and use Ask Oryn to dictate.</p><div class="grid">${['Front','Side','Back','Detail'].map((x,i)=>`<label>${x}${d.photos[i]?`<img src="${d.photos[i]}">`:''}<input type="file" accept="image/*" onchange="photo(this,${i})"></label>`).join('')}</div>${input('title',t(19),d.title)}<label>${t(18)}<textarea name="desc">${esc(d.desc)}</textarea></label>${btn('Draft from title','describe()','alt')}${input('price',t(13)+' ₹',d.price,'number')}<small id="prices">Local examples only · External prices unavailable</small><h3>Payment options · Demo</h3>${[['online','Online · UPI / QR'],['cod','Cash on delivery']].map(([k,x])=>`<label><input name="${k}" type="checkbox" ${d[k]?'checked':''}>${x}</label><br>`).join('')}${input('advance','COD advance per item ₹',d.advance||0,'number')}<label><input type="checkbox" name="share" ${d.share?'checked':''}>Share my story publicly</label>${input('author','Public maker name',d.author||profile)}${input('district','District only',d.district)}<textarea name="story" placeholder="My craft story">${esc(d.story)}</textarea><p>Keep contact details out of text and photos. Use sample data only.</p>${btn(t(10),"save();msg('Draft saved on this browser')",'alt')}${btn(t(11),'review()')}</form>`
 lightButtons();$('#seller').oninput=capture;$('#seller').onsubmit=e=>e.preventDefault()
}
function capture(){
 let f=$('#seller');if(!f)return
 for(let a of f.elements)if(a.name)draft[a.name]=a.type==='checkbox'?a.checked:a.type==='number'?Number(a.value):a.value
 draft.id=crypto.randomUUID();draft.confirm=false;save()
 const a=products().filter(p=>draft.title&&p.title.toLowerCase().includes(draft.title.toLowerCase().split(' ')[0])).map(p=>p.price)
 $('#prices').textContent=a.length?'Catalog examples including samples · ₹'+Math.min(...a)+' – ₹'+Math.max(...a):'No comparable local prices. Choose your price.'
}
function describe(){capture();$('#seller').elements.desc.value=[draft.title,draft.desc].filter(Boolean).join(' — ');capture()}
async function photo(el,i){
 try{let a=await createImageBitmap(el.files[0]),c=document.createElement('canvas'),scale=Math.min(1,1120/Math.max(a.width,a.height))
 c.width=a.width*scale;c.height=a.height*scale;c.getContext('2d').drawImage(a,0,0,c.width,c.height);a.close()
 let s=c.toDataURL('image/jpeg',.88)
 if(s.length>1500000||(draft.photos.includes(s)||draft.originals?.includes(s)))return msg('Choose a smaller, distinct view.')
 draft.originals??=[];draft.originals[i]=s;draft.photos[i]=s;draft.keys??=[];draft.keys[i]=null;capture();seller()
 }catch{msg('Try a JPEG photo')}
}
function review(){
 capture();let d=draft
 if(d.photos.filter(Boolean).length!==4||!d.title?.trim()||!d.desc?.trim()||!(d.price>0)||(!d.online&&!d.cod)||d.cod&&(d.advance<0||d.advance>d.price)||d.share&&!(d.author&&d.district&&d.story))return msg('Check photos, title, description, price, payment and story fields.')
 if(!d.cod)d.advance=0
 go('review');$('#view').innerHTML=`<article><h2>${t(11)}</h2>${gallery(d)}<h2>${esc(d.title)} · ₹${d.price}</h2><p>${esc(d.desc)}</p>${d.online?'UPI / QR ':''}${d.cod?'COD · ₹'+d.advance+' upfront':''}<p>${d.share?esc([d.author,d.district,d.story].join(' · ')):'Story private'}</p>${btn(t(6),'say(draft.title+draft.desc+draft.price)','alt')}${nav(2,'sell','alt')}${btn(t(12),'publish()')}<small>Public demo. Publish only sample content you may share. Retries automatically while open.</small></article>`
}
let busy=false,delay=3000
async function publish(){
 if(busy||!draft.id)return
 busy=true;const d=draft;d.confirm=true;await save()
 try{
 for(let i=0;i<4;i++){if(!d.confirm)return;if(!d.keys[i]){msg('Uploading '+(i+1)+'/4');let img=d.photos[i],r=await api('photo',{photo:img});if(!d.confirm||d.photos[i]!==img)return;d.keys[i]=r.key;await save()}}
 if(!d.confirm)return
 const {photos,originals,...body}=d;if(!d.share){delete body.author;delete body.district;delete body.story}
 await api('publish',body);draft={photos:[],online:true};await save();delay=3000;await refresh('home');msg('Published')
 }catch(e){if(!d.confirm)return;if(e.name==='TypeError'||e.name==='TimeoutError'){msg('Queued · reconnect to retry');if(page==='review')$('#view').insertAdjacentHTML('afterbegin',btn('Stop retry','cancelQueue()','alt'));setTimeout(()=>draft.confirm&&publish(),delay);delay=Math.min(60000,delay*2)}else{d.confirm=false;save();msg(e.message)}}finally{busy=false}
}
function gallery(p){return pic(p)+(p.photos?`<div class="row thumbs">${p.photos.map(x=>`<img src="${esc(x)}" onclick="this.closest('article').querySelector('img').src=this.src">`).join('')}</div>`:'')}
function detail(i){
 const p=products()[i];go('detail')
 $('#view').innerHTML=`<article>${gallery(p)}<h2>${esc(p.title)} · ₹${p.price}</h2><p>${esc(p.desc)}</p>${p.art?'Sample only · Use a published product to send requests.':p.mine?'Your listing':`<form id="order"><h3>Through Oryn · Demo</h3>${input('qty',t(22),1,'number')}${input('offer',t(23)+' ₹',p.price,'number')}<textarea name="note" placeholder="Question, design, quantity or deadline"></textarea><select name="method">${p.online?'<option>UPI</option><option>QR</option>':''}${p.cod?'<option>COD</option>':''}</select><p id="total"></p><small>No money moves. No contact details.</small><button>${t(21)}</button></form>`}${nav(0,'home','alt')}</article>`
 let f=$('#order');if(f){
 f.oninput=()=>{let total=f.qty.value*f.offer.value,due=f.methodField?.value==='COD'?p.advance*f.qty.value:total;$('#total').textContent='Total ₹'+total+' · Advance ₹'+due+' · Balance ₹'+(total-due)}
 f.methodField=f.elements.namedItem('method');f.oninput()
 f.onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(f));send('request',{...d,pid:p.id,offer:+d.offer,qty:+d.qty})}
 }
}
async function send(path,d){try{await api(path,d);await refresh('requests')}catch{msg('Check connection, amounts and text. Do not include contact details.')}}
function inbox(){
 $('#view').innerHTML=`<div class="row"><h2>${t(3)}</h2>${btn('Refresh',"refresh('requests')",'small')}</div>`+ (data.requests.map((r,i)=>`<article><small>${r.seller?'Received':'Sent'} · ${r.status}</small><h3>${esc(r.title)}</h3>${r.qty} × ₹${r.offer} · ${r.method} · Advance ₹${r.advance}<p>${esc(r.note)}</p>${esc(r.reply)}${r.seller&&r.status==='Pending'?input('reply'+i,'Reply')+['Accepted','Declined'].map(x=>btn(x,`respond(${i},'${x}')`,x==='Accepted'?'':'alt')).join(''):''}</article>`).join('')||'No requests yet.')
}
function respond(i,status){send('reply',{id:data.requests[i].id,status,reply:$('#reply'+i).value||status})}
async function refresh(p='home'){
 try{data=await api('list');local('catalog',data.products).catch(()=>{})}catch{msg('Offline · saved catalog')}
 if(p)go(p)
}
async function init(){
 go('start');beginVoice()
 try{db=await new Promise((ok,no)=>{let r=indexedDB.open('gb1',1);r.onupgradeneeded=()=>r.result.createObjectStore('cache');r.onsuccess=()=>ok(r.result);r.onerror=no})
 draft=await local('draft')||draft;data.products=await local('catalog')||[]}catch{}
 await refresh(null);if(draft.confirm)publish()
}
ononline=()=>{if(draft.confirm)publish();else refresh(null)}
navigator.serviceWorker?.register('/sw.js').catch(()=>{})

const prompts=[
 ['What is your name?','Say your ten digit test phone number.','Repeat the number.','Say continue to register or stop to cancel.','Take four different photos. Then tap Guide me.','What did you make?','Describe it.','What price in rupees?','Review your payment options and story, then tap Review listing.'],
 ['మీ పేరు ఏమిటి?','పరీక్ష కోసం పది అంకెల ఫోన్ నంబర్ చెప్పండి.','మళ్ళీ నంబర్ చెప్పండి.','నమోదుకు కొనసాగించు అని చెప్పండి.','నాలుగు ఫోటోలు తీసి గైడ్ మీ నొక్కండి.','మీరు ఏం తయారు చేశారు?','దాని గురించి చెప్పండి.','ధర ఎన్ని రూపాయలు?','చెల్లింపు వివరాలు చూసి సరిచూడండి నొక్కండి.'],
 ['आपका नाम क्या है?','परीक्षण के लिए दस अंकों का फोन नंबर बताएं।','नंबर दोहराएं।','आगे बढ़ने के लिए जारी रखें बोलें।','चार फोटो लेकर गाइड मी दबाएं।','आपने क्या बनाया?','विवरण दें।','कीमत बताएं।','भुगतान विकल्प देखें।'],
 ['பெயர் என்ன?','சோதனை தொலைபேசி எண் சொல்லுங்கள்.','மீண்டும் சொல்லுங்கள்.','தொடரவும் என்று சொல்லுங்கள்.','நான்கு படங்கள் எடுக்கவும்.','என்ன செய்தீர்கள்?','விவரிக்கவும்.','விலை என்ன?','பணம் செலுத்தும் முறையை சரிபார்க்கவும்.'],
 ['ಹೆಸರೇನು?','ಪರೀಕ್ಷೆಯ ಫೋನ್ ಸಂಖ್ಯೆ ಹೇಳಿ.','ಮತ್ತೆ ಹೇಳಿ.','ಮುಂದುವರಿ ಎಂದು ಹೇಳಿ.','ನಾಲ್ಕು ಚಿತ್ರಗಳನ್ನು ತೆಗೆಯಿರಿ.','ಏನು ಮಾಡಿದ್ದೀರಿ?','ವಿವರಿಸಿ.','ಬೆಲೆ ಎಷ್ಟು?','ಪಾವತಿ ಆಯ್ಕೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.']
]

function guide(n=page==='register'?0:draft.photos.filter(Boolean).length===4?5:4){
 autoGuide=true;const stage=page,field=['who','phone','again',null,null,'title','desc','price'][n]
 const message=prompts[v][n],R=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!R||!window.speechSynthesis)return msg('Voice unavailable. Use manual fields.')
 if(field)document.querySelector('[name="'+field+'"]').focus()
 msg(message)
 say(message,()=>{
 if(stage!==page||n===4||n===8)return
 let turn=voiceRound
 rec=new R();rec.lang=codes[v]
 rec.onerror=()=>msg('Use manual entry or restart Guide me.')
 rec.onresult=e=>{
 if(turn!==voiceRound||stage!==page)return
 let s=e.results[0][0].transcript.trim()
 if(/stop|cancel|ఆపు|రద్దు|रोक|நிறுத்து|ನಿಲ್ಲಿ/i.test(s))return stop()
 if(n===3){if(/^(continue|yes|okay|కొనసాగించు|అవును|జారీ|जारी रखें|हाँ|தொடரவும்|ಮುಂದುವರಿ)[.!]?$/i.test(s))$('#who').form.requestSubmit();else msg('Check the fields and tap Continue.');return}
 let el=document.querySelector('[name="'+field+'"]')
 if([1,2,7].includes(n))s=s.replace(/[౦-౯०-९೦-೯௦-௯]/g,c=>String((c.charCodeAt(0)&15)-6)).replace(/\D/g,'')
 if((n===1||n===2)&&!/^[6-9]\d{9}$/.test(s))return msg('Check the ten digits. Use the keyboard if needed.')
 el.value=s;el.dispatchEvent(new Event('input',{bubbles:true}))
 if(n===2&&s!==$('#phone').value){el.value='';return msg('Numbers differ. Please enter the second number again.')}
 guide(n+1)
 }
 try{rec.start();msg('Listening…')}catch{msg('Please use manual entry.')}
 })
}
function cancelQueue(){draft.confirm=false;save();go('sell');msg('Automatic retry stopped. Check Home for any completed upload.')}

init()
