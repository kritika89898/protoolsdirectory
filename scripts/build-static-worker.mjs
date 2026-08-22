import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const assets = {
  "/": ["preview/index.html", "text/html; charset=utf-8"],
  "/index.html": ["preview/index.html", "text/html; charset=utf-8"],
  "/prompts": ["preview/prompts.html", "text/html; charset=utf-8"],
  "/prompts.html": ["preview/prompts.html", "text/html; charset=utf-8"],
  "/guides": ["preview/guides.html", "text/html; charset=utf-8"],
  "/guides.html": ["preview/guides.html", "text/html; charset=utf-8"],
  "/guide.html": ["preview/guide.html", "text/html; charset=utf-8"],
  "/tool.html": ["preview/tool.html", "text/html; charset=utf-8"],
  "/submit": ["preview/submit.html", "text/html; charset=utf-8"],
  "/submit.html": ["preview/submit.html", "text/html; charset=utf-8"],
  "/admin.html": ["preview/admin.html", "text/html; charset=utf-8"],
  "/styles.css": ["preview/styles.css", "text/css; charset=utf-8"],
  "/resources.json": ["preview/resources.json", "application/json; charset=utf-8"],
  "/prompts.json": ["preview/prompts.json", "application/json; charset=utf-8"],
  "/og.png": ["public/og.png", "image/png"],
};

const assetBody = (route, file) => {
  let body = readFileSync(resolve(file));
  if (route === "/admin.html") {
    body = Buffer.from(body.toString("utf8")
      .replace("real access is protected by ChatGPT sign-in and an owner allowlist", "production access is protected by Cloudflare Access and an owner allowlist")
      .replace("owner@example.com", "kritikabhanariya101@gmail.com")
      .replace('href="/">Exit preview</a>', 'href="/cdn-cgi/access/logout">Sign out</a>'));
  }
  return body.toString("base64");
};

const encoded = Object.fromEntries(Object.entries(assets).map(([route, [file, type]]) => [route, {
  type,
  body: assetBody(route, file),
}]));

