
(function(){
"use strict";
var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---- view router: every button opens its own page/section view ---- */
var views = {};
document.querySelectorAll("[data-view]").forEach(function(v){ views[v.getAttribute("data-view")] = v; });
var menuPanel = document.getElementById("menuPanel");
var menuBtn = document.getElementById("menuBtn");
function closeMenu(){ menuPanel.classList.remove("open"); menuBtn.setAttribute("aria-expanded","false"); menuBtn.textContent = "Menu ☰"; }
var dropdowns=Array.prototype.slice.call(document.querySelectorAll(".dropdown"));
function closeDropdowns(suppress){
  dropdowns.forEach(function(d){
    d.classList.remove("open");
    if(suppress) d.classList.add("suppress");
    d.querySelector(".drop-btn").setAttribute("aria-expanded","false");
  });
}
dropdowns.forEach(function(d){
  var btn=d.querySelector(".drop-btn");
  btn.addEventListener("click",function(){
    var wasOpen=d.classList.contains("open");
    closeDropdowns(false); d.classList.remove("suppress");
    if(!wasOpen){ d.classList.add("open"); btn.setAttribute("aria-expanded","true"); }
  });
  d.addEventListener("mouseleave",function(){ d.classList.remove("suppress"); });
});
document.addEventListener("click",function(e){
  if(!dropdowns.some(function(d){ return d.contains(e.target); })) closeDropdowns(false);
});
menuBtn.addEventListener("click", function(){
  var open = menuPanel.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  menuBtn.textContent = open ? "Close ✕" : "Menu ☰";
});
var titles={
  home:"Distribution Desk: Buyers, product signups & new markets",
  signups:"Product Signups | Distribution Desk",
  "b2b-growth":"B2B Buyers & New Markets | Distribution Desk",
  "ai-solutions":"AI Solutions | Distribution Desk",
  how:"How it works | Distribution Desk",
  portfolio:"Portfolio | Distribution Desk",
  signals:"Live Signals | Distribution Desk",
  "after-signup":"What You Get After You Sign Up | Distribution Desk",
  roi:"ROI Calculator | Distribution Desk",
  "ai-search":"AI Search Check | Distribution Desk",
  pricing:"Pricing | Distribution Desk",
  fit:"Fit check | Distribution Desk",
  commission:"Why not commission | Distribution Desk",
  faq:"FAQ | Distribution Desk",
  apply:"Apply | Distribution Desk",
  terms:"Terms | Distribution Desk",
  privacy:"Privacy | Distribution Desk",
  welcome:"Welcome | Distribution Desk"
};
/* ---- back / forward: every history entry remembers where you left it,
   so Back (phone or browser) returns to the exact spot on the homepage
   or any other page, and Forward returns to where you left that page ---- */
try{ if("scrollRestoration" in history) history.scrollRestoration="manual"; }catch(e){}
var navSeq=0;
var navStack=[];      /* entries {id, name, scrollY}, mirroring browser history */
var navIndex=-1;
var currentEntry=null;
function entryState(entry){ return {dd:1, id:entry.id, name:entry.name, scrollY:entry.scrollY}; }
function saveScroll(persist){
  if(!currentEntry) return;
  currentEntry.scrollY = window.scrollY || window.pageYOffset || 0;
  if(persist){ try{ history.replaceState(entryState(currentEntry), ""); }catch(e){} }
}
/* keep the current entry's position fresh while scrolling, and persist it
   into the history entry (throttled) so it survives even a reload */
var scrollSaveTimer=null;
window.addEventListener("scroll", function(){
  if(!currentEntry) return;
  currentEntry.scrollY = window.scrollY || window.pageYOffset || 0;
  if(scrollSaveTimer) return;
  scrollSaveTimer=setTimeout(function(){ scrollSaveTimer=null; saveScroll(true); }, 400);
}, {passive:true});
window.addEventListener("pagehide", function(){ saveScroll(true); });
document.addEventListener("visibilitychange", function(){
  if(document.visibilityState==="hidden") saveScroll(true);
});
function restoreScroll(entry){
  var y = entry ? (entry.scrollY || 0) : 0;
  window.scrollTo(0, y);
  /* once more next frame: a view that renders as it opens (signal / case
     detail) can change the page height under the first attempt */
  requestAnimationFrame(function(){
    if(currentEntry===entry) window.scrollTo(0, y);
  });
}
function show(name, push, entry){
  var route=name, view=name;
  if(name.indexOf("signal-")===0){ view="signal"; if(window.__openSignal) window.__openSignal(name.slice(7)); }
  if(name.indexOf("case-")===0){ view="case"; route="portfolio"; if(window.__openCase) window.__openCase(name.slice(5)); }
  if(name==="portfolio") view="team";
  if(name==="team"){ route="portfolio"; view="team"; }
  if(name==="apply") view="contact";
  if(name==="contact"){ route="apply"; view="contact"; }
  if(name==="marketplaces"){ route="signups"; view="signups"; }
  if(name==="dashboard" || name==="portal" || name==="after-signup"){ route="welcome"; view="welcome"; }
  if(!views[view]){ route="home"; view="home"; }
  Object.keys(views).forEach(function(k){ views[k].classList.toggle("active", k === view); });
  document.querySelectorAll("[data-route]").forEach(function(a){
    var on = a.getAttribute("data-route") === route;
    a.classList.toggle("on", on);
    if(on) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current");
  });
  document.title = titles[route] || (view==="signal" ? "Live Signal | Distribution Desk" : titles.home);
  document.querySelectorAll("video").forEach(function(v){ v.pause(); });
  closeMenu();
  closeDropdowns(true);
  var hashName = (view==="signal" || view==="case") ? name : route;
  if(push !== false){
    /* a fresh navigation: remember exactly where this page was left,
       then open the new page at its top. Always a new history entry ,
       even re-tapping the current page, so Back returns to the spot
       you tapped from instead of leaving the site. */
    saveScroll(true);
    var fresh = {id:++navSeq, name:hashName, scrollY:0};
    navStack = navStack.slice(0, navIndex+1);
    navStack.push(fresh);
    navIndex = navStack.length-1;
    currentEntry = fresh;
    try{ history.pushState(entryState(fresh), "", "#" + hashName); }
    catch(e){ location.hash = hashName; }
    window.scrollTo(0,0);
    var head = views[view].querySelector("h1,h2");
    if(head){ head.setAttribute("tabindex","-1"); head.focus({preventScroll:true}); }
  } else {
    /* Back / Forward / first load: reopen the page where it was left */
    currentEntry = entry || currentEntry;
    if(currentEntry) currentEntry.name = hashName;
    restoreScroll(currentEntry);
  }
}
document.addEventListener("keydown", function(e){
  if(e.key !== "Escape") return;
  closeMenu();
  closeDropdowns(true);
});
document.querySelectorAll("[data-route]").forEach(function(a){
  a.addEventListener("click", function(e){
    if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    var target = a.getAttribute("data-route");
    /* "← Home" / "← All live signals" / "← Portfolio": when that is the
       page you just came from, go Back for real, so you land exactly
       where you left it, not at its top */
    if(a.classList.contains("back") && navIndex > 0 && navStack[navIndex-1].name === target){
      history.back();
      return;
    }
    show(target);
  });
});
window.addEventListener("popstate", function(e){
  var name = location.hash.replace("#","") || "home";
  var state = e.state, entry = null;
  if(state && state.dd){
    for(var i=0; i<navStack.length; i++){
      if(navStack[i].id === state.id){ entry = navStack[i]; navIndex = i; break; }
    }
    if(!entry){
      /* an entry from before a reload: its saved position is in its state */
      entry = {id:state.id, name:state.name || name, scrollY:state.scrollY || 0};
      navStack = [entry]; navIndex = 0;
      if(state.id > navSeq) navSeq = state.id;
    }
  }
  if(!entry){
    entry = {id:++navSeq, name:name, scrollY:0};
    navStack = [entry]; navIndex = 0;
    try{ history.replaceState(entryState(entry), ""); }catch(err){}
  }
  show(name, false, entry);
});
window.addEventListener("hashchange", function(){
  var name = location.hash.replace("#","") || "home";
  /* Back/Forward already handled this via popstate, and our own
     navigation pushes state without firing hashchange */
  if(currentEntry && currentEntry.name === name) return;
  /* the hash changed outside the router (a pasted link): the browser has
     already made the entry, so tag it and open that page at its top;
     where the previous page was left is already remembered */
  var entry = {id:++navSeq, name:name, scrollY:0};
  navStack = navStack.slice(0, navIndex+1);
  navStack.push(entry);
  navIndex = navStack.length-1;
  try{ history.replaceState(entryState(entry), ""); }catch(e){}
  show(name, false, entry);
});
/* first load: tag the landing entry so Back can return to it with its
   position; after a reload, reopen where you were */
(function(){
  var name = location.hash.replace("#","") || "home";
  var state = null;
  try{ state = history.state; }catch(e){}
  var entry;
  if(state && state.dd){
    entry = {id:state.id, name:state.name || name, scrollY:state.scrollY || 0};
    navSeq = state.id;
  } else {
    entry = {id:++navSeq, name:name, scrollY:0};
  }
  navStack = [entry]; navIndex = 0; currentEntry = entry;
  show(name, false, entry);
  try{ history.replaceState(entryState(entry), ""); }catch(e){}
})();


/* ---- live signals: fresh snapshot checked 29 Dec 2026, nothing older than 25 days, source on every signal.
   Person-to-reach details are deliberately NOT in this page, paying clients get them after they sign up. ---- */
var SIGNAL_AS_OF="29 Dec 2026";
var SIGNALS=[
 {slug:"flexmobile-nigeria-launch",company:"FlexMobile",type:"Launch",date:"23 Dec 2026",ageDays:6,
  products:["Apps","FinTech","New Market Entry"],needs:"Subscribers, and wallet, e-commerce and micro-insurance partners inside one SIM-based platform.",
  signal:"Hazon Holding unveiled FlexMobile in Lagos on 23 December, a new Nigerian telecoms brand bundling voice and data with a wallet, FlexDeals e-commerce through partner stores, and micro-insurance.",
  fit:["<b>A new network starts at zero subscribers</b>, every user, partner store and wallet balance has to be won from incumbents.",
       "<b>The bundle needs partners to be real</b>, e-commerce, insurance and banking services are delivered through other companies.",
       "<b>Young Nigerians are the stated target</b>, distribution that reaches them cheaply is the whole game."],
  fitFor:"App and wallet builders, e-commerce and insurance partners, and anyone who can bring subscribers or plug a service into the platform.",
  source:"Nigeria Communications Week",url:"https://nigeriacommunicationsweek.com.ng/flexmobile-launches-in-nigeria-unveils-digital-ecosystem-combining-telecoms-banking-e-commerce"},
 {slug:"cbn-payment-data-deadline",company:"Nigerian banks & fintechs, CBN deadline",type:"Deadline",date:"22 Dec 2026",ageDays:7,
  products:["FinTech","SaaS","API"],needs:"Local data hosting, compliance, fraud and payments tools, before the 1 January 2027 deadline.",
  signal:"Regulators inspected Lagos data centres on 22 December and held the 1 January 2027 deadline for keeping Nigerian payment data inside the country. No blanket extension.",
  fit:["<b>A hard deadline, days away</b>, 1 January 2027, with no blanket extension, so decisions cannot wait for next quarter.",
       "<b>The scope is wider than most teams think</b>, backups, logs and fraud data are in scope, not just core payment systems.",
       "<b>Budget follows deadlines</b>, compliance work that was “later” becomes urgent, approved spend."],
  fitFor:"Compliance, data, fraud and payments-infrastructure SaaS and APIs selling to Nigerian banks and fintechs, anyone who can close a readiness gap fast.",
  source:"CIO Africa",url:"https://cioafrica.co/nigerias-payment-data-deadline-lagos-isnt-enough/"},
 {slug:"proshare-askproshare-daas",company:"Proshare",type:"Product",date:"21 Dec 2026",ageDays:8,
  products:["SaaS","API"],needs:"Enterprise customers and data partners for a Data-as-a-Service product planned for 2027.",
  signal:"Launched Proshare Lite and AskProshare, an AI service over its 20-year Nigerian market archive, on 21 December, and said an enterprise Data-as-a-Service offering follows in 2027.",
  fit:["<b>A 2027 enterprise product is being built now</b>, design partners and first customers are chosen before launch, not after.",
       "<b>Twenty years of market data is the asset</b>, banks, brokers and fintechs are the natural buyers of that feed.",
       "<b>New platform, new users</b>, Lite and AskProshare need subscribers to prove the next chapter."],
  fitFor:"Data, API and research-tool builders, and B2B sellers who can put Proshare data in front of banks, brokers and fintech teams.",
  source:"Silicon Africa",url:"https://siliconafrica.org/askproshare-ai-proshare-20-years/"},
 {slug:"bokra-nigeria-entry",company:"Bokra",type:"Expansion",date:"16 Dec 2026",ageDays:13,
  products:["FinTech","SaaS","API","New Market Entry"],needs:"Nigeria launch partners: KYC, payments, onboarding and first users for a first-half 2027 launch.",
  signal:"Egyptian Sharia-compliant savings fintech raised $7.4m pre-Series A and named Nigeria its first market outside Egypt, targeting a first-half 2027 launch subject to approvals.",
  fit:["<b>Nigeria is named, funded and first</b>, this is a decided market entry, not a maybe.",
       "<b>Launch partners are chosen before launch</b>, first users, local trust and distribution are lined up in the months before day one.",
       "<b>Fresh capital means hiring and buying</b>, a $7.4m raise has to turn into users in a new market."],
  fitFor:"Growth, partnerships, onboarding, KYC and payments partners who can help a new entrant win its first Nigerian users, and Nigerian products that want a partner entering the market.",
  source:"TechCabal",url:"https://techcabal.com/2026/12/16/bokra-raises-7-4-million-eyes-nigeria/"},
 {slug:"airtel-money-terrapay-xend",company:"Airtel Money × TerraPay",type:"Expansion",date:"16 Dec 2026",ageDays:13,
  products:["API","FinTech","New Market Entry"],needs:"Wallet, bank-app and merchant integrations across six markets and 30 corridors, with more markets planned.",
  signal:"Launched cross-border mobile-money transfers across Uganda, Tanzania, Malawi, Zambia, Rwanda and Kenya on 16 December through TerraPay's Xend wallet-interoperability network, one integration for routing, clearing, settlement and compliance.",
  fit:["<b>One integration, 30 corridors</b>, wallets, bank apps and merchants that connect once can reach six markets.",
       "<b>Expansion is stated, not rumoured</b>, Xend is designed to extend into more African markets, so early partners ride the rollout.",
       "<b>Corridors need volume</b>, remittance, payroll and merchant flows are what make interoperability pay."],
  fitFor:"API and payments builders, remittance and payroll platforms, and wallet or merchant apps that want cross-border reach without building it corridor by corridor.",
  source:"TerraPay",url:"https://www.terrapay.com/media/airtelmoney-terrapay-xend-cross-border-payments-africa/"},
 {slug:"kuda-abuja-lending",company:"Kuda",type:"Expansion",date:"15 Dec 2026",ageDays:14,
  products:["FinTech","SaaS","Apps"],needs:"Abuja salary and business accounts to fund lending, plus payroll and employer channels.",
  signal:"Opened its Abuja office, its second physical location after Lagos, and said lending should become its biggest revenue driver as it targets group profitability in 2027.",
  fit:["<b>A new city means new relationships</b>, employers, businesses and partners in Abuja are being won now.",
       "<b>Lending needs income domiciled with Kuda</b>, salary and business inflows are the raw material for its biggest revenue bet.",
       "<b>Profitability target for 2027</b>, growth that lowers cost to serve gets attention this year, not someday."],
  fitFor:"Payroll, employer-benefits, business-banking and lending-adjacent products, plus anyone selling distribution into Abuja employers and SMEs.",
  source:"StartupNews Africa",url:"https://startupnews.africa/2026/12/20/kuda-abuja-office-lending-2027-profitability/"},
 {slug:"carrefour-nigeria-entry",company:"Carrefour Nigeria",type:"Expansion",date:"15 Dec 2026",ageDays:14,
  products:["New Market Entry","SaaS"],needs:"Suppliers and retail systems for 10–15 more stores across Abuja, Lagos, Port Harcourt and Benin City in 18 months.",
  signal:"Opened its first Nigerian hypermarket in Abuja on 15 December through franchise partner HyperCity, Nigeria is its 17th African market, with four Port Harcourt stores being rebranded and 10–15 more outlets planned within 18 months.",
  fit:["<b>Entry is decided and funded</b>, first store open, rebrands under way, rollout cities named.",
       "<b>15,000 products need local supply</b>, Nigerian suppliers and distributors are being lined up store by store.",
       "<b>New stores need systems</b>, inventory, POS, logistics and supplier tools scale with every opening."],
  fitFor:"Retail and inventory SaaS, logistics and supplier businesses, and local brands that want shelf space in a growing national chain.",
  source:"Retail EMEA",url:"https://retailemea.com/news/carrefour-enters-nigeria-with-first-hypermarket-as-retail-expansion-gains-momentum/"},
 {slug:"grey-paycheck",company:"Grey",type:"Product",date:"15 Dec 2026",ageDays:14,
  products:["FinTech","Apps"],needs:"Professionals paid in USD, GBP and EUR, and remote-employer channels that bring whole teams.",
  signal:"Its Paycheck salary account for professionals paid in USD, GBP and EUR processed $1m in its first month after launching on 28 October 2026.",
  fit:["<b>Early traction is proven</b>, $1m processed in month one means the product works; now it needs distribution.",
       "<b>Retention is the next fight</b>, keeping the full salary in-app every payday is worth more than one-off signups.",
       "<b>Remote employers are the channel</b>, one employer relationship can bring a whole team of salary earners."],
  fitFor:"Remote-work, payroll, HR and creator-economy products, and partners who reach Nigerians earning in USD, GBP and EUR.",
  source:"TechCabal",url:"https://techcabal.com/2026/12/15/greys-paycheck-hits-1-million/"},
 {slug:"scholagrid-50m-grant",company:"ScholaGrid",type:"Funding",date:"13 Dec 2026",ageDays:16,
  products:["SaaS"],needs:"Secondary schools to onboard, grant-funded expansion to more than 150 schools nationwide.",
  signal:"Won ₦50 million in equity-free federal Student Venture Capital Grant funding, announced 13 December, to scale its cloud school-management platform to more than 150 Nigerian secondary schools.",
  fit:["<b>Grant money comes with a target</b>, 150+ schools is the stated goal, so school acquisition is the job now.",
       "<b>Equity-free funding must show reach</b>, infrastructure, compliance and expansion are what the money is for.",
       "<b>Schools buy in terms, not quarters</b>, the next intake window decides the year."],
  fitFor:"Edtech and SaaS sellers who reach school owners and administrators, plus payments and parent-communication tools schools can add.",
  source:"Naija Torch",url:"https://naijatorch.com/article/scholagrid-ezika-prince-50-million-naira-student-venture-capital-grant-december-2026"},
 {slug:"credlock-grant-banks",company:"Credlock",type:"Funding",date:"11 Dec 2026",ageDays:18,
  products:["FinTech","SaaS","API"],needs:"Bank integrations finished, and lenders and retailers to distribute device-backed credit.",
  signal:"Received a €100,000 develoPPP Ventures grant, run by GIZ in Nigeria, to expand device-backed credit, and says it is advancing integrations with two tier-one Nigerian banks.",
  fit:["<b>Grant money must be deployed</b>, a €100,000 expansion grant comes with milestones and reporting.",
       "<b>Bank integrations are in motion</b>, two tier-one banks means lender and partner onboarding is the bottleneck now.",
       "<b>Device credit needs distribution</b>, retailers and lenders who can offer it without building the infrastructure."],
  fitFor:"Lenders, retailers, device sellers and credit-infrastructure partners who want device-backed credit in their offer.",
  source:"Tech Across Africa",url:"https://techacrossafrica.com/2026/12/11/credlock-receives-100-000-to-expand-device-backed-lending-in-nigeria/"},
 {slug:"credit-direct-new-app",company:"Credit Direct",type:"Product",date:"9 Dec 2026",ageDays:20,
  products:["Apps","FinTech","API"],needs:"App users who borrow, pay and invest, and merchant partners for embedded credit in their payment flows.",
  signal:"Launched its rebuilt mobile app on 9 December, putting lending, everyday payments and investments behind CLARA, its AI assistant, as it pushes embedded credit into partner supply chains and payment flows.",
  fit:["<b>A rebuilt app needs active users, not downloads</b>, wallet balances and investment plans are the new revenue lines.",
       "<b>Embedded credit needs merchants</b>, credit inside a partner's checkout or supply chain is the stated strategy.",
       "<b>Nearly 20 years of lending trust</b>, salary earners already know the name; the app has to convert them."],
  fitFor:"App-growth and merchant-acquisition partners, and platforms whose checkout or supply chain could carry embedded credit.",
  source:"TechCabal",url:"https://techcabal.com/2026/12/09/credit-direct-bets-on-ai-assisted-investing-with-the-launch-of-new-mobile-app/"},
 {slug:"shekel-mobility-40m",company:"Shekel Mobility",type:"Funding",date:"7 Dec 2026",ageDays:22,
  products:["FinTech","SaaS","New Market Entry"],needs:"Qualified car dealers in Nigeria and Kenya to draw down $40m of inventory credit.",
  signal:"Announced $40m in financing facilities, $20m forward-flow from SixPoint Capital plus $20m from regional lenders, to expand inventory credit for car dealers in Nigeria and Kenya.",
  fit:["<b>Capital is committed, dealers are not yet</b>, $40m of facilities only earns when qualified dealers draw it down.",
       "<b>Two markets at once</b>, Nigeria and Kenya expansion means dealer acquisition is running in parallel.",
       "<b>Activation beats signups</b>, credit lines that sit unused help nobody; onboarding speed matters."],
  fitFor:"Dealer networks, auto-marketplaces, inventory and credit tools, anyone who can bring qualified dealerships or help activate them.",
  source:"Forbes Nigeria",url:"https://forbes.ng/article/shekel-mobility-40-million-financing-car-dealers-nigeria-kenya"}
];
/* ages are computed from each signal date, and anything older than
   25 days drops out of the live lists automatically */
SIGNALS.forEach(function(x){
  var d=new Date(x.date.replace("Dec","December").replace("Jan","January"));
  if(!isNaN(d)) x.ageDays=Math.max(0,Math.floor((Date.now()-d.getTime())/86400000));
});
var FRESH_SIGNALS=SIGNALS.filter(function(x){ return x.ageDays<=25; });
function lockSvg(){
  var s=document.createElementNS("http://www.w3.org/2000/svg","svg");
  s.setAttribute("width","15"); s.setAttribute("height","15"); s.setAttribute("viewBox","0 0 24 24");
  s.setAttribute("fill","none"); s.setAttribute("stroke","currentColor"); s.setAttribute("stroke-width","2.4");
  s.setAttribute("aria-hidden","true");
  s.innerHTML='<rect x="4" y="11" width="16" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
  return s;
}
function signalCard(item){
  var card=document.createElement("article"); card.className="signal-card";
  var meta=document.createElement("div"); meta.className="signal-meta";
  var type=document.createElement("span"); type.className="type"; type.textContent="● "+item.type;
  var date=document.createElement("span"); date.textContent=item.date+" · "+item.ageDays+"d ago";
  meta.appendChild(type); meta.appendChild(date); card.appendChild(meta);
  var h=document.createElement("h3"); h.textContent=item.company; card.appendChild(h);
  var sig=document.createElement("p"); sig.className="signal"; sig.textContent=item.signal; card.appendChild(sig);
  var fit=document.createElement("p"); fit.className="signal-fit";
  var fb=document.createElement("b"); fb.textContent="Why they fit: ";
  fit.appendChild(fb);
  fit.appendChild(document.createTextNode(item.fit[0].replace(/<[^>]+>/g,"")));
  card.appendChild(fit);
  var needsRow=document.createElement("div"); needsRow.className="needs-row";
  var nl=document.createElement("span"); nl.className="needs-label"; nl.textContent="Needs";
  needsRow.appendChild(nl);
  item.products.forEach(function(prod){
    var chip=document.createElement("span"); chip.className="needs-chip"; chip.textContent=prod;
    needsRow.appendChild(chip);
  });
  card.appendChild(needsRow);
  var needsText=document.createElement("p"); needsText.className="needs-text";
  needsText.textContent=item.needs; card.appendChild(needsText);
  var locked=document.createElement("div"); locked.className="locked-row";
  locked.appendChild(lockSvg());
  var lt=document.createElement("span");
  lt.innerHTML="<b style='color:#fff'>Person to reach, locked.</b> Named contact, exact role and opening line for paying clients only.";
  locked.appendChild(lt); card.appendChild(locked);
  var foot=document.createElement("div"); foot.className="signal-foot";
  var open=document.createElement("button"); open.type="button"; open.className="signal-open";
  open.textContent="View signal →";
  open.setAttribute("aria-label","View signal: "+item.company);
  open.addEventListener("click",function(){ show("signal-"+item.slug); });
  foot.appendChild(open);
  var src=document.createElement("a"); src.className="signal-source"; src.href=item.url; src.target="_blank"; src.rel="noopener";
  src.textContent="Source: "+item.source+" ↗"; foot.appendChild(src);
  card.appendChild(foot);
  card.addEventListener("click",function(e){
    if(e.target.closest("a,button")) return;
    show("signal-"+item.slug);
  });
  return card;
}
window.__openSignal=function(slug){
  var item=null;
  SIGNALS.forEach(function(x){ if(x.slug===slug) item=x; });
  if(!item) item=SIGNALS[0];
  document.getElementById("sdMeta").textContent="Live Signal · "+item.type+" · "+item.date+" · "+item.ageDays+" days ago (as of "+SIGNAL_AS_OF+")";
  document.getElementById("sdCompany").textContent=item.company;
  document.getElementById("sdSignal").textContent=item.signal;
  var src=document.getElementById("sdSource");
  src.href=item.url; src.textContent="Read the source: "+item.source+" ↗";
  var ul=document.getElementById("sdFit"); ul.innerHTML="";
  item.fit.forEach(function(f){
    var li=document.createElement("li");
    var span=document.createElement("span"); span.innerHTML=f;
    li.appendChild(span); ul.appendChild(li);
  });
  var sdNeeds=document.getElementById("sdNeeds"); sdNeeds.innerHTML="";
  item.products.forEach(function(prod){
    var chip=document.createElement("span"); chip.className="needs-chip"; chip.textContent=prod;
    sdNeeds.appendChild(chip);
  });
  document.getElementById("sdNeedsText").textContent=item.needs;
  document.getElementById("sdFitFor").textContent=item.fitFor;
  document.title=item.company+", Live Signal · Distribution Desk";
};
function heroSignalCard(item,duplicate){
  var card=document.createElement("article"); card.className="hero-signal";
  if(duplicate) card.setAttribute("aria-hidden","true");
  var meta=document.createElement("span"); meta.className="hs-meta";
  var type=document.createElement("span"); type.className="hs-type"; type.textContent="● "+item.type;
  var date=document.createElement("span"); date.textContent=item.date+" · "+item.ageDays+"d ago";
  meta.appendChild(type); meta.appendChild(date); card.appendChild(meta);
  var company=document.createElement("span"); company.className="hs-company"; company.textContent=item.company; card.appendChild(company);
  var text=document.createElement("span"); text.className="hs-text"; text.textContent=item.signal; card.appendChild(text);
  var hsNeeds=document.createElement("span"); hsNeeds.className="hs-needs"; hsNeeds.textContent="Needs: "+item.products.join(" · "); card.appendChild(hsNeeds);
  var open=document.createElement("span"); open.className="hs-open";
  open.appendChild(document.createTextNode("View signal "));
  var arrow=document.createElement("i"); arrow.textContent="→"; open.appendChild(arrow);
  card.appendChild(open);
  card.addEventListener("click",function(){ show("signal-"+item.slug); });
  return card;
}
var heroSignalTrack=document.getElementById("heroSignalTrack");
if(heroSignalTrack){
  FRESH_SIGNALS.forEach(function(item){ heroSignalTrack.appendChild(heroSignalCard(item,false)); });
  FRESH_SIGNALS.forEach(function(item){ heroSignalTrack.appendChild(heroSignalCard(item,true)); });
}
var allSignals=document.getElementById("allSignals");
function signalsFor(filter){
  return FRESH_SIGNALS.filter(function(item){ return filter==="All" || item.products.indexOf(filter)>-1; });
}
function renderSignals(filter){
  allSignals.innerHTML="";
  var list=signalsFor(filter);
  if(!list.length){
    var empty=document.createElement("p"); empty.className="signals-empty";
    empty.textContent="No fresh signals need "+filter+" right now. We check new signals daily, apply and we will work your market directly.";
    allSignals.appendChild(empty);
  }
  list.forEach(function(item){ allSignals.appendChild(signalCard(item)); });
  var c=document.getElementById("signalCount");
  if(c) c.textContent=list.length+" showing"+(filter==="All"?"":" for "+filter)+" · all within 25 days";
}
function setSignalFilter(filter){
  document.querySelectorAll("#signalFilters .opt").forEach(function(b){
    var on=b.getAttribute("data-filter")===filter;
    b.classList.toggle("sel",on);
    b.setAttribute("aria-pressed",on?"true":"false");
  });
  renderSignals(filter);
}
document.querySelectorAll("#signalFilters .opt").forEach(function(btn){
  var count=btn.querySelector(".fcount");
  if(count) count.textContent=signalsFor(btn.getAttribute("data-filter")).length;
  btn.addEventListener("click",function(){ setSignalFilter(btn.getAttribute("data-filter")); });
});
document.querySelectorAll("[data-hero-filter]").forEach(function(btn){
  btn.addEventListener("click",function(){
    setSignalFilter(btn.getAttribute("data-hero-filter"));
    show("signals");
  });
});
renderSignals("All");
if(location.hash.indexOf("#signal-")===0) window.__openSignal(location.hash.slice(8));
document.querySelectorAll("video").forEach(function(v){
  v.addEventListener("play",function(){
    document.querySelectorAll("video").forEach(function(o){ if(o!==v) o.pause(); });
  });
});


/* ---- case study pages ---- */
var CASES={
 "b2b-saas-channels":{
  sector:"Case study · B2B SaaS · Business development & channels",
  title:"From a wide market to named channel conversations",
  situation:"A strong product with too many routes to market, direct sales, channels and new segments all competing for one small team. The constraint was focus, not effort.",
  work:"As BD and channels lead: chose one channel type first, built the target list from live signals, opened partner and channel conversations and ran follow-up until each account reached a clear yes, no, or next step.",
  steps:["<b>One wedge first</b>, picked the single channel type most likely to pay, and parked the rest.",
         "<b>Signal-led target list</b>, 10 companies checked daily for funding, expansion and leadership change, not a scraped list of thousands.",
         "<b>Named conversations</b>, personalised outreach to the person who could say yes, approved before sending.",
         "<b>Follow-up to a decision</b>, every account worked until yes, no, or a dated next step."],
  proved:"A short, signal-led target list beats a long scraped one.",
  meaning:"If your team is chasing every segment at once, the pilot starts by choosing one wedge and one buyer type, then works it daily for 45 days.",
  stats:["Team result · $1M+","1 wedge","10 signals / day"]},
 "fintech-trust":{
  sector:"Case study · FinTech · Go-to-market consulting",
  title:"Entering a market where trust is the product",
  situation:"A FinTech offer entering buyers who already had a provider. Every competitor claimed the same features, and switching felt risky.",
  work:"As GTM consultant: defined one wedge segment, mapped live trigger signals, funding, expansion, leadership change, regulatory deadlines, mergers, wrote plain-language outreach and handled replies through to booked buyer calls.",
  steps:["<b>One wedge segment</b>, the buyers with the sharpest pain, not the whole market.",
         "<b>Five signals watched</b>, funding, expansion, new leaders, regulatory deadlines and mergers flagged who was ready now.",
         "<b>Plain-language outreach</b>, simple English, one clear reason to talk, no feature dump.",
         "<b>Replies handled to booked calls</b>, same-day follow-up until a call was on the calendar."],
  proved:"In FinTech, timing and trust open doors that feature lists do not.",
  meaning:"Breaking into a new market or displacing an incumbent? We lead with the signal that makes switching feel safe and timely, not with your feature list.",
  stats:["5 signals watched","1 wedge","10 signals / day"]},
 "founder-no-budget":{
  sector:"Case study · Founder-led · Outbound & market entry",
  title:"Building pipeline with no budget and no brand",
  situation:"A founder-led product with no ad budget and no audience, needing real buyer conversations, not followers or vanity metrics.",
  work:"As founder and BD lead: daily signal research, LinkedIn and email outreach in simple English, disciplined follow-up, and a weekly evidence report on what the market actually said.",
  steps:["<b>Daily signal research</b>, fresh triggers checked every morning before any message was written.",
         "<b>Simple-English outreach</b>, short, personal, one ask: a 15-minute call.",
         "<b>Disciplined follow-up</b>, no reply left to die; every thread worked to yes, no, or next step.",
         "<b>Weekly evidence report</b>, what the market actually said, including the objections."],
  proved:"The method itself, one wedge, live signals, plain messages, honest weekly reporting.",
  meaning:"No ad budget is not a blocker. The pilot runs the same lean, signal-led play for your product, buyers or new market.",
  stats:["$0 ad budget","10 signals / day","1 report / week"]}
};
window.__openCase=function(slug){
  var c=CASES[slug]||CASES["b2b-saas-channels"];
  document.getElementById("cdSector").textContent=c.sector;
  document.getElementById("cdTitle").textContent=c.title;
  document.getElementById("cdSituation").textContent=c.situation;
  document.getElementById("cdWork").textContent=c.work;
  document.getElementById("cdProved").textContent=c.proved;
  document.getElementById("cdMeaning").textContent=c.meaning;
  var stats=document.getElementById("cdStats"); stats.innerHTML="";
  c.stats.forEach(function(t){ var sp=document.createElement("span"); sp.textContent=t; stats.appendChild(sp); });
  var ul=document.getElementById("cdSteps"); ul.innerHTML="";
  c.steps.forEach(function(f){
    var li=document.createElement("li");
    var span=document.createElement("span"); span.innerHTML=f;
    li.appendChild(span); ul.appendChild(li);
  });
  document.title=c.title+", Case Study · Distribution Desk";
};
document.querySelectorAll("[data-case]").forEach(function(btn){
  btn.addEventListener("click",function(){ show("case-"+btn.getAttribute("data-case")); });
});
if(location.hash.indexOf("#case-")===0) window.__openCase(location.hash.slice(6));


/* ---- fit check ---- */
var fitQs=[
 {q:"Is what you built or sell ready to buy or sign up for today?",opts:[["Yes, live & priced",2],["Almost, weeks away",1],["Still an idea",0]]},
 {q:"What is one customer or active user worth to you?",opts:[["₦500k+",2],["₦100k – ₦500k",1],["Under ₦100k",0]]},
 {q:"Who should buy or sign up?",opts:[["Businesses / decision-makers / teams",2],["Mix of business & individuals",1],["Only individuals, low price",0]]},
 {q:"Can you take calls, demos and new users this month?",opts:[["Yes, I will show up",2],["Maybe, time is tight",1],["No capacity right now",0]]}
];
var fitAnswers=[null,null,null,null];
var fitWrap=document.getElementById("fitQs");
fitQs.forEach(function(item,qi){
  var div=document.createElement("div"); div.className="q";
  var p=document.createElement("p"); p.textContent=(qi+1)+". "+item.q; div.appendChild(p);
  var opts=document.createElement("div"); opts.className="opts";
  item.opts.forEach(function(o){
    var b=document.createElement("button"); b.type="button"; b.className="opt"; b.textContent=o[0];
    b.addEventListener("click",function(){
      Array.prototype.forEach.call(opts.children,function(el){el.classList.remove("sel");});
      b.classList.add("sel"); fitAnswers[qi]=o[1]; scoreFit();
    });
    opts.appendChild(b);
  });
  div.appendChild(opts); fitWrap.appendChild(div);
});
function scoreFit(){
  if(fitAnswers.indexOf(null)>-1) return;
  var total=fitAnswers.reduce(function(a,b){return a+b;},0);
  document.getElementById("fitMeter").style.width=(total/8*100)+"%";
  var verdict=document.getElementById("fitVerdict"), text=document.getElementById("fitText");
  if(total>=7){ verdict.textContent="Strong fit. Book the call.";
    text.textContent="You have something sellable or sign-up-able, a customer or user worth chasing, and time to take calls and demos. That is exactly who the 45-day pilot was built for."; }
  else if(total>=4){ verdict.textContent="Possible fit, talk to us first.";
    text.textContent="Some pieces are in place, some are not. Book a call and we will tell you plainly what to fix before you spend anything."; }
  else { verdict.textContent="Not yet. Keep your money.";
    text.textContent="Right now the pilot would waste your cash. Finish the product or offer, raise the customer value, or free up time for calls and onboarding, then come back."; }
  document.getElementById("fitResult").classList.add("show");
}

/* ---- calculator ---- */
function naira(v){
  if(v>=1000000) return "₦"+(v/1000000).toFixed(1).replace(/\.0$/,"")+"m";
  return "₦"+Math.round(v).toLocaleString("en-NG");
}
/* ---- ROI calculator page ---- */
var roiMode="deals";
var roiValue=document.getElementById("roiValue"), roiVolume=document.getElementById("roiVolume"),
    roiRate=document.getElementById("roiRate"), roiFee=document.getElementById("roiFee");
function roiCalc(){
  var v=+roiValue.value, vol=+roiVolume.value, rate=+roiRate.value, fee=+roiFee.value;
  var unit = roiMode==="deals" ? "per deal" : "per active user";
  document.getElementById("roiValueVal").textContent=naira(v)+" "+unit;
  document.getElementById("roiVolumeVal").textContent=vol+(roiMode==="deals"?" qualified calls":" signups / trials worked");
  document.getElementById("roiRateVal").textContent=rate+"% "+(roiMode==="deals"?"close rate":"activation rate");
  document.getElementById("roiFeeVal").textContent=naira(fee)+" investment";
  var customers=vol*rate/100, revenue=customers*v;
  document.getElementById("roiCustomers").textContent="≈ "+(Math.round(customers*10)/10);
  document.getElementById("roiCustomersLabel").textContent=roiMode==="deals"?"customers from the pilot":"active users from the pilot";
  document.getElementById("roiRevenue").textContent=naira(revenue);
  document.getElementById("roiReturn").textContent=(Math.round(revenue/fee*10)/10)+"×";
  var breakEven=Math.ceil(fee/v);
  document.getElementById("roiBreak").textContent=breakEven;
  document.getElementById("roiBreakLabel").textContent=(roiMode==="deals"?"customers":"active users")+" to break even";
  document.getElementById("roiSummary").textContent = revenue>=fee
    ? "At these numbers, "+breakEven+" "+(roiMode==="deals"?"customers":"active users")+" cover the whole investment, everything after that is upside. Test it harder with a lower rate."
    : "At these numbers the pilot does not pay back yet. Raise the value, the volume or the rate, or talk to us before you spend anything.";
}
[roiValue,roiVolume,roiRate,roiFee].forEach(function(el){ el.addEventListener("input",roiCalc); });
document.querySelectorAll("[data-roi-mode]").forEach(function(btn){
  btn.addEventListener("click",function(){
    document.querySelectorAll("[data-roi-mode]").forEach(function(b){ b.classList.remove("sel"); });
    btn.classList.add("sel");
    roiMode=btn.getAttribute("data-roi-mode");
    if(roiMode==="signups"){
      document.getElementById("roiValueLabel").textContent="Value per active user";
      document.getElementById("roiVolumeLabel").textContent="Signups / trials worked";
      document.getElementById("roiRateLabel").textContent="Activation rate";
      roiValue.min=7500; roiValue.max=500000; roiValue.step=2500; roiValue.value=7500; roiVolume.value=120; roiRate.value=25;
    } else {
      document.getElementById("roiValueLabel").textContent="Average deal value";
      document.getElementById("roiVolumeLabel").textContent="Qualified calls in the pilot";
      document.getElementById("roiRateLabel").textContent="Close rate";
      roiValue.min=7500; roiValue.max=5000000; roiValue.step=2500; roiValue.value=500000; roiVolume.value=30; roiRate.value=60;
    }
    roiCalc();
  });
});
roiCalc();


/* ---- FAQ ---- */
var faqs=[
 ["I built a SaaS / API / app. I need signups and users. Can you help?","Yes, that is the Product Signups pipeline. We find the teams and users with a reason to act now, run personalised outreach, book demos, and work signups and trials through to active, paying users."],
 ["Can you help us break into a new market?","Yes. New country, new segment or new vertical: we map who should buy or sign up there first, find local partners and channels, sharpen the message for that market, and open the first buyer and user conversations. Nigerian product going abroad, or outside product entering Nigeria, both fit."],
 ["What exactly am I buying?","Thirty qualified calls or demos in 45 days with decision-makers and product users who fit your buyer or user profile and have the problem you solve, plus closing and activation support, the target list, scripts, daily outreach, reminders, briefs and a Friday report every week."],
 ["Will you really close 60% of the calls?","About 60% is our closing target, roughly 18 of 30 calls, worked and reported weekly. It is reachable because buyers are qualified hard before booking and we stay in the deal after the call. It is a target, not a guarantee of sales or revenue."],
 ["Why won’t you partner with us and earn commission?","We don’t do partnerships or commission at all, fixed-fee pilot only. Commission gives us no control over your product, price or close, shifts all upfront risk onto us, and pushes overselling. A paid pilot aligns both sides, and you keep 100% of your revenue."],
 ["Do you guarantee sales?","No, be careful with anyone who does. We guarantee the 30 qualified calls, and keep working free past day 45 until they are delivered. Whether buyers buy depends on your offer, price and delivery."],
 ["How much does it cost?","₦300,000 flat for the 45-day pilot, ₦150,000 to start, ₦150,000 only after your first 10 qualified calls. That works out to ₦10,000 per qualified call. No commission, no percentage of revenue, ever."],
 ["How do I pay?","Pay ₦150,000 to start from the pricing page, slots are limited to 3 businesses at a time. The second ₦150,000 is due only after your first 10 qualified calls are delivered. Need something different from the pilot listed? Book a call from the pricing page instead."],
 ["My product sells for a small amount. Is one signal worth it?","One signal is not one small sale. It opens the door into a company: sell the first entry, then expand, more usage, more teams, renewal, a bigger plan, and a way into that market. Thirty calls means thirty doors opened, not thirty one-time sales."],
 ["Do I have to buy all three pipelines?","No. Each pipeline stands on its own. Builders usually start with Product Signups, B2B teams with B2B Buyers, and either can add AI agents once the pipeline is moving."],
 ["What do you need from me?","One working session in week 1, approval of messages before they send, and your presence on the calls we book, about 30 minutes a call, plus a short Friday review. After a call, we bring you the proposed close for your approval; once you approve it, you send the buyer your invoice or payment link, and we chase follow-up until it is paid or activated."],
 ["What happens after the 45 days?","You keep the list, scripts, pipeline report and every open conversation. Then extend month to month at a fixed fee, run it yourself, or stop. No lock-in either way."]
];
var faqList=document.getElementById("faqList");
faqs.forEach(function(f){
  var item=document.createElement("div"); item.className="faq-item";
  var btn=document.createElement("button"); btn.type="button"; btn.className="faq-q";
  btn.setAttribute("aria-expanded","false");
  btn.innerHTML="<span></span><span class='plus' aria-hidden='true'>+</span>";
  btn.querySelector("span").textContent=f[0];
  var ans=document.createElement("div"); ans.className="faq-a"; ans.textContent=f[1];
  btn.addEventListener("click",function(){
    var open=item.classList.toggle("open");
    btn.setAttribute("aria-expanded",open?"true":"false");
  });
  item.appendChild(btn); item.appendChild(ans); faqList.appendChild(item);
});

/* ---- application form: sends by email (mailto), copy as backup ---- */
var helpSel="Product signups & users";
document.querySelectorAll("#helpOpts .opt").forEach(function(b){
  b.addEventListener("click",function(){
    document.querySelectorAll("#helpOpts .opt").forEach(function(el){el.classList.remove("sel");});
    b.classList.add("sel"); helpSel=b.textContent.trim();
  });
});
var toast=document.getElementById("toast");
function showToast(msg){ toast.textContent=msg; toast.classList.add("show"); }
document.getElementById("applyForm").addEventListener("submit",function(e){
  e.preventDefault();
  var name=document.getElementById("fName").value.trim();
  var biz=document.getElementById("fBiz").value.trim();
  var ticket=document.getElementById("fTicket").value;
  var email=document.getElementById("fEmail").value.trim();
  var sell=document.getElementById("fSell").value.trim();
  if(!name||!biz||!sell){
    showToast("Please fill your name, business, and what you built.");
    var missing = !name ? "fName" : (!biz ? "fBiz" : "fSell");
    document.getElementById(missing).focus();
    return;
  }
  var msg="Hello Distribution Desk, I want to apply for the 45-day pilot.\n\n"+
    "Name: "+name+"\nBusiness: "+biz+"\n"+(email?"Email: "+email+"\n":"")+
    "I need most: "+helpSel+"\n"+
    (ticket?"Average customer / user value: "+ticket+"\n":"")+
    "\nWhat we built or sell, and who should buy or use it:\n"+sell;
  var prev=document.getElementById("msgPreview");
  prev.textContent=msg; prev.classList.add("show");
  var inbox=["jibowrites","gmail.com"].join("@");
  var subject="Pilot application, "+biz+" ("+name+")";
  var mailto="mailto:"+inbox+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(msg);
  var sendLink=document.getElementById("sendLink");
  sendLink.href=mailto;
  sendLink.style.display="inline-flex";
  var copyBtn=document.getElementById("copyBtn");
  copyBtn.style.display="inline-flex";
  copyBtn.onclick=function(){
    function done(){ showToast("Copied. Paste it into an email to us, or bring it to your booked call."); }
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(msg).then(done,function(){ showToast("Copy failed, select the message above and copy it manually, or tap Send application again."); });
    } else { showToast("Select the message above and copy it manually, or tap Send application again."); }
  };
  showToast("Your email app should open with your application filled in, press Send there and it lands in our inbox. If it didn’t open, tap the button above, or copy the message below.");
  sendLink.click();
});
})();
