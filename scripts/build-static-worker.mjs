import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const assets = {
  "/": ["preview/index.html", "text/html; charset=utf-8"],
  "/index.html": ["preview/index.html", "text/html; charset=utf-8"],
  "/prompts": ["preview/prompts.html", "text/html; charset=utf-8"],
  "/prompts.html": ["preview/prompts.html", "text/html; charset=utf-8"],
  "/tool.html": ["preview/tool.html", "text/html; charset=utf-8"],
  "/submit": ["preview/submit.html", "text/html; charset=utf-8"],
  "/submit.html": ["preview/submit.html", "text/html; charset=utf-8"],
  "/styles.css": ["preview/styles.css", "text/css; charset=utf-8"],
  "/resources.json": ["preview/resources.json", "application/json; charset=utf-8"],
  "/prompts.json": ["preview/prompts.json", "application/json; charset=utf-8"],
  "/og.png": ["public/og.png", "image/png"],
};

const encoded = Object.fromEntries(Object.entries(assets).map(([route, [file, type]]) => [route, {
  type,
  body: readFileSync(resolve(file)).toString("base64"),
}]));

const worker = `const assets=${JSON.stringify(encoded)};
const decode=(source)=>Uint8Array.from(atob(source),char=>char.charCodeAt(0));
const clean=(value,max)=>typeof value==="string"?value.trim().slice(0,max):"";
async function submit(request,env){
  if(!env?.DB) return Response.json({error:"Submissions are temporarily unavailable."},{status:503});
  let payload; try{payload=await request.json()}catch{return Response.json({error:"Invalid request."},{status:400})}
  if(payload.website) return Response.json({ok:true},{status:202});
  const name=clean(payload.name,100),officialUrl=clean(payload.officialUrl,500),submitterName=clean(payload.submitterName,100),submitterEmail=clean(payload.submitterEmail,180).toLowerCase(),relationship=clean(payload.relationship,40),primaryTask=clean(payload.primaryTask,240),notes=clean(payload.notes,2000);
  if(!name||!officialUrl||!submitterName||!submitterEmail||!relationship||!primaryTask) return Response.json({error:"Please complete every required field."},{status:400});
  if(!/^\\S+@\\S+\\.\\S+$/.test(submitterEmail)) return Response.json({error:"Enter a valid email address."},{status:400});
  let parsed; try{parsed=new URL(officialUrl)}catch{return Response.json({error:"Enter a valid website URL."},{status:400})}
  if(!["http:","https:"].includes(parsed.protocol)) return Response.json({error:"The website must use HTTP or HTTPS."},{status:400});
  const duplicate=await env.DB.prepare("SELECT id FROM submissions WHERE official_url = ? AND status = 'pending' LIMIT 1").bind(parsed.toString()).first();
  if(duplicate) return Response.json({error:"This website is already waiting for review."},{status:409});
  const result=await env.DB.prepare("INSERT INTO submissions (name,official_url,submitter_name,submitter_email,relationship,primary_task,notes,status) VALUES (?,?,?,?,?,?,?,'pending')").bind(name,parsed.toString(),submitterName,submitterEmail,relationship,primaryTask,notes).run();
  return Response.json({submission:{id:result.meta?.last_row_id,status:"pending"}},{status:201});
}
export default { async fetch(request,env) {
  const path=new URL(request.url).pathname.replace(/\\/$/,"")||"/";
  if(path==="/api/submissions"&&request.method==="POST") return submit(request,env);
  const asset=path.startsWith("/tools/")?assets["/tool.html"]:assets[path];
  if(!asset) return new Response("Not found",{status:404});
  return new Response(decode(asset.body),{headers:{"content-type":asset.type,"cache-control":asset.type.startsWith("text/html")?"public, max-age=300":"public, max-age=3600","x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin"}});
}};`;

mkdirSync(resolve("dist/server"), { recursive: true });
writeFileSync(resolve("dist/server/index.js"), worker);
console.log(`Built static worker with ${Object.keys(assets).length} routes.`);
