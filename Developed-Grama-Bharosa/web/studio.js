// Estimate an exposure curve from the image's luminance distribution.
function adjustLight(bytes,amount=1){
 const histogram=new Uint32Array(256)
 const lum=i=>Math.round(.2126*bytes[i]+.7152*bytes[i+1]+.0722*bytes[i+2])
 for(let i=0;i<bytes.length;i+=4)histogram[lum(i)]++
 let x=[.05,.25,.5,.75,.95].map(q=>{
  let count=0
  for(let j=0;j<256;j++)if((count+=histogram[j])>=q*bytes.length/4)return j/255
 })
 for(const [layer,[weights,bias]] of exposureNet.entries()){
  x=bias.map((b,k)=>{
   const n=x.reduce((sum,t,j)=>sum+t*weights[j][k],b)
   return layer===exposureNet.length-1?n:Math.tanh(n)
  })
 }
 const gamma=1+(Math.min(1.24,Math.max(.76,x[0]))-1)*amount
 const lut=Array.from({length:256},(_,k)=>k?Math.min(1.65,(k/255)**(gamma-1)):1)
 for(let i=0;i<bytes.length;i+=4){
  const max=Math.max(bytes[i],bytes[i+1],bytes[i+2],1)
  const factor=Math.min(255/max,lut[lum(i)])
  for(let j=0;j<3;j++)bytes[i+j]=Math.round(bytes[i+j]*factor)
 }
 return gamma
}
const views=['Front','Side','Back','Detail']
let photoRound=0
async function openStudio(i){
 if(busy||draft.confirm)return msg('Stop the upload queue before editing.')
 const dlg=$('#studio'),source=draft.originals?.[i]||draft.photos[i],turn=++photoRound
 if(!source)return msg('Add a photo first.')
 dlg.innerHTML=`<div class="row"><h2>${views[i]} · AI light</h2>${btn('Close',"this.closest('dialog').close()",'small alt')}</div>
 <div class="grid"><div>Before<img src="${source}" alt="Original"></div><div>Preview<canvas></canvas></div></div>
 <label>Correction strength<input type="range" min="0" max="100" value="80"></label><small role="status">Preparing preview…</small>
 <p>Check the colour and texture. Lighting only. No generated details.</p>
 <button id="acceptLight" disabled>Use preview</button><button class="alt" id="restoreLight">Use original</button>`
 dlg.showModal()
 const original=dlg.querySelector('img'),canvas=dlg.querySelector('canvas'),slider=dlg.querySelector('input')
 function use(value){
  if(turn!==photoRound||page!=='sell'||!dlg.open||busy||draft.confirm)return
  if(value.length>1500000)return msg('Photo too large. Keep the original.')
  draft.originals??=[];draft.originals[i]=source;draft.photos[i]=value;draft.keys??=[];draft.keys[i]=null
  capture();dlg.close();seller()
 }
 $('#restoreLight').onclick=()=>use(source)
 try{
 await original.decode();if(turn!==photoRound||!dlg.open)return
 canvas.width=original.naturalWidth;canvas.height=original.naturalHeight
 const c=canvas.getContext('2d',{willReadFrequently:true})
 function paint(){
  c.drawImage(original,0,0)
  const frame=c.getImageData(0,0,canvas.width,canvas.height)
  const g=adjustLight(frame.data,+slider.value/100)
  c.putImageData(frame,0,0)
  dlg.querySelector('small').textContent=slider.value+'% · '+(Math.abs(g-1)<.025?'Balanced light':g<1?'Lifted shadows':'Softened brightness')
 }
 slider.oninput=paint;paint()
 $('#acceptLight').disabled=false
 $('#acceptLight').onclick=()=>use(+slider.value?canvas.toDataURL('image/jpeg',.91):source)
 }catch{dlg.querySelector('small').textContent='Preview unavailable. Your original is unchanged.'}
}
function lightButtons(){
 const holder=document.createElement('div');holder.className='lightTools'
 holder.innerHTML='<h3>AI photo studio</h3><small>Choose a view to adjust lighting on this device.</small><div class="grid">'+views.map((name,i)=>draft.photos[i]?btn(name+(draft.originals?.[i]&&draft.originals[i]!==draft.photos[i]?' ✓':''),'openStudio('+i+')','alt'):'').join('')+'</div>'
 $('#seller .grid').after(holder)
}
