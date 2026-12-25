/**
 * Google Analytics 4, loaded with privacy defaults:
 * - anonymous usage only: no ads storage, no Google signals, no ad personalisation, anywhere;
 * - analytics cookies off by default in the EEA, UK and Switzerland (consent mode: cookieless pings);
 * - not loaded at all when the browser sends Global Privacy Control or Do Not Track,
 *   or when the visitor turned it off in Settings (localStorage "firstjobkit:analytics" = false).
 * Nothing typed into a tool is ever sent: tools keep their data in the page, not in URLs.
 */
const CONSENT_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL",
  "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
];

export const ANALYTICS_OPT_KEY = "firstjobkit:analytics";

/**
 * The inline <head> script: decides whether to load gtag.js, then configures it. Calls queue in
 * dataLayer at once (the page view included); gtag.js itself (about 190 KB) is fetched only after the
 * page has loaded and the browser is idle, or at the first tap, key or scroll, so it never competes
 * with the page's own files.
 */
export function analyticsScript(id: string): string {
  const denied = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  return `(function(){try{
var n=navigator,w=window;
if(n.globalPrivacyControl===true||n.doNotTrack==="1"||w.doNotTrack==="1")return;
if(localStorage.getItem(${JSON.stringify(ANALYTICS_OPT_KEY)})==="false")return;
w.dataLayer=w.dataLayer||[];function gtag(){w.dataLayer.push(arguments);}w.gtag=gtag;
gtag("consent","default",${JSON.stringify({ ...denied, analytics_storage: "denied", region: CONSENT_REGIONS })});
gtag("consent","default",${JSON.stringify({ ...denied, analytics_storage: "granted" })});
gtag("set",{allow_google_signals:false,allow_ad_personalization_signals:false});
gtag("js",new Date());gtag("config",${JSON.stringify(id)});
var done=false;function load(){if(done)return;done=true;
var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(${JSON.stringify(id)});
document.head.appendChild(s);}
function idle(){if(w.requestIdleCallback)w.requestIdleCallback(load,{timeout:3000});else setTimeout(load,1500);}
if(document.readyState==="complete")idle();else w.addEventListener("load",idle,{once:true});
["pointerdown","keydown","scroll"].forEach(function(e){w.addEventListener(e,load,{once:true,passive:true});});
}catch(e){}})();`;
}

/** Counts a click on a feature, never what it was about. Does nothing when analytics is off. */
export function countClick(event: string, detail: Record<string, string>): void {
  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  w.gtag?.("event", event, detail);
}
