import {headers} from 'next/headers';
import {NotFoundView} from '@/components/not-found-view';
export default async function NotFound(){
  const l=(await headers()).get('x-wsg-lang')==='en'?'en':'ar';
  return <main id="main"><NotFoundView locale={l}/></main>;
}
