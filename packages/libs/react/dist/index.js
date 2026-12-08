// src/client-provider.tsx
import { useLayoutEffect, useState, useSyncExternalStore } from "react";

// ../../contracts/dist/consent-data-governance.js
var CONSENT_MAX_AGE_DAYS = 390;
var CONSENT_MAX_AGE_MS = CONSENT_MAX_AGE_DAYS * 24 * 60 * 60 * 1e3;
var CONSENT_EVENT_DEDUPLICATION_DAYS = 30;
var CONSENT_EVENT_DEDUPLICATION_SECONDS = CONSENT_EVENT_DEDUPLICATION_DAYS * 24 * 60 * 60;
var CONSENT_EVENT_DEDUPLICATION_MS = CONSENT_EVENT_DEDUPLICATION_SECONDS * 1e3;
var CONSENT_DEVICE_CLOCK_SKEW_SECONDS = 5 * 60;
var CONSENT_EVENT_DEDUPLICATION_COMMIT_SLACK_SECONDS = 60 * 60;
var CONSENT_EVENT_MAX_PERSISTENCE_AGE_SECONDS = CONSENT_EVENT_DEDUPLICATION_SECONDS - CONSENT_EVENT_DEDUPLICATION_COMMIT_SLACK_SECONDS;
var CONSENT_EVENT_MAX_DELIVERY_AGE_DAYS = 15;
var CONSENT_EVENT_MAX_DELIVERY_AGE_SECONDS = CONSENT_EVENT_MAX_DELIVERY_AGE_DAYS * 24 * 60 * 60;
function isConsentExpiryFresh(expiresAt, now = Date.now()) {
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= 0)
    return false;
  if (!Number.isSafeInteger(now) || now < 0)
    return false;
  const latestPermittedExpiry = now + CONSENT_MAX_AGE_MS;
  if (!Number.isSafeInteger(latestPermittedExpiry))
    return false;
  return expiresAt >= now && expiresAt <= latestPermittedExpiry;
}

// ../../contracts/dist/consent-fastpath.js
var RUNTIME_CONFIG_EVENT = "1consent:config";
var SERVICE_TEMPLATE_ATTRS = ["data-1c-service", "data-1c-service-tag", "data-1c-tag"];
var CATEGORY_TEMPLATE_ATTR = "data-1c-category";
var ONCE_TEMPLATE_ATTR = "data-1c-once";
function fnv1a36(input) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = hash + ((hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24)) >>> 0;
  }
  return hash.toString(36);
}
function computeStructuralVersion(services, categories) {
  const serviceParts = services.map((s) => `${s.id}\0${s.name ?? ""}\0${s.tag ?? ""}\0${s.categoryId ?? ""}\0${s.essential ? 1 : 0}${s.catalogServiceKey ? `\0k\0${s.catalogServiceKey}` : ""}${s.usSensitive ? "\x001" : ""}`).sort();
  const categoryParts = categories.map((c) => `${c.id}\0${c.name}\0${c.essential ? 1 : 0}`).sort();
  return fnv1a36(`s:${serviceParts.join("")}|c:${categoryParts.join("")}`);
}
function writeAlias(map, key, granted) {
  map[key] = key in map ? map[key] === true && granted : granted;
}
function buildConsentAliasMaps(services, categories, serviceConsent, categoryConsent) {
  const state = buildConsentAliasState(services, categories, serviceConsent, categoryConsent);
  return { services: state.services, categories: state.categories };
}
function isCategoryGranted(category, services, serviceConsent, categoryConsent) {
  const optional = services.filter((service) => service.categoryId === category.id && service.essential !== true);
  return category.essential === true || (optional.length > 0 ? optional.every((service) => serviceConsent[service.id] === true) : categoryConsent[category.id] === true);
}
function buildConsentAliasState(services, categories, serviceConsent, categoryConsent) {
  const serviceAliases = {};
  let nonEssentialGranted = false;
  for (const service of services) {
    const granted = service.essential === true || serviceConsent[service.id] === true;
    if (granted && service.essential !== true)
      nonEssentialGranted = true;
    writeAlias(serviceAliases, service.id, granted);
    if (service.catalogServiceKey) {
      writeAlias(serviceAliases, service.catalogServiceKey, granted);
    }
    if (service.tag)
      writeAlias(serviceAliases, service.tag, granted);
    if (service.name)
      writeAlias(serviceAliases, service.name, granted);
  }
  const categoryAliases = {};
  for (const category of categories) {
    const granted = isCategoryGranted(category, services, serviceConsent, categoryConsent);
    if (granted && category.essential !== true && categoryConsent[category.id] === true) {
      nonEssentialGranted = true;
    }
    writeAlias(categoryAliases, category.id, granted);
    writeAlias(categoryAliases, category.name, granted);
  }
  return {
    services: serviceAliases,
    categories: categoryAliases,
    nonEssentialGranted
  };
}
function hasGpcSignal() {
  if (typeof navigator === "undefined")
    return false;
  const nav = navigator;
  return nav.globalPrivacyControl === true;
}

