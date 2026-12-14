const enc=new TextEncoder();
const dec=new TextDecoder();
let googleKeys;
let googleKeysUntil=0;
const decode=value=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const readPart=value=>JSON.parse(dec.decode(decode(value)));

async function googleEmail(token,client,allowed) {
  if(typeof token!=='string' || token.length>6000 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return null;
  const [headerPart,payloadPart,signature]=token.split('.');
  let header,claims;
  try {header=readPart(headerPart); claims=readPart(payloadPart);} catch {return null;}
  const now=Date.now()/1000;
  const email=typeof claims?.email==='string'?claims.email.toLowerCase():'';
  if(header?.alg!=='RS256' || typeof header.kid!=='string' || !client ||
     claims?.aud!==client || !['accounts.google.com','https://accounts.google.com'].includes(claims.iss) ||
     claims.email_verified!==true || !claims.sub || !Number.isFinite(claims.exp) || claims.exp<=now ||
     !Number.isFinite(claims.iat) || claims.iat>now+60 || !allowed.has(email)) return null;
  if(!googleKeys || now>=googleKeysUntil) {
    const response=await fetch('https://www.googleapis.com/oauth2/v3/certs',{signal:AbortSignal.timeout(6000)});
    if(!response.ok) throw Error('Google public keys unavailable.');
    const {keys}=await response.json();
    if(!Array.isArray(keys)) throw Error('Invalid Google public keys.');
    googleKeys=keys;
    googleKeysUntil=now+Math.min(3600,Number(response.headers.get('Cache-Control')?.match(/max-age=(\d+)/)?.[1]||300));
  }
  const jwk=googleKeys.find(key=>key.kid===header.kid && key.kty==='RSA');
  if(!jwk) return null;
  const algorithm={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
  const key=await crypto.subtle.importKey('jwk',jwk,algorithm,false,['verify']);
  return await crypto.subtle.verify(algorithm,key,decode(signature),enc.encode(headerPart+'.'+payloadPart))?email:null;
}
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});

export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname!=='/api') {
      if(!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405});
      const file=url.pathname==='/'?'/index.html':url.pathname;
      const asset=Object.hasOwn(assets,file)?assets[file]:null;
      if(!asset)return new Response(null,{status:404});
      const [type,data]=asset;
      const content=request.method==='HEAD'?null:Uint8Array.from(atob(data),c=>c.charCodeAt(0));
      return new Response(content,{headers:{'Content-Type':type,'Cache-Control':'private, no-store','Referrer-Policy':'strict-origin-when-cross-origin','Cross-Origin-Opener-Policy':'same-origin-allow-popups','X-Content-Type-Options':'nosniff'}});
    }
    if(request.method!=='POST' || request.headers.get('Origin')!==url.origin) return json({error:'Neplatný pôvod požiadavky.'},403);
    if(!env.NAS_DOMOV_BRIDGE || !env.NAS_DOMOV_GAS) return json({ok:false,error:'Prepojenie s Google ešte nie je aktivované.'});
    try {
      if(Number(request.headers.get('Content-Length')||0)>3000000) return json({ok:false,error:'Požiadavka je príliš veľká.'},413);
      const raw=await request.text();
      if(raw.length>3000000) return json({ok:false,error:'Požiadavka je príliš veľká.'},413);
      let input;
      try {input=JSON.parse(raw);} catch {return json({ok:false,error:'Neplatná požiadavka.'},400);}
      if(!input || typeof input!=='object' || Array.isArray(input)) return json({ok:false,error:'Neplatná požiadavka.'},400);
      const {token,...operation}=input;
      let email;
      try {email=await googleEmail(token,env.NAS_DOMOV_GOOGLE_CLIENT,new Set(String(env.NAS_DOMOV_ALLOWED||'').toLowerCase().split(',').map(v=>v.trim()).filter(Boolean)));}
      catch {return json({ok:false,retryable:true,error:'Overenie prihlásenia cez Google teraz neodpovedá. Skúste znova.'});}
      if(!email) return json({ok:false,error:'Prihlásenie vypršalo alebo účet nemá prístup. Prihláste sa cez Google.'});
      const payload=JSON.stringify(operation);
      const ts=String(Math.floor(Date.now()/1000));
      const key=await crypto.subtle.importKey('raw',enc.encode(env.NAS_DOMOV_BRIDGE),{name:'HMAC',hash:'SHA-256'},false,['sign']);
      const signed=await crypto.subtle.sign('HMAC',key,enc.encode(ts+'.'+email+'.'+payload));
      const signature=Array.from(new Uint8Array(signed),b=>b.toString(16).padStart(2,'0')).join('');
      const response=await fetch(env.NAS_DOMOV_GAS,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({ts,email,payload,signature}),redirect:'follow',signal:AbortSignal.timeout(operation.op==='get'?20000:27000)});
      if(!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) return json({ok:false,retryable:true,error:'Google Apps Script neodpovedal. Skúste načítať údaje znova.'});
      const data=await response.json();
      if(data.ok===false && /Prihláste sa cez Google/.test(data.error||'')) return json({ok:false,error:'Prepojenie s Google ešte nie je aktivované.'});
      if(!data.ok && /Úložisko sa používa/.test(data.error||'')) return json({...data,retryable:true});
      return json(data);
    } catch {return json({ok:false,retryable:true,error:'Nepodarilo sa spojiť s Google úložiskom. Skúste načítať údaje znova.'});}
  }
};
