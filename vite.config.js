import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { defineConfig } from "vite";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const inline = (s) =>
  esc(s)
    .replace(/\{([^}]+)\}/g, '<span class="q" data-q="$1">$1</span>')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

function parse(md, slug) {
  const figure = (line) => {
    const m = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    const src = m && (m[2].includes(":") || m[2].startsWith("/") ? m[2] : `/recipes/${slug}/${m[2]}`);
    return m && `<figure><img src="${esc(src)}" alt="${esc(m[1])}"></figure>`;
  };
  const [, front, body] = md.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [, "", md];
  const meta = Object.fromEntries(front.split("\n").filter(Boolean).map((l) => l.split(/:\s*(.*)/).slice(0, 2)));
  const html = [];
  let ing = [];
  let step = null;
  const close = () => {
    if (!step) return;
    html.push(
      `<li><div class="body">${step.when ? `<span class="when">${inline(step.when)}</span>` : ""}${step.body.join("")}</div>` +
        `<aside>${step.ing.length ? table(step.ing) : ""}</aside></li>`,
    );
    step = null;
  };
  let inSteps = false;
  const closeSteps = () => {
    close();
    if (!inSteps) return;
    const all = `<details class="all"><summary>All ingredients</summary>${table(combine(ing))}</details>`;
    html.splice(html.lastIndexOf('<ol class="steps">'), 0, all);
    html.push("</ol>");
    ing = [];
    inSteps = false;
  };
  for (const block of body.trim().split(/\n\s*\n/)) {
    const start = block.match(/^\d+\.\s+(?:\[([^\]]+)\](?!\()\s*)?/);
    if (start || (step && /^\s{2,}/.test(block))) {
      if (start) {
        close();
        if (!inSteps) html.push('<ol class="steps">'), (inSteps = true);
        step = { when: start[1], body: [], ing: [] };
      }
      const lines = block.slice(start?.[0].length ?? 0).split("\n").map((l) => l.trim());
      const text = [];
      const flush = () => text.length && step.body.push(`<p>${inline(text.splice(0).join(" "))}</p>`);
      for (const l of lines) {
        if (l.startsWith("- ")) step.ing.push(l.slice(2)), ing.push(l.slice(2));
        else if (figure(l)) flush(), step.body.push(figure(l));
        else text.push(l);
      }
      flush();
      continue;
    }
    closeSteps();
    const h = block.match(/^(#{1,3})\s+(.*)/);
    if (h) {
      if (h[1] === "#") meta.title ??= h[2];
      html.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
    } else html.push(figure(block) ?? `<p>${inline(block.replace(/\n/g, " "))}</p>`);
  }
  closeSteps();
  return { meta, html: html.join("\n") };
}

function table(ings) {
  const row = (i) => {
    const taste = i.match(/^([^{]*), to taste$/);
    const [, q = "", name = i] = taste
      ? [, "to taste", taste[1].toLowerCase()]
      : (i.match(/^(\{[^}]+\})\s*(.*)$/) ?? i.match(/^(pinch) of (.*)$/i)?.map((s) => s.toLowerCase()) ?? []);
    return `<tr><td>${inline(q)}</td><td>${inline(name)}</td></tr>`;
  };
  return `<table class="ing">${ings.map(row).join("")}</table>`;
}

/** Sums repeats of an ingredient in the same unit, matching on its name before any comma. */
function combine(ings) {
  const all = new Map();
  for (const i of ings) {
    const m = i.match(/^\{([\d.]+)\s*([^}]*)\}\s*(.*)$/);
    const key = m ? `${m[2]}|${m[3].split(/[,(]/)[0].trim().toLowerCase()}` : i.toLowerCase();
    const prev = all.get(key);
    if (!prev) all.set(key, m ? { n: +m[1], unit: m[2], rest: m[3] } : { text: i });
    else if (m) prev.n += +m[1];
  }
  return [...all.values()].map((x) => x.text ?? `{${+x.n.toFixed(2)}${x.unit && ` ${x.unit}`}} ${x.rest}`);
}

const page = (title, body) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="/style.css">
<script type="module" src="/recipe.js"></script>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;

const slugs = () => readdirSync("recipes").filter((s) => existsSync(`recipes/${s}/index.md`)).sort();

function render(slug) {
  if (!slug) {
    const groups = Object.groupBy(
      slugs().map((s) => ({ slug: s, ...parse(readFileSync(`recipes/${s}/index.md`, "utf8"), s).meta })),
      (r) => r.group,
    );
    const [intro, outro] = parse(readFileSync("recipes/index.md", "utf8")).html.split(/(?=<h2>)/);
    return page(
      "Recipes",
      `${intro}\n${Object.keys(groups)
        .sort()
        .map(
          (g) =>
            `<h2>${esc(g)}</h2>\n<ul class="index">\n${groups[g]
              .map((r) => `<li><a href="/${r.slug}/">${esc(r.title)}</a></li>`)
              .join("\n")}\n</ul>`,
        )
        .join("\n")}\n${outro}`,
    );
  }
  const { meta, html } = parse(readFileSync(`recipes/${slug}/index.md`, "utf8"), slug);
  const [, amount, unit] = meta.yield?.match(/^([\d.]+)\s*(.*)$/) ?? [];
  const bar =
    `<div class="bar">` +
    (amount ? `<label class="yield">Makes <input type="number" min="0" step="any" value="${amount}"> ${esc(unit)}</label>` : "") +
    `<label id="awake" hidden><input type="checkbox" checked> Keep screen on</label>` +
    `<span>Tap a step to mark it done.</span><button id="reset" type="button">Reset</button></div>`;
  return page(meta.title, html.replace("</h1>", `</h1>\n${bar}`));
}

const root = import.meta.dirname;
const slugOf = (id) => relative(root, dirname(id));

export default defineConfig({
  build: { rollupOptions: { input: ["", ...slugs()].map((s) => resolve(root, s, "index.html")) } },
  plugins: [
    {
      name: "recipes",
      resolveId: (id) => (id.startsWith(root) && id.endsWith("index.html") ? id : null),
      load: (id) => (id.startsWith(root) && id.endsWith("index.html") ? render(slugOf(id)) : null),
      configureServer(server) {
        server.watcher.on("change", (f) => f.endsWith(".md") && server.ws.send({ type: "full-reload" }));
        server.middlewares.use(async (req, res, next) => {
          const slug = req.url.split("?")[0].match(/^\/([^/.]*)\/?$/)?.[1];
          if (slug === undefined || (slug && !existsSync(`recipes/${slug}/index.md`))) return next();
          res.setHeader("content-type", "text/html; charset=utf-8");
          res.end(await server.transformIndexHtml(req.url, render(slug)));
        });
      },
    },
  ],
});
