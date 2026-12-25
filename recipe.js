const KEY = `done:${location.pathname}`;
const steps = [...document.querySelectorAll("ol.steps > li")];
let done = [];
try { done = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(steps.flatMap((s, i) => (s.classList.contains("done") ? [i] : [])))); } catch {}
};
const ANCHOR = `anchor:${location.pathname}`;
const whens = steps.map((li) => li.querySelector(".when"));
const minutes = whens.map((w) => {
  const t = w?.textContent;
  const m = t?.match(/^−(\d+):(\d\d)$/);
  return m ? -(m[1] * 60 + +m[2]) : t === "Serve" ? 0 : null;
});
let anchor = null;
try { anchor = JSON.parse(localStorage.getItem(ANCHOR)); } catch {}
const clock = () => {
  whens.forEach((w, i) => {
    if (minutes[i] === null) return;
    w.dataset.when ??= w.textContent;
    w.title = w.dataset.when;
    w.textContent = anchor
      ? new Date(anchor.at + (minutes[i] - minutes[anchor.i]) * 60000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      : w.dataset.when;
  });
  try { anchor ? localStorage.setItem(ANCHOR, JSON.stringify(anchor)) : localStorage.removeItem(ANCHOR); } catch {}
};
steps.forEach((li, i) => {
  if (done.includes(i)) li.classList.add("done");
  li.addEventListener("click", (e) => {
    if (e.target.closest("a")) return;
    const isDone = li.classList.toggle("done");
    if (isDone && !anchor && minutes[i] !== null) anchor = { i, at: Date.now() };
    if (!isDone && anchor?.i === i) anchor = null;
    clock();
    save();
  });
});
clock();
document.getElementById("reset")?.addEventListener("click", () => {
  steps.forEach((li) => li.classList.remove("done"));
  anchor = null;
  clock();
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
    return g >= 1000 ? `${+(g / 1000).toFixed(2)} kg` : `${step(g, 0.5)} g`;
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
    try { url.searchParams.has("yield") ? localStorage.setItem(YIELD, input.value) : localStorage.removeItem(YIELD); } catch {}
  };
  const YIELD = `yield:${location.pathname}`;
  let initial = new URLSearchParams(location.search).get("yield");
  try { initial ??= localStorage.getItem(YIELD); } catch {}
  if (initial) input.value = initial;
  input.addEventListener("input", scale);
  scale();
}

const awake = document.querySelector("#awake input");
if (awake && navigator.wakeLock && matchMedia("(pointer: coarse)").matches) {
  awake.parentElement.hidden = false;
  try { awake.checked = localStorage.getItem("awake") !== "off"; } catch {}
  let lock;
  let queue = Promise.resolve();
  const sync = () => {
    queue = queue
      .then(async () => {
        if (!awake.checked) await lock?.release();
        else if (!lock || lock.released) lock = await navigator.wakeLock.request();
      })
      .catch(() => {}); // hidden page, low battery
  };
  awake.addEventListener("change", () => {
    try { awake.checked ? localStorage.removeItem("awake") : localStorage.setItem("awake", "off"); } catch {}
  });
  document.addEventListener("visibilitychange", sync); // the browser releases the lock when the page hides
  document.addEventListener("click", sync);
  sync();
}
