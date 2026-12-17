import * as current from './engine.js?v=0.25';
import * as legacy from './engine-v05.js?v=0.5';
import * as planning from './opportunities.js?v=0.25';
import * as campaign from './campaign.js?v=0.25';
import * as championship from './championship.js?v=0.25';
export const {ACTIVITY_CATALOG,STARTING_PROFILES,LOCATIONS,DAYS}=current;
import {applyExternalMarket} from './external.js?v=0.25';
import {hasSpecialists,focusOptions,specialtyGain,focusedGains,applyFocus,validateFocus,focusPremium} from './specialists.js?v=0.25';
export {focusOptions,specialtyGain};
import {consolidationGains,hasConsolidation,CONSOLIDATION_VERSION} from './consolidation.js?v=0.25';
export const VERSION='0.25.0', COURSE_XP_VERSION='0.23.0', PREMIUM_VERSION='0.21.0', SPECIALIST_VERSION='0.20.0', WEATHER_VERSION='0.19.0', LAYOUT_VERSION='0.18.0', PRICING_VERSION='0.17.0';
export {CONSOLIDATION_VERSION};
export const CHAMPIONSHIP_VERSION=championship.VERSION;
export const hasChampionship=s=>[VERSION,CONSOLIDATION_VERSION,COURSE_XP_VERSION,PREMIUM_VERSION,SPECIALIST_VERSION,WEATHER_VERSION,LAYOUT_VERSION,PRICING_VERSION,CHAMPIONSHIP_VERSION].includes(s?.version);
const prices=Object.freeze({mobility:8,rest:12});
const asChampionship=s=>({...s,version:CHAMPIONSHIP_VERSION});
const priced=(s,version=VERSION)=>({...s,version,...(s.phase==='playing'?{market:{...s.market,rates:{...s.market.rates,...prices}}}:{})});
const isPriced=s=>[VERSION,CONSOLIDATION_VERSION,COURSE_XP_VERSION,PREMIUM_VERSION,SPECIALIST_VERSION,WEATHER_VERSION,LAYOUT_VERSION,PRICING_VERSION].includes(s?.version);
const runChampionship=(s,fn)=>isPriced(s)?priced(fn(asChampionship(s)),s.version):fn(s);
const asCampaign=s=>hasChampionship(s)?{...s,version:campaign.VERSION}:s;
const isCampaign=s=>hasChampionship(s)||s?.version===campaign.VERSION;
export {championshipIntelligence} from './championship.js?v=0.25';
export const rulesVersion=s=>[legacy.VERSION,current.VERSION,planning.VERSION,campaign.VERSION,CHAMPIONSHIP_VERSION,PRICING_VERSION,LAYOUT_VERSION,WEATHER_VERSION,SPECIALIST_VERSION,PREMIUM_VERSION,COURSE_XP_VERSION,CONSOLIDATION_VERSION,VERSION].includes(s?.version)?s.version:VERSION;
export const rulesLabel=s=>({[legacy.VERSION]:'V0.5',[current.VERSION]:'V0.8',[planning.VERSION]:'V0.9',[campaign.VERSION]:'V0.10',[CHAMPIONSHIP_VERSION]:'V0.14',[PRICING_VERSION]:'V0.17',[LAYOUT_VERSION]:'V0.18',[WEATHER_VERSION]:'V0.19',[SPECIALIST_VERSION]:'V0.20',[PREMIUM_VERSION]:'V0.21',[COURSE_XP_VERSION]:'V0.23',[CONSOLIDATION_VERSION]:'V0.24',[VERSION]:'V0.25'})[rulesVersion(s)];
const engine=s=>rulesVersion(s)===legacy.VERSION?legacy:current;
export const newCampaign=(seed,profile,version=VERSION)=>version===legacy.VERSION?legacy.newCampaign(seed,profile):version===current.VERSION?current.newCampaign(seed,profile):version===planning.VERSION?planning.newCampaign(seed,profile):version===campaign.VERSION?campaign.newCampaign(seed,profile):version===CHAMPIONSHIP_VERSION?championship.newCampaign(seed,profile):priced(championship.newCampaign(seed,profile),[PRICING_VERSION,LAYOUT_VERSION,WEATHER_VERSION,SPECIALIST_VERSION,PREMIUM_VERSION,COURSE_XP_VERSION,CONSOLIDATION_VERSION].includes(version)?version:VERSION);
export const validateSave=s=>(!hasSpecialists(s)||(Array.isArray(s.actions)&&validateFocus(s)))&&((isPriced(s)&&championship.validateSave(asChampionship(s))&&Object.entries(prices).every(([id,cost])=>s.market.rates[id]===cost))||championship.validateSave(s)||campaign.validateSave(s)||planning.validateSave(s)||current.validateSave(s)||legacy.validateSave(s));
export const migrateSave=s=>legacy.migrateSave(s);
const performStandard=(s,id)=>hasChampionship(s)?runChampionship(s,x=>championship.performActivity(x,id)):rulesVersion(s)===campaign.VERSION?campaign.performActivity(s,id):rulesVersion(s)===planning.VERSION?planning.performActivity(s,id):engine(s).performActivity(s,id);
export function performActivity(s,id,focus){
 if(focus){
  if(!focusOptions(s,id).some(f=>f.id===focus))throw Error('Practice focus unavailable');
  const reason=activityAvailability(s,id,focus);if(reason)throw Error(reason);
 }
 const after=performStandard(s,id);
 if(!hasConsolidation(s)&&!focus)return after;
 const normal=consolidationGains(s,id,current.projectedGains(s,id));
 if(hasConsolidation(s))for(const [k,v] of Object.entries(normal))after.stats[k]=Math.round((s.stats[k]+v)*10)/10;
 return focus?applyFocus(s,after,id,focus,normal):after;
}
export function endDay(s){
 const next=hasChampionship(s)?runChampionship(s,x=>championship.endDay(x)):rulesVersion(s)===campaign.VERSION?campaign.endDay(s):rulesVersion(s)===planning.VERSION?planning.endDay(s):engine(s).endDay(s);
 if(s.version===LAYOUT_VERSION&&next.phase==='complete')next.tournament=championship.simulateDistinctChampionship(next);
 if([VERSION,CONSOLIDATION_VERSION,COURSE_XP_VERSION,PREMIUM_VERSION,SPECIALIST_VERSION,WEATHER_VERSION].includes(s.version)&&next.phase==='complete')next.tournament=championship.simulateWeatherChampionship(next);
 return applyExternalMarket(next);
}
export const performanceRating=s=>engine(s).performanceRating(s);
export const getActivity=(s,id)=>{
 const a=engine(s).getActivity(s,id);
 if(!a||!isPriced(s)||!Object.hasOwn(prices,id))return a;
 return {...a,normalCost:prices[id],...(id==='rest'?{name:'Recovery Session',desc:'Dedicated recovery to reduce fatigue and restore energy.'}:{})};
};
export function activityAvailability(s,id,focus){
 const reason=s.phase==='playing'&&s.market.external?.kind==='closure'&&s.market.external.affected.includes(id)?'Closed today':engine(s).activityAvailability(s,id);
 if(reason||!focus)return reason;
 if(!focusOptions(s,id).some(f=>f.id===focus))return 'Practice focus unavailable';
 if(specialtyGain(s,id,focus)<=0)return 'Specialty fully developed';
 const a=getActivity(s,id),p=focusPremium(s);
 return s.money<a.cost+p.cost?'Not enough cash':s.time<a.time+p.time?'Not enough time':null;
}
export const marketOffers=s=>engine(s).marketOffers(s);
export const currentDecision=s=>engine(s).currentDecision(s);
export const decisionAvailability=(s,id)=>engine(s).decisionAvailability(s,id);
export const resolveDecision=(s,id)=>hasChampionship(s)?runChampionship(s,x=>championship.resolveDecision(x,id)):rulesVersion(s)===campaign.VERSION?campaign.resolveDecision(s,id):engine(s).resolveDecision(s,id);
export const golfProfile=(s,hole)=>engine(s).golfProfile(s,hole);
export const projectedGains=(s,id,focus)=>{
 const gains=consolidationGains(s,id,engine(s).projectedGains(s,id));
 return focus&&focusOptions(s,id).some(f=>f.id===focus)?focusedGains(gains):gains;
};
export const courseExperience=s=>engine(s).courseExperience(s);
export const opportunityNews=s=>isCampaign(s)?campaign.opportunityNews(asCampaign(s)):planning.opportunityNews(s);
export const opportunitySummary=s=>isCampaign(s)?campaign.opportunitySummary(asCampaign(s)):planning.opportunitySummary(s);
export const campaignContext=s=>campaign.campaignContext(asCampaign(s));
export const sponsorPreview=s=>campaign.sponsorPreview(asCampaign(s));
export const strategySummary=s=>campaign.strategySummary(asCampaign(s));
