/* NomadJackalope site stats, via GoatCounter: page visits plus a few named events
   (video plays, game starts and finishes). No cookies, no personal data, no cross-site tracking.
   Dashboard: https://nomadjackalope.goatcounter.com
   To leave your own visits out, open https://nomadjackalope.io/#toggle-goatcounter once on each
   device and browser you use (open it again to count yourself back in).
   Pages log an event with:  window.njStat && njStat("narrowing/play", "The Narrowing: play");  */
(function () {
  "use strict";
  var ENDPOINT = "https://nomadjackalope.goatcounter.com/count";
  var queue = [];
  var off = true;
  try {
    off = !!navigator.webdriver ||                                    // test bots and video renders
          !/(^|\.)nomadjackalope\.io$/.test(location.hostname) ||     // local copies and previews
          /[?&](capture|still|nostats)\b/.test(location.search);
  } catch (e) {}

  window.njStat = function (name, title) {
    if (off) return;
    var ev = { path: name, title: title || name, event: true };
    var gc = window.goatcounter;
    if (gc && typeof gc.count === "function") gc.count(ev); else queue.push(ev);
  };
  if (off) return;

  var s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.setAttribute("data-goatcounter", ENDPOINT);
  s.onload = function () {
    var gc = window.goatcounter;
    if (!gc || typeof gc.count !== "function") return;
    while (queue.length) gc.count(queue.shift());
  };
  (document.head || document.documentElement).appendChild(s);
})();
