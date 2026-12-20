import { copyDictionary } from "../app/copyDictionary.ts";
import { isPages } from '../app/deployment';
import { getTravelMeta } from '../app/catalog';
import { ruleStatusLabel, ruleCurrent, rulesFor, safeRuleUrl, type RuleDocument } from '../app/ruleCatalog';
import type { TravelContext } from '../app/types';
import { safeOfficialTravelUrl, travelPlanSources } from '../app/travelPlanSources';
export function TravelCoverage({ mode, context, documents, loading, message, onRefresh }: {
    mode: string;
    context: TravelContext;
    documents: RuleDocument[];
    loading: boolean;
    message: string;
    onRefresh: () => void;
}) {
    const matching = rulesFor(mode, context, documents), when = Math.max(Date.now(), Date.parse(context.journeyDate ?? '') || 0), valid = matching.filter(rule => ruleCurrent(rule, when));
    const reviewed = documents.filter(rule => ruleCurrent(rule, when));
    const previousReview = documents.some(rule => rule.checkedAt);
    const officialLinks = matching.flatMap(rule => {
        const href = safeRuleUrl(rule.url);
        return href ? [{ ...rule, href }] : [];
    });
    const d=copyDictionary.decision
    const related=Object.entries(travelPlanSources).filter(([key])=>{
      if(mode==='rail'||mode==='train')return key.startsWith('rail')
      if(mode==='plane')return key==='civilAviation'||(['airchina','ceair','csair'].includes(key)&&(!context.carrier||context.carrier===key))
      return key.startsWith('transport')||mode==='metro'&&key.endsWith('Metro')&&(!context.city||context.city.toLowerCase().includes(key.replace('Metro',''))||context.city.includes(d.cityNames[key as keyof typeof d.cityNames]))
    }).filter(([,s])=>safeOfficialTravelUrl(s.url))
    const [official] = officialLinks;
    return <section className="task-panel" aria-label={copyDictionary.c10e9b7a6ce9201ce}>
      <h2>{copyDictionary.cb63aeea9f6b0c425}</h2>
      <p role="status">{copyDictionary.ruleReviewedPrefix}{reviewed.length}{copyDictionary.ruleReviewedMiddle}{documents.length}{copyDictionary.ruleReviewedSuffix}</p>
      {!reviewed.length && <p>{previousReview ? copyDictionary.rulePreviousReview : copyDictionary.ruleNoReviewed}</p>}
      <p>{matching.length}{copyDictionary.ruleApplicableMiddle}{valid.length}{copyDictionary.ruleApplicableSuffix}</p>
      {reviewed.length > 0 && !valid.length && <p>{copyDictionary.ruleNoApplicable}</p>}
      <p>{copyDictionary.c83abd2a5765ec269}{getTravelMeta(mode).label}{copyDictionary.caf1c693f94450d80}{Object.keys(travelPlanSources).length}{copyDictionary.cadec0be3c63b5109}</p>
      {matching.some(r=>r.status==='changed'||r.status==='verified'&&!ruleCurrent(r,when))&&<p role="status">{d.refreshRules}</p>}
      {official && <p><a href={official.href} target="_blank" rel="noopener noreferrer">{copyDictionary.ruleViewOfficialAgain} · {official.title}</a></p>}
      {!!officialLinks.length&&<details><summary>{copyDictionary.ruleOfficialEntries}</summary><ul>{officialLinks.map(rule => <li key={rule.id}><a href={rule.href} target="_blank" rel="noopener noreferrer">{rule.title}</a> · {ruleStatusLabel(rule,when)}
        {rule.expiresAt&&<p>{d.until} {rule.expiresAt.slice(0,10)}</p>}
        {rule.excerpts.map((e,i)=><blockquote key={i}>{e.label} · {e.text}</blockquote>)}
      </li>)}</ul></details>}
      {!!related.length&&<details><summary>{d.moreLinks}</summary><ul>{related.map(([key,s])=><li key={key}><a href={safeOfficialTravelUrl(s.url)} target="_blank" rel="noopener noreferrer">{s.title}</a><p>{s.excerpt}</p></li>)}</ul></details>}
      {isPages ? <p>{copyDictionary.pagesRuleCatalog}</p> : <><p>{copyDictionary.ruleRefreshNotice}</p>{message && <p role="status">{message}</p>}
      <button disabled={loading} onClick={onRefresh}>{loading ? copyDictionary.c21efcf4705af076e : copyDictionary.ruleRefreshRecords}</button></>}
    </section>;
}