// ../react-fastpath/dist/generated/engine-source.js
var REACT_FASTPATH_SOURCE = '"use strict";(()=>{var ot=/^[A-Za-z0-9_-]{1,64}$/;var st=/^[\\da-f]{8}(-[\\da-f]{4}){3}-[\\da-f]{12}$/i,it=(e,o,i)=>typeof e=="string"&&o.test(e)&&!(i!=null&&i.test(e)),fe=e=>it(e,ot,st);var je=755;var ht=1440*60*1e3;function ct(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function le(e){return ct(e)&&fe(e.appId)&&fe(e.frameworkId)}var at="1consent";function ze(e){return typeof e=="string"&&/^1consent-wix-[A-Za-z0-9]{1,64}$/.test(e)}function ge(e){var o;return(o=e.browserStorageScope)!=null?o:at}var dt=1,ut=7,pt=3,ft=4;var lt={"google-analytics":["analytics_storage"],"google-analytics-4":["analytics_storage"],"google-ads":["ad_storage","ad_user_data","ad_personalization"],"google-ads-measurement":["ad_storage","ad_user_data","ad_personalization"],"google-adservices":["ad_storage","ad_user_data","ad_personalization"],"google-ads-conversion-tracking":["ad_storage","ad_user_data","ad_personalization"],"google-ads-conversion":["ad_storage","ad_user_data","ad_personalization"],"google-ads-dynamic-remarketing":["ad_storage","ad_user_data","ad_personalization"],"google-ads-remarketing":["ad_storage","ad_user_data","ad_personalization"],"doubleclick-floodlight":["ad_storage","ad_user_data","ad_personalization"],"conversion-linker":["ad_storage"]};function X(e,o){return e[o]===!0}function gt(e,o,i){var l;let u=(l=e.publisher.restrictions[i])==null?void 0:l[o.id];if(u===0)return!1;let y=X(e.vendor.consents,o.id)&&X(e.purpose.consents,i),S=X(e.vendor.legitimateInterests,o.id)&&X(e.purpose.legitimateInterests,i);return u===1?o.flexiblePurposeIds.includes(i)&&y:u===2?o.flexiblePurposeIds.includes(i)&&S:o.consentPurposeIds.includes(i)?y:o.legitimateInterestPurposeIds.includes(i)&&S}function mt(e,o){let i=o.find(S=>S.id===je),u=S=>i!==void 0&&gt(e,i,S),y=u(dt);return{ad_storage:y?"granted":"denied",ad_user_data:y&&u(ut)?"granted":"denied",ad_personalization:u(pt)&&u(ft)?"granted":"denied"}}function Ue(e,o,i,u,y){var g;if(y)return{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied",functionality_storage:"denied",personalization_storage:"denied",security_storage:o.defaults.security_storage};let S={...o.defaults},l=new Map;for(let c of e.services){let d=lt[(g=c.catalogServiceKey)!=null?g:c.id];if(d)for(let C of d)l.set(C,l.get(C)||i[c.id]===!0)}for(let[c,d]of l)S[c]=d?"granted":"denied";if(u){let c="vendors"in e?e.vendors:[],d=mt(u,c);Object.assign(S,d)}return S}function Ke(){let e=[],o=!1,i=!1,u,y,S=()=>{var l;if(!(o||i)){for(o=!0;!i&&e.length>0;){let g=e.shift();if(!g)break;if(!g.slot.isConnected||!g.allowed())continue;let c;try{c=g.recreate(g.source)}catch(O){console.error("[1Consent] A consent-gated script could not be activated.",O);continue}let d=c.hasAttribute("type")?c.type.trim().toLowerCase():c.getAttribute("language")?`text/${(l=c.getAttribute("language"))==null?void 0:l.trim().toLowerCase()}`:"",C=d===""||/^(?:application|text)\\/(?:x-)?(?:java|ecma)script$/.test(d)||/^text\\/(?:javascript1\\.[0-5]|jscript|livescript)$/.test(d);if(c.src&&C&&!c.hasAttribute("async")&&!c.defer&&!c.noModule){let O=new MutationObserver(()=>{c.isConnected||E()}),E=()=>{u===I&&(I(),o=!1,S())},I=()=>{O.disconnect(),c.removeEventListener("load",E),c.removeEventListener("error",E),u=void 0,y=void 0};u=I,y=()=>{(!c.isConnected||!g.allowed())&&(I(),o=!1)},c.addEventListener("load",E),c.addEventListener("error",E),O.observe(g.slot.ownerDocument,{childList:!0,subtree:!0}),g.slot.replaceWith(c),c.isConnected||E();return}g.slot.replaceWith(c)}o=!1}};return{activate(l,g,c,d){let C=Array.from(l.querySelectorAll("script"),E=>{let I=document.createComment("1c-script");return E.replaceWith(I),{source:E,slot:I,allowed:c,recreate:d}}),O=!o;o=!0,e.push(...C);try{g(l)}finally{O&&(o=!1),S()}},setPaused(l){i=l},recheck(){if(!i){y==null||y();for(let l=e.length-1;l>=0;l--){let g=e[l];g&&(!g.slot.isConnected||!g.allowed())&&e.splice(l,1)}}},flush:S,clear(){e.length=0,u==null||u(),o=!1}}}var me="1consent";function yt(e){return typeof e=="object"&&e!==null&&"createPolicy"in e}var ye=e=>e,j;function _e(e,o){if(j===void 0){j=null;let i=Reflect.get(globalThis,"trustedTypes");if(yt(i))try{j=i.createPolicy(me,{createHTML:ye,createScript:ye,createScriptURL:ye})}catch(u){console.warn(`[1Consent] Allow the "${me}" Trusted Types policy: trusted-types ${me} \'allow-duplicates\'`,u)}}return j?j[e](o):o}function _t(e,o){Reflect.set(e,"src",_e("createScriptURL",o))}function We(e,o){Reflect.set(e,"text",_e("createScript",o))}function Ye(e,o,i){let u=o.toLowerCase();u==="src"?_t(e,i):u.startsWith("on")?Reflect.apply(e.setAttribute,e,[o,_e("createScript",i)]):e.setAttribute(o,i)}function St(...e){return arguments}(()=>{var ke,Le,ve,De,Me,Fe,Ve,Ge,$e,He;let e=window,o=document,i=["data-1c-service","data-1c-service-tag","data-1c-tag"],u="data-1c-category",y="data-1c-resolved",S="data-1c-once",l="1consent:config",g=33696e6,c=i.concat(u).map(t=>`template[${t}]:not([${y}])`).join(","),d=t=>typeof t=="object"&&t!==null&&!Array.isArray(t),C=t=>{let n=2166136261;for(let r=0;r<t.length;r++)n^=t.charCodeAt(r),n=n+((n<<1)+(n<<4)+(n<<7)+(n<<8)+(n<<24))>>>0;return n.toString(36)},O=t=>{var a;let n=t.services.map(s=>{var h,_,f;return`${s.id}\\0${(h=s.name)!=null?h:""}\\0${(_=s.tag)!=null?_:""}\\0${(f=s.categoryId)!=null?f:""}\\0${s.essential?1:0}${s.catalogServiceKey?`\\0k\\0${s.catalogServiceKey}`:""}${s.usSensitive?"\\x001":""}`}).sort(),r=((a=t.categories)!=null?a:[]).map(s=>`${s.id}\\0${s.name}\\0${s.essential?1:0}`).sort();return C(`s:${n.join("")}|c:${r.join("")}`)},E=((ke=o.currentScript)==null?void 0:ke.getAttribute("data-1c-app-id"))||"",I=((Le=o.currentScript)==null?void 0:Le.getAttribute("data-1c-framework-versions"))||"{}",Z={};try{Z=JSON.parse(I)}catch{}let m=e.__1CONSENT_CONFIG__,z=m==null?void 0:m.publicIdentity,Q=(ve=m==null?void 0:m.consentEpoch)!=null?ve:0,k=m==null?void 0:m.framework.type,L=m==null?void 0:m.machine,H=(De=m==null?void 0:m.languages)==null?void 0:De.primary,R=m!==void 0&&(m.browserStorageScope===void 0||ze(m.browserStorageScope))&&le(z)&&z.appId===E&&(k==="gdpr"||k==="tcf"||k==="us")&&(L==="P"||L==="S"||L==="D")&&typeof H=="string"&&H.length>0&&Number.isSafeInteger(Q)&&Q>=0,p=R?m:void 0,v=(Me=p==null?void 0:p.appId)!=null?Me:"",D=(Fe=p==null?void 0:p.framework.id)!=null?Fe:"",U=R&&k!=null?k:"",K=R&&L!=null?L:"",W=R&&H!=null?H:"",Se=R?z.appId:"",ee=R?z.frameworkId:"",Te=d(Z)?Z[ee]:void 0,M=typeof Te=="string"?Te:"",x=R?Q:-1,te=ge(p!=null?p:{}),Ee=JSON.stringify([te,v,D,Se,ee,U,K,W,M,x]),ne=!1,re=!1,oe,se,ie,be=!1,ce=()=>{var t,n;try{let r=e.__1CONSENT_CONFIG__;return ne||re||!r||v.length===0||D.length===0||x<0||r.appId!==v||ge(r)!==te||r.framework.id!==D||!le(r.publicIdentity)||r.publicIdentity.appId!==Se||r.publicIdentity.frameworkId!==ee||r.framework.type!==U||r.machine!==K||((t=r.languages)==null?void 0:t.primary)!==W||((n=r.consentEpoch)!=null?n:0)!==x||M.length===0?!1:((r!==oe||r.services!==se||r.categories!==ie)&&(oe=r,se=r.services,ie=r.categories,be=O(r)===M),be)}catch{return!1}},A=e.__1CONSENT_REACT_FASTPATH__;if(A){try{if(A.runtimeKey===Ee&&A.supportsPendingConsent===!0&&typeof A.updateConsent=="function"&&typeof A.promote=="function"&&ce()&&typeof A.reconcile=="function"&&A.reconcile())return}catch{}try{typeof A.destroy=="function"&&A.destroy()}catch{}e.__1CONSENT_REACT_FASTPATH__===A&&delete e.__1CONSENT_REACT_FASTPATH__}let b=null,T=null,F,he=!1,w,V=Ke(),Y,ae=()=>{},N=()=>ne||re?!1:ce()?!0:(re=!0,V.clear(),b=null,T=null,w==null||w.disconnect(),ae(),e.__1CONSENT_REACT_FASTPATH__===Y&&delete e.__1CONSENT_REACT_FASTPATH__,!1),Ae=new Set,Ie=t=>{if(!t||typeof t!="object")return!1;for(let n of Object.values(t))if(typeof n!="boolean")return!1;return!0},Je=()=>navigator.globalPrivacyControl===!0,qe=(t,n,r)=>{var f;if(!p||p.gtmConsent)return!1;let a=p.gcm;if(!a||n)return!0;let s=(f=a.dataLayerName)!=null?f:"dataLayer",h=Reflect.get(e,s);if(!Array.isArray(h))return!1;let _=Ue(p,a,t,r,!1);return h.push(St("consent","update",_)),e.__1cGcmSent=JSON.stringify([s,_]),!0};try{let t=localStorage.getItem(te);if(t&&v&&D&&M&&x>=0){let n=Date.now(),r=n+g,a=JSON.parse(t),s=d(a)&&d(a.apps)?a.apps[v]:void 0,h=d(s)?s.frameworks:void 0,_=d(h)?h[D]:void 0,f=d(_)?_.fastPath:void 0,G=d(_)?_.consent:void 0,pe=d(_)&&"consentEpoch"in _?_.consentEpoch:0,tt=d(_)&&_.type===U&&_.machine===K&&typeof pe=="number"&&Number.isSafeInteger(pe)&&pe>=x&&_.primaryLanguage===W,P=(p==null?void 0:p.framework.type)==="tcf"?(Ve=e.__1cTcf)==null?void 0:Ve.tcData:void 0,nt=(p==null?void 0:p.framework.type)!=="tcf"||d(G)&&typeof G.tcString=="string"&&(P==null?void 0:P.eventStatus)==="tcloaded"&&P.tcString===G.tcString;if(d(a)&&a.schemaVersion===1&&tt&&d(f)&&f.structuralVersion===M&&typeof f.consentEpoch=="number"&&Number.isSafeInteger(f.consentEpoch)&&f.consentEpoch>=x&&Number.isSafeInteger(n)&&n>=0&&Number.isSafeInteger(r)&&typeof f.expiresAt=="number"&&Number.isSafeInteger(f.expiresAt)&&f.expiresAt>=n&&f.expiresAt<=r&&Ie(f.services)&&nt&&!(f.gpcRevocable===!0&&Je())&&ce()&&qe(f.services,f.posture===!0,P!=null?P:void 0)){F=f.expiresAt,b=f.services,T=Ie(f.categories)?f.categories:{};let rt=f.services,B=d(G)?(Ge=G.gdprChoices)!=null?Ge:G.decisionChoices:void 0;for(let $ of($e=p==null?void 0:p.categories)!=null?$e:[]){let Be=((He=p==null?void 0:p.services)!=null?He:[]).filter(q=>q.categoryId===$.id&&!q.essential);!$.essential&&!(Be.length>0?Be.every(q=>rt[q.id]===!0):d(B)&&d(B.categories)&&Array.isArray(B.categoryOrder)&&B.categoryOrder.includes($.id)&&B.categories[$.id]===!0)&&(T[$.id]=T[$.name]=!1)}}}}catch{}let Xe=t=>{for(let n of i){let r=t.getAttribute(n);if(r!==null)return r}return t.getAttribute(u)},Ce=t=>{if(he||F!==void 0&&Date.now()>F)return!1;for(let r of i){let a=t.getAttribute(r);if(a!==null)return b!==null&&b[a]===!0}let n=t.getAttribute(u);return n!==null?T!==null&&T[n]===!0:!1},Ze=t=>{let n=o.createElement("script");for(let r of t.attributes)Ye(n,r.name,r.value);return t.src?t.hasAttribute("async")||(n.async=!1):We(n,t.text||""),n},J=t=>{if(!N()||t.hasAttribute(y)||!Ce(t))return!1;t.setAttribute(y,"");let n=t.getAttribute(S);if(n!==null){if(Ae.has(n))return!1;Ae.add(n)}let r=t.content.cloneNode(!0);return r instanceof DocumentFragment?(V.activate(r,a=>t.after(a),()=>t.isConnected&&N()&&Ce(t),Ze),!0):!1},de=t=>t instanceof HTMLTemplateElement,Oe=8,Qe=()=>new Promise(t=>{let n=e.scheduler;n!=null&&n.postTask?n.postTask(t,{priority:"user-visible"}):setTimeout(t,0)}),ue=t=>{if(!N())return[];let n=[];for(let s of t.querySelectorAll(c))de(s)&&n.push(s);let r=[],a=0;for(;a<n.length&&a<Oe;a++){let s=n[a];if(s&&J(s)){let h=Xe(s);h!==null&&r.push(h)}}return a<n.length&&(async()=>{for(;a<n.length;a++){a%Oe===0&&await Qe();let s=n[a];if(s)try{J(s)}catch{}}})(),r},we=!1,Ne=()=>N()?o.readyState!=="loading"?ue(o):(we||(we=!0,o.addEventListener("DOMContentLoaded",()=>ue(o),{once:!0})),[]):[];w=new MutationObserver(t=>{if(!(!N()||o.readyState==="loading"||b===null&&T===null))for(let n of t)for(let r of n.addedNodes)de(r)?J(r):r instanceof Element&&ue(r)}),w.observe(o.documentElement,{childList:!0,subtree:!0});let Re=()=>{oe=void 0,se=void 0,ie=void 0,N()},et=()=>{ne=!0,V.clear(),b=null,T=null,w==null||w.disconnect(),ae(),e.__1CONSENT_REACT_FASTPATH__===Y&&delete e.__1CONSENT_REACT_FASTPATH__},xe=(t,n,r,a=!1)=>{if(N()){he=a,V.setPaused(a),F!==void 0&&Date.now()>F&&(b=null,T=null),r!==void 0&&(F=r===0?void 0:r),b=b||{},T=T||{};for(let s of Object.keys(t))b[s]=t[s]===!0;if(n)for(let s of Object.keys(n))T[s]=n[s]===!0;V.recheck()}},Pe=()=>(V.flush(),Ne());Y={appId:v,frameworkId:D,frameworkType:U,machine:K,primaryLanguage:W,structuralVersion:M,consentEpoch:x,runtimeKey:Ee,apply(t,n){return xe(t,n),Pe()},supportsPendingConsent:!0,updateConsent:xe,promote:Pe,resolve(t){return t!==null&&de(t)?J(t):!1},reconcile:N,destroy:et},e.__1CONSENT_REACT_FASTPATH__=Y,e.addEventListener(l,Re),ae=()=>e.removeEventListener(l,Re),(b!==null||T!==null)&&Ne()})();})();';

