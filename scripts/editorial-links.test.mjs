import assert from "node:assert/strict";
import test from "node:test";
import { applyEditorialLinkPolicy, joinMarkdownLinkPolicies, listEditorialLinks, splitMarkdownLinkPolicies } from "../lib/editorial-links.ts";
test("editor policy round trips without changing markdown or trailing spaces",()=>{
  const body="[Synup](https://synup.com)\n\n ";
  const data=new Map([["https://synup.com","reference"],["https://new.example","brand"]]);
  const encoded=joinMarkdownLinkPolicies(body,data);
  const decoded=splitMarkdownLinkPolicies(encoded);
  assert.equal(decoded.body,body);
  assert.deepEqual([...decoded.overrides],[...data]);
  assert.equal(joinMarkdownLinkPolicies(decoded.body,new Map()),body);
});
test("public link rendering applies saved overrides, auto rules and authority exceptions",()=>{
  const html='<a href="https://synup.com">Synup</a> <a href="https://new.example">Vendor</a> <a href="https://google.com">Google</a> <a href="https://miidasu.co/blog">Miidasu</a> <a href="https://yext.com">Yext</a>';
  const overrides=new Map([["https://synup.com","reference"],["https://new.example","brand"],["https://google.com","brand"]]);
  const result=applyEditorialLinkPolicy(html,overrides);
  const links=listEditorialLinks(result);
  assert.equal(links.length,4);
  assert.deepEqual(links.map(x=>[x.label,x.rel]),[["Synup",""],["Vendor","nofollow"],["Google",""],["Yext","nofollow"]]);
});
test("new unknown source remains follow pending review",()=>{
  const html='<a href="https://industry-news.example/report">Report</a>';
  assert.equal(applyEditorialLinkPolicy(html),html);
  assert.equal(listEditorialLinks(html)[0].kind,"review");
});


test("preserves authoritative references and directories while classifying course vendors",()=>{
  for (const href of ["https://locallistingsmanagement.co/guide","https://businesslistingmanagement.com/blog/guide","https://www.g2.com/categories/local-listing-management","https://www.capterra.com/directory/33515/","https://www.bls.gov/ooh/","https://support.google.com/"]) {
    const html='<a href="'+href+'" rel="noopener noreferrer">Reference</a>';
    assert.equal(applyEditorialLinkPolicy(html),html);
  }
  for (const href of ["https://www.udemy.com/course/devops/","https://www.edureka.co/devops","https://inventive.ai/", "https://autorfp.ai/customer-stories/example", "https://storepoint.co/docs/guides/best-store-locator-software","https://alchemer.com/chatmeter/","https://newvendor.example/platform/"]) {
    const html='<a href="'+href+'" rel="noopener noreferrer">Vendor</a>';
    assert.match(applyEditorialLinkPolicy(html),/rel="noopener noreferrer nofollow"/);
  }
});
