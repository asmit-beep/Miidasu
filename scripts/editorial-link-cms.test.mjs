import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
registerHooks({resolve(specifier,context,nextResolve){if(specifier==="./editorial-links"&&context.parentURL?.endsWith("/lib/format.ts"))return nextResolve(specifier+".ts",context);return nextResolve(specifier,context);}});
const { renderMarkdown } = await import("../lib/format.ts");
const { saveAdminArticle } = await import("../lib/admin-data.ts");
const { joinMarkdownLinkPolicies,splitMarkdownLinkPolicies } = await import("../lib/editorial-links.ts");
test("actual Miidasu CMS save function sends manual overrides intact and public renderer honors them",async()=>{
  const originalFetch=globalThis.fetch;
  const old={url:process.env.NEXT_PUBLIC_SUPABASE_URL,key:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,secret:process.env.ADMIN_API_SECRET};
  const body="[StarAgile DevOps Certification Training](https://staragile.com/devops/devops-certification-training) [New vendor](https://new-vendor.example/guide) [Approved citation](https://source.example/research) [Reference](https://support.google.com/business)";
  const content=joinMarkdownLinkPolicies(body,new Map([["https://staragile.com/devops/devops-certification-training","brand"],["https://source.example/research","reference"]]));
  let persisted;
  // Exercise real saveAdminArticle request construction without writing to a production database.
  process.env.NEXT_PUBLIC_SUPABASE_URL="https://example.invalid";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY="test-public-key";
  process.env.ADMIN_API_SECRET="test-secret";
  globalThis.fetch=async (url,init)=>{assert.match(String(url),/\/rest\/v1\/articles\?select=\*/); assert.equal(init.method,"POST"); persisted=JSON.parse(init.body);return new Response(JSON.stringify([{id:1,...persisted}]),{status:201});};
  try {
    const saved=await saveAdminArticle({title:"Test draft",slug:"test-draft",status:"draft",content,author:"Editorial Team",category:"Perspectives"});
    assert.equal(persisted.content,content);
    assert.equal(saved.content,content);
    assert.equal(splitMarkdownLinkPolicies(saved.content).body,body);
    const html=renderMarkdown(saved.content);
    assert.match(html,/href="https:\/\/staragile.com\/devops\/devops-certification-training"[^>]*rel="nofollow"/);
    assert.match(html,/href="https:\/\/new-vendor.example\/guide"[^>]*rel="nofollow"/);
    assert.doesNotMatch(html,/href="https:\/\/source.example\/research"[^>]*nofollow/);
    assert.doesNotMatch(html,/href="https:\/\/support.google.com\/business"[^>]*nofollow/);
    assert.doesNotMatch(html,/editorial-link-policies/);
  } finally {
    globalThis.fetch=originalFetch;
    for(const [env,v] of [["NEXT_PUBLIC_SUPABASE_URL",old.url],["NEXT_PUBLIC_SUPABASE_ANON_KEY",old.key],["ADMIN_API_SECRET",old.secret]]){if(v===undefined)delete process.env[env];else process.env[env]=v;}
  }
});
