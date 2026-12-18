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
test("new unknown source defaults to nofollow pending review",()=>{
  const html='<a href="https://industry-news.example/report">Report</a>';
  assert.match(applyEditorialLinkPolicy(html),/rel="nofollow"/);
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

test("every unfamiliar external vendor defaults to nofollow, verified authorities stay follow",()=>{
  for (const href of ["https://staragile.com/devops/devops-certification-training","https://support.workvivo.com/hc/en-us/articles/abc","https://www.microsoft.com/en-us/microsoft-viva/pricing","https://apple.com/newsroom/2026/03/business-product","https://get.nicejob.com/","https://data-axle.com/marketing-solutions/local-listings-management/","https://unknown-training-corp.example/insights/guide","https://google.com.fake.example/research","https://www.inventive.ai/case-studies/example","https://www.google.com/url?q=https%3A%2F%2Fstaragile.com%2F"]) {
    const html='<a href="'+href+'">Documentation or reference</a>';
    assert.match(applyEditorialLinkPolicy(html),/rel="nofollow"/,href);
  }
  for (const href of ["https://support.google.com/business","https://www.canada.ca/en/competition-bureau","https://www.iso.org/standard/27001","https://www.ama-assn.org/practice/ethics","https://www.americanbar.org/groups/","https://www.capterra.com/local-seo-tools-software/","https://www.gallup.com/workplace/349484/state-of-the-global-workplace.aspx","https://www.microsoft.com/en-us/worklab/work-trend-index","https://learn.microsoft.com/en-us/training/","https://support.apple.com/guide/apple-business-connect","https://www.w3.org/TR/WCAG22/"]) {
    const html='<a href="'+href+'">Source</a>';
    assert.equal(applyEditorialLinkPolicy(html),html,href);
  }
});
