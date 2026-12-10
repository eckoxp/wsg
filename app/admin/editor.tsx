'use client';

import {useState} from 'react';
import {EditorContent,useEditor} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import {TableKit} from '@tiptap/extension-table';

type Props={name:string;value:string;locale:'ar'|'en';label:string;interfaceLocale:'ar'|'en'};
export function RichEditor({name,value,locale,label,interfaceLocale}:Props){
  const [html,setHtml]=useState(value);
  const [link,setLink]=useState('');
  const ar=interfaceLocale==='ar';
  const text=(a:string,e:string)=>ar?a:e;
  const validUrl=(v:string)=>/^\/(?!\/)[\w.%/-]+$/u.test(v)||/^https:\/\/[^\s]+$/u.test(v);
  const editor=useEditor({
    immediatelyRender:false,
    content:value,
    extensions:[StarterKit.configure({link:{openOnClick:false}}),Image,TableKit,TextAlign.configure({types:['heading','paragraph']})],
    editorProps:{attributes:{class:'wsg-editor-content',dir:locale==='ar'?'rtl':'ltr','aria-label':label}},
    onUpdate:({editor})=>setHtml(editor.getHTML()),
  });
  const actions=[
    [text('عريض','Bold'),()=>editor?.chain().focus().toggleBold().run()],
    [text('مائل','Italic'),()=>editor?.chain().focus().toggleItalic().run()],
    [text('عنوان','Heading'),()=>editor?.chain().focus().toggleHeading({level:2}).run()],
    [text('نقاط','Bullets'),()=>editor?.chain().focus().toggleBulletList().run()],
    [text('ترقيم','Numbering'),()=>editor?.chain().focus().toggleOrderedList().run()],
    [text('اقتباس','Quote'),()=>editor?.chain().focus().toggleBlockquote().run()],
    [text('يمين','Right'),()=>editor?.chain().focus().setTextAlign('right').run()],
    [text('وسط','Center'),()=>editor?.chain().focus().setTextAlign('center').run()],
    [text('يسار','Left'),()=>editor?.chain().focus().setTextAlign('left').run()],
    [text('جدول','Table'),()=>editor?.chain().focus().insertTable({rows:3,cols:3,withHeaderRow:true}).run()],
    [text('صف جديد','Add row'),()=>editor?.chain().focus().addRowAfter().run()],
    [text('حذف الجدول','Delete table'),()=>editor?.chain().focus().deleteTable().run()],
  ] as const;
  return <div className="wsg-rich">
    <div className="wsg-toolbar" role="toolbar" aria-label={text('تنسيق النص','Formatting')}>
      {actions.map(([name,action])=><button type="button" onClick={action} disabled={!editor} key={name}>{name}</button>)}
    </div>
    <div className="wsg-toolbar">
      <input aria-label={text('رابط أو مسار الوسائط','Link or media path')} placeholder="https://…" dir="ltr" value={link} onChange={event=>setLink(event.target.value)}/>
      <button type="button" disabled={!editor||!validUrl(link)} onClick={()=>{editor?.chain().focus().extendMarkRange('link').setLink({href:link}).run();setLink('');}}>{text('إدراج رابط','Insert link')}</button>
      <button type="button" disabled={!editor||!validUrl(link)} onClick={()=>{editor?.chain().focus().setImage({src:link,alt:''}).run();setLink('');}}>{text('إدراج صورة','Insert image')}</button>
    </div>
    <input type="hidden" name={name} value={html}/>
    <EditorContent editor={editor}/>
  </div>;
}
