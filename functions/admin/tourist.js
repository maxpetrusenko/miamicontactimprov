// GET /admin/tourist: door page for looking up a code and marking it redeemed.
// The page holds no data; every action needs the admin token, sent as a Bearer header.
const PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Door check</title>
<style>
body{font-family:Georgia,serif;background:#F3EDE1;color:#171512;max-width:420px;margin:0 auto;padding:24px 16px}
input,button{font:inherit;font-size:18px;padding:14px;border:2px solid #171512;border-radius:10px;width:100%;box-sizing:border-box;margin-top:10px;background:#fff;color:#171512}
button{background:#171512;color:#F3EDE1;cursor:pointer}
button.go{background:#9C5A38;color:#171512;border-color:#9C5A38}
#out{margin-top:18px;font-size:18px;line-height:1.5}
.ok{color:#1d6b35}.bad{color:#a02020}
</style></head><body>
<h1>Door check</h1>
<input id="tok" type="password" placeholder="Admin token" autocomplete="current-password">
<input id="code" placeholder="Code, email or phone" autocapitalize="characters" autocomplete="off">
<button id="look">Look up</button>
<div id="out" role="status" aria-live="polite"></div>
<script>
var tok=document.getElementById('tok'),code=document.getElementById('code'),out=document.getElementById('out');
try{tok.value=sessionStorage.getItem('mci_tt')||''}catch(e){}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function call(action){
  try{sessionStorage.setItem('mci_tt',tok.value)}catch(e){}
  return fetch('/api/tourist-admin',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok.value},body:JSON.stringify({action:action,code:code.value})})
    .then(function(r){return r.json().then(function(d){return{s:r.status,d:d}})});
}
function show(res){
  if(res.s===401){out.innerHTML='<p class="bad">Wrong token.</p>';return}
  if(res.s===404){out.innerHTML='<p class="bad">No such code.</p>';return}
  if(!res.d.ok){out.innerHTML='<p class="bad">Enter a code.</p>';return}
  var r=res.d.row,st=r.redeemed?'<p class="bad">ALREADY USED '+esc(r.redeemed_at)+'</p>':'<p class="ok">VALID, not used yet</p>';
  if(res.d.just_redeemed)st='<p class="ok">Marked redeemed.</p>';
  out.innerHTML='<p><b>'+esc(r.code)+'</b><br>'+esc(r.name)+'<br>'+esc(r.email)+'<br>'+esc(r.phone)+'<br>Issued '+esc(r.created_at)+'</p>'+st+(r.redeemed?'':'<button class="go" id="red">Mark redeemed</button>');
  var b=document.getElementById('red');if(b)b.onclick=function(){call('redeem').then(show)};
}
document.getElementById('look').onclick=function(){call('lookup').then(show)};
code.addEventListener('keydown',function(e){if(e.key==='Enter')document.getElementById('look').click()});
</script></body></html>`;

export function onRequestGet() {
  return new Response(PAGE, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
