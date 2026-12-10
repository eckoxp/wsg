import source from '../content/site.json';
import {db} from '../lib/server/db';
import {editorialSections,isCompanyObjective,isCompanyValue} from '../lib/editorial-sections';
import {richText} from '../lib/server/rich-text';

const escape=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c));
const about=source.pages.find(page=>page.slug==='about');
const host=new URL(process.env.DATABASE_URL||'postgresql://invalid').hostname;
if(!about||!['127.0.0.1','localhost','[::1]'].includes(host)||process.env.WSG_LOCAL_ABOUT_SYNC!=='1'){
  throw Error('Run only against the explicitly enabled loopback preview database.');
}

const client=db();
try{
  await client.$transaction(async tx=>{
    const record=await tx.page.findUnique({where:{key:'about'},include:{translations:true}});
    if(!record)throw Error('No About page record found.');
    for(const l of ['ar','en'] as const){
      const row=record.translations.find(t=>t.locale===l);
      if(!row)throw Error('No About translation: '+l);
      const parsed=editorialSections(richText(row.body),[],l);
      const valueItems=parsed.items.filter(isCompanyValue);
      if(valueItems.length!==4)throw Error('Unexpected number of existing values; stopped to preserve CMS edits.');
      const order=['company-topic-1','company-topic-2','company-topic-3','responsibility'];
      if(!valueItems.every((v,i)=>v.id===order[i]))throw Error('Unexpected order; stopped to preserve CMS edits.');
      const next=parsed.items.map((item)=>{
        const index=valueItems.indexOf(item);
        if(index<0)return '<h2>'+escape(item.title)+'</h2>'+item.body;
        const value=about.sections[index];
        const lines=value.body[l].split(/\n+/).filter(Boolean).map(escape);
        const content=isCompanyObjective(value.title[l])?'<ol>'+lines.map(x=>'<li><p>'+x+'</p></li>').join('')+'</ol>':lines.map(x=>'<p>'+x+'</p>').join('');
        return '<h2>'+escape(value.title[l])+'</h2>'+content;
      });
      await tx.pageTranslation.update({where:{pageId_locale:{pageId:record.id,locale:l}},data:{summary:about.intro[l],body:richText(parsed.intro+next.join(''))}});
    }
  });
  console.log('Synchronized only the About introduction and four values in the local preview database.');
}finally{await client.$disconnect();}
