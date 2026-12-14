const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{const v=localStorage.getItem("cs_"+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){localStorage.setItem("cs_"+k,JSON.stringify(v))}};
function toast(msg,type){const t=document.createElement("div");t.className="toast"+(type==="error"?" error":"");t.textContent=msg;$("#toasts").appendChild(t);setTimeout(()=>t.remove(),4200)}
function fmtPrice(p){if(p>=1000)return "$"+p.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});if(p>=1)return "$"+p.toFixed(2);if(p>=0.01)return "$"+p.toFixed(4);return "$"+p.toFixed(8)}
function fmtBig(n){if(n>=1e12)return "$"+(n/1e12).toFixed(2)+"T";if(n>=1e9)return "$"+(n/1e9).toFixed(1)+"B";if(n>=1e6)return "$"+(n/1e6).toFixed(0)+"M";return "$"+n.toLocaleString()}
function pct(v){return `<span class="${v>=0?"up":"down"} num">${v>=0?"▲ +":"▼ "}${v.toFixed(2)}%</span>`}
function coinBySym(s){return COINS.find(c=>c.sym===s)}
function spark(c,w=110,h=34){let pts=[],v=c.price/(1+c.d7/100);for(let i=0;i<24;i++){v*=1+Math.sin(i*1.7+c.sym.charCodeAt(0))*.012+(c.d7/100)/24;pts.push(v)}const mn=Math.min(...pts),mx=Math.max(...pts);const path=pts.map((p,i)=>`${(i/(pts.length-1)*w).toFixed(1)},${(h-3-(p-mn)/(mx-mn||1)*(h-6)).toFixed(1)}`).join(" ");const col=c.d7>=0?"#22c55e":"#f6465d";return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline points="${path}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/></svg>`}
function ico(c,size){return `<span class="coin-ico" style="background:${c.color}">${c.sym.slice(0,4)}</span>`}
/* theme */
function applyTheme(){document.documentElement.dataset.theme=store.get("theme","dark")}
applyTheme();
/* auth */
async function hashPw(pw,salt){const data=new TextEncoder().encode(salt+"::"+pw);if(crypto.subtle){const buf=await crypto.subtle.digest("SHA-256",data);return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("")}let h=0;for(const ch of salt+pw)h=(h*31+ch.charCodeAt(0))>>>0;return "h"+h}
function currentUser(){return store.get("session",null)}
function renderAuthArea(){const el=$("#authArea");if(!el)return;const u=currentUser();
 if(u){el.innerHTML=`<a class="btn small" href="portfolio.html">👤 ${u.name.split(" ")[0]}</a><button class="btn small" id="logoutBtn">Log out</button>`;
  $("#logoutBtn").onclick=()=>{store.set("session",null);toast("You have been logged out. See you soon!");setTimeout(()=>location.href="index.html",600)}}
 else el.innerHTML=`<a class="btn small" href="login.html">Log in</a><a class="btn small primary" href="signup.html">Get started</a>`}
function requireLogin(){if(!currentUser()){toast("Please log in to open your portfolio.","error");setTimeout(()=>location.href="login.html?next=portfolio.html",700);return false}return true}
/* watchlist */
function watchlist(){return store.get("watch",[])}
function toggleWatch(sym){let w=watchlist();if(w.includes(sym)){w=w.filter(s=>s!==sym);toast(sym+" removed from your watchlist.")}else{w.push(sym);toast(sym+" added to your watchlist ★")}store.set("watch",w);$$(".star[data-sym]").forEach(b=>{const on=w.includes(b.dataset.sym);b.classList.toggle("on",on);b.textContent=on?"★":"☆"})}
function starBtn(c){const on=watchlist().includes(c.sym);return `<button class="star ${on?"on":""}" data-sym="${c.sym}" aria-label="Watch ${c.name}" title="Add to watchlist">${on?"★":"☆"}</button>`}
/* ticker */
function renderTicker(){const el=$("#tickerTrack");if(!el)return;const items=COINS.slice(0,14).map(c=>`<span><b>${c.sym}</b> <span class="num">${fmtPrice(c.price)}</span> <span class="${c.h24>=0?"up":"down"} num">${c.h24>=0?"+":""}${c.h24.toFixed(2)}%</span></span>`).join("");el.innerHTML=items+items}
/* market table */
let mState={q:"",cat:"All",sort:"mcap",dir:-1,onlyWatch:false};
function renderMarket(){const tb=$("#marketBody");if(!tb)return;
 let rows=COINS.filter(c=>(mState.cat==="All"||c.cat===mState.cat)&&(!mState.onlyWatch||watchlist().includes(c.sym))&&(c.name+" "+c.sym).toLowerCase().includes(mState.q.toLowerCase()));
 rows.sort((a,b)=>(a[mState.sort]>b[mState.sort]?1:-1)*mState.dir);
 tb.innerHTML=rows.length?rows.map((c,i)=>`<tr>
  <td>${starBtn(c)} <span class="num" style="color:var(--muted)">${i+1}</span></td>
  <td><a class="coin-cell" href="coin.html?sym=${c.sym}">${ico(c)}<span>${c.name}<small>${c.sym} · ${c.cat}</small></span></a></td>
  <td class="num" data-price="${c.sym}"><b>${fmtPrice(c.price)}</b></td>
  <td>${pct(c.h1)}</td><td>${pct(c.h24)}</td><td>${pct(c.d7)}</td>
  <td class="num">${fmtBig(c.mcap)}</td><td class="num">${fmtBig(c.vol)}</td>
  <td>${spark(c)}</td>
  <td><a class="btn small" href="coin.html?sym=${c.sym}">View</a></td></tr>`).join("")
 :`<tr><td colspan="10"><div class="empty">No coins match your search. Try a different name or category.</div></td></tr>`;
 $$(".star[data-sym]").forEach(b=>b.onclick=e=>{e.preventDefault();toggleWatch(b.dataset.sym)});
 const cnt=$("#marketCount");if(cnt)cnt.textContent=rows.length+" assets";}
function initMarket(){if(!$("#marketBody"))return;
 const cats=["All",...new Set(COINS.map(c=>c.cat))];
 $("#catChips").innerHTML=cats.map(c=>`<button class="chip ${c==="All"?"active":""}" data-cat="${c}">${c}</button>`).join("");
 $$("#catChips .chip").forEach(ch=>ch.onclick=()=>{$$("#catChips .chip").forEach(x=>x.classList.remove("active"));ch.classList.add("active");mState.cat=ch.dataset.cat;renderMarket()});
 $("#marketSearch").oninput=e=>{mState.q=e.target.value;renderMarket()};
 const wBtn=$("#watchToggle");if(wBtn)wBtn.onclick=()=>{mState.onlyWatch=!mState.onlyWatch;wBtn.classList.toggle("active",mState.onlyWatch);renderMarket()};
 $$("th[data-sort]").forEach(th=>th.onclick=()=>{const k=th.dataset.sort;if(mState.sort===k)mState.dir*=-1;else{mState.sort=k;mState.dir=-1}renderMarket()});
 renderMarket();
 setInterval(()=>{COINS.forEach(c=>{const ch=(Math.random()-0.485)*0.004;c.price*=1+ch;c.h24+=ch*100;const cell=document.querySelector(`[data-price="${c.sym}"]`);if(cell){cell.innerHTML=`<b>${fmtPrice(c.price)}</b>`;cell.classList.remove("flash-up","flash-down");void cell.offsetWidth;cell.classList.add(ch>=0?"flash-up":"flash-down")}});checkAlerts()},5000);}
/* alerts */
function checkAlerts(){let alerts=store.get("alerts",[]);let changed=false;
 alerts.forEach(a=>{if(a.done)return;const c=coinBySym(a.sym);if(!c)return;
  if((a.dir==="above"&&c.price>=a.target)||(a.dir==="below"&&c.price<=a.target)){a.done=true;changed=true;toast(`🔔 Price alert: ${a.sym} is now ${fmtPrice(c.price)} (${a.dir} ${fmtPrice(a.target)}).`)}});
 if(changed)store.set("alerts",alerts)}
/* coin detail */
function drawChart(c,days){const cv=$("#priceChart");if(!cv)return;const dpr=devicePixelRatio||1;const W=cv.clientWidth,H=320;cv.width=W*dpr;cv.height=H*dpr;const x=cv.getContext("2d");x.scale(dpr,dpr);
 const n=days*2;let pts=[],v=c.price/(1+c.d7/100*days/7);let seed=c.sym.charCodeAt(0)*7+days;
 for(let i=0;i<n;i++){seed=(seed*9301+49297)%233280;const r=seed/233280;v*=1+(r-0.47)*0.035+(c.d7/100)/n;pts.push(v)}
 pts[pts.length-1]=c.price;const mn=Math.min(...pts),mx=Math.max(...pts),pad=(mx-mn)*0.12||1;
 const X=i=>46+i/(n-1)*(W-66),Y=p=>16+(1-(p-(mn-pad))/((mx+pad)-(mn-pad)))*(H-52);
 const dark=document.documentElement.dataset.theme!=="light";
 x.strokeStyle=dark?"#1c2a44":"#dbe4f0";x.fillStyle=dark?"#93a4bd":"#5b6b84";x.font="11px Inter,sans-serif";
 for(let g=0;g<=4;g++){const p=(mn-pad)+((mx+pad)-(mn-pad))*g/4,y=Y(p);x.beginPath();x.moveTo(46,y);x.lineTo(W-20,y);x.stroke();x.fillText(fmtPrice(p),2,y+4)}
 const up=pts[n-1]>=pts[0],col=up?"#22c55e":"#f6465d";
 const grad=x.createLinearGradient(0,0,0,H);grad.addColorStop(0,col+"55");grad.addColorStop(1,col+"00");
 x.beginPath();pts.forEach((p,i)=>i?x.lineTo(X(i),Y(p)):x.moveTo(X(i),Y(p)));x.lineTo(X(n-1),H-36);x.lineTo(X(0),H-36);x.closePath();x.fillStyle=grad;x.fill();
 x.beginPath();pts.forEach((p,i)=>i?x.lineTo(X(i),Y(p)):x.moveTo(X(i),Y(p)));x.strokeStyle=col;x.lineWidth=2.4;x.stroke();
 x.fillStyle=dark?"#93a4bd":"#5b6b84";x.fillText(days+"D ago",46,H-14);x.fillText("Today",W-62,H-14);
 const hi=$("#chartRange");if(hi)hi.textContent=`Range: ${fmtPrice(mn)} – ${fmtPrice(mx)}`;}
function initCoin(){const root=$("#coinRoot");if(!root)return;const sym=new URLSearchParams(location.search).get("sym")||"BTC";const c=coinBySym(sym)||COINS[0];
 document.title=c.name+" ("+c.sym+") price — CoinScope";
 root.innerHTML=`
 <div class="coin-head">${ico(c)}<div><h1 style="margin:0;font-size:2rem">${c.name} <span style="color:var(--muted);font-size:1.1rem">${c.sym}</span></h1><span class="badge">${c.cat}</span> <span class="badge" style="background:color-mix(in srgb,var(--accent) 16%,transparent);color:var(--accent)">Rank #${COINS.indexOf(c)+1}</span></div>
 <div style="margin-left:auto;text-align:right"><div class="big-price num">${fmtPrice(c.price)}</div><div>${pct(c.h24)} <span style="color:var(--muted)">past 24h</span></div></div></div>
 <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px"><h3 style="margin:0">${c.sym} / USD</h3>
 <div class="tf-btns">${[1,7,30,90,365].map(d=>`<button data-days="${d}" class="${d===30?"active":""}">${d===365?"1Y":d+"D"}</button>`).join("")}</div></div>
 <canvas class="chart" id="priceChart"></canvas><div id="chartRange" style="color:var(--muted);font-size:.9rem"></div></div>
 <div class="kv">
  <div class="card"><span>Market cap</span><b class="num">${fmtBig(c.mcap)}</b></div>
  <div class="card"><span>24h volume</span><b class="num">${fmtBig(c.vol)}</b></div>
  <div class="card"><span>Circulating supply</span><b class="num">${c.supply}</b></div>
  <div class="card"><span>All-time high</span><b class="num">${fmtPrice(c.ath)}</b></div>
  <div class="card"><span>1h change</span><b>${pct(c.h1)}</b></div>
  <div class="card"><span>24h change</span><b>${pct(c.h24)}</b></div>
  <div class="card"><span>7d change</span><b>${pct(c.d7)}</b></div>
  <div class="card"><span>Distance from ATH</span><b class="num">${((c.price/c.ath-1)*100).toFixed(1)}%</b></div>
 </div>
 <div class="grid2">
  <div class="card"><h3>About ${c.name}</h3><p>${c.desc}</p><p>${c.name} trades around the clock on global markets. Track it on CoinScope with watchlists, price alerts and portfolio tools — free forever for individual investors.</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap">${starBtn(c)}<button class="btn small" id="watchBtn">${watchlist().includes(c.sym)?"Watching ★":"Add to watchlist"}</button><a class="btn small primary" href="portfolio.html">Add to portfolio</a></div></div>
  <div class="card"><h3>Set a price alert</h3><p>Get notified in CoinScope when ${c.sym} crosses your target.</p>
   <form id="alertForm"><div class="field"><label>Notify me when price goes</label><select id="alertDir"><option value="above">Above</option><option value="below">Below</option></select></div>
   <div class="field"><label>Target price (USD)</label><input id="alertTarget" type="number" step="any" min="0" placeholder="${c.price}" required></div>
   <button class="btn teal" type="submit">Create alert 🔔</button></form></div>
 </div>
 <h2 style="margin:38px 0 16px">You may also track</h2>
 <div class="grid3">${COINS.filter(x=>x.sym!==c.sym).slice(0,3).map(x=>`<a class="card" href="coin.html?sym=${x.sym}"><div class="coin-cell">${ico(x)}<span>${x.name}<small>${x.sym}</small></span></div><div class="big-price num" style="font-size:1.5rem;margin-top:12px">${fmtPrice(x.price)}</div>${pct(x.h24)} <span style="color:var(--muted)">24h</span><div style="margin-top:8px">${spark(x,160,40)}</div></a>`).join("")}</div>`;
 drawChart(c,30);
 $$(".tf-btns button").forEach(b=>b.onclick=()=>{$$(".tf-btns button").forEach(x=>x.classList.remove("active"));b.classList.add("active");drawChart(c,+b.dataset.days)});
 const wb=$("#watchBtn");wb.onclick=()=>{toggleWatch(c.sym);wb.textContent=watchlist().includes(c.sym)?"Watching ★":"Add to watchlist"};
 $$(".star[data-sym]").forEach(b=>b.onclick=()=>{toggleWatch(b.dataset.sym);wb.textContent=watchlist().includes(c.sym)?"Watching ★":"Add to watchlist"});
 $("#alertForm").onsubmit=e=>{e.preventDefault();const t=parseFloat($("#alertTarget").value);if(!t||t<=0){toast("Enter a valid target price.","error");return}
  const alerts=store.get("alerts",[]);alerts.push({sym:c.sym,dir:$("#alertDir").value,target:t,done:false,created:Date.now()});store.set("alerts",alerts);
  toast(`Alert set: we will notify you when ${c.sym} goes ${$("#alertDir").value} ${fmtPrice(t)}.`);e.target.reset()};
 addEventListener("resize",()=>drawChart(c,30));}
/* portfolio */
function holdings(){return store.get("holdings",[])}
function renderPortfolio(){const root=$("#portfolioRoot");if(!root||!requireLogin())return;const u=currentUser();const hs=holdings();
 let total=0,cost=0;hs.forEach(h=>{const c=coinBySym(h.sym);total+=c.price*h.qty;cost+=h.buy*h.qty});
 const pnl=total-cost,pnlPct=cost?pnl/cost*100:0;
 const rows=hs.length?hs.map((h,i)=>{const c=coinBySym(h.sym),val=c.price*h.qty,p=(c.price-h.buy)*h.qty;return `<tr>
  <td><a class="coin-cell" href="coin.html?sym=${c.sym}">${ico(c)}<span>${c.name}<small>${c.sym}</small></span></a></td>
  <td class="num">${h.qty}</td><td class="num">${fmtPrice(h.buy)}</td><td class="num">${fmtPrice(c.price)}</td>
  <td class="num"><b>${fmtPrice(val)}</b></td><td class="${p>=0?"up":"down"} num">${p>=0?"+":"−"}${fmtPrice(Math.abs(p))}</td>
  <td><button class="btn small danger" data-del="${i}">Remove</button></td></tr>`}).join("")
  :`<tr><td colspan="7"><div class="empty">Your portfolio is empty.<br>Add your first holding using the form — it takes ten seconds.</div></td></tr>`;
 const watch=watchlist().map(s=>coinBySym(s)).filter(Boolean);
 const alerts=store.get("alerts",[]);
 root.innerHTML=`
 <div class="section-head" style="margin-top:34px"><div><h2>Welcome back, ${u.name.split(" ")[0]} 👋</h2><p>Your portfolio, watchlist and alerts — saved on this device.</p></div>
 <button class="btn" id="seedBtn">Load sample portfolio</button></div>
 <div class="kv" style="grid-template-columns:repeat(3,1fr)">
  <div class="card"><span>Total value</span><b class="num" style="font-size:1.7rem">${fmtPrice(total)}</b></div>
  <div class="card"><span>Total cost</span><b class="num" style="font-size:1.7rem">${fmtPrice(cost)}</b></div>
  <div class="card"><span>Profit / loss</span><b class="num ${pnl>=0?"up":"down"}" style="font-size:1.7rem">${pnl>=0?"+":"−"}${fmtPrice(Math.abs(pnl))} (${pnlPct.toFixed(2)}%)</b></div></div>
 <div class="dash-grid"><div>
  <div class="table-wrap" style="margin-bottom:20px"><table style="min-width:640px"><thead><tr><th>Asset</th><th>Qty</th><th>Avg buy</th><th>Price</th><th>Value</th><th>P&amp;L</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
  <div class="card"><h3>⭐ Watchlist</h3>${watch.length?watch.map(c=>`<div class="list-row"><a class="coin-cell" href="coin.html?sym=${c.sym}">${ico(c)}<span>${c.name}<small>${c.sym}</small></span></a><span class="num"><b>${fmtPrice(c.price)}</b> ${pct(c.h24)}</span></div>`).join(""):`<div class="empty">Nothing watched yet — tap ☆ on any coin in <a href="markets.html" style="color:var(--accent);font-weight:700">Markets</a>.</div>`}</div>
  <div class="card" style="margin-top:20px"><h3>🔔 Price alerts</h3>${alerts.length?alerts.map((a,i)=>`<div class="list-row"><span><b>${a.sym}</b> ${a.dir} <span class="num">${fmtPrice(a.target)}</span> ${a.done?'<span class="badge">Triggered</span>':'<span class="badge" style="color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,transparent)">Active</span>'}</span><button class="btn small danger" data-alert-del="${i}">Delete</button></div>`).join(""):`<div class="empty">No alerts yet. Open any coin page to set one.</div>`}</div>
 </div><div>
  <div class="card"><h3>Allocation</h3><div class="alloc"><canvas id="donut" width="150" height="150"></canvas><div class="legend" style="flex:1">${hs.length?hs.map(h=>{const c=coinBySym(h.sym);return `<div><span><span class="dot" style="background:${c.color}"></span>${c.sym}</span><b class="num">${total?(c.price*h.qty/total*100).toFixed(1):0}%</b></div>`}).join(""):`<div>Add holdings to see your allocation.</div>`}</div></div></div>
  <div class="card" style="margin-top:20px"><h3>Add a holding</h3>
   <form id="addHolding"><div class="field"><label>Coin</label><select id="hSym">${COINS.map(c=>`<option value="${c.sym}">${c.name} (${c.sym}) — ${fmtPrice(c.price)}</option>`).join("")}</select></div>
   <div class="field"><label>Quantity</label><input id="hQty" type="number" step="any" min="0" placeholder="0.25" required></div>
   <div class="field"><label>Average buy price (USD)</label><input id="hBuy" type="number" step="any" min="0" placeholder="Leave blank for current price"></div>
   <button class="btn primary" style="width:100%;justify-content:center" type="submit">Add to portfolio</button></form></div>
  <div class="card" style="margin-top:20px"><h3>Account</h3><p><b>${u.name}</b><br>${u.email}</p>
   <form id="profileForm"><div class="field"><label>Display name</label><input id="pName" value="${u.name}" required></div>
   <button class="btn small" type="submit">Save profile</button></form></div>
 </div></div>`;
 const cv=$("#donut");if(cv){const x=cv.getContext("2d");let a=-Math.PI/2;
  if(!hs.length){x.beginPath();x.arc(75,75,62,0,7);x.strokeStyle="#26355a";x.lineWidth=22;x.stroke()}
  hs.forEach(h=>{const c=coinBySym(h.sym),share=total?c.price*h.qty/total:0;x.beginPath();x.arc(75,75,62,a,a+share*Math.PI*2);x.strokeStyle=c.color;x.lineWidth=22;x.stroke();a+=share*Math.PI*2})}
 $$("[data-del]").forEach(b=>b.onclick=()=>{const h=holdings();const gone=h.splice(+b.dataset.del,1)[0];store.set("holdings",h);toast(gone.sym+" removed from your portfolio.");renderPortfolio()});
 $$("[data-alert-del]").forEach(b=>b.onclick=()=>{const a=store.get("alerts",[]);a.splice(+b.dataset.alertDel,1);store.set("alerts",a);toast("Alert deleted.");renderPortfolio()});
 $("#seedBtn").onclick=()=>{store.set("holdings",[{sym:"BTC",qty:0.184,buy:68400},{sym:"ETH",qty:2.6,buy:2910},{sym:"SOL",qty:14,buy:142.5},{sym:"LINK",qty:85,buy:17.2}]);toast("Sample portfolio loaded — make it your own.");renderPortfolio()};
 $("#addHolding").onsubmit=e=>{e.preventDefault();const sym=$("#hSym").value,qty=parseFloat($("#hQty").value);let buy=parseFloat($("#hBuy").value);
  if(!qty||qty<=0){toast("Enter a quantity greater than zero.","error");return}if(!buy||buy<=0)buy=coinBySym(sym).price;
  const h=holdings();const ex=h.find(x=>x.sym===sym);
  if(ex){ex.buy=(ex.buy*ex.qty+buy*qty)/(ex.qty+qty);ex.qty+=qty}else h.push({sym,qty,buy});
  store.set("holdings",h);toast(`${qty} ${sym} added to your portfolio.`);renderPortfolio()};
 $("#profileForm").onsubmit=e=>{e.preventDefault();const name=$("#pName").value.trim();if(name.length<2){toast("Please enter your name.","error");return}
  const users=store.get("users",[]);const me=users.find(x=>x.email===u.email);if(me)me.name=name;store.set("users",users);
  store.set("session",{name,email:u.email});toast("Profile updated.");renderAuthArea();renderPortfolio()};}
/* converter */
function initConverter(){const from=$("#convFrom");if(!from)return;const to=$("#convTo");
 const opts=COINS.map(c=>`<option value="${c.sym}">${c.sym} — ${c.name}</option>`).join("")+`<option value="USD">USD — US Dollar</option>`;
 from.innerHTML=opts;to.innerHTML=opts;from.value="BTC";to.value="USD";
 function price(s){return s==="USD"?1:coinBySym(s).price}
 function calc(){const amt=parseFloat($("#convAmt").value)||0;const res=amt*price(from.value)/price(to.value);
  $("#convResult").textContent=amt.toLocaleString()+" "+from.value+" = "+res.toLocaleString("en-US",{maximumFractionDigits:res>=100?2:8})+" "+to.value;
  $("#convRate").textContent="1 "+from.value+" = "+(price(from.value)/price(to.value)).toLocaleString("en-US",{maximumFractionDigits:8})+" "+to.value;}
 ["convAmt","convFrom","convTo"].forEach(id=>$("#"+id).addEventListener("input",calc));
 $("#convSwap").onclick=()=>{[from.value,to.value]=[to.value,from.value];calc()};calc();}
/* learn */
function initLearn(){const grid=$("#learnGrid");if(grid){grid.innerHTML=ARTICLES.map(a=>`<article class="card article-card"><img src="${a.img}" alt=""><div class="body"><span class="badge">${a.cat}</span><h3 style="margin-top:12px"><a href="article.html?slug=${a.slug}">${a.title}</a></h3><p>${a.excerpt}</p><span style="color:var(--muted);font-size:.88rem">${a.date} · ${a.mins} min read</span></div></article>`).join("")}
 const root=$("#articleRoot");if(root){const slug=new URLSearchParams(location.search).get("slug");const a=ARTICLES.find(x=>x.slug===slug)||ARTICLES[0];
  document.title=a.title+" — CoinScope Learn";
  root.innerHTML=`<span class="badge">${a.cat}</span><h1 style="font-size:clamp(1.9rem,4vw,2.8rem)">${a.title}</h1><p style="color:var(--muted)">${a.date} · ${a.mins} min read · CoinScope Research Team</p>
  <img src="${a.img}" alt="" style="border-radius:18px;height:380px;width:100%;object-fit:cover;margin:18px 0 26px">
  ${a.body.map(p=>`<p style="font-size:1.07rem;max-width:72ch">${p}</p>`).join("")}
  <div class="card" style="margin-top:30px"><h3>Enjoyed this guide?</h3><p>Get one practical crypto lesson in your inbox every Sunday morning.</p>
  <form class="newsletter" data-newsletter><input type="email" placeholder="you@example.com" required><button class="btn primary" type="submit">Subscribe</button></form></div>
  <h2 style="margin:38px 0 16px">Keep learning</h2><div class="grid3">${ARTICLES.filter(x=>x.slug!==a.slug).slice(0,3).map(x=>`<article class="card article-card"><img src="${x.img}" alt=""><div class="body"><span class="badge">${x.cat}</span><h3 style="margin-top:12px"><a href="article.html?slug=${x.slug}">${x.title}</a></h3><p>${x.excerpt}</p></div></article>`).join("")}</div>`;bindNewsletters()}}
/* generic forms */
function bindNewsletters(){$$("[data-newsletter]").forEach(f=>{if(f.dataset.bound)return;f.dataset.bound=1;f.onsubmit=e=>{e.preventDefault();const em=f.querySelector("input").value.trim();
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){toast("Please enter a valid email address.","error");return}
 const subs=store.get("subscribers",[]);if(subs.includes(em)){toast("You are already subscribed — welcome back!")}else{subs.push(em);store.set("subscribers",subs);toast("Subscribed! Your first CoinScope briefing arrives Sunday. 📬")}f.reset()}})}
