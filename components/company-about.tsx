import {parseDocument} from 'htmlparser2';
import {textContent} from 'domutils';
import {isCompanyObjective,type EditorialSlide} from '@/lib/editorial-sections';
import {BodyText} from './editorial';

export function CompanyOverview({heading,intro}:{heading:string;intro:string}){
  return <section className="section section-tight light company-overview" aria-labelledby="company-about-title">
    <div className="shell company-overview-grid about-reference-copy" data-reveal>
      <h1 id="company-about-title">{heading}</h1>
      <div className="company-overview-description">
        <p className="about-reference-subtitle">{heading}</p>
        <p className="lede">{intro}</p>
      </div>
    </div>
  </section>;
}

export function CompanyAboutText({item}:{item:EditorialSlide}){
  if(isCompanyObjective(item.title)){
    const list=item.html?objectiveParagraphs(item.body):item.body.split(/\n+/).map(text=>text.trim()).filter(Boolean);
    if(list.length>0)return <ol className="prose company-objectives-list">{list.map((text,i)=><li key={i}>{text}</li>)}</ol>;
  }
  return <BodyText text={item.body} html={item.html}/>;
}

function objectiveParagraphs(body:string){
  const parsed=parseDocument(body),nodes=parsed.children.filter(n=>n.type!=='text'||n.data.trim());
  if(nodes.length&&nodes.every(n=>n.type==='tag'&&n.name==='p'&&n.children.every(c=>c.type==='text')))return nodes.map(n=>textContent(n).trim()).filter(Boolean);
  return [];
}