// ../../shared/dist/trusted-types.js
var ONECONSENT_TRUSTED_TYPES_POLICY = "1consent";
function isTrustedTypesFactory(value) {
  return typeof value === "object" && value !== null && "createPolicy" in value;
}
var pass = (input) => input;
var policy;
function trusted(kind, input) {
  if (policy === void 0) {
    policy = null;
    const types = Reflect.get(globalThis, "trustedTypes");
    if (isTrustedTypesFactory(types)) {
      try {
        policy = types.createPolicy(ONECONSENT_TRUSTED_TYPES_POLICY, {
          createHTML: pass,
          createScript: pass,
          createScriptURL: pass
        });
      } catch (error) {
        console.warn(`[1Consent] Allow the "${ONECONSENT_TRUSTED_TYPES_POLICY}" Trusted Types policy: trusted-types ${ONECONSENT_TRUSTED_TYPES_POLICY} 'allow-duplicates'`, error);
      }
    }
  }
  return policy ? policy[kind](input) : input;
}
function setScriptSource(script, url) {
  Reflect.set(script, "src", trusted("createScriptURL", url));
}
function setScriptText(script, text) {
  Reflect.set(script, "text", trusted("createScript", text));
}
function isTrustedHTML(value) {
  const types = Reflect.get(globalThis, "trustedTypes");
  return isTrustedTypesFactory(types) && types.isHTML(value);
}
function trustedHTML(markup) {
  return trusted("createHTML", markup);
}

