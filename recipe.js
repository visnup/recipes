const KEY = `done:${location.pathname}`;
const steps = [...document.querySelectorAll("ol.steps > li")];
let done = [];
try { done = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(steps.flatMap((s, i) => (s.classList.contains("done") ? [i] : [])))); } catch {}
};
steps.forEach((li, i) => {
  if (done.includes(i)) li.classList.add("done");
  li.addEventListener("click", (e) => {
    if (e.target.closest("a")) return;
    li.classList.toggle("done");
    save();
  });
});
document.getElementById("reset")?.addEventListener("click", () => {
  steps.forEach((li) => li.classList.remove("done"));
  try { localStorage.removeItem(KEY); } catch {}
});

const FRACTIONS = { "½": 1 / 2, "¼": 1 / 4, "¾": 3 / 4, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 1 / 8 };
const num = (s) => {
  const m = s.match(/^(\d*\.?\d*)([½¼¾⅓⅔⅛]?)$/);
  if (m) return (+m[1] || 0) + (FRACTIONS[m[2]] || 0);
  const [a, b] = s.split("/");
  return a / b;
};
const step = (n, by) => Math.max(by, Math.round(n / by) * by);
const dec = (n) => String(+n.toFixed(1));
const metric = (n, small, big) =>
  n >= 1000 ? `${dec(n / 1000)} ${big}` : `${step(n, n < 5 ? 0.25 : n < 20 ? 2.5 : n < 100 ? 5 : 10)} ${small}`;
const count = (n) => {
  if (n >= 5) return String(Math.round(n));
  const q = step(n, n < 1 ? 0.25 : 0.5);
  const whole = Math.floor(q);
  const frac = Object.keys(FRACTIONS).find((k) => FRACTIONS[k] === q - whole) ?? "";
  return (whole || !frac ? String(whole) : "") + frac;
};
const format = (n, unit) => {
  const u = unit.toLowerCase();
  if (u === "ml" || u === "l") return metric(u === "l" ? n * 1000 : n, "ml", "L");
  if (u === "g" || u === "kg") {
    const g = u === "kg" ? n * 1000 : n;
    return g >= 1000 ? `${+(g / 1000).toFixed(2)} kg` : `${Math.max(1, Math.round(g))} g`;
  }
  return unit ? `${dec(n)} ${unit}` : count(n);
};

const input = document.querySelector(".yield input");
if (input) {
  const base = +input.defaultValue;
  const quantities = [...document.querySelectorAll(".q")];
  const scale = () => {
    const k = input.value > 0 ? input.value / base : 1;
    for (const q of quantities) {
      const m = q.dataset.q.match(/^([\d./½¼¾⅓⅔⅛]+)(?:\s*[–-]\s*([\d./½¼¾⅓⅔⅛]+))?\s*(.*)$/);
      if (!m || k === 1) { q.textContent = q.dataset.q; continue; }
      const [, a, b, unit] = m;
      const lo = format(num(a) * k, unit);
      q.textContent = b ? `${lo.replace(` ${unit}`, "")}–${format(num(b) * k, unit)}` : lo;
    }
    const url = new URL(location);
    if (+input.value === base) url.searchParams.delete("yield");
    else url.searchParams.set("yield", input.value);
    history.replaceState(null, "", url);
  };
  const initial = new URLSearchParams(location.search).get("yield");
  if (initial) input.value = initial;
  input.addEventListener("input", scale);
  scale();
}
