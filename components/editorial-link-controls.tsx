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
  const nofollow=links.filter(link=>link.rel.split(/\s+/).includes("nofollow")).length;
  const review=links.filter(link=>link.kind==="review"&&!overrides.has(link.href)).length;
  return <section id="outbound-link-seo" className="admin-link-seo" aria-label="Outbound link SEO">
    <div className="link-seo-header">
      <div><h3>Outbound link SEO</h3><p>All commercial and unverified external links are nofollow by default. Verified authorities and internal links stay follow.</p></div>
      <span className="link-seo-enabled">Automatic · On</span>
    </div>
    <div className="link-seo-counts" aria-live="polite"><span><strong>{links.length}</strong> external</span><span><strong>{nofollow}</strong> nofollow</span><span><strong>{links.length - nofollow}</strong> follow</span>{review > 0 && <span className="link-seo-review"><strong>{review}</strong> to review</span>}</div>
    {links.length === 0 ? <p className="link-seo-empty">No outbound links yet. Add a link or import an article and its link settings will appear here.</p> :
    <div className="link-seo-list">
      {links.map(link=><div key={link.href} className="link-seo-row">
        <div className="link-seo-info"><strong>{link.label}</strong><div title={link.href}>{link.href}</div>
        <small>{link.kind==="review"&&!overrides.has(link.href)?"Review · Nofollow":link.rel.split(/\s+/).includes("nofollow")?"Nofollow":link.kind==="authority"?"Authority · Follow":"Follow"}</small></div>
        {link.kind!=="authority"&&<select aria-label={"Link policy for "+link.label} value={overrides.get(link.href)||"auto"} onChange={e=>change(link.href,e.target.value as LinkPolicy)}>
          <option value="auto">Automatic</option><option value="brand">Brand (nofollow)</option><option value="reference">Reference (follow)</option>
        </select>}
      </div>)}
    </div>}
  </section>;
}