// src/client-scripts.ts
function setNonce(script, nonce) {
  if (nonce) script.nonce = nonce;
}
function findLoader(cmpSrc) {
  const target = new URL(cmpSrc, document.baseURI);
  for (const script of document.scripts) {
    if (!script.src) continue;
    const source = new URL(script.src);
    if (source.origin === target.origin && source.pathname === target.pathname) return script;
  }
  return void 0;
}
function insertEngine({ appId, frameworkVersions, nonce }) {
  const script = document.createElement("script");
  script.setAttribute("data-1c-react-fastpath", "");
  script.setAttribute("data-1c-app-id", appId);
  script.setAttribute("data-1c-framework-versions", frameworkVersions);
  setNonce(script, nonce);
  setScriptText(script, REACT_FASTPATH_SOURCE);
  document.head.appendChild(script);
  script.remove();
}
function mountClientScripts(options) {
  try {
    return startClientScripts(options);
  } catch (error) {
    console.error("[1Consent] OneConsentProvider could not load the CMP.", error);
    return () => void 0;
  }
}
function startClientScripts(options) {
  const win = window;
  if (win.__1CONSENT_CONFIG__ !== void 0) {
    insertEngine(options);
    return () => void 0;
  }
  const { cmpSrc, nonce } = options;
  let loader = cmpSrc === void 0 ? void 0 : findLoader(cmpSrc);
  const stop = () => {
    window.removeEventListener(RUNTIME_CONFIG_EVENT, start);
    loader?.removeEventListener("load", start);
  };
  function start() {
    if (win.__1CONSENT_CONFIG__ === void 0) return;
    stop();
    queueMicrotask(() => {
      try {
        insertEngine(options);
      } catch (error) {
        console.error(
          "[1Consent] OneConsentProvider could not start the consent engine.",
          error
        );
      }
    });
  }
  window.addEventListener(RUNTIME_CONFIG_EVENT, start);
  if (cmpSrc !== void 0 && loader === void 0) {
    loader = document.createElement("script");
    setScriptSource(loader, cmpSrc);
    setNonce(loader, nonce);
    document.head.appendChild(loader);
  }
  loader?.addEventListener("load", start);
  return stop;
}

