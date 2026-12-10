import sanitize from 'sanitize-html';

export function safeAsset(value:string){
  const v=value.trim();
  if(/^\/(?!\/)[\w.%/-]+$/u.test(v)&&!v.split('/').includes('..'))return v;
  try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch{}
  return undefined;
}

export function richText(value:string){
  return sanitize(value,{
    allowedTags:['p','div','br','h2','h3','h4','h5','h6','strong','em','u','s','blockquote','ul','ol','li','a','figure','figcaption','img','hr','table','thead','tbody','tr','td','th','pre','code'],
    allowedAttributes:{'a':['href','target','rel'],'img':['src','alt','loading','decoding','width','height'], 'td':['colspan','rowspan'],'th':['colspan','rowspan'],'*':['style','dir']},
    allowedStyles:{'*':{'text-align':[/^(left|right|center|start|end|justify)$/]}},
    allowedSchemes:['https','mailto','tel'],
    allowedSchemesByTag:{img:['https']},
    allowProtocolRelative:false,
    transformTags:{
      a:(_tag,attrs)=>({tagName:'a',attribs:attrs.target==='_blank'?{...attrs,rel:'noopener noreferrer'}:attrs}),
      img:(_tag,attrs)=>({tagName:'img',attribs:{...attrs,loading:'lazy',decoding:'async'}}),
    },
  });
}