function fieldErr(id,msg){const e=$("#"+id);if(e){e.textContent=msg;e.style.display=msg?"block":"none"}return !msg}
function initAuthForms(){
 const sf=$("#signupForm");if(sf)sf.onsubmit=async e=>{e.preventDefault();
  const name=$("#suName").value.trim(),email=$("#suEmail").value.trim().toLowerCase(),pw=$("#suPw").value,pw2=$("#suPw2").value;
  let ok=fieldErr("errName",name.length<2?"Please enter your full name.":"");
  ok=fieldErr("errEmail",/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)?"":"Enter a valid email address.")&&ok;
  ok=fieldErr("errPw",pw.length<8?"Password must be at least 8 characters.":"")&&ok;
  ok=fieldErr("errPw2",pw===pw2?"":"Passwords do not match.")&&ok;
  if(!ok)return;const users=store.get("users",[]);
  if(users.some(u=>u.email===email)){fieldErr("errEmail","An account with this email already exists. Try logging in.");return}
  const salt=Math.random().toString(36).slice(2);users.push({name,email,salt,hash:await hashPw(pw,salt)});store.set("users",users);
  store.set("session",{name,email});toast("Welcome to CoinScope, "+name.split(" ")[0]+"! 🎉");setTimeout(()=>location.href="portfolio.html",800)};
 const lf=$("#loginForm");if(lf)lf.onsubmit=async e=>{e.preventDefault();
  const email=$("#liEmail").value.trim().toLowerCase(),pw=$("#liPw").value;const users=store.get("users",[]);
  const u=users.find(x=>x.email===email);
  if(!u||u.hash!==await hashPw(pw,u.salt)){fieldErr("errLogin","Email or password is incorrect. New here? Create a free account.");return}
  store.set("session",{name:u.name,email:u.email});toast("Welcome back, "+u.name.split(" ")[0]+"!");
  const next=new URLSearchParams(location.search).get("next");setTimeout(()=>location.href=next||"portfolio.html",700)};
 const ff=$("#forgotForm");if(ff)ff.onsubmit=e=>{e.preventDefault();const email=$("#fpEmail").value.trim().toLowerCase();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){fieldErr("errForgot","Enter a valid email address.");return}
  toast("If an account exists for "+email+", a password reset link is on its way. 📧");ff.reset()};
 const cf=$("#contactForm");if(cf)cf.onsubmit=e=>{e.preventDefault();
  const name=$("#ctName").value.trim(),email=$("#ctEmail").value.trim(),msg=$("#ctMsg").value.trim();
  let ok=fieldErr("errCtName",name.length<2?"Please tell us your name.":"");
  ok=fieldErr("errCtEmail",/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)?"":"Enter a valid email address.")&&ok;
  ok=fieldErr("errCtMsg",msg.length<10?"Please write at least 10 characters.":"")&&ok;
  if(!ok)return;const msgs=store.get("messages",[]);msgs.push({name,email,topic:$("#ctTopic").value,msg,at:Date.now()});store.set("messages",msgs);
  toast("Message sent! Our team replies within one business day.");cf.reset()};}
