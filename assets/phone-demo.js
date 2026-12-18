// SaBlava hero demo: the live app inside a phone frame.
// It plays a short guided tour by changing the app's hash route, then hands over:
// as soon as the visitor taps inside the phone, the tour stops and it's theirs.
(() => {
  const APP = "https://routes.sablavakayaks.com/";
  // [hash, ms to stay, tap point (x%, y%) shown before leaving, or null]
  const TOUR = [
    ["#/", 3200, [50, 83]],          // conditions first: wind + sea today
    ["#/weather", 4200, [11, 6]],
    ["#/", 1400, [50, 90]],          // "See routes"
    ["#/routes", 2600, [50, 26]],
    ["#/route/sud", 4200, [11, 6]],
    ["#/routes", 1400, [50, 68]],
    ["#/route/nord", 4200, null],
  ];

  document.querySelectorAll("[data-phone-demo]").forEach(init);

  function init(root) {
    const mini = root.hasAttribute("data-mini");
    root.classList.add("pd");
    root.innerHTML = `
      <div class="pd-bar">
        <button class="pd-replay" type="button">&#8635; Replay tour</button>
        <span class="pd-status">Tour playing · tap the phone to take over</span>
      </div>
      <div class="pd-phone">
        <img class="pd-frame" src="assets/img/sablava/phone.png" alt="" aria-hidden="true">
        <div class="pd-screen">
          <iframe title="SaBlava Kayaks route app, live" src="${APP}#/" loading="lazy" referrerpolicy="no-referrer"></iframe>
          <span class="pd-tap" aria-hidden="true"></span>
        </div>
      </div>
      ${mini ? "" : '<p class="pd-note">The real app, live. It opens in Catalan, like the beach; tap ENG for English.</p>'}`;
    const screen = root.querySelector(".pd-screen");
    const frame = root.querySelector("iframe");
    const tap = root.querySelector(".pd-tap");
    const status = root.querySelector(".pd-status");
    const replay = root.querySelector(".pd-replay");

    // keep a 390x844 phone viewport, scaled to the screen box
    const fit = () => { const s = screen.clientWidth / 390; frame.style.transform = `scale(${s})`; };
    new ResizeObserver(fit).observe(screen); fit();

    let timer = null, step = 0, playing = false, loaded = false;
    const go = hash => { frame.src = APP + hash; };
    function showTap(pt) {
      tap.style.left = pt[0] + "%"; tap.style.top = pt[1] + "%";
      tap.classList.remove("on"); void tap.offsetWidth; tap.classList.add("on");
    }
    function next() {
      if (!playing) return;
      if (step >= TOUR.length) return stop("Your turn · tap around the app");
      const [hash, ms, pt] = TOUR[step++];
      go(hash);
      timer = setTimeout(() => {
        if (!playing) return;
        if (pt) { showTap(pt); timer = setTimeout(next, 650); } else next();
      }, ms);
    }
    function play() {
      clearTimeout(timer); step = 0; playing = true;
      root.classList.add("playing");
      status.textContent = "Tour playing · tap the phone to take over";
      next();
    }
    function stop(msg) {
      playing = false; clearTimeout(timer);
      root.classList.remove("playing");
      status.textContent = msg;
    }
    replay.onclick = () => { go("#/"); setTimeout(play, 600); };

    // a tap inside a cross-origin iframe moves focus to it: that's the takeover signal
    addEventListener("blur", () => {
      setTimeout(() => { if (document.activeElement === frame && playing) stop("Your turn · tap around the app"); }, 0);
    });

    // start when the phone scrolls into view and the app has booted
    frame.addEventListener("load", () => { loaded = true; });
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      const start = () => setTimeout(play, 2600); // let the splash finish
      loaded ? start() : frame.addEventListener("load", start, { once: true });
    }, { threshold: 0.4 });
    io.observe(root);
  }
})();
