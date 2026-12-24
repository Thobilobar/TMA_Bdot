/* Small deterministic movement layer. Coordinates are relative to the portal. */
(() => {
  "use strict";
  const clamp = (p) => Math.max(0, Math.min(1, Number.isFinite(p) ? p : 0));
  const edge = (side) => {
    const angle = -Math.PI / 2 + ((side % 6 + 6) % 6) * Math.PI / 3;
    return {x: Math.cos(angle) * 0.91, y: Math.sin(angle) * 0.91};
  };
  const contact = (side) => { const p = edge(side); return {x:p.x * (0.66 / 0.91), y:p.y * (0.66 / 0.91)}; };
  function point(flight, progress = flight.p) {
    const p = clamp(progress);
    return {x: flight.from.x + (flight.to.x - flight.from.x) * p,
      y: flight.from.y + (flight.to.y - flight.from.y) * p};
  }
  function color(from, to, progress) {
    const p = clamp(progress);
    const channels = (s) => [1,3,5].map((i) => parseInt(s.slice(i,i+2),16));
    const a = channels(from), b = channels(to);
    return "#" + a.map((v,i) => Math.round(v+(b[i]-v)*p).toString(16).padStart(2,"0")).join("");
  }
  window.SkyboundFlight = Object.freeze({edge, contact, point, color});
})();
