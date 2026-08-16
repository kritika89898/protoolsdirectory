import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const source = readFileSync(resolve("data/prompts.ts"), "utf8");
const declaration = source.indexOf("export const prompts");
const start = source.indexOf("[", declaration);
const end = source.indexOf("];", start) + 1;
const arraySource = source.slice(start, end);
const p = (id, title, category, description, prompt, tools = ["ChatGPT", "Claude", "Gemini"]) => ({ id, title, category, description, prompt, tools });
const prompts = Function("p", `return ${arraySource}`)(p);
writeFileSync(resolve("preview/prompts.json"), JSON.stringify(prompts));
console.log(`Exported ${prompts.length} prompts.`);
