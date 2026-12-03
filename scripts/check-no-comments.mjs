import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname, relative } from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const SKIP = new Set(["node_modules", ".next", "out", "reference", ".git", "public"]);
const IGNORE_FILES = new Set(["next-env.d.ts"]);
const CODE = new Set([".ts", ".tsx", ".mjs", ".js"]);

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || IGNORE_FILES.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (CODE.has(extname(name)) || extname(name) === ".css") files.push(full);
  }
  return files;
}

function codeComments(file, text) {
  const kind = file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  const found = new Map();
  const collect = (ranges) => {
    for (const r of ranges ?? []) found.set(r.pos, source.getLineAndCharacterOfPosition(r.pos).line + 1);
  };
  const visit = (node) => {
    collect(ts.getLeadingCommentRanges(text, node.getFullStart()));
    collect(ts.getTrailingCommentRanges(text, node.getEnd()));
    if (ts.isJsxText(node)) return;
    if (ts.isJsxExpression(node) && !node.expression) {
      collect(ts.getLeadingCommentRanges(text, node.getStart() + 1));
      collect(ts.getTrailingCommentRanges(text, node.getStart() + 1));
    }
    node.forEachChild(visit);
  };
  visit(source);
  collect(ts.getLeadingCommentRanges(text, source.endOfFileToken.getFullStart()));
  return [...found.values()];
}

function cssComments(text) {
  const lines = [];
  let inString = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === inString) inString = null;
      continue;
    }
    if (c === '"' || c === "'") inString = c;
    else if (c === "/" && text[i + 1] === "*") lines.push(text.slice(0, i).split("\n").length);
  }
  return lines;
}

const problems = [];
for (const file of walk(ROOT)) {
  const text = readFileSync(file, "utf8");
  const lines = file.endsWith(".css") ? cssComments(text) : codeComments(file, text);
  for (const line of lines) problems.push(`${relative(ROOT, file)}:${line}`);
}

if (problems.length) {
  console.error(`Found ${problems.length} comment(s). The codebase is comment-free by rule:`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log("No comments found.");
