import {parseDocument} from 'htmlparser2';
import {textContent} from 'domutils';
import render from 'dom-serializer';
import type {Locale,Section} from './catalog';
export type EditorialSlide={title:string;body:string;html:boolean;id:string};
const social=/social responsib|المسؤولي(?:ة|ه) (?:الاجتماعي(?:ة|ه)|المجتمعي(?:ة|ه))|مسؤوليتنا (?:الاجتماعي(?:ة|ه)|المجتمعي(?:ة|ه))/iu;
function idFor(title:string,order:number){
  return social.test(title)?'responsibility':'company-topic-'+(order+1);
}
export function editorialSections(body:string,sections:Section[],l:Locale):{intro:string;items:EditorialSlide[]}{
  if(!body.trim())return {intro:'',items:sections.map((s,i)=>({title:s.title[l],body:s.body[l],html:false,id:idFor(s.title[l],i)}))};
  // The CMS has already sanitized this HTML. Split by top-level headings to preserve lists, tables and inline markup.
  const document=parseDocument(body);
  const items:EditorialSlide[]=[];
  const leading:typeof document.children=[];
  let active:{title:string;nodes:typeof document.children}|undefined;
  const append=()=>{if(active)items.push({title:active.title,body:render(active.nodes,{encodeEntities:'utf8'}),html:true,id:idFor(active.title,items.length)});};
  for(const node of document.children){
    if(node.type==='tag'&&node.name==='h2'&&textContent(node).trim()){
      append();active={title:textContent(node).trim(),nodes:[]};
    }else (active?.nodes||leading).push(node);
  }
  append();
  const unique=new Set<string>();
  for(const item of items){if(unique.has(item.id))item.id='company-topic-'+(items.indexOf(item)+1);unique.add(item.id);}
  return {intro:render(leading,{encodeEntities:'utf8'}),items};
}

export function isCompanyObjective(title:string){
  return /^(?:الأهداف|الاهداف|objectives|goals)$/iu.test(title.trim());
}
export function isCompanyValue(item:EditorialSlide){
  return item.id==='responsibility'||/^(?:الرؤية|الرؤيا|الرسالة|vision|mission)$/iu.test(item.title.trim())||isCompanyObjective(item.title);
}
