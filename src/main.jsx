import React from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Provider } from './lib/store'
import App from './App'
import 'leaflet/dist/leaflet.css'
import './index.css'
const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 15000 } },
})
createRoot(document.getElementById('root')).render(
  <QueryClientProvider client={client}>
    <HashRouter>
      <Provider>
        <App />
      </Provider>
    </HashRouter>
  </QueryClientProvider>,
)


function startOryn(){
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;
 const langs=[['English','en-IN'],['Telugu','te-IN'],['Hindi','hi-IN'],['Tamil','ta-IN'],['Kannada','kn-IN'],['Malayalam','ml-IN'],['Marathi','mr-IN'],['Bengali','bn-IN'],['Gujarati','gu-IN'],['Punjabi','pa-IN'],['Odia','or-IN'],['Assamese','as-IN']];
 let lang='en-IN', stage=0, active=false;
 const panel=document.createElement('aside');panel.style.cssText='position:fixed;bottom:85px;right:12px;z-index:99999;background:#17253d;color:white;padding:14px;border-radius:16px;max-width:280px;box-shadow:0 4px 20px #0005';
 const status=document.createElement('div');status.textContent='Oryn voice assistant';panel.append(status);
 const button=document.createElement('button');button.textContent='Enable voice';button.style.cssText='padding:10px;margin-top:8px;color:#17253d;background:white;border:0;border-radius:8px';panel.append(button);
 const choices=document.createElement('div');panel.append(choices);document.body.append(panel);
 function speak(t,next){status.textContent=t; if(!window.speechSynthesis){next?.();return} const u=new SpeechSynthesisUtterance(t);u.lang=lang;u.onend=()=>next?.();u.onerror=()=>next?.();speechSynthesis.cancel();speechSynthesis.speak(u)}
 function listen(){if(!active||!R)return;const rec=new R();rec.lang=lang;rec.onresult=e=>handle(e.results[0][0].transcript);rec.onerror=()=>{status.textContent='Tap microphone to retry or select manually.'};try{rec.start()}catch{status.textContent='Tap to retry'}}
 function clickMatch(t){const el=[...document.querySelectorAll('button,a,[role=button]')].filter(x=>!panel.contains(x)&&x.getClientRects().length).find(x=>x.textContent.trim().toLowerCase()===t.toLowerCase());if(el){el.click();return true}return false}
 function choose(l){lang=l[1];stage=1;clickMatch(l[0]);choices.replaceChildren();for(const role of ['Buyer','Seller']){const b=document.createElement('button');b.textContent=role;b.onclick=()=>handle(role);choices.append(b)}speak(lang==='te-IN'?'Meeru buyer aa seller aa?':lang==='hi-IN'?'Aap buyer hain ya seller?':'Are you a buyer or seller?',listen)}
 function handle(t){const s=t.toLowerCase().trim();if(stage===0){const l=langs.find(x=>s.includes(x[0].toLowerCase()));if(l)return choose(l);speak('Please select your language.',listen);return}if(stage===1){const role=/seller|sell|అమ్మ|बेच/.test(s)?'Seller':/buyer|buy|కొన|खरीद/.test(s)?'Buyer':null;if(role){stage=2;choices.replaceChildren();const ok=clickMatch(role);speak(ok?'What would you like to do?':'Please select your role on the page.',listen);return}}const ok=clickMatch(s);speak(ok?'Done. What next?':'Say the exact name of a visible button, or use the screen.',listen)}
 for(const l of langs){const b=document.createElement('button');b.textContent=l[0];b.style.margin='3px';b.onclick=()=>choose(l);choices.append(b)}
 button.onclick=()=>{active=!active;button.textContent=active?'Stop voice':'Enable voice';if(active){if(!R){status.textContent='Speech recognition unavailable. Use manual options.';return}speak(stage===0?'Welcome to Grama Bharosa. Which language do you prefer?':'How can I help?',listen)}else{window.speechSynthesis?.cancel();status.textContent='Voice paused'}};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startOryn,{once:true});else startOryn();