const worker = `const assets=${JSON.stringify(encoded)};
const decode=(source)=>Uint8Array.from(atob(source),char=>char.charCodeAt(0));
const clean=(value,max)=>typeof value==="string"?value.trim().slice(0,max):"";
const slugify=value=>value.toLowerCase().replace(/&/g," and ").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80)||"resource";

async function submit(request,env){
  if(!env?.DB)return Response.json({error:"Submissions are temporarily unavailable."},{status:503});
  let payload;try{payload=await request.json()}catch{return Response.json({error:"Invalid request."},{status:400})}
  if(payload.website)return Response.json({ok:true},{status:202});
  const name=clean(payload.name,100),officialUrl=clean(payload.officialUrl,500),submitterName=clean(payload.submitterName,100),submitterEmail=clean(payload.submitterEmail,180).toLowerCase(),relationship=clean(payload.relationship,40),primaryTask=clean(payload.primaryTask,240),notes=clean(payload.notes,2000);
  if(!name||!officialUrl||!submitterName||!submitterEmail||!relationship||!primaryTask)return Response.json({error:"Please complete every required field."},{status:400});
  if(!/^\\S+@\\S+\\.\\S+$/.test(submitterEmail))return Response.json({error:"Enter a valid email address."},{status:400});
  let parsed;try{parsed=new URL(officialUrl)}catch{return Response.json({error:"Enter a valid website URL."},{status:400})}
  if(!["http:","https:"].includes(parsed.protocol))return Response.json({error:"The website must use HTTP or HTTPS."},{status:400});
  const duplicate=await env.DB.prepare("SELECT id FROM submissions WHERE official_url = ? AND status = 'pending' LIMIT 1").bind(parsed.toString()).first();
  if(duplicate)return Response.json({error:"This website is already waiting for review."},{status:409});
  const result=await env.DB.prepare("INSERT INTO submissions (name,official_url,submitter_name,submitter_email,relationship,primary_task,notes,status) VALUES (?,?,?,?,?,?,?,'pending')").bind(name,parsed.toString(),submitterName,submitterEmail,relationship,primaryTask,notes).run();
  return Response.json({submission:{id:result.meta?.last_row_id,status:"pending"}},{status:201});
}

let accessKeys={expiresAt:0,keys:[]};
const base64UrlBytes=value=>{const normalized=value.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-value.length%4)%4),binary=atob(normalized);return Uint8Array.from(binary,char=>char.charCodeAt(0))};
const jwtJson=value=>JSON.parse(new TextDecoder().decode(base64UrlBytes(value)));
const accessTeamDomain=env=>String(env?.CF_ACCESS_TEAM_DOMAIN||"").trim().replace(/^https?:\\/\\//i,"").replace(/\\/$/,"");

async function getAccessKey(team,kid){
  if(Date.now()>=accessKeys.expiresAt){
    const response=await fetch("https://"+team+"/cdn-cgi/access/certs",{cf:{cacheEverything:true,cacheTtl:300}});
    if(!response.ok)throw new Error("Cloudflare Access signing keys are unavailable.");
    const body=await response.json();accessKeys={expiresAt:Date.now()+300000,keys:Array.isArray(body.keys)?body.keys:[]};
  }
  const jwk=accessKeys.keys.find(key=>key.kid===kid);if(!jwk)throw new Error("Cloudflare Access signing key was not found.");
  return crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
}

async function cloudflareAccessIdentity(request,env,ctx){
  if(ctx?.access?.getIdentity){
    try{const identity=await ctx.access.getIdentity();if(identity?.email)return {email:String(identity.email).toLowerCase(),id:String(identity.id||identity.user_uuid||identity.email)}}catch{}
  }
  const team=accessTeamDomain(env),audience=String(env?.CF_ACCESS_AUD||"").trim(),token=request.headers.get("Cf-Access-Jwt-Assertion")||"";
  if(!team||!audience||!token)return null;
  const parts=token.split(".");if(parts.length!==3)return null;
  try{
    const header=jwtJson(parts[0]),payload=jwtJson(parts[1]),now=Math.floor(Date.now()/1000),audiences=Array.isArray(payload.aud)?payload.aud:[payload.aud];
    if(header.alg!=="RS256"||!header.kid||!audiences.includes(audience))return null;
    if(typeof payload.exp!=="number"||payload.exp<=now||typeof payload.iat!=="number"||payload.iat>now+60)return null;
    if(typeof payload.nbf==="number"&&payload.nbf>now+60)return null;
    const issuer=String(payload.iss||"").replace(/\\/$/,"");if(issuer!=="https://"+team)return null;
    const key=await getAccessKey(team,header.kid),signature=base64UrlBytes(parts[2]),message=new TextEncoder().encode(parts[0]+"."+parts[1]);
    if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,signature,message))return null;
    const email=String(payload.email||"").trim().toLowerCase(),id=String(payload.sub||email);return email?{email,id}:null;
  }catch{return null}
}

async function adminIdentity(request,env,ctx){
  if(String(env?.AUTH_PROVIDER||"openai_sites")==="cloudflare_access")return cloudflareAccessIdentity(request,env,ctx);
  const email=request.headers.get("oai-authenticated-user-email")?.toLowerCase()||"",id=request.headers.get("oai-authenticated-user-id")||"";
  return email&&id?{email,id}:null;
}
async function authorizeAdmin(request,env,ctx,browser=false){
  const identity=await adminIdentity(request,env,ctx),emails=String(env?.ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean),ids=String(env?.ADMIN_USER_IDS||"").split(",").map(x=>x.trim()).filter(Boolean);
  if(!identity){
    if(browser&&String(env?.AUTH_PROVIDER||"openai_sites")!=="cloudflare_access")return {response:Response.redirect(new URL("/signin-with-chatgpt?return_to=%2Fadmin",request.url),302)};
    return {response:browser?new Response("Cloudflare Access authentication required.",{status:401,headers:{"content-type":"text/plain; charset=utf-8"}}):Response.json({error:"Unauthorized"},{status:401})};
  }
  if(!emails.includes(identity.email)&&!ids.includes(identity.id))return {response:browser?new Response("Administrator access required.",{status:403,headers:{"content-type":"text/plain; charset=utf-8"}}):Response.json({error:"Unauthorized"},{status:403})};
  return {identity};
}

async function catalog(env){
  if(!env?.DB)return Response.json({error:"Catalog database unavailable."},{status:503});
  const [rr,tr,fr,cr]=await env.DB.batch([
    env.DB.prepare("SELECT id, slug, name, official_url, canonical_domain, resource_type, is_ai, primary_task, summary, pricing, login_required, installation_required, verification_status FROM resources WHERE published = 1 ORDER BY name"),
    env.DB.prepare("SELECT t.resource_id, t.search_phrase FROM tasks t JOIN resources r ON r.id=t.resource_id WHERE r.published=1 ORDER BY t.resource_id,t.sort_order"),
    env.DB.prepare("SELECT f.resource_id, f.feature FROM features f JOIN resources r ON r.id=f.resource_id WHERE r.published=1 ORDER BY f.resource_id,f.sort_order"),
    env.DB.prepare("SELECT rc.resource_id, c.name FROM resource_categories rc JOIN categories c ON c.id=rc.category_id JOIN resources r ON r.id=rc.resource_id WHERE r.published=1 ORDER BY rc.resource_id,c.name")
  ]);
  const group=(rows,key)=>rows.reduce((m,row)=>(m[row.resource_id]??=[],m[row.resource_id].push(String(row[key])),m),{}),tasks=group(tr.results||[],"search_phrase"),features=group(fr.results||[],"feature"),categories=group(cr.results||[],"name");
  const resources=(rr.results||[]).map(r=>({id:r.id,slug:r.slug,name:r.name,url:r.official_url,domain:r.canonical_domain,type:r.resource_type,isAi:Boolean(r.is_ai),primaryTask:r.primary_task,summary:r.summary,pricing:r.pricing,loginRequired:r.login_required===null?null:Boolean(r.login_required),installationRequired:r.installation_required===null?null:Boolean(r.installation_required),verificationStatus:r.verification_status,categories:categories[r.id]||[],tasks:tasks[r.id]||[],features:features[r.id]||[]}));
  return Response.json({resources},{headers:{"cache-control":"public, max-age=60"}});
}

async function listSubmissions(request,env,ctx){
  const auth=await authorizeAdmin(request,env,ctx);if(auth.response)return auth.response;
  const requested=new URL(request.url).searchParams.get("status")||"pending",status=["pending","approved","rejected","all"].includes(requested)?requested:"pending";
  const result=status==="all"?await env.DB.prepare("SELECT * FROM submissions ORDER BY created_at DESC LIMIT 100").all():await env.DB.prepare("SELECT * FROM submissions WHERE status = ? ORDER BY created_at DESC LIMIT 100").bind(status).all();
  return Response.json({submissions:result.results||[]});
}

async function reviewSubmission(request,env,ctx,id){
  const auth=await authorizeAdmin(request,env,ctx);if(auth.response)return auth.response;
  const origin=request.headers.get("origin");if(origin&&origin!==new URL(request.url).origin)return Response.json({error:"Cross-site request rejected."},{status:403});
  const reviewer=auth.identity.email;let payload;try{payload=await request.json()}catch{return Response.json({error:"Invalid request."},{status:400})}
  const action=clean(payload.action,20);if(!["update","approve","reject"].includes(action))return Response.json({error:"Invalid review action."},{status:400});
  const submission=await env.DB.prepare("SELECT * FROM submissions WHERE id=? LIMIT 1").bind(id).first();if(!submission)return Response.json({error:"Submission not found."},{status:404});
  if(submission.status!=="pending"&&action!=="update")return Response.json({error:"This submission has already been reviewed."},{status:409});
  const name=clean(payload.name??submission.name,100),officialUrl=clean(payload.officialUrl??submission.official_url,500),primaryTask=clean(payload.primaryTask??submission.primary_task,240),notes=clean(payload.notes??submission.notes,2000);if(!name||!officialUrl||!primaryTask)return Response.json({error:"Name, URL, and primary task are required."},{status:400});
  let parsed;try{parsed=new URL(officialUrl)}catch{return Response.json({error:"Enter a valid URL."},{status:400})}if(!["http:","https:"].includes(parsed.protocol))return Response.json({error:"URL must use HTTP or HTTPS."},{status:400});
  if(action==="update"){await env.DB.prepare("UPDATE submissions SET name=?,official_url=?,primary_task=?,notes=? WHERE id=? AND status='pending'").bind(name,parsed.toString(),primaryTask,notes,id).run();return Response.json({ok:true,status:"pending"})}
  if(action==="reject"){await env.DB.prepare("UPDATE submissions SET name=?,official_url=?,primary_task=?,notes=?,status='rejected',reviewed_at=CURRENT_TIMESTAMP,reviewed_by_email=? WHERE id=?").bind(name,parsed.toString(),primaryTask,notes,reviewer,id).run();return Response.json({ok:true,status:"rejected"})}
  if(await env.DB.prepare("SELECT id FROM resources WHERE official_url=? LIMIT 1").bind(parsed.toString()).first())return Response.json({error:"This website already exists in the directory."},{status:409});
  const resourceType=["web_utility","interactive","reference_site","developer_resource"].includes(clean(payload.resourceType,40))?clean(payload.resourceType,40):"web_utility",verificationStatus=["verified","partially_verified"].includes(clean(payload.verificationStatus,40))?clean(payload.verificationStatus,40):"partially_verified",category=clean(payload.category,100),categoryRow=category?await env.DB.prepare("SELECT id FROM categories WHERE name=? LIMIT 1").bind(category).first():null,maxRow=await env.DB.prepare("SELECT COALESCE(MAX(id),0) AS max_id FROM resources").first(),resourceId=Number(maxRow?.max_id||0)+1;
  let slug=slugify(name);for(let suffix=2;await env.DB.prepare("SELECT id FROM resources WHERE slug=? LIMIT 1").bind(slug).first();suffix++)slug=slugify(name)+"-"+suffix;
  const domain=parsed.hostname.replace(/^www\\./,""),summary=notes?notes.split(/\\r?\\n/)[0].slice(0,400):"A web resource that helps users "+primaryTask.charAt(0).toLowerCase()+primaryTask.slice(1)+".";
  const statements=[env.DB.prepare("INSERT INTO resources (id,slug,name,official_url,canonical_domain,resource_type,is_ai,primary_task,summary,pricing,verification_status,published) VALUES (?,?,?,?,?,?,0,?,?,'unknown',?,1)").bind(resourceId,slug,name,parsed.toString(),domain,resourceType,primaryTask,summary,verificationStatus),env.DB.prepare("INSERT INTO tasks (resource_id,sort_order,search_phrase) VALUES (?,0,?)").bind(resourceId,primaryTask),env.DB.prepare("UPDATE submissions SET name=?,official_url=?,primary_task=?,notes=?,status='approved',reviewed_at=CURRENT_TIMESTAMP,reviewed_by_email=? WHERE id=? AND status='pending'").bind(name,parsed.toString(),primaryTask,notes,reviewer,id)];
  if(categoryRow)statements.push(env.DB.prepare("INSERT INTO resource_categories (resource_id,category_id) VALUES (?,?)").bind(resourceId,categoryRow.id));
  await env.DB.batch(statements);return Response.json({ok:true,status:"approved",resource:{id:resourceId,slug}});
}

export default {async fetch(request,env,ctx){
  const path=new URL(request.url).pathname.replace(/\\/$/,"")||"/";
  if(path==="/api/submissions"&&request.method==="POST")return submit(request,env);
  if(path==="/api/resources"&&request.method==="GET")return catalog(env);
  if(path==="/api/admin/submissions"&&request.method==="GET")return listSubmissions(request,env,ctx);
  const reviewMatch=path.match(/^\\/api\\/admin\\/submissions\\/(\\d+)$/);if(reviewMatch&&request.method==="PATCH")return reviewSubmission(request,env,ctx,Number(reviewMatch[1]));
  if(path==="/admin"||path==="/admin.html"){const auth=await authorizeAdmin(request,env,ctx,true);if(auth.response)return auth.response;return new Response(decode(assets["/admin.html"].body),{headers:{"content-type":"text/html; charset=utf-8","cache-control":"private, no-store","x-frame-options":"DENY"}})}
  const asset=path.startsWith("/tools/")?assets["/tool.html"]:path.startsWith("/guides/")?assets["/guide.html"]:assets[path];
  if(!asset)return new Response("Not found",{status:404});
  return new Response(decode(asset.body),{headers:{"content-type":asset.type,"cache-control":asset.type.startsWith("text/html")?"public, max-age=300":"public, max-age=3600","x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin"}});
}};`;

mkdirSync(resolve("dist/server"), { recursive: true });
writeFileSync(resolve("dist/server/index.js"), worker);
console.log(`Built static worker with ${Object.keys(assets).length} routes.`);
