// Reproducible real proxy calls. Does not grade or send labels.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const base=path.resolve(__dirname,'..'),version=process.argv[2]||'v1',only=process.argv[3];
const box={console,setTimeout,clearTimeout,AbortController,fetch,performance,window:{}};box.window=box;vm.createContext(box);
for(const file of ['config.js','data/corpus.js','data/knowledge.js','data/papers.js','data/skill.js','versions/prompts.js','agent.js','chat.js','tests.js'])vm.runInContext(fs.readFileSync(path.join(base,file),'utf8'),box,{filename:file});
const output=path.join(__dirname,'raw_'+version+'.json');let record=fs.existsSync(output)?JSON.parse(fs.readFileSync(output,'utf8')):{version,started_at:new Date().toISOString(),mode:'deep',temperature:box.CONFIG.TEMPERATURE,max_tokens:box.CONFIG.MAX_TOKENS,source:'real course proxy; no automatic human labels',results:[]};
(async()=>{for(const t of box.TESTS){if(only&&t.id!==only)continue;if(record.results.some(r=>r.id===t.id&&!r.error))continue;
 const messages=[{role:'user',content:t.q}],pages=box.retrieveCourse(messages,7,version),system=box.buildSystem({messages,pages,version,mode:'deep'}),start=Date.now();console.log('START',version,t.id,new Date().toISOString());
 let r;try{const result=await box.askAgent(messages,{version,literature:false,mode:'deep',session:'formal-'+version+'-'+t.id+'-'+Date.now()});r={id:t.id,type:t.type,question:t.q,expect:t.expect,started_at:new Date(start).toISOString(),system_sha256:crypto.createHash('sha256').update(system).digest('hex'),system_chars:system.length,client_ms:Date.now()-start,...result,label:'',student_note:''};console.log('OK',t.id,result.log_id,Date.now()-start,JSON.stringify(result.quota))}catch(e){r={id:t.id,type:t.type,question:t.q,expect:t.expect,error:e.message,started_at:new Date(start).toISOString()};console.log('ERROR',t.id,e.message)}
 record.results=record.results.filter(x=>x.id!==t.id);record.results.push(r);record.updated_at=new Date().toISOString();fs.writeFileSync(output,JSON.stringify(record,null,2));
 if(r.error&&/429|quota|配额|上限|额度/i.test(r.error))break;
 if(Date.now()-start<3500)await new Promise(resolve=>setTimeout(resolve,3500-(Date.now()-start)));
}console.log('DONE',version,record.results.filter(r=>r.ok).length,'successful');})().catch(e=>{console.error(e);process.exitCode=1});