// ../../shared/dist/public-package-urls.js
var PUBLIC_PACKAGE_SERVICE_URLS = {
  local: {
    mcp: "https://mcp.1consent.local",
    dashboard: "https://dashboard.1consent.local",
    cmpApi: "https://cmp.1consent.local",
    cmpBootstrap: "https://web.cmp.1consent.local"
  },
  develop: {
    mcp: "https://mcp.1consent.dev",
    dashboard: "https://dashboard.1consent.dev",
    cmpApi: "https://cmp.1consent.dev",
    cmpBootstrap: "https://web.cmp.1consent.dev"
  },
  production: {
    mcp: "https://mcp.1consent.app",
    dashboard: "https://dashboard.1consent.app",
    cmpApi: "https://cmp.1consent.app",
    cmpBootstrap: "https://web.cmp.1consent.app"
  }
};
function detectPublicPackageEnvironment() {
  const explicit = (typeof process !== "undefined" && (process.env?.APP_ENV || process.env?.NEXT_PUBLIC_APP_ENV) || "").toLowerCase();
  if (explicit === "local" || explicit === "develop" || explicit === "production") {
    return explicit;
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) {
      return "local";
    }
    if (host === "1consent.dev" || host.endsWith(".1consent.dev") || host.includes("develop") || host.includes("preview")) {
      return "develop";
    }
    return "production";
  }
  const nodeEnv = process.env?.NODE_ENV;
  if (nodeEnv === "development" || nodeEnv === "test")
    return "local";
  if (process.env?.VERCEL_ENV === "preview")
    return "develop";
  return "production";
}
function getPublicPackageServiceUrls(env) {
  return PUBLIC_PACKAGE_SERVICE_URLS[env ?? detectPublicPackageEnvironment()];
}
var PUBLISH_STAGE_SUFFIX = {
  preview: "preview.js",
  live: "js",
  staging: "staging.js"
};
var MANUAL_CMP_BOOTSTRAP_PREFIX = "/manual/id/";
function getCmpScriptUrl(appId, opts = {}) {
  const stage = opts.stage ?? "live";
  if (opts.frameworkId && stage !== "preview") {
    throw new Error("Framework override is available in Preview only");
  }
  const urls = getPublicPackageServiceUrls(opts.env);
  const baseUrl = stage === "preview" ? urls.cmpApi : opts.edge === false ? urls.cmpApi : urls.cmpBootstrap;
  const path = opts.manualBlocking ? MANUAL_CMP_BOOTSTRAP_PREFIX : "/id/";
  const base = `${baseUrl}${path}${appId}.${PUBLISH_STAGE_SUFFIX[stage]}`;
  return opts.frameworkId ? `${base}?frameworkId=${opts.frameworkId}` : base;
}

// src/provider.tsx
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function resolveEnvAppId() {
  if (typeof process === "undefined" || !process?.env) return void 0;
  return process.env.NEXT_PUBLIC_1CONSENT_APP_ID;
}
function resolveProviderSources({
  appId,
  fastPathVersions,
  cmpSrc,
  // Auto-detection maps a customer's NODE_ENV=development to 1Consent's
  // internal "local" zone (unreachable outside our stack) — default to
  // production and let internal setups override explicitly.
  environment = "production",
  loadCmp = true
}) {
  const resolvedAppId = appId ?? resolveEnvAppId();
  const resolvedCmpSrc = cmpSrc ?? (resolvedAppId !== void 0 ? getCmpScriptUrl(resolvedAppId, { env: environment }) : void 0);
  if (loadCmp && resolvedCmpSrc === void 0) {
    throw new Error(
      "[1Consent] Missing App ID: pass the `appId` prop to <OneConsentProvider> or set the NEXT_PUBLIC_1CONSENT_APP_ID environment variable."
    );
  }
  return {
    appId: resolvedAppId ?? "",
    cmpSrc: loadCmp ? resolvedCmpSrc : void 0,
    frameworkVersions: JSON.stringify(fastPathVersions ?? {})
  };
}
function OneConsentProvider(props) {
  const { appId, cmpSrc, frameworkVersions } = resolveProviderSources(props);
  const { nonce, children } = props;
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    cmpSrc !== void 0 && /* @__PURE__ */ jsx("script", { src: cmpSrc, nonce }),
    /* @__PURE__ */ jsx(
      "script",
      {
        "data-1c-react-fastpath": "",
        "data-1c-app-id": appId,
        "data-1c-framework-versions": frameworkVersions,
        nonce,
        children: REACT_FASTPATH_SOURCE
      }
    ),
    children
  ] });
}

