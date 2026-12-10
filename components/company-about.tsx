import {parseDocument} from 'htmlparser2';
import {textContent} from 'domutils';
import {tr,type Locale} from '@/lib/catalog';
import {isCompanyObjective,type EditorialSlide} from '@/lib/editorial-sections';
import {BodyText} from './editorial';
import {AboutTopicIcon} from './about-topic-icon';

export function AboutIntroduction({heading,intro,children}:{heading:string;intro:string;children?:React.ReactNode}){
  return <div className="company-main about-reference-copy" data-reveal>
    <h1>{heading}</h1>
    <p className="about-reference-subtitle">{heading}</p>
    <p className="lede">{intro}</p>
    {children}
  </div>;
}

function objectives(item:EditorialSlide){
  if(!item.html)return item.body.split(/\n+/).filter(Boolean);
  const parsed=parseDocument(item.body),nodes=parsed.children.filter(n=>n.type!=='text'||n.data.trim());
  if(nodes.length===1&&nodes[0].type==='tag'&&nodes[0].name==='ol')return [];
  if(nodes.length&&nodes.every(n=>n.type==='tag'&&n.name==='p'&&n.children.every(c=>c.type==='text')))return nodes.map(n=>textContent(n).trim()).filter(Boolean);
  return [];
}

export function CompanyValues({items,locale, home=false}:{items:EditorialSlide[];locale:Locale;home?:boolean}){
  if(!items.length)return null;
  return <section className="company-values" aria-label={tr(locale,'الرؤية والرسالة والأهداف','Vision, mission and objectives')}>
    <div className="company-values-grid">
      {items.map(item=>{
        const list=isCompanyObjective(item.title)?objectives(item):[];
        return <article key={item.id} id={home?undefined:item.id} className="company-value" data-reveal>
          <h3 className="about-topic-heading"><AboutTopicIcon title={item.title}/><span>{item.title}</span></h3>
          {list.length>0?<ol>{list.map((text,i)=><li key={i}>{text}</li>)}</ol>:<BodyText text={item.body} html={item.html}/>}
        </article>;
      })}
    </div>
  </section>;
}

export function CompanyOverview({locale,heading,intro,items,home=false,children}:{locale:Locale;heading:string;intro:string;items:EditorialSlide[];home?:boolean;children?:React.ReactNode}){
  return <section id={home?'company':undefined} className="section section-tight light company-overview">
    <div className="shell company-overview-grid">
      <AboutIntroduction heading={heading} intro={intro}>{children}</AboutIntroduction>
      <CompanyValues locale={locale} items={items} home={home}/>
    </div>
  </section>;
}
