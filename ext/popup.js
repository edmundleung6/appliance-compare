const SITE="https://edmundleung6.github.io/appliance-compare/";const $=s=>document.querySelector(s);
const nz=x=>(x||"").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g,"");
const pr=i=>i.lo==null?"未有報價":(i.lo==i.hi?"HK$"+i.lo.toLocaleString():"HK$"+i.lo.toLocaleString()+" – "+i.hi.toLocaleString());
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function go(){const t=$("#q").value.split(/\s+/).map(nz).filter(Boolean);
 $("#open").href=SITE+(t.length?"?q="+encodeURIComponent($("#q").value.trim()):"");
 if(!t.length){$("#r").innerHTML='<div class="s" style="padding:6px">輸入機身貼紙上嘅型號頭幾個字母數字就得。資料日期 '+ITEMS_DATE+'，價錢只供參考。</div>';return}
 const L=ITEMS.filter(i=>{const h=nz(i.b+i.m+i.t+i.n);return t.every(x=>h.includes(x))}).slice(0,30);
 $("#r").innerHTML=L.length?L.map(i=>'<div class="i"><div class="s">'+esc(i.b)+' · '+esc(i.t)+'</div><div class="t">'+esc(i.m)+'</div><div class="s">'+esc(i.cap)+(i.x?' · '+esc(i.x):'')+(i.e?' · '+i.e+'級能源':'')+'</div><div class="s">'+esc(i.dim)+'</div><div class="p">'+pr(i)+'</div></div>').join(""):'<div class="s" style="padding:6px">搵唔到。試只輸入型號前半部，或開完整網站。</div>'}
$("#q").oninput=go;go();
