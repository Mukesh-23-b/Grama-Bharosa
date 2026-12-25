import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID,createHmac,randomBytes} from 'node:crypto'
import fs from 'node:fs'
const db=new DatabaseSync('market.db')
db.exec(`CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,phone TEXT,last3 TEXT);
CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY,owner TEXT,data TEXT);
CREATE TABLE IF NOT EXISTS photos(owner TEXT,id TEXT,photo TEXT,PRIMARY KEY(owner,id));
CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY,buyer TEXT,seller TEXT,data TEXT)`)
if(!fs.existsSync('secret'))fs.writeFileSync('secret',randomBytes(32),{mode:0o600})
const key=fs.readFileSync('secret'),q=s=>db.prepare(s)
const check=b=>{if(!b)throw Error('Invalid request')}
const safe=(s,max=400)=>{check(typeof s==='string'&&s.trim()&&s.length<=max&&!/@|https?:|www\.|(?:\d[\s.-]*){7}/i.test(s));return s.trim()}
const amount=(v,min=1)=>{check(Number.isInteger(v)&&v>=min&&v<=999999);return v}
http.createServer(async(req,res)=>{
 try{
 let url=req.url
 if(req.method==='GET'){
 let file=url==='/'?'index.html':url.slice(1)
 if(!['index.html','art.webp','sw.js','app.js','style.css','exposure.js','studio.js','conversation.js','chat.js','model.js'].includes(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'html':'text/html; charset=utf-8',webp:'image/webp',js:'text/javascript',css:'text/css'})[file.split('.')[1]])
 return res.end(fs.readFileSync('web/'+file))
 }
 check(req.method==='POST'&&req.headers['content-type']==='application/json'&&(!req.headers.origin||new URL(req.headers.origin).host===req.headers.host))
 let body=''
 req.setEncoding('utf8')
 for await(let c of req){body+=c;check(body.length<1800000)}
 const d=JSON.parse(body),send=x=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(x))}
 let u=req.headers.cookie?.match(/(?:^|; )gb=([a-f0-9-]+)/)?.[1]
 if(!q('select id from users where id=?').get(u||'')){
 u=randomUUID();q('insert into users(id) values(?)').run(u)
 res.setHeader('Set-Cookie','gb='+u+'; HttpOnly; Path=/; SameSite=Strict; Max-Age=2592000')
 }
 const hash=s=>createHmac('sha256',key).update(u+s).digest('hex')
 if(url==='/register'){
 check(/^[6-9]\d{9}$/.test(d.phone)&&d.phone===d.again)
 q('update users set phone=?,last3=? where id=?').run(hash(d.phone),d.phone.slice(-3),u);return send({})
 }
 if(url==='/list')return send({products:q('select * from products order by rowid desc').all().map(r=>({...JSON.parse(r.data),mine:r.owner===u})),requests:q('select * from requests where seller=? or buyer=? order by rowid desc').all(u,u).map(r=>({...JSON.parse(r.data),seller:r.seller===u}))})
 if(url==='/photo'){
 check(/^data:image\/jpeg;base64,[-a-zA-Z0-9+/=]+$/.test(d.photo))
 q('insert or ignore into photos values(?,?,?)').run(u,hash(d.photo),d.photo);return send({key:hash(d.photo)})
 }
 if(url==='/publish'){
 check(q('select phone from users where id=?').get(u).phone&&d.confirm===true)
 check(Array.isArray(d.keys)&&new Set(d.keys).size===4&&d.keys.length===4)
 const photos=d.keys.map(k=>q('select photo from photos where owner=? and id=?').get(u,k).photo)
 const id=hash(d.id),price=amount(d.price),advance=amount(d.advance,0)
 check(d.online||d.cod);check(advance<=price)
 const product={id,title:safe(d.title,90),desc:safe(d.desc),price,online:!!d.online,cod:!!d.cod,advance,photos,date:Date.now()}
 if(d.share)Object.assign(product,{author:safe(d.author,50),district:safe(d.district,60),story:safe(d.story,1200)})
 q('insert or ignore into products values(?,?,?)').run(id,u,JSON.stringify(product));return send({id})
 }
 if(url==='/request'){
 const r=q('select * from products where id=?').get(d.pid);check(r&&r.owner!==u)
 const p=JSON.parse(r.data),id=randomUUID(),qty=amount(d.qty),offer=amount(d.offer)
 check(['COD','UPI','QR'].includes(d.method)&&(d.method==='COD'?p.cod:p.online))
 check(d.method!=='COD'||offer>=p.advance)
 const data={id,title:p.title,qty,offer,method:d.method,advance:d.method==='COD'?p.advance*qty:offer*qty,note:safe(d.note),status:'Pending'}
 q('insert into requests values(?,?,?,?)').run(id,u,r.owner,JSON.stringify(data));return send({})
 }
 if(url==='/reply'){
 const r=q('select * from requests where id=? and seller=?').get(d.id,u)
 const a=JSON.parse(r.data);check(a.status==='Pending'&&['Accepted','Declined'].includes(d.status))
 a.status=d.status;a.reply=safe(d.reply)
 q('update requests set data=? where id=?').run(JSON.stringify(a),d.id);return send({})
 }
 res.writeHead(404);res.end()
 }catch{res.writeHead(400);res.end('{}')}
}).listen(8787,'127.0.0.1',()=>console.log('Open http://localhost:8787'))
