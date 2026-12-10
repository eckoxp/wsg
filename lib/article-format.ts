const escape=(s:string)=>s.replace(/[&<>]/g,c=>c==='&'?'&amp;':c==='<'?'&lt;':'&gt;');
const blocks=(body:string)=>body.trim().split(/\n\s*\n/u).filter(Boolean);

// Keep the authored headings and paragraph structure in either locale.
export function formatArticle(slug:string,body:string){
  if(!['biometric-security','digital-security-services'].includes(slug))return undefined;
  return blocks(body).map(block=>{
    const [title,...lines]=block.split('\n');
    return lines.length?'<h2>'+escape(title)+'</h2><p>'+escape(lines.join(' '))+'</p>':'<p>'+escape(title)+'</p>';
  }).join('');
}

export function formatServiceBody(slug:string,body:string){
  if(!['k9','digital-security','advanced-surveillance'].includes(slug))return undefined;
  return blocks(body).map((paragraph,i)=>{
    if(slug==='k9'&&i===0&&!paragraph.includes('\n')&&paragraph.length<40)return '<h2>'+escape(paragraph)+'</h2>';
    const prefix=slug==='digital-security'&&i<4?paragraph.indexOf(':'):-1;
    return prefix<0?'<p>'+escape(paragraph)+'</p>':
      '<p><strong>'+escape(paragraph.slice(0,prefix+1))+'</strong>'+escape(paragraph.slice(prefix+1))+'</p>';
  }).join('');
}
