import {Eye,Flag,Target,HeartHandshake,GraduationCap,SlidersHorizontal,ShieldCheck,Layers3,FileText} from 'lucide-react';

export function AboutTopicIcon({title}:{title:string}){
 const t=title.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 const [kind,Icon]=
  /رؤ|روية|ر[وؤ]يا|vision/.test(t)?['vision',Eye] as const:
  /رسالة|mission/.test(t)?['mission',Flag] as const:
  /اهداف|objectives|goals/.test(t)?['objectives',Target] as const:
  /اجتماع|مجتمع|social/.test(t)?['social',HeartHandshake] as const:
  /خبرة|تدريب|experience|training/.test(t)?['training',GraduationCap] as const:
  /حلول|مخصصة|tailor|solutions/.test(t)?['solutions',SlidersHorizontal] as const:
  /اعتمادية|نزاهة|reliability|integrity/.test(t)?['integrity',ShieldCheck] as const:
  /خيارات|مرنة|options|flexib/.test(t)?['options',Layers3] as const:['topic',FileText] as const;
 return <Icon className="about-topic-icon" data-about-icon={kind} size={18} strokeWidth={1.65} aria-hidden="true"/>;
}
