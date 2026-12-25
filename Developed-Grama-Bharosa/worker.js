const check=b=>{if(!b)throw Error()}
const clean=(x,n=400)=>{check(typeof x==='string'&&x.trim()&&x.length<=n&&!/@|https?:|www\.|(?:\d[\s.-]*){7}/i.test(x));return x.trim()}
const num=(n,min=1)=>{check(Number.isInteger(n)&&n>=min&&n<=999999);return n}
const digest=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))),x=>x.toString(16).padStart(2,'0')).join('')
export default {async fetch(req,{BUCKET:b}){
try{
const url=new URL(req.url),p=url.pathname
if(req.method==='GET'){
 if(p.startsWith('/image/')&&/^\/image\/[a-f0-9]{64}$/.test(p)){
 const obj=await b.get(p.slice(1));return obj?new Response(obj.body,{headers:{'Content-Type':'image/jpeg','Cache-Control':'public,max-age=86400','X-Content-Type-Options':'nosniff'}}):new Response('',{status:404})
 }
 if(!Object.hasOwn(files,p))return new Response('',{status:404})
 const [type,body]=files[p];return new Response(p==='/art.webp'?Uint8Array.from(atob(body),x=>x.charCodeAt(0)):body,{headers:{'Content-Type':type,'Cache-Control':p==='/art.webp'?'public,max-age=86400':'no-cache'}})
}
check(req.method==='POST'&&req.headers.get('origin')===url.origin&&req.headers.get('content-type')==='application/json'&&Number(req.headers.get('content-length'))<1800000)
const d=await req.json(),session=req.headers.get('cookie')?.match(/(?:^|; )gb=([a-f0-9-]{36})(?:;|$)/)?.[1]||crypto.randomUUID(),u=await digest(session)
const out=x=>Response.json(x,{headers:{'Set-Cookie':'gb='+session+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000','Cache-Control':'no-store'}})
const get=async k=>(await b.get(k))?.json(),put=(k,a)=>b.put(k,JSON.stringify(a))
async function rows(prefix){
 const list=await b.list({prefix,limit:80})
 return (await Promise.all(list.objects.map(x=>get(x.key)))).filter(Boolean).sort((a,c)=>c.date-a.date)
}
if(p==='/list'){
 const products=(await rows('listing/')).map(({owner,...x})=>({...x,mine:owner===u}))
 const requests=(await rows('request/')).filter(x=>x.buyer===u||x.owner===u).map(({buyer,owner,...x})=>({...x,seller:owner===u}))
 return out({products,requests})
}
if(p==='/register'){
 check(/^[6-9]\d{9}$/.test(d.phone)&&d.phone===d.again)
 await put('user/'+u,{registered:true});return out({})
}
if(p==='/photo'){
 check(await b.head('user/'+u));check(d.photo.length<1500000&&/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(d.photo))
 const key=await digest(u+d.photo)
 await b.put('image/'+key,Uint8Array.from(atob(d.photo.split(',')[1]),x=>x.charCodeAt(0)))
 await put('owned/'+u+'/'+key,{ok:true});return out({key})
}
if(p==='/publish'){
 check(d.confirm===true&&Array.isArray(d.keys)&&new Set(d.keys).size===4&&d.keys.length===4)
 for(let k of d.keys)check(/^[a-f0-9]{64}$/.test(k)&&await b.head('owned/'+u+'/'+k))
 const id=await digest(u+d.id),price=num(d.price),advance=num(d.advance,0)
 check((d.online||d.cod)&&advance<=price)
 const a={id,owner:u,title:clean(d.title,90),desc:clean(d.desc),price,advance,cod:!!d.cod,online:!!d.online,photos:d.keys.map(k=>'/image/'+k),date:Date.now()}
 if(d.share)Object.assign(a,{story:clean(d.story,1200),author:clean(d.author,50),district:clean(d.district,60)})
 await put('listing/'+id,a);return out({id})
}
if(p==='/request'){
 check(/^[a-f0-9]{64}$/.test(d.pid))
 const a=await get('listing/'+d.pid),qty=num(d.qty),offer=num(d.offer),id=crypto.randomUUID()
 check(a.owner!==u&&['COD','QR','UPI'].includes(d.method)&&(d.method==='COD'?a.cod&&offer>=a.advance:a.online))
 await put('request/'+id,{id,title:a.title,buyer:u,owner:a.owner,date:Date.now(),status:'Pending',qty,offer,method:d.method,advance:(d.method==='COD'?a.advance:offer)*qty,note:clean(d.note)});return out({})
}
if(p==='/reply'){
 check(/^[a-f0-9-]{36}$/.test(d.id))
 const a=await get('request/'+d.id);check(a.owner===u&&a.status==='Pending'&&['Declined','Accepted'].includes(d.status))
 await put('request/'+d.id,{...a,status:d.status,reply:clean(d.reply)});return out({})
}
throw Error()
}catch{return new Response('{}',{status:400})}
}}
