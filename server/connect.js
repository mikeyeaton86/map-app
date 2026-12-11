// The "Connect your Terrafold account" page the WordPress plugin sends people to. It runs on our own
// origin, so it can use the normal session cookie and sign-in API. On "Allow" the API returns a redirect
// back to the site with a one-time code; the site's server swaps that code for a token (POST /api/connect/token).

/** https://site.com/wp → { url: 'https://site.com/wp', host: 'site.com' }, or null for anything that isn't a plain web address. */
export function cleanSiteUrl(raw) {
  let u; try { u = new URL(String(raw || '')); } catch { return null; }
  if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password) return null;
  // Plain http only for local test sites; a real site must use https so the code can't be read in transit.
  if (u.protocol === 'http:' && !/^(localhost|127\.0\.0\.1|\[::1\])$|\.(test|local|localhost)$/.test(u.hostname)) return null;
  return { url: `${u.origin}${u.pathname.replace(/\/+$/, '')}`, host: u.hostname.toLowerCase(), origin: u.origin };
}

/** The return address must be on the site being connected, so a code is only ever handed to that site. */
export function cleanReturnUrl(raw, site) {
  let u; try { u = new URL(String(raw || '')); } catch { return null; }
  return u.origin === site.origin ? u : null;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

export function connectPage({ site, ret, state, user, workspaces, current, error, kind = 'wordpress' }) {
  const what = kind === 'shopify' ? 'Shopify store' : 'WordPress site';
  const where = kind === 'shopify' ? 'Shopify' : 'WordPress';
  const can = kind === 'shopify'
    ? `This Shopify store will be able to <b>see the names of your maps</b> so you can add them to your theme, and a plan you buy in Shopify will apply to this workspace. It can’t change or delete anything.`
    : `This WordPress site will be able to <b>see the names of your maps</b> so you can pick one when adding a map to a page. It can’t change or delete anything.`;
  const body = error
    ? `<h1>Can’t connect this site</h1><p>${esc(error)}</p>`
    : !user
      ? `<h1>Sign in to connect <b>${esc(site.host)}</b></h1>
        <p class="lede">Sign in to Terrafold, then choose whether this ${what} can list your maps.</p>
        <form id="login">
          <label>Email<input name="email" type="email" autocomplete="email" required></label>
          <label>Password<input name="password" type="password" autocomplete="current-password" required></label>
          <p class="err" role="alert"></p>
          <button class="primary" type="submit">Sign in</button>
        </form>
        <form id="signup" hidden>
          <label>Your name<input name="name" autocomplete="name"></label>
          <label>Email<input name="email" type="email" autocomplete="email" required></label>
          <label>Password <span class="small">(at least 10 characters)</span><input name="password" type="password" autocomplete="new-password" minlength="10" required></label>
          <p class="err" role="alert"></p>
          <button class="primary" type="submit">Create free account</button>
        </form>
        <p class="small" id="toSignup">No account yet? <a href="#" data-show="signup">Create one for free</a>.</p>
        <p class="small" id="toLogin" hidden>Already have an account? <a href="#" data-show="login">Sign in</a>.</p>`
      : `<h1>Connect <b>${esc(site.host)}</b> to Terrafold?</h1>
        <p class="lede">${can}</p>
        <form id="allow">
          ${workspaces.length > 1 ? `<label>Workspace<select name="workspace">${workspaces.map((w) => `<option value="${esc(w.id)}"${w.id === current ? ' selected' : ''}>${esc(w.name)}</option>`).join('')}</select></label>`
            : `<p class="ws">Workspace: <b>${esc(workspaces[0]?.name || '')}</b></p><input type="hidden" name="workspace" value="${esc(workspaces[0]?.id || '')}">`}
          <p class="small">Signed in as ${esc(user.email)}. You can disconnect any time from ${where} or from your Terrafold account.</p>
          <p class="err" role="alert"></p>
          <div class="row"><button type="button" id="deny">Cancel</button><button class="primary" type="submit">Allow</button></div>
        </form>
        <div id="done" hidden><h1>Connected</h1><p class="lede">Go back to the Shopify tab: your maps are listed there now. You can close this tab.</p></div>`;
  const data = JSON.stringify({ site: site.url, ret: ret?.href || null, state, kind }).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Connect a website · Terrafold</title><link rel="icon" href="/favicon.svg">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F4EFE6;color:#1F2420;font:15px/1.55 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;padding:24px}
main{width:100%;max-width:440px;background:#fff;border:1px solid #DCCDB3;border-radius:16px;padding:32px;box-shadow:0 20px 50px -30px rgba(31,36,32,.35)}
.brand{display:flex;align-items:center;gap:10px;font:400 22px/1 Fraunces,Georgia,serif;letter-spacing:-.015em;margin-bottom:24px}.brand img{width:28px;height:28px}
h1{font:400 24px/1.25 Fraunces,Georgia,serif;letter-spacing:-.01em;margin:0 0 10px}h1 b{font-weight:600}.lede{margin:0 0 20px;color:#3d443e}
label{display:block;font-weight:600;font-size:13px;margin:0 0 14px}input,select{display:block;width:100%;margin-top:6px;padding:10px 12px;border:1px solid #cdbfa6;border-radius:10px;font:inherit;background:#fff}
input:focus,select:focus,button:focus-visible{outline:2px solid #A9573A;outline-offset:1px}
button{font:inherit;font-weight:600;padding:10px 18px;border-radius:999px;border:1px solid #cdbfa6;background:#fff;color:#1F2420;cursor:pointer}
.primary{background:#A9573A;border-color:#A9573A;color:#fff}.row{display:flex;gap:10px;justify-content:flex-end;margin-top:8px}
.small{font-size:13px;color:#5E6B4F}.err{color:#a3261b;font-size:13px;min-height:1em;margin:0 0 8px}.ws{margin:0 0 8px}a{color:#A9573A}
</style></head><body><main>
<div class="brand"><img src="/favicon.svg" alt="">Terrafold</div>
${body}
</main>
<script>
const D=${data};
const err=(m)=>{document.querySelectorAll('.err').forEach((e)=>{e.textContent=m||'';});};
const show=(id)=>{['login','signup'].forEach((f)=>{const el=document.getElementById(f);if(el)el.hidden=f!==id;});const a=document.getElementById('toSignup'),b=document.getElementById('toLogin');if(a)a.hidden=id==='signup';if(b)b.hidden=id!=='signup';err();};
document.querySelectorAll('[data-show]').forEach((a)=>a.addEventListener('click',(e)=>{e.preventDefault();show(a.dataset.show);}));
const back=(params)=>{const u=new URL(D.ret);for(const[k,v]of Object.entries(params))u.searchParams.set(k,v);location.href=u.href;};
const post=async(path,body)=>{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),credentials:'same-origin'});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Something went wrong. Try again.');return j;};
document.getElementById('login')?.addEventListener('submit',async(e)=>{e.preventDefault();err();const f=new FormData(e.target);
  try{await post('/api/auth/login',{email:f.get('email'),password:f.get('password')});location.reload();}catch(x){err(x.message);}});
document.getElementById('signup')?.addEventListener('submit',async(e)=>{e.preventDefault();err();const f=new FormData(e.target);
  try{await post('/api/auth/signup',{name:f.get('name'),email:f.get('email'),password:f.get('password')});location.reload();}catch(x){err(x.message);}});
const finish=(html)=>{const a=document.getElementById('allow');if(a)a.hidden=true;const d=document.getElementById('done');if(html)d.innerHTML=html;d.hidden=false;document.querySelector('main h1')?.remove();document.querySelector('.lede')?.remove();};
document.getElementById('allow')?.addEventListener('submit',async(e)=>{e.preventDefault();err();const f=new FormData(e.target);
  try{if(D.kind==='shopify'){await post('/api/connect/approve',{shopify:D.state,workspace:f.get('workspace')});finish();try{window.close();}catch{}return;}
    const j=await post('/api/connect/approve',{site:D.site,workspace:f.get('workspace')});back({code:j.code,state:D.state});}catch(x){err(x.message);}});
document.getElementById('deny')?.addEventListener('click',()=>{if(D.kind==='shopify'){finish('<h1>Not connected</h1><p class="lede">Nothing was shared. You can close this tab.</p>');return;}back({error:'access_denied',state:D.state});});
</script></body></html>`;
}
