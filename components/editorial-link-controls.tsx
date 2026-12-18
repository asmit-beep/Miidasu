"use client";

import { useMemo } from "react";
import { joinMarkdownLinkPolicies, listEditorialLinks, splitMarkdownLinkPolicies, type LinkPolicy } from "@/lib/editorial-links";
import { renderMarkdown } from "@/lib/format";

export function EditorialLinkControls({value,onChange}:{value:string;onChange:(value:string)=>void}){
  const {body,overrides}=useMemo(()=>splitMarkdownLinkPolicies(value),[value]);
  const links=useMemo(()=>listEditorialLinks(renderMarkdown(value)),[value]);
  function change(href:string,policy:LinkPolicy){
    const next=new Map(overrides);
    if(policy==="auto")next.delete(href);else next.set(href,policy);
    onChange(joinMarkdownLinkPolicies(body,next));
  }
  if(!links.length)return null;
  return <section className="admin-cover-section" aria-label="Outbound link SEO">
    <div className="admin-cover-head"><div><strong>Outbound link SEO</strong><span>Brand links default to nofollow. Authority references stay follow. Review new sources below.</span></div></div>
    <div style={{maxHeight:320,overflowY:"auto",display:"grid",gap:8}}>
      {links.map(link=><div key={link.href} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,padding:"8px 0",borderBottom:"1px solid #e5e7eb"}}>
        <div style={{minWidth:0,flex:1}}><strong style={{fontSize:13}}>{link.label}</strong><div title={link.href} style={{fontSize:12,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{link.href}</div>
        <small>{link.kind==="authority"?"Authority · Follow":link.rel.split(/\s+/).includes("nofollow")?"Nofollow":link.kind==="review"&&!overrides.has(link.href)?"Review · Follow":"Follow"}</small></div>
        {link.kind!=="authority"&&<select aria-label={"Link policy for "+link.label} value={overrides.get(link.href)||"auto"} onChange={e=>change(link.href,e.target.value as LinkPolicy)}>
          <option value="auto">Automatic</option><option value="brand">Brand (nofollow)</option><option value="reference">Reference (follow)</option>
        </select>}
      </div>)}
    </div>
  </section>;
}