/* home widgets */
function initHome(){const g=$("#gainers");if(g){const top=[...COINS].sort((a,b)=>b.h24-a.h24).slice(0,4);
  g.innerHTML=top.map(c=>`<div class="list-row"><a class="coin-cell" href="coin.html?sym=${c.sym}">${ico(c)}<span>${c.name}<small>${c.sym}</small></span></a><span class="num"><b>${fmtPrice(c.price)}</b><br>${pct(c.h24)}</span></div>`).join("")}
 const t=$("#trending");if(t){const top=[...COINS].sort((a,b)=>b.vol-a.vol).slice(0,4);
  t.innerHTML=top.map(c=>`<div class="list-row"><a class="coin-cell" href="coin.html?sym=${c.sym}">${ico(c)}<span>${c.name}<small>Vol ${fmtBig(c.vol)}</small></span></a><span class="num"><b>${fmtPrice(c.price)}</b><br>${pct(c.h24)}</span></div>`).join("")}
 const fg=$("#fearGreed");if(fg){fg.innerHTML=`<div style="font-size:2.6rem;font-weight:800">72</div><span class="badge">Greed</span><div style="height:10px;border-radius:99px;background:linear-gradient(90deg,#f6465d,#f5b544,#22c55e);margin:16px 0 8px;position:relative"><span style="position:absolute;left:72%;top:-5px;width:20px;height:20px;border-radius:50%;background:#fff;border:3px solid #0b1220;transform:translateX(-50%)"></span></div><p style="color:var(--muted);margin:0">Market sentiment is leaning greedy. Momentum is strong, but position sizing still matters.</p>`}}
document.addEventListener("DOMContentLoaded",()=>{
 renderTicker();renderAuthArea();initMarket();initCoin();renderPortfolio();initConverter();initLearn();initAuthForms();initHome();bindNewsletters();
 const tb=$("#themeBtn");if(tb)tb.onclick=()=>{const next=document.documentElement.dataset.theme==="light"?"dark":"light";store.set("theme",next);applyTheme();toast(next==="light"?"Light theme on ☀️":"Dark theme on 🌙")};
 const mb=$("#menuBtn");if(mb)mb.onclick=()=>$("#navLinks").classList.toggle("open");
 const yr=$("#year");if(yr)yr.textContent=new Date().getFullYear();
});
