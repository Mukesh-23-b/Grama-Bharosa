let generator
self.onmessage=async({data:d})=>{
 try{
 if(d.load){
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6')
 env.allowLocalModels=false
 env.backends.onnx.wasm.numThreads=1
 const gpu=await self.navigator.gpu?.requestAdapter().catch(()=>null)
 const fast=gpu?.features.has('shader-f16')
 const loaded={}
 generator=await pipeline('text-generation','onnx-community/Qwen3-0.6B-ONNX',{
 device:fast?'webgpu':'wasm',dtype:fast?'q4f16':'int8',
 progress_callback:p=>{if(p.status==='progress'){loaded[p.file]=p.loaded;postMessage({progress:Math.round(Object.values(loaded).reduce((a,b)=>a+b,0)/1e6)})}}
 })
 postMessage({ready:true});return
 }
 const system='You are Oryn, the friendly assistant inside Grama Bharosa, an Indian crafts marketplace demo. Speak in '+d.language+'. Match their conversational Telugu-English mix when applicable. Be warm, direct and simple. Give one short answer then ask one relevant question. Remember corrections and avoid repeating questions. Use the latest information. Do not invent prices, contacts, capabilities or order updates. Never claim you performed actions. No real payments. Four product photos required. Only discuss crafts, selling and buying. /no_think'
 const result=await generator([{role:'system',content:system},...d.messages],{max_new_tokens:170,do_sample:false})
 const raw=result[0].generated_text.at(-1).content
 const text=raw.replace(/<think>[\s\S]*?<\/think>/gi,'').replace(/<think>[\s\S]*/gi,'').trim()
 if(!text)throw Error()
 postMessage({reply:text,turn:d.turn})
 }catch{postMessage({error:true})}
}