// src/client-provider.tsx
import { jsx as jsx2 } from "react/jsx-runtime";
var subscribeNever = () => () => void 0;
function OneConsentProvider2(props) {
  const rendering = useSyncExternalStore(
    subscribeNever,
    () => "client",
    () => "server-html"
  );
  const [scriptsFrom] = useState(rendering);
  const { appId, cmpSrc, frameworkVersions } = resolveProviderSources(props);
  const { nonce } = props;
  useLayoutEffect(() => {
    if (scriptsFrom === "server-html") return;
    return mountClientScripts({ appId, cmpSrc, frameworkVersions, nonce });
  }, [scriptsFrom, appId, cmpSrc, frameworkVersions, nonce]);
  if (scriptsFrom === "server-html") return /* @__PURE__ */ jsx2(OneConsentProvider, { ...props });
  return props.children;
}

// ../../contracts/dist/browser-storage.js
var BROWSER_STORAGE_KEY = "1consent";
function browserStorageKey(config) {
  return config.browserStorageScope ?? BROWSER_STORAGE_KEY;
}
var BROWSER_STORAGE_SCHEMA_VERSION = 1;
function emptyBrowserStore() {
  return { schemaVersion: BROWSER_STORAGE_SCHEMA_VERSION, apps: {} };
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isOneConsentBrowserStore(value) {
  return isRecord(value) && value.schemaVersion === BROWSER_STORAGE_SCHEMA_VERSION && isRecord(value.apps);
}
function parseBrowserStore(raw) {
  if (!raw)
    return emptyBrowserStore();
  try {
    const value = JSON.parse(raw);
    return isOneConsentBrowserStore(value) ? value : emptyBrowserStore();
  } catch {
    return emptyBrowserStore();
  }
}
function isBooleanRecord(value) {
  if (!isRecord(value))
    return false;
  return Object.values(value).every((entry) => typeof entry === "boolean");
}
function isBrowserFastPathState(value) {
  if (!isRecord(value))
    return false;
  return typeof value.structuralVersion === "string" && typeof value.consentEpoch === "number" && Number.isSafeInteger(value.consentEpoch) && value.consentEpoch >= 0 && typeof value.expiresAt === "number" && Number.isSafeInteger(value.expiresAt) && value.expiresAt >= 0 && isBooleanRecord(value.services) && isBooleanRecord(value.categories) && (value.decisionIntegrity === void 0 || typeof value.decisionIntegrity === "string") && (value.tcfCmpId === void 0 || typeof value.tcfCmpId === "number" && Number.isSafeInteger(value.tcfCmpId) && value.tcfCmpId >= 0 && value.tcfCmpId <= 4095) && (value.tcfValidationVersion === void 0 || typeof value.tcfValidationVersion === "number" && Number.isSafeInteger(value.tcfValidationVersion) && value.tcfValidationVersion > 0) && (value.tcfDisclosedVendorKey === void 0 || typeof value.tcfDisclosedVendorKey === "string" && /^(?:[1-9]\d*(?:,[1-9]\d*)*)?$/.test(value.tcfDisclosedVendorKey)) && (value.tcfApiDataIntegrity === void 0 || typeof value.tcfApiDataIntegrity === "string") && (value.gpcRevocable === void 0 || value.gpcRevocable === true) && (value.posture === void 0 || value.posture === true);
}
function isFreshBrowserFastPathState(value, now = Date.now()) {
  if (!isBrowserFastPathState(value))
    return false;
  return isConsentExpiryFresh(value.expiresAt, now);
}

// src/one-consent.tsx
import { useMemo } from "react";

// src/serialize.ts
import { Children, isValidElement } from "react";
var VOID_ELEMENTS = /* @__PURE__ */ new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr"
]);
var RAW_TEXT_ELEMENTS = /* @__PURE__ */ new Set(["script", "style"]);
var SKIPPED_PROPS = /* @__PURE__ */ new Set(["children", "key", "ref", "dangerouslySetInnerHTML"]);
var PROP_TO_ATTR = {
  className: "class",
  htmlFor: "for",
  acceptCharset: "accept-charset",
  httpEquiv: "http-equiv"
};
var UNITLESS_STYLE_PROPS = /* @__PURE__ */ new Set([
  "animationIterationCount",
  "aspectRatio",
  "columnCount",
  "columns",
  "flex",
  "flexGrow",
  "flexShrink",
  "fontWeight",
  "gridArea",
  "gridColumn",
  "gridColumnEnd",
  "gridColumnStart",
  "gridRow",
  "gridRowEnd",
  "gridRowStart",
  "lineClamp",
  "lineHeight",
  "opacity",
  "order",
  "orphans",
  "scale",
  "tabSize",
  "widows",
  "zIndex",
  "zoom"
]);
var VALID_ATTR_NAME = /^[a-zA-Z_][a-zA-Z0-9_:.-]*$/;
function escapeText(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttribute(value) {
  return escapeText(value).replace(/"/g, "&quot;");
}
function attributeName(prop) {
  const mapped = PROP_TO_ATTR[prop];
  if (mapped) return mapped;
  return prop.toLowerCase();
}
function serializeStyle(style) {
  const declarations = [];
  for (const [prop, value] of Object.entries(style)) {
    if (value === null || value === void 0 || value === "") continue;
    const cssProp = prop.startsWith("--") ? prop : prop.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
    const css = typeof value === "number" && value !== 0 && !UNITLESS_STYLE_PROPS.has(prop) ? `${value}px` : String(value);
    declarations.push(`${cssProp}:${css}`);
  }
  return declarations.join(";");
}
function isPlainObject(x) {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}
function serializeProps(tag, props) {
  let html = "";
  for (const [prop, value] of Object.entries(props)) {
    if (SKIPPED_PROPS.has(prop)) continue;
    if (value === null || value === void 0 || value === false) continue;
    if (typeof value === "function") {
      throw new Error(
        `[1Consent] <OneConsent> children cannot carry event handlers or function props (found "${prop}" on <${tag}>). Consent-gated content is inert HTML \u2014 attach behavior inside the script itself.`
      );
    }
    if (prop === "style") {
      if (!isPlainObject(value)) continue;
      const css = serializeStyle(value);
      if (css) html += ` style="${escapeAttribute(css)}"`;
      continue;
    }
    const attr = attributeName(prop);
    if (!VALID_ATTR_NAME.test(attr)) {
      throw new Error(
        `[1Consent] Invalid attribute name "${prop}" on <${tag}> inside <OneConsent> \u2014 attribute names must match ${String(VALID_ATTR_NAME)}.`
      );
    }
    if (value === true) {
      html += ` ${attr}`;
    } else {
      html += ` ${attr}="${escapeAttribute(String(value))}"`;
    }
  }
  return html;
}
function serializeNode(node, rawText, rawHTML) {
  if (node === null || node === void 0 || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") {
    const text = String(node);
    if (rawText) {
      if (/<\/(script|style)/i.test(text)) {
        throw new Error(
          "[1Consent] Inline script/style content must not contain a closing `</script>`/`</style>` sequence \u2014 split or escape it (e.g. `<\\/script>`)."
        );
      }
      return text;
    }
    return escapeText(text);
  }
  if (Array.isArray(node)) {
    return node.map((child) => serializeNode(child, rawText, rawHTML)).join("");
  }
  if (isValidElement(node)) {
    const { type } = node;
    if (typeof type !== "string") {
      throw new Error(
        "[1Consent] <OneConsent> children must be plain HTML elements (<script>, <iframe>, <img>, \u2026). Component children cannot be gated as inert HTML \u2014 wrap the component's own output instead."
      );
    }
    const props = isPlainObject(node.props) ? node.props : {};
    const tag = type.toLowerCase();
    let html = `<${tag}${serializeProps(tag, props)}>`;
    if (VOID_ELEMENTS.has(tag)) return html;
    const innerHtml = props.dangerouslySetInnerHTML;
    const raw = isPlainObject(innerHtml) ? innerHtml.__html : void 0;
    if (typeof raw === "string" || isTrustedHTML(raw)) {
      html += String(raw);
      rawHTML.push(raw);
    } else if ("children" in props && props.children !== void 0) {
      if (!isReactNode(props.children)) {
        throw new Error(
          `[1Consent] Unsupported children on <${tag}> inside <OneConsent> \u2014 expected plain HTML, text, or arrays thereof.`
        );
      }
      html += serializeNode(props.children, RAW_TEXT_ELEMENTS.has(tag), rawHTML);
    }
    return `${html}</${tag}>`;
  }
  throw new Error("[1Consent] Unsupported child in <OneConsent> \u2014 expected plain HTML.");
}
function isReactNode(x) {
  return x === null || x === void 0 || typeof x === "string" || typeof x === "number" || typeof x === "boolean" || Array.isArray(x) || isValidElement(x);
}
function serializeChildren(children, rawHTML = []) {
  return Children.toArray(children).map((child) => serializeNode(child, false, rawHTML)).join("");
}

// src/one-consent.tsx
import { jsx as jsx3 } from "react/jsx-runtime";
var SERVICE_ATTR = SERVICE_TEMPLATE_ATTRS[0] ?? "data-1c-service";
function OneConsent(props) {
  const { nonce, children } = props;
  const attr = props.service !== void 0 ? SERVICE_ATTR : CATEGORY_TEMPLATE_ATTR;
  const key = props.service !== void 0 ? props.service : props.category;
  if (typeof key !== "string" || key.length === 0) {
    throw new Error(
      "[1Consent] <OneConsent> requires a non-empty `service` or `category` prop."
    );
  }
  const rawHTML = [];
  const content = serializeChildren(children, rawHTML);
  const rawTrusted = rawHTML.every(isTrustedHTML);
  if (/<\/template/i.test(content)) {
    throw new Error(
      "[1Consent] <OneConsent> children must not contain a nested `</template>`."
    );
  }
  const onceAttr = props.once ? ` ${ONCE_TEMPLATE_ATTR}="${fnv1a36(`${attr}=${key}|${content}`)}"` : "";
  const nonceAttr = nonce ? ` nonce="${escapeAttribute(nonce)}"` : "";
  const html = `<template ${attr}="${escapeAttribute(key)}"${onceAttr}>${content}</template><script${nonceAttr}>window.__1CONSENT_REACT_FASTPATH__&&window.__1CONSENT_REACT_FASTPATH__.resolve(document.currentScript.previousElementSibling);</script>`;
  const markup = useMemo(() => rawTrusted ? trustedHTML(html) : html, [html, rawTrusted]);
  return /* @__PURE__ */ jsx3(
    "div",
    {
      "data-1c-slot": "",
      style: { display: "contents" },
      suppressHydrationWarning: true,
      dangerouslySetInnerHTML: { __html: markup }
    }
  );
}

// src/use-consent.ts
import { useEffect, useState as useState2 } from "react";
function getLoadedEngine() {
  if (typeof window === "undefined") return void 0;
  const controller = window.__1consent;
  if (!controller || typeof controller !== "object" || !("engine" in controller)) {
    return void 0;
  }
  const engine = controller.engine;
  if (!engine || typeof engine !== "object" || !("getEnforcementConsentState" in engine) || typeof engine.getEnforcementConsentState !== "function") {
    return void 0;
  }
  const read = engine.getEnforcementConsentState;
  return { getEnforcementConsentState: () => read.call(engine) };
}
var liveVersion;
function liveStructuralVersion(config) {
  if (liveVersion?.services !== config.services || liveVersion.categories !== config.categories) {
    liveVersion = {
      services: config.services,
      categories: config.categories,
      version: computeStructuralVersion(config.services, config.categories)
    };
  }
  return liveVersion.version;
}
function stampedStructuralVersion(config, liveEpoch) {
  const api = window.__1CONSENT_REACT_FASTPATH__;
  if (!api?.appId || !api.frameworkId || !api.structuralVersion || api.appId !== config.appId || api.frameworkId !== config.framework.id || api.consentEpoch !== liveEpoch) {
    return void 0;
  }
  return api.structuralVersion;
}
function readMirrorConsent(key) {
  try {
    const fastPathWindow = window;
    const config = fastPathWindow.__1CONSENT_CONFIG__;
    const liveEpoch = config?.consentEpoch ?? 0;
    if (!config || !Number.isSafeInteger(liveEpoch) || liveEpoch < 0 || config.languages.primary.length === 0) {
      return false;
    }
    const cmpLoaded = getLoadedEngine() !== void 0;
    const structuralVersion = cmpLoaded ? liveStructuralVersion(config) : stampedStructuralVersion(config, liveEpoch);
    if (!structuralVersion) return false;
    const root = parseBrowserStore(localStorage.getItem(browserStorageKey(config)));
    const framework = root.apps[config.appId]?.frameworks[config.framework.id];
    if (!framework || framework.type !== config.framework.type || framework.machine !== config.machine || (framework.consentEpoch ?? 0) < liveEpoch || framework.primaryLanguage !== config.languages.primary) {
      return false;
    }
    if (config.framework.type === "tcf") {
      const tcString = framework.consent?.tcString;
      const tcData = fastPathWindow.__1cTcf?.tcData;
      if (typeof tcString !== "string" || tcData?.tcString !== tcString || tcData.eventStatus !== "tcloaded" && tcData.eventStatus !== "useractioncomplete") {
        return false;
      }
    }
    const fastPath = framework.fastPath;
    if (!isFreshBrowserFastPathState(fastPath)) return false;
    if (fastPath.structuralVersion !== structuralVersion) return false;
    if (fastPath.consentEpoch < liveEpoch) return false;
    if (fastPath.gpcRevocable === true && hasGpcSignal()) return false;
    const choices = framework.consent?.gdprChoices ?? framework.consent?.decisionChoices;
    const decided = {};
    for (const id of choices?.categoryOrder ?? [])
      decided[id] = choices?.categories[id] === true;
    return fastPath.services[key] === true || fastPath.categories[key] === true && config.categories.every(
      (category) => category.id !== key && category.name !== key || isCategoryGranted(category, config.services, fastPath.services, decided)
    );
  } catch {
    return false;
  }
}
function isConsentEventBus(x) {
  if (!x || typeof x !== "object") return false;
  if (!("on" in x) || typeof x.on !== "function") return false;
  if ("off" in x && x.off !== void 0 && typeof x.off !== "function") return false;
  return true;
}
function getBus() {
  if (typeof window === "undefined") return void 0;
  const controller = window.__1consent;
  if (!controller || typeof controller !== "object") return void 0;
  if (!("bus" in controller)) return void 0;
  return isConsentEventBus(controller.bus) ? controller.bus : void 0;
}
function isBooleanRecord2(value) {
  return typeof value === "object" && value !== null && Object.values(value).every((entry) => typeof entry === "boolean");
}
function getLiveConsentState() {
  const state = getLoadedEngine()?.getEnforcementConsentState();
  if (!state || typeof state !== "object" || !("categories" in state) || !("services" in state)) {
    return void 0;
  }
  return isBooleanRecord2(state.categories) && isBooleanRecord2(state.services) ? { categories: state.categories, services: state.services } : void 0;
}
function readLiveConsent(key) {
  try {
    const fastPathWindow = window;
    const config = fastPathWindow.__1CONSENT_CONFIG__;
    const state = getLiveConsentState();
    if (!config || !state) return void 0;
    const aliases = buildConsentAliasMaps(
      config.services,
      config.categories,
      state.services,
      state.categories
    );
    return aliases.services[key] === true || aliases.categories[key] === true;
  } catch {
    return void 0;
  }
}
var busWaiters = /* @__PURE__ */ new Set();
var busPoller;
function whenBusAvailable(listener) {
  const bus = getBus();
  if (bus) {
    listener(bus);
    return () => void 0;
  }
  busWaiters.add(listener);
  if (busPoller === void 0) {
    busPoller = setInterval(() => {
      const found = getBus();
      if (!found) return;
      clearInterval(busPoller);
      busPoller = void 0;
      for (const waiter of busWaiters) waiter(found);
      busWaiters.clear();
    }, 250);
  }
  return () => {
    busWaiters.delete(listener);
    if (busWaiters.size === 0 && busPoller !== void 0) {
      clearInterval(busPoller);
      busPoller = void 0;
    }
  };
}
function useConsent(key) {
  const [granted, setGranted] = useState2(false);
  useEffect(() => {
    setGranted(readMirrorConsent(key));
    let disposed = false;
    let attached = null;
    const cancelWait = whenBusAvailable((bus) => {
      if (disposed) return;
      const afterListeners = (read) => () => {
        queueMicrotask(() => {
          if (!disposed) setGranted(read());
        });
      };
      const mirrorHandler = afterListeners(() => readMirrorConsent(key));
      const externalHandler = afterListeners(
        () => readLiveConsent(key) ?? readMirrorConsent(key)
      );
      bus.on("consent:changed", mirrorHandler);
      bus.on("consent:saved", mirrorHandler);
      bus.on("consent:external", externalHandler);
      attached = { bus, mirrorHandler, externalHandler };
      mirrorHandler();
    });
    return () => {
      disposed = true;
      cancelWait();
      if (attached?.bus.off) {
        attached.bus.off("consent:changed", attached.mirrorHandler);
        attached.bus.off("consent:saved", attached.mirrorHandler);
        attached.bus.off("consent:external", attached.externalHandler);
      }
    };
  }, [key]);
  return granted;
}
export {
  OneConsent,
  OneConsentProvider2 as OneConsentProvider,
  useConsent
};
