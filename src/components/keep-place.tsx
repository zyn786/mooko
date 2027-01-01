/**
 * Reloading keeps the guest where they were. The browser tries this itself, but pages arrive in
 * parts: it gives up while only the loading screen is there, and lands at the top. This inline script
 * (before paint) notes the position when the page goes away, and after a reload returns to it in the
 * same frame the content makes the page tall enough. Any scroll, tap or key by the guest ends it.
 *
 * A reload also skips the entrance animations (html[data-reload]): the page was already on screen.
 *
 * It also turns on smooth scrolling (html[data-smooth], globals.css) from the first tap or key: while
 * loading, it made the page slide to its place, and stop half way.
 */
const KEY = "mooko-place"
const GIVE_UP_MS = 4000

const script = `(function(){
var d=document.documentElement,here=function(){return location.pathname+location.search};
["pointerdown","keydown"].forEach(function(e){addEventListener(e,function(){d.dataset.smooth=""},{once:true,capture:true,passive:true})});
addEventListener("pagehide",function(){try{sessionStorage.setItem("${KEY}",JSON.stringify([here(),Math.round(scrollY)]))}catch(e){}});
try{
var nav=performance.getEntriesByType("navigation")[0];
if(!nav||nav.type!=="reload")return;
d.dataset.reload="";
var saved=JSON.parse(sessionStorage.getItem("${KEY}")||"null");
if(!saved||saved[0]!==here()||!(saved[1]>0)||!window.ResizeObserver)return;
var y=saved[1],ends=["wheel","touchstart","pointerdown","keydown"],watch=new ResizeObserver(go);
function stop(){watch.disconnect();clearTimeout(timer);ends.forEach(function(e){removeEventListener(e,stop,true)})}
function go(){if(d.scrollHeight-innerHeight>=y){scrollTo({top:y,behavior:"instant"});if(document.readyState==="complete")stop()}}
var timer=setTimeout(stop,${GIVE_UP_MS});
ends.forEach(function(e){addEventListener(e,stop,{capture:true,passive:true})});
addEventListener("load",function(){requestAnimationFrame(go)},{once:true});
watch.observe(document.body);
}catch(e){}
})()`

/** First in <body>. */
export function KeepPlace() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />
}
