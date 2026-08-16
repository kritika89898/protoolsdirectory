import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const assets = {
  "/": ["preview/index.html", "text/html; charset=utf-8"],
  "/index.html": ["preview/index.html", "text/html; charset=utf-8"],
  "/prompts": ["preview/prompts.html", "text/html; charset=utf-8"],
  "/prompts.html": ["preview/prompts.html", "text/html; charset=utf-8"],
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
export default { async fetch(request) {
  const path=new URL(request.url).pathname.replace(/\\/$/,"")||"/";
  const asset=assets[path];
  if(!asset) return new Response("Not found",{status:404});
  return new Response(decode(asset.body),{headers:{"content-type":asset.type,"cache-control":asset.type.startsWith("text/html")?"public, max-age=300":"public, max-age=3600","x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin"}});
}};`;

mkdirSync(resolve("dist/server"), { recursive: true });
writeFileSync(resolve("dist/server/index.js"), worker);
console.log(`Built static worker with ${Object.keys(assets).length} routes.`);
