/* TallyPlanners Creator Notes: all outbound links live here.
   After you are approved in each affiliate program, paste your personal link
   between the quotes. Every button and link on the site updates by itself. */
window.TP_LINKS = {
  vidiq:      "https://vidiq.com/tallyplanners", // enlace de afiliado de vidIQ (activo)
  tubebuddy:  "https://www.tubebuddy.com/",    // sin comisión: TubeBuddy no admite afiliados nuevos (dic 2026)
  elevenlabs: "https://try.elevenlabs.io/d0dtsg2wlput", // enlace de afiliado de ElevenLabs (activo)
  lite:       "https://payhip.com/b/UsObS",    // planner gratis (imán de emails)
  planner:    "https://payhip.com/b/a05XB"     // planner completo
};
document.querySelectorAll("a[data-aff]").forEach(function (a) {
  var url = window.TP_LINKS[a.dataset.aff];
  if (!url) return;
  a.href = url;
  a.target = "_blank";
  var isAff = ["vidiq", "elevenlabs"].indexOf(a.dataset.aff) > -1;
  a.rel = isAff ? "sponsored noopener" : "noopener";
});
/* Quiet entrance, off when the visitor prefers reduced motion. */
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -10% 0px" });
  document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("pre"); io.observe(el); });
}
