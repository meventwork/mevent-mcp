import readline from 'node:readline';
const BASE=new URL(process.env.MEVENT_API_URL||'http://127.0.0.1:8787');
if(!['http:','https:'].includes(BASE.protocol)||BASE.username||BASE.password||BASE.search||BASE.hash)throw new Error('Invalid API URL');
const api=BASE.href.replace(/\/$/,'');
const supported=['2024-11-05','2025-03-26','2025-06-18','2025-11-25'];
const tools=[{name:'mevent_health',description:'Read API health. Does not indicate live chain verification.',inputSchema:{type:'object',properties:{},additionalProperties:false}},{name:'mevent_reconcile',description:'Compare caller-provided event sets; no blockchain authentication.',inputSchema:{type:'object',properties:{reference:{type:'array',maxItems:2000,items:{type:'object',properties:{id:{type:'string'},payload:{type:'string'}},required:['id','payload']}},observed:{type:'array',maxItems:2000,items:{type:'object',properties:{id:{type:'string'},payload:{type:'string'}},required:['id','payload']}}},required:['reference','observed'],additionalProperties:false}}];
export async function dispatch(message,fetchImpl=fetch){
 const id=message?.id??null;
 const ok=result=>({jsonrpc:'2.0',id,result});const err=(code,msg)=>({jsonrpc:'2.0',id,error:{code,message:msg}});
 if(!message||message.jsonrpc!=='2.0'||typeof message.method!=='string')return err(-32600,'Invalid request');
 if(!Object.hasOwn(message,'id'))return null;
 if(message.method==='initialize'){const requested=message.params?.protocolVersion;return ok({protocolVersion:supported.includes(requested)?requested:'2025-11-25',capabilities:{tools:{}},serverInfo:{name:'mevent-mcp',version:'0.1.0'}})}
 if(message.method==='ping')return ok({});
 if(message.method==='tools/list')return ok({tools});
 if(message.method!=='tools/call')return err(-32601,'Method not found');
 const {name,arguments:args}=message.params||{};
 if(!tools.some(t=>t.name===name))return err(-32602,'Unknown tool');
 if(name==='mevent_reconcile'&&(!Array.isArray(args?.reference)||!Array.isArray(args?.observed)||args.reference.length>2000||args.observed.length>2000))return err(-32602,'Invalid arguments');
 try{const body=name==='mevent_reconcile'?JSON.stringify({reference:args.reference,observed:args.observed}):undefined;if(body&&Buffer.byteLength(body)>256*1024)throw new Error('Request too large');const response=await fetchImpl(api+(name==='mevent_health'?'/health':'/v1/reconcile'),{method:body?'POST':'GET',headers:body?{'content-type':'application/json'}:{},body,redirect:'error',signal:AbortSignal.timeout(5000)});const data=await response.json();return ok({content:[{type:'text',text:JSON.stringify(data)}],isError:!response.ok})}catch{return ok({content:[{type:'text',text:'Mevent API unavailable or request rejected'}],isError:true})}
}
export async function main(){const rl=readline.createInterface({input:process.stdin,crlfDelay:Infinity});for await(const line of rl){if(!line.trim())continue;let result;try{if(Buffer.byteLength(line)>512*1024)throw new Error('oversize');result=await dispatch(JSON.parse(line))}catch{result={jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}}}if(result)process.stdout.write(JSON.stringify(result)+'\n')}}
