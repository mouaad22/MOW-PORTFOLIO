// MOW beta: home view switching, project slides, media crossfade
(() => {
  const stage = document.getElementById("stage");
  const panels = [...stage.querySelectorAll(".panel")];
  const slides = panels.filter(p => p.dataset.view === "work");
  const navLinks = [...document.querySelectorAll("#nav a")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let view = "work", slide = 0, lock = false;


  // never scroll a home panel on desktop: shrink its content to fit the height
  const desk = () => innerWidth > 860;
  panels.forEach(p => { const f = document.createElement("div"); f.className = "fit"; while (p.firstChild) f.appendChild(p.firstChild); p.appendChild(f); p._fit = f; });
  function fitPanel(p) {
    const f = p._fit; if (!f || p.hidden) return;
    if (!desk()) { f.style.removeProperty("--k"); return; }
    let k = 1; f.style.setProperty("--k", 1);
    for (let i = 0; i < 5; i++) {
      const over = f.scrollHeight / f.clientHeight;
      if (over <= 1.002) break;
      k = Math.max(0.45, k / over); f.style.setProperty("--k", k.toFixed(4));
    }
  }
  let fitRaf = 0;
  const refit = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(() => panels.forEach(fitPanel)); };
  addEventListener("resize", refit);
  if (document.fonts) document.fonts.ready.then(refit);
  const ro = new ResizeObserver(refit);
  panels.forEach(p => p.querySelectorAll("iframe,.pd,img").forEach(el => ro.observe(el)));

  function show(panel) {
    panels.forEach(p => (p.hidden = p !== panel));
    stage.style.setProperty("--bg", panel.dataset.bg);
    stage.style.setProperty("--fg", panel.dataset.fg);
    document.body.style.setProperty("--side", panel.dataset.side || panel.dataset.fg);
    if (!reduce) { panel.classList.remove("enter"); void panel.offsetWidth; panel.classList.add("enter"); }
    panel.scrollTop = 0;
    fitPanel(panel);
  }
  function setView(v) {
    if (!panels.some(p => p.dataset.view === v)) v = "work";
    view = v;
    navLinks.forEach(a => a.dataset.view === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    show(v === "work" ? slides[slide] : panels.find(p => p.dataset.view === v));
  }
  function go(d) {
    if (view !== "work" || lock) return;
    const n = slide + d;
    if (n < 0 || n >= slides.length) return;
    slide = n; lock = true; setTimeout(() => (lock = false), 650);
    show(slides[slide]);
  }

  stage.addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) go(+b.dataset.go); });
  addEventListener("hashchange", () => setView(location.hash.slice(1)));
  addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "PageDown") go(1);
    if (e.key === "ArrowUp" || e.key === "PageUp") go(-1);
  });
  // wheel = next / previous project (desktop only; on mobile the page scrolls normally)
  let acc = 0;
  stage.addEventListener("wheel", e => {
    if (innerWidth <= 860 || view !== "work") return;
    const p = slides[slide];
    if (p.scrollHeight > p.clientHeight + 4) return; // let tall panels scroll
    acc += e.deltaY;
    if (Math.abs(acc) > 60) { go(Math.sign(acc)); acc = 0; }
  }, { passive: true });
  // touch swipe on the panel is left to native scroll; arrows handle mobile.

  // crossfade the HMI stills
  document.querySelectorAll(".screen").forEach(s => {
    const imgs = [...s.querySelectorAll("img")];
    if (imgs.length < 2 || reduce) return;
    let i = 0;
    setInterval(() => { imgs[i].classList.remove("on"); i = (i + 1) % imgs.length; imgs[i].classList.add("on"); }, 2200);
  });

  // embedded demos report their height
  addEventListener("message", e => {
    if (!e.data || !e.data.mowDemoHeight) return;
    document.querySelectorAll("iframe.demo-frame").forEach(f => { if (f.contentWindow === e.source) f.style.height = e.data.mowDemoHeight + "px"; });
  });
  setView(location.hash.slice(1) || "work");
})();
