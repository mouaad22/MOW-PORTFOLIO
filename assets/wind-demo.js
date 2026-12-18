// The SaBlava wind rose, the real Rive file, driven through its view model (WindData).
// It loads live wind for Aiguablava, then cycles the winds until someone picks one.
(() => {
  const root = document.querySelector("[data-wind-demo]");
  if (!root) return;
  const WINDS = [
    ["Tramuntana", "N", 0], ["Gregal", "NE", 45], ["Llevant", "E", 90], ["Xaloc", "SE", 135],
    ["Migjorn", "S", 180], ["Garbí", "SW", 225], ["Ponent", "W", 270], ["Mestral", "NW", 315],
  ];
  root.innerHTML = `
    <div class="wd-stage"><span class="wd-live-tag">● Live Rive · State Machine 1</span><canvas width="720" height="720" aria-label="Animated wind rose"></canvas></div>
    <div class="wd-side">
      <p class="wd-status">Loading today's wind at Aiguablava…</p>
      <div class="wd-btns">${WINDS.map((w, i) => `<button type="button" data-i="${i}"><b>${w[0]}</b><span>${w[1]}</span></button>`).join("")}</div>
      <button type="button" class="wd-live">&#8635; Today's real wind</button>
      <p class="wd-note">The same .riv file and the same mounting code as the live app, running here in real time. Pick a wind: the state machine goes from thinking to that wind, the rose points to it and its cherub blows.</p>
    </div>`;
  const canvas = root.querySelector("canvas");
  const status = root.querySelector(".wd-status");
  const btns = [...root.querySelectorAll(".wd-btns button")];
  let r, vm, cycle = null, live = null;

  let fired = false;
  function show(i, label) {
    if (!r || !vm) return;
    const [name, dir, deg] = WINDS[i];
    // The state machine ends on a show-* state and has no way back, so each new
    // pick restarts it from idle before feeding the new wind.
    if (fired) {
      r.reset({ stateMachines: "State Machine 1", autoplay: true, autoBind: true });
      r.resizeDrawingSurfaceToCanvas();
      vm = r.viewModelInstance || vm;
    }
    fired = true;
    vm.number("windAngle").value = deg;
    vm.string("windName").value = name;
    vm.trigger("start").trigger();
    btns.forEach((b, j) => b.classList.toggle("on", j === i));
    status.textContent = label || `${name} · from the ${dir}`;
  }
  function stopCycle() { clearInterval(cycle); cycle = null; }
  function startCycle(from) {
    let i = from;
    cycle = setInterval(() => { i = (i + 1) % 8; show(i, `${WINDS[i][0]} · from the ${WINDS[i][1]} · demo`); }, 2600);
  }
  async function today() {
    try {
      const u = "https://api.open-meteo.com/v1/forecast?latitude=41.938&longitude=3.218&current=wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh";
      const c = (await (await fetch(u)).json()).current;
      const i = Math.round(c.wind_direction_10m / 45) % 8;
      live = i;
      show(i, `Today at Aiguablava: ${WINDS[i][0]}, ${Math.round(c.wind_speed_10m)} km/h from the ${WINDS[i][1]}`);
      return i;
    } catch { status.textContent = "Couldn't load today's wind. Pick one."; return 0; }
  }
  btns.forEach((b, i) => b.onclick = () => { stopCycle(); show(i); });
  root.querySelector(".wd-live").onclick = () => { stopCycle(); today(); };

  function boot() {
    const s = document.createElement("script");
    s.src = "https://unpkg.com/@rive-app/canvas@2.61.0";
    s.onload = () => {
      r = new rive.Rive({
        src: "assets/rive/wind.riv", canvas, stateMachines: "State Machine 1", autoplay: true, autoBind: true,
        onLoad: async () => {
          r.resizeDrawingSurfaceToCanvas();
          vm = r.viewModelInstance;
          const i = await today();
          setTimeout(() => { if (!cycle && document.activeElement?.closest?.("[data-wind-demo]") == null) startCycle(i); }, 4000);
        },
      });
    };
    document.head.appendChild(s);
  }
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); boot(); } }, { rootMargin: "200px" });
  io.observe(root);
})();
