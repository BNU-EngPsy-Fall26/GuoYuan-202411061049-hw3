/* Transport and safe rendering shared by chat and evaluation. */
(()=>{'use strict';
window.newSession=()=> 's'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
window.escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.askAgent=async function(messages,options={}){
 const C=window.CONFIG;const kept=messages.slice(-(C.KEEP_TURNS*2+1)).map(m=>({role:m.role,content:String(m.content).slice(0,8000)}));
 if(!kept.length||kept.at(-1).role!=='user')throw new Error('请先输入一个问题。');
 const pages=window.retrieveCourse(kept,7,options.version||C.VERSION);
 const system=window.buildSystem({...options,messages:kept,pages});
 const controller=new AbortController();let timedOut=false;const timer=setTimeout(()=>{timedOut=true;controller.abort()},C.TIMEOUT_MS);
 const cancel=()=>controller.abort();options.signal?.addEventListener('abort',cancel,{once:true});if(options.signal?.aborted)controller.abort();
 try{
  let res;try{res=await fetch(C.LAB+'/api/hw3/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project:C.PROJECT,system,messages:kept,session:options.session||'',version:options.version||C.VERSION,temperature:C.TEMPERATURE,max_tokens:C.MAX_TOKENS}),signal:controller.signal})}catch(e){if(controller.signal.aborted)throw new Error(timedOut?'等待超过100秒，请稍后重试；服务器可能已记录本次调用。':'已停止等待；服务器可能已完成并记录调用。');throw new Error('连接失败，请检查网络后重试。'+e.message)}
  let r;try{r=await res.json()}catch{throw new Error('服务器返回格式异常（HTTP '+res.status+'）。')}
  if(!res.ok||!r.ok)throw new Error((r.msg||'请求失败')+'（HTTP '+res.status+'）');
  if(typeof r.reply!=='string'||!r.reply.trim())throw new Error('服务器没有返回回答，请稍后重试。');
  return {...r,pages:pages.map(p=>({doc:p.doc,page:p.page,week:p.week})),version:options.version||C.VERSION};
 }finally{clearTimeout(timer);options.signal?.removeEventListener('abort',cancel)}
};
window.labelLog=async function(logId,label,note=''){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
 try{const res=await fetch(CONFIG.LAB+'/api/hw3/label',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project:CONFIG.PROJECT,log_id:logId,label,note:String(note).slice(0,1800)}),signal:controller.signal});let result;try{result=await res.json()}catch{throw Error('标签接口返回格式错误（HTTP '+res.status+'）')}if(!res.ok||!result.ok)throw Error(result.msg||'标签上传失败（HTTP '+res.status+'）');return result}catch(e){if(controller.signal.aborted)throw Error('标签上传超时；本机记录仍保留，可稍后重试。');throw e}finally{clearTimeout(timer)}
};
function inline(s){return escapeHTML(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>')}
window.renderReply=function(text){
 const lines=String(text||'').split('\n');let html='',i=0;
 while(i<lines.length){const l=lines[i];
  if(l.includes('|')&&i+1<lines.length&&/^\s*\|?\s*:?-{3,}/.test(lines[i+1])){
   const cells=s=>s.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());
   html+='<div class="answer-table-wrap"><table class="answer-table"><thead><tr>'+cells(l).map(c=>'<th>'+inline(c)+'</th>').join('')+'</tr></thead><tbody>';i+=2;
   while(i<lines.length&&lines[i].includes('|')){html+='<tr>'+cells(lines[i]).map(c=>'<td>'+inline(c)+'</td>').join('')+'</tr>';i++}html+='</tbody></table></div>';continue;
  }
  if(/^#{1,6} /.test(l))html+='<h3>'+inline(l.replace(/^#{1,6} /,''))+'</h3>';
  else if(/^[-*] /.test(l)){html+='<ul>';while(i<lines.length&&/^[-*] /.test(lines[i]))html+='<li>'+inline(lines[i++].slice(2))+'</li>';html+='</ul>';continue}
  else if(/^\d+[.、] /.test(l)){html+='<ol>';while(i<lines.length&&/^\d+[.、] /.test(lines[i]))html+='<li>'+inline(lines[i++].replace(/^\d+[.、] /,''))+'</li>';html+='</ol>';continue}
  else if(l.trim())html+='<p>'+inline(l)+'</p>';i++;
 }return html;
};
window.sourceLinks=function(reply,pages){const checked=validCitations(reply,pages),links=checked.valid.map(id=>{
 if(id.startsWith('PAPER:')){const p=window.PAPERS.find(p=>p.id===id.slice(6));return '<a href="reading.html?paper='+p.id+'#papers"><span>原文献 · '+escapeHTML(p.short)+'</span><small>'+escapeHTML(p.status)+' ↗</small></a>'}
 const [doc,p]=id.split(':p');return '<a href="'+sourceURL(doc,p)+'" target="_blank" rel="noopener"><span>▤ '+escapeHTML(window.COURSE_DOCS[doc].label)+' · PDF 第 '+p+' 页</span><small>查看课件原页 ↗</small></a>'});
 return '<div class="answer-sources"><span class="section-label">回答依据 / 点击回到来源</span><div>'+links.join('')+'</div>'+(!links.length?'<p class="citation-warning">这条回答没有可核验的来源标记。可追问依据；请对照知识卡核查。</p>':'')+(checked.invalid.length?'<p class="citation-warning">有 '+checked.invalid.length+' 处标记不在本次检索资料中，未生成链接，请核对。</p>':'')+'<small>页码已校验到本次资料范围；具体论点仍需对照原页。</small></div>';
};
})();
