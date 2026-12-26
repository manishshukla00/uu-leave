import{jsxs,jsx}from"react/jsx-runtime";import{w as whatsappLink}from"./pwa-XA6XB2Nm.js";function waMessage(toName,body,me){const sign=me?`

Regards,
`+me.name+(me.designation?`
`+me.designation:""):"";return`United University, Prayagraj
Leave Management System

Dear `+(toName||"Sir / Madam")+`,

`+body+sign}function WhatsAppButton({phone,text,label="WhatsApp",small=!1,title}){return phone?jsxs("a",{href:whatsappLink(phone,text),target:"_blank",rel:"noreferrer",title:title||"Send on WhatsApp",className:"inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold text-white bg-[#25D366] hover:bg-[#1ebe5b] transition "+(small?"h-8 w-8 sm:w-auto sm:px-2.5 text-xs":"h-10 px-4 text-sm"),children:[jsx("svg",{viewBox:"0 0 24 24",width:small?15:17,height:small?15:17,fill:"currentColor","aria-hidden":"true",children:jsx("path",{d:"M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5 2.5 1 3 .8 3.6.7.6-.1 1.7-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.5 1.3 4.9L2 22l5.2-1.3c1.4.8 3.1 1.2 4.8 1.2 5.5 0 10-4.5 10-10S17.5 2 12 2z"})}),!small&&label,small&&jsx("span",{className:"hidden sm:inline",children:label})]}):null}function signature(me){return me?`

Regards,
`+me.name+(me.designation?`
`+me.designation:"")+`
United University, Prayagraj`:""}export{WhatsAppButton as W,signature as s,waMessage as w};
