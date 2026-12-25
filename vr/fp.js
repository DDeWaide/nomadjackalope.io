/* built by _vr/build.py from _fliegenpilz/src and _vr/src/20_fp.js. Do not edit */
VR_GAMES.fp = { base: "/fliegenpilz/", names: ["window", "document", "location", "localStorage", "addEventListener", "removeEventListener", "requestAnimationFrame", "cancelAnimationFrame", "innerWidth", "innerHeight", "devicePixelRatio", "matchMedia", "fetch", "Image", "Audio", "self", "THREE"], shell: {"css": "\n:host{color-scheme:dark;--bark:#1c140c;--moss:#2c3318;--cap:#c6150f;--capd:#7f0b0a;--wart:#fff5e2;--gold:#f3c566;--ink:#fff3dc;\n--frak:\"UnifrakturCook\",\"Old English Text MT\",Georgia,serif;--hand:\"Fondamento\",\"Apple Chancery\",\"Palatino Linotype\",Georgia,serif}\n*{box-sizing:border-box;min-width:0;-webkit-tap-highlight-color:transparent}\nhtml,body{height:100%;margin:0;overflow:hidden;overscroll-behavior:none;background:var(--bark);color:var(--ink);font:18px/1.4 var(--hand);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}\n#view{position:fixed;inset:0;width:100%;height:100%;display:block;outline:0}\nbutton{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;touch-action:manipulation}\nbutton:focus-visible{outline:3px solid var(--gold);outline-offset:3px}\n[hidden]{display:none!important}\n@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}\n\n\n.veil{position:fixed;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;text-align:center;padding:16px}\n#title{justify-content:space-between;padding-block:clamp(22px,6vh,64px) clamp(16px,4vh,40px);background:linear-gradient(180deg,rgba(28,18,8,.66) 0,rgba(28,18,8,.1) 34%,rgba(28,18,8,0) 52%,rgba(24,14,6,.86) 92%)}\n#title.boot{background:var(--bark)}\nh1{font:700 clamp(54px,16.5vw,158px)/.95 var(--frak);margin:0;color:var(--ink);text-shadow:0 2px 0 #c9a26a,0 5px 0 rgba(40,20,6,.75),0 0 44px rgba(255,150,50,.5)}\n#title p{margin:0 auto 14px;max-width:34ch;font-size:clamp(18px,2.4vw,23px);text-shadow:0 1px 9px #1c0f04,0 0 3px #1c0f04}\n.cap{position:relative;width:min(290px,78vw);height:118px;color:#fffaf0;filter:drop-shadow(0 7px 12px rgba(20,6,0,.55));transition:transform .15s}\n.cap svg{position:absolute;inset:0;width:100%;height:100%}\n.cap span{position:absolute;left:0;right:0;bottom:25px;font:700 31px/1 var(--frak);text-shadow:0 2px 3px rgba(80,0,0,.8)}\n.cap:active{transform:scale(.96)}.cap:focus-visible{outline:0;filter:drop-shadow(0 0 3px #f3c566) drop-shadow(0 0 14px #f3c566)}\n.opt{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:4px 10px;font-size:17px;text-shadow:0 1px 6px #1c0f04}\n.opt i{width:46px;height:26px;border-radius:13px;background:rgba(20,10,4,.72);box-shadow:inset 0 0 0 2px var(--gold);position:relative;flex:none}\n.opt i::after{content:\"\";position:absolute;left:5px;top:5px;width:16px;height:16px;border-radius:50%;background:var(--gold);transition:transform .15s}\n.opt[aria-checked=true] i{background:#5d7a2c}.opt[aria-checked=true] i::after{transform:translateX(20px);background:#fff}\n#how{font-size:17px!important;margin:10px auto 0!important;max-width:46ch!important}#how b{color:var(--gold);font-weight:400}\n@media(max-height:560px){#title{padding-block:14px 10px}h1{font-size:clamp(44px,15vh,84px)}#title p{margin-bottom:6px}#title>div>p:first-child{display:none}.cap{width:220px;height:90px}.cap span{font-size:24px;bottom:19px}#how{margin-top:4px!important;font-size:16px!important;max-width:64ch!important}.opt{min-height:36px}}\n#load{width:210px;height:8px;margin:14px auto;border-radius:4px;background:#3b2a18;overflow:hidden}#load i{display:block;height:100%;width:3%;background:var(--cap)}\n\n\n#hud{position:fixed;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .5s}#hud.on{opacity:1}\n#counts{position:absolute;left:max(14px,env(safe-area-inset-left,0px));top:max(12px,env(safe-area-inset-top,0px));display:grid;gap:4px}\n.ct{display:flex;align-items:center;gap:8px;font-size:23px;line-height:1;text-shadow:0 1px 4px rgba(20,10,0,.95),0 0 10px rgba(20,10,0,.75)}\n.ct svg{width:36px;height:36px;flex:none;filter:drop-shadow(0 2px 3px rgba(20,8,0,.6));transition:transform .18s}.ct.hit svg{transform:scale(1.35) rotate(-6deg)}\n.ct small{font-size:17px;opacity:.88}.ct em{font-style:normal;font-size:17px;color:var(--gold)}\n#date{position:absolute;top:max(12px,env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);text-align:center;font-size:20px;white-space:nowrap;text-shadow:0 1px 4px rgba(20,10,0,.95),0 0 10px rgba(20,10,0,.75)}\n#date b{font:700 30px/1 var(--frak);margin-right:3px}\n#tools{position:absolute;right:max(8px,env(safe-area-inset-right,0px));top:max(6px,env(safe-area-inset-top,0px));display:flex;pointer-events:auto}\n#tools{gap:8px}#tools button{width:46px;height:46px;border-radius:50%;background:rgba(30,18,8,.5)}#tools svg{width:28px;height:28px;filter:drop-shadow(0 1px 3px rgba(20,8,0,.9))}\n#say{position:absolute;left:0;right:0;top:17%;text-align:center;font:700 clamp(38px,9.5vw,74px)/1.02 var(--frak);opacity:0;transform:scale(.94);transition:opacity .5s,transform .8s;padding:0 14px;\nbackground:linear-gradient(180deg,#fff6cf 8%,#f6c95d 46%,#b9761c 62%,#ffe9a2 92%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 1px rgba(50,20,0,.95)) drop-shadow(0 0 12px rgba(40,14,0,.7))}\n#say span{display:block;font:italic 21px/1.3 var(--hand);margin-top:4px}#say.on{opacity:1;transform:none}\n#hint{position:absolute;left:50%;bottom:max(22px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:max-content;max-width:min(88vw,30em);padding:8px 18px;border-radius:16px;background:rgba(30,18,8,.74);font-size:19px;line-height:1.25;text-align:center;opacity:0;transition:opacity .35s}#hint.on{opacity:1}\n.ptr{position:absolute;left:0;top:0;width:52px;height:52px;margin:-26px 0 0 -26px;opacity:0;transition:opacity .25s}.ptr svg{width:100%;height:100%;filter:drop-shadow(0 2px 4px rgba(20,8,0,.8))}.ptr .ic{position:absolute;inset:0}\n#act{position:absolute;left:0;top:0;min-width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:20px;background:rgba(30,18,8,.82);box-shadow:inset 0 0 0 2px var(--gold);display:grid;place-items:center;font-size:21px;opacity:0;transition:opacity .15s}#act svg{width:28px;height:28px}\n#stick{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;background:rgba(30,18,8,.3);box-shadow:inset 0 0 0 2px rgba(255,243,220,.4);opacity:.6}#stick.live{opacity:1}\n#stick i{position:absolute;left:31px;top:31px;width:50px;height:50px;border-radius:50%;background:rgba(255,243,220,.75)}#stick::after{content:\"\";position:absolute;inset:27px;border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(255,243,220,.32)}\n.pad{position:absolute;border-radius:50%;pointer-events:auto;touch-action:none;transition:transform .08s,box-shadow .2s}.pad svg{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 4px 7px rgba(20,8,0,.5))}\n.pad.down{transform:scale(.91)}#bAct{width:116px;height:116px;right:max(18px,env(safe-area-inset-right,0px));bottom:max(38px,calc(env(safe-area-inset-bottom,0px) + 14px))}\n#bAct svg{inset:6px;width:104px;height:104px}#actL{position:absolute;left:50%;bottom:-15px;transform:translateX(-50%);white-space:nowrap;padding:2px 13px 3px;border-radius:13px;background:rgba(30,18,8,.86);font-size:18px;line-height:1.25;color:var(--ink)}\n.ct.full{color:var(--gold)}.ct.full small::after{content:\"\";display:inline-block;width:8px;height:15px;margin:0 3px 1px 11px;border:solid var(--gold);border-width:0 3.5px 3.500px 0;transform:rotate(42deg)}\n#santa{display:block;margin:-1px 0 0 2px;font-size:16px;line-height:1.1}#pips{display:flex;gap:3px;margin:3px 0 3px}#pips i{width:9px;height:9px;border-radius:50%;background:rgba(30,18,8,.55);box-shadow:inset 0 0 0 1.5px rgba(255,243,220,.75)}#pips i:nth-child(3n){margin-right:6px}#pips i.on{background:radial-gradient(circle at 35% 30%,#fff5e2 0 18%,#e02318 24%);box-shadow:inset 0 0 0 1px #2a1708}#stName{color:var(--gold)}\n.eye{position:absolute;left:0;top:0;width:58px;height:58px;margin:-58px 0 0 -29px;opacity:0;transition:opacity .2s}.eye svg{position:absolute;inset:6px;width:46px;height:46px}.eye::before{content:\"\";position:absolute;inset:0;border-radius:50%;background:conic-gradient(#ff4a2e calc(var(--n,0)*1turn),rgba(30,18,8,.4) 0)}.eye::after{content:\"\";position:absolute;inset:5px;border-radius:50%;background:#33502c;z-index:0}.eye svg{z-index:1}\n.eye.soon::after{background:#8a6a1c}.eye.look::after,.eye.bad::after{background:#a3201a}.eye .op{display:none}.eye.look .op,.eye.bad .op{display:inline}.eye.look .cl,.eye.bad .cl{display:none}.eye.look{animation:none}.eye.bad{filter:drop-shadow(0 0 10px #ff5030)}\n#bAct.stop #actL{background:#a3201a;color:#fff}#bAct.stop svg{filter:grayscale(.7) brightness(.75)}\n.pad.hot svg{animation:beat .7s ease-in-out infinite}@keyframes beat{50%{transform:scale(1.07)}}\n#cut{position:absolute;left:0;top:0;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;opacity:0;box-shadow:inset 0 0 0 3px rgba(255,243,220,.85),0 0 8px rgba(30,15,0,.8)}#cut i{position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 4px var(--gold)}#cut.good{box-shadow:inset 0 0 0 5px #ffd766,0 0 30px 10px rgba(255,200,80,.85)}#cut.good i{opacity:0}\n#goal{margin-top:6px;justify-self:start;max-width:min(62vw,20em);padding:4px 12px 5px;border-radius:14px;background:rgba(30,18,8,.74);font-size:18px;line-height:1.2;color:var(--gold)}#goal:empty{display:none}\n.mouse #bAct{width:96px;height:96px;bottom:44px;right:26px}.mouse #bAct svg{width:84px;height:84px}\n.mouse #stick,.flying #stick{display:none}body:not(.mouse) #hint{bottom:max(186px,calc(env(safe-area-inset-bottom,0px) + 166px))}\n#fly{position:absolute;left:50%;top:52px;transform:translateX(-50%);width:min(300px,52vw);height:8px;border-radius:4px;background:rgba(20,10,20,.5);display:none}#fly i{position:absolute;left:0;top:0;height:100%;border-radius:4px;background:var(--gold)}#fly svg{position:absolute;right:-13px;top:-9px;width:26px;height:26px}\n@media(max-width:560px){#say{top:36%}#counts .ct{font-size:23px}#counts .ct svg{width:30px;height:30px}#counts .ct small,#counts .ct em{font-size:16px}#goal{font-size:17px}#date{left:auto;right:14px;top:max(58px,calc(env(safe-area-inset-top,0px) + 52px));transform:none}#fly{left:auto;right:28px;top:max(100px,calc(env(safe-area-inset-top,0px) + 94px));transform:none;width:38vw}}\n.flying #goal,.flying .toy{display:none}.flying #fly{display:block}.flying .wood,.flying .deer,.flying .mush{display:none}.ct.chim{display:none}.flying .ct.chim{display:flex}\n\n\n.paused #hint,.paused #say,.paused #eye{visibility:hidden}.sheet{background:rgba(24,13,5,.68);justify-content:center;gap:10px;z-index:6}.sheet h2{font:700 clamp(42px,10vw,80px)/1 var(--frak);margin:0 0 2px;text-shadow:0 3px 0 rgba(40,20,6,.8),0 0 30px rgba(255,160,60,.4)}\n#end{background:linear-gradient(180deg,rgba(10,6,30,.12),rgba(10,6,30,.05) 34%,rgba(10,6,30,.88) 82%);justify-content:flex-end;padding-bottom:clamp(16px,4vh,44px)}\n#end p{margin:0;max-width:36ch;font-size:20px}\ndl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 18px;margin:6px 0;width:min(620px,94vw)}dl div{display:flex;flex-direction:column-reverse;justify-content:flex-end}dt{font-size:16px;line-height:1.15}dd{margin:0;font:700 clamp(30px,7vw,46px)/1.1 var(--frak);color:var(--gold)}\n\n.plank{min-height:54px;min-width:220px;padding:6px 30px 8px;font:700 30px/1.1 var(--frak);color:#fff3dc;border-radius:12px;background:linear-gradient(#7d5230,#5a3719);box-shadow:inset 0 2px 0 rgba(255,225,170,.35),inset 0 0 0 2px #2a1708,0 4px 0 #2a1708;text-shadow:0 2px 0 #2a1708}.plank:active{transform:translateY(3px);box-shadow:inset 0 0 0 2px #2a1708,0 1px 0 #2a1708}\n#saved{margin:-2px 0 4px;font-size:16px;font-style:italic;min-height:1.3em;text-shadow:0 1px 6px #1c0f04}.row{display:flex;flex-wrap:wrap;gap:4px 14px;justify-content:center}\n@media(max-height:560px){.sheet{gap:4px}.sheet h2{font-size:42px}.plank{min-height:44px;font-size:25px}#saved{min-height:0;margin:0}#end p{font-size:17px}dl{grid-template-columns:repeat(4,minmax(0,1fr))}dd{font-size:28px}}\n.txt{min-height:44px;padding:0 16px;font-size:19px;text-decoration:underline;text-underline-offset:5px}\n", "html": "\n<canvas id=\"view\" tabindex=\"-1\" aria-label=\"Fliegenpilz game view\"></canvas>\n\n\n<div id=\"title\" class=\"veil boot\">\n  <h1>Fliegenpilz</h1>\n  <div>\n    <p>The first of December, 1763. There is wood to cut before the snow comes.</p>\n    <div id=\"loading\"><div id=\"load\"><i></i></div><span id=\"loadmsg\">Walking into the forest</span></div>\n    <button id=\"start\" class=\"cap\" hidden>\n      <svg viewBox=\"0 0 290 118\" aria-hidden=\"true\"><path d=\"M112 88 L104 116 Q145 124 186 116 L178 88Z\" fill=\"#efe3c8\"/><path d=\"M8 84 Q145 116 282 84 Q286 96 262 99 Q145 112 28 99 Q4 96 8 84Z\" fill=\"#f6ead0\"/><path d=\"M6 88 C10 26 76 3 145 3 C214 3 280 26 284 88 C240 104 50 104 6 88Z\" fill=\"#c6150f\"/><path d=\"M22 72 C34 30 86 12 140 11 C96 20 52 40 40 80Z\" fill=\"#ef4a30\" opacity=\".6\"/><g fill=\"#fff5e2\"><path d=\"M128 8l22-3 13 9-10 11-23 1-9-9z\"/><path d=\"M78 20l16-5 9 8-8 10-17 1-6-7z\"/><path d=\"M190 15l17 3 5 9-12 8-16-6z\"/><path d=\"M42 41l12-6 9 7-5 11-15 1z\"/><path d=\"M232 34l14 5 3 11-13 4-12-9z\"/><path d=\"M20 66l9-4 6 7-6 8-11-1z\"/><path d=\"M259 62l10 3 2 10-10 2-8-7z\"/><path d=\"M106 34l9-2 4 6-7 5-8-3z\"/><path d=\"M168 32l9 1 2 7-9 3-6-5z\"/><path d=\"M62 84l8-2 5 5-6 5-9-2z\"/><path d=\"M222 83l9 0 3 6-8 4-8-5z\"/></g></svg>\n      <span>Take up the axe</span>\n    </button>\n    <p id=\"how\" hidden></p>\n    <button class=\"opt\" data-gentle role=\"switch\" aria-checked=\"false\" hidden><i></i>Gentler visuals</button>\n  </div>\n</div>\n\n\n<div id=\"hud\">\n  <div id=\"counts\">\n    <div class=\"ct wood\" id=\"cW\"><svg viewBox=\"0 0 36 36\"><g stroke=\"#2a1708\" stroke-width=\"1.6\"><path d=\"M6 21l17-9 7 9-17 9z\" fill=\"#7a4a24\"/><ellipse cx=\"9.5\" cy=\"25.5\" rx=\"5\" ry=\"6\" transform=\"rotate(-28 9.5 25.5)\" fill=\"#e2b678\"/><ellipse cx=\"9.5\" cy=\"25.5\" rx=\"2.2\" ry=\"2.8\" transform=\"rotate(-28 9.5 25.5)\" fill=\"none\"/></g></svg><span><span id=\"nW\">0</span><small id=\"oW\"> of 8</small> <em id=\"xW\"></em></span></div>\n    <div class=\"ct deer\" id=\"cD\"><svg viewBox=\"0 0 36 36\"><g fill=\"none\" stroke=\"#2a1708\" stroke-width=\"5\" stroke-linecap=\"round\"><path id=\"ant\" d=\"M15 25C8 20 6 13 9 5M8 14l-5-3M11 20l-6 1M21 25c7-5 9-12 6-20M28 14l5-3M25 20l6 1\"/></g><use href=\"#ant\" fill=\"none\" stroke=\"#f1d9a8\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><path d=\"M12 25q6-4 12 0l-2 8q-4 3-8 0z\" fill=\"#8a5b33\" stroke=\"#2a1708\" stroke-width=\"1.5\"/></svg><span><span id=\"nD\">0</span><small> of 8</small> <em id=\"xD\"></em></span></div>\n    <div class=\"ct toy\" id=\"cT\"><svg viewBox=\"0 0 36 36\"><g stroke=\"#2a1708\" stroke-width=\"1.500\"><path d=\"M3 15h20v17H3z\" fill=\"#c6150f\"/><path d=\"M10 15h6v17h-6z\" fill=\"#f3c566\"/><path d=\"M13 15C7 15 5 7 8.500 7s4.500 8 4.500 8 1-8 4.500-8S19 15 13 15z\" fill=\"#f3c566\"/><path d=\"M24.500 13h5v4h-5z\" fill=\"#f3c566\"/><circle cx=\"27\" cy=\"24\" r=\"7.500\" fill=\"#2a6fd6\"/><path d=\"M20 23q7 3 14 0\" fill=\"none\" stroke=\"#ffe9b0\" stroke-width=\"2\"/></g></svg><span><span id=\"nT\">0</span><small> of 12</small></span></div>\n    <div class=\"ct mush\" id=\"cM\"><svg viewBox=\"0 0 36 36\"><path d=\"M14 18l-1.5 14q5.5 3 11 0L22 18z\" fill=\"#fff5e2\" stroke=\"#2a1708\" stroke-width=\"1.4\"/><path d=\"M11.5 22.500q6.5 3.5 13 0l-1-3h-11z\" fill=\"#f3e4c4\" stroke=\"#2a1708\" stroke-width=\"1\"/><path d=\"M2 19C3 8 11 3 18 3s15 5 16 16c-9 3.5-23 3.5-32 0z\" fill=\"#c6150f\" stroke=\"#2a1708\" stroke-width=\"1.5\"/><g fill=\"#fff5e2\"><path d=\"M15 5l5-.6 2 2.6-3 2.3-4.5-.8z\"/><path d=\"M8.5 10.500l3-1.5 1.8 2.3-2 2.2-3.2-.7z\"/><path d=\"M23 10l3.3.6.6 2.7-3 1-2-1.800z\"/><path d=\"M16 13.500l3-.4 1.2 2-2 1.7-2.5-.8z\"/><path d=\"M4.8 16l2.3-.8 1 1.7-1.5 1.4-2-.6z\"/><path d=\"M28.7 15.500l2 .5.2 1.9-2 .2-1.2-1.300z\"/></g></svg><span><span id=\"nM\">0</span><small> of 12</small><span id=\"santa\"><span id=\"pips\"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><span id=\"stName\">Woodsman</span></span></span></div>\n    <div class=\"ct chim\" id=\"cC\"><svg viewBox=\"0 0 36 36\"><g stroke=\"#2a1708\" stroke-width=\"1.6\"><path d=\"M4 33L18 17l14 16z\" fill=\"#eef4ff\"/><path d=\"M12 8h13v18l-6.5-7L12 26z\" fill=\"#a4573a\"/><path d=\"M10 4h17v5H10z\" fill=\"#eef4ff\"/></g></svg><span><span id=\"nC\">0</span><small id=\"oC\"> of 40</small></span></div>\n    <div id=\"goal\" aria-live=\"polite\"></div>\n  </div>\n  <div id=\"date\"><b id=\"day\">1</b> December</div>\n  <div id=\"fly\"><i></i><svg viewBox=\"0 0 26 26\"><circle cx=\"13\" cy=\"13\" r=\"11\" fill=\"#fff4cf\" stroke=\"#2a1708\" stroke-width=\"1.4\"/><g fill=\"#e3cf9c\"><circle cx=\"9\" cy=\"10\" r=\"2.6\"/><circle cx=\"16\" cy=\"15\" r=\"3.2\"/><circle cx=\"15\" cy=\"7.5\" r=\"1.5\"/></g></svg></div>\n  <div id=\"tools\">\n    <button id=\"bSnd\" aria-label=\"Sound on or off\"><svg viewBox=\"0 0 28 28\" fill=\"none\" stroke=\"#fff3dc\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 11v6h5l6 5V6L9 11z\" fill=\"#fff3dc\"/><path id=\"wav\" d=\"M19 10q3 4 0 8M22 7q6 7 0 14\"/></svg></button>\n    <button id=\"bPause\" aria-label=\"Pause\"><svg viewBox=\"0 0 28 28\" fill=\"#fff3dc\"><rect x=\"7\" y=\"6\" width=\"5\" height=\"16\" rx=\"1.5\"/><rect x=\"16\" y=\"6\" width=\"5\" height=\"16\" rx=\"1.5\"/></svg></button>\n  </div>\n  <div id=\"say\" role=\"status\"></div>\n  <div id=\"hint\" role=\"status\"></div>\n  <div id=\"pCamp\" class=\"ptr\"><svg class=\"ar\" viewBox=\"0 0 52 52\"><path d=\"M26 1l8 10H18z\" fill=\"#f3c566\"/></svg><svg class=\"ic\" viewBox=\"0 0 52 52\"><circle cx=\"26\" cy=\"26\" r=\"14\" fill=\"rgba(30,18,8,.82)\"/><path d=\"M26 16c6 6 7 9 6 13a6.5 6.5 0 0 1-12.5 0c-.5-3 1-5 2.5-7 .5 2 1.5 3 2.5 3 1-3 0-6 1.5-9z\" fill=\"#ff9d3a\"/><path d=\"M19 35l14-3M19 32l14 3\" stroke=\"#c08a50\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg></div>\n  <div id=\"pDeer\" class=\"ptr\"><svg class=\"ar\" viewBox=\"0 0 52 52\"><path d=\"M26 1l8 10H18z\" fill=\"#e9d2a6\"/></svg><svg class=\"ic\" viewBox=\"0 0 52 52\"><circle cx=\"26\" cy=\"26\" r=\"14\" fill=\"rgba(30,18,8,.82)\"/><path transform=\"translate(14 14) scale(.66)\" d=\"M15 25C8 20 6 13 9 5M8 14l-5-3M11 20l-6 1M21 25c7-5 9-12 6-20M28 14l5-3M25 20l6 1M15 25l3 6 3-6\" fill=\"none\" stroke=\"#f1d9a8\" stroke-width=\"3\" stroke-linecap=\"round\"/></svg></div>\n  <div id=\"pGift\" class=\"ptr\"><svg class=\"ar\" viewBox=\"0 0 52 52\"><path d=\"M26 1l8 10H18z\" fill=\"#ff6a4a\"/></svg><svg class=\"ic\" viewBox=\"0 0 52 52\"><circle cx=\"26\" cy=\"26\" r=\"14\" fill=\"rgba(30,18,8,.82)\"/><path d=\"M18 24h16v11H18z\" fill=\"#e02a1c\"/><path d=\"M24 24h4v11h-4z\" fill=\"#f3c566\"/><path d=\"M26 24c-6 0-7-7-4-7s4 7 4 7 1-7 4-7 2 7-4 7z\" fill=\"none\" stroke=\"#f3c566\" stroke-width=\"2\"/></svg></div>\n  <div id=\"act\"><svg viewBox=\"0 0 28 28\"><path d=\"M8 15V7.500a1.7 1.7 0 0 1 3.4 0V13 5.200a1.7 1.7 0 0 1 3.4 0V13 6.200a1.7 1.7 0 0 1 3.4 0V14 9a1.6 1.6 0 0 1 3.2 0v8c0 5-3 8-7.5 8-4 0-5.5-2-7-5l-2.6-5c-.8-1.7 1.4-2.8 2.5-1.400z\" fill=\"#fff3dc\"/></svg></div>\n  <div id=\"eye\" class=\"eye\"><svg viewBox=\"0 0 46 46\" fill=\"none\" stroke=\"#fff3dc\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g class=\"cl\"><path d=\"M8 21q15 13 30 0M12 27l-3 4M19 30l-1 5M27 30l1 5M34 27l3 4\"/></g><g class=\"op\"><path d=\"M6 23q17-19 34 0-17 19-34 0z\" fill=\"#fff3dc\"/><circle cx=\"23\" cy=\"23\" r=\"6.500\" fill=\"#2a1708\" stroke=\"none\"/></g></svg></div>\n  <div id=\"stick\"><i></i></div>\n  <div id=\"cut\"><i></i></div>\n  <button id=\"bAct\" class=\"pad\" aria-label=\"Chop\"><svg data-i=\"axe\" viewBox=\"0 0 104 104\"><circle cx=\"52\" cy=\"52\" r=\"49\" fill=\"#5a3a1f\"/><circle cx=\"52\" cy=\"52\" r=\"43\" fill=\"#d9ab6c\"/><g fill=\"none\" stroke=\"#b98448\" stroke-width=\"2\"><circle cx=\"50\" cy=\"53\" r=\"34\"/><circle cx=\"49\" cy=\"54\" r=\"24\"/><circle cx=\"48\" cy=\"55\" r=\"14\"/></g><path d=\"M30 80L66 30\" stroke=\"#3d2210\" stroke-width=\"9\" stroke-linecap=\"round\"/><path d=\"M30 80L66 30\" stroke=\"#8a5429\" stroke-width=\"5\" stroke-linecap=\"round\"/><path d=\"M56 26l14-6q6 20 22 26-4 14-18 18-3-14-18-20z\" fill=\"#c9d3da\" stroke=\"#2b3238\" stroke-width=\"2.5\"/><path d=\"M92 46q-4 14-18 18\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3\"/></svg>\n  <svg data-i=\"gift\" viewBox=\"0 0 104 104\" hidden><circle cx=\"52\" cy=\"52\" r=\"49\" fill=\"#12523a\"/><circle cx=\"52\" cy=\"52\" r=\"43\" fill=\"#1b7450\"/><g stroke=\"#3a0705\" stroke-width=\"2.5\"><path d=\"M26 46h52v34H26z\" fill=\"#c6150f\"/><path d=\"M22 36h60v12H22z\" fill=\"#dd2a1f\"/><path d=\"M46 36h12v44H46z\" fill=\"#f3c566\"/><path d=\"M52 36C36 36 30 18 40 18s12 18 12 18 2-18 12-18 4 18-12 18z\" fill=\"#f3c566\"/></g></svg>\n  <svg data-i=\"mush\" hidden viewBox=\"0 0 88 88\"><circle cx=\"44\" cy=\"44\" r=\"41\" fill=\"#c6150f\"/><path d=\"M12 32C22 12 40 6 56 9 34 14 20 26 14 46z\" fill=\"#ef4a30\" opacity=\".6\"/><g fill=\"#fff5e2\"><path d=\"M40 6l10-1 5 5-6 5-10-2z\"/><path d=\"M13 28l7-3 4 5-5 5-8-2z\"/><path d=\"M68 21l7 4 0 7-7 0-5-6z\"/><path d=\"M6 50l6-2 4 6-5 5-5-3z\"/><path d=\"M76 52l5 2-2 8-7-2-1-5z\"/><path d=\"M22 72l7-2 4 6-5 4-7-3z\"/><path d=\"M58 74l7-3 3 5-6 5-5-3z\"/></g><path transform=\"translate(17 16) scale(1.95)\" d=\"M8 15V7.500a1.7 1.7 0 0 1 3.4 0V13 5.200a1.7 1.7 0 0 1 3.4 0V13 6.200a1.7 1.7 0 0 1 3.4 0V14 9a1.6 1.6 0 0 1 3.2 0v8c0 5-3 8-7.5 8-4 0-5.5-2-7-5l-2.6-5c-.8-1.7 1.4-2.8 2.5-1.400z\" fill=\"#fffaf0\" stroke=\"#5c0705\" stroke-width=\".8\"/></svg>\n  <svg data-i=\"deer\" viewBox=\"0 0 104 104\" hidden><circle cx=\"52\" cy=\"52\" r=\"49\" fill=\"#4a3a1c\"/><circle cx=\"52\" cy=\"52\" r=\"43\" fill=\"#7d8f56\"/><g fill=\"none\" stroke=\"#2a1708\" stroke-width=\"11\" stroke-linecap=\"round\"><circle cx=\"50\" cy=\"44\" r=\"21\"/><path d=\"M66 59L84 80\"/></g><g fill=\"none\" stroke=\"#e6c489\" stroke-width=\"6.500\" stroke-linecap=\"round\"><circle cx=\"50\" cy=\"44\" r=\"21\"/><path d=\"M66 59L84 80\"/></g><path d=\"M34 32l5-4M31 50l6 1M52 66l1-6M69 38l-5 2\" stroke=\"#a87c42\" stroke-width=\"2.5\"/></svg>\n  <svg data-i=\"creep\" viewBox=\"0 0 104 104\" hidden><circle cx=\"52\" cy=\"52\" r=\"49\" fill=\"#263a24\"/><circle cx=\"52\" cy=\"52\" r=\"43\" fill=\"#4d7043\"/><g fill=\"#f4e3c0\" stroke=\"#1c2a18\" stroke-width=\"2.500\"><path d=\"M28 74c-6-8-3-20 5-22 9-2 12 8 11 15-1 9-10 15-16 7z\"/><ellipse cx=\"29\" cy=\"44\" rx=\"4\" ry=\"5\"/><ellipse cx=\"37\" cy=\"43\" rx=\"3.500\" ry=\"4.500\"/><ellipse cx=\"44\" cy=\"47\" rx=\"3\" ry=\"4\"/><path d=\"M62 58c-6-8-3-20 5-22 9-2 12 8 11 15-1 9-10 15-16 7z\"/><ellipse cx=\"63\" cy=\"28\" rx=\"4\" ry=\"5\"/><ellipse cx=\"71\" cy=\"27\" rx=\"3.500\" ry=\"4.500\"/><ellipse cx=\"78\" cy=\"31\" rx=\"3\" ry=\"4\"/></g></svg>\n  <svg data-i=\"climb\" viewBox=\"0 0 104 104\" hidden><circle cx=\"52\" cy=\"52\" r=\"49\" fill=\"#6d0a0d\"/><circle cx=\"52\" cy=\"52\" r=\"43\" fill=\"#b3121a\"/><g stroke=\"#3a0705\" stroke-width=\"2.500\"><path d=\"M22 34q4 24 22 24h22q8 0 10-14l6 0q0 28-20 30H40Q20 70 16 36z\" fill=\"#f3c566\"/><path d=\"M20 82h52q14 0 14-12M34 74v8M62 74v8\" fill=\"none\" stroke=\"#fff3dc\" stroke-width=\"5\" stroke-linecap=\"round\"/></g></svg><span id=\"actL\">Chop</span></button>\n</div>\n\n\n<div id=\"pause\" class=\"veil sheet\" role=\"dialog\" aria-label=\"Paused\" hidden><h2>Paused</h2>\n  <button id=\"resume\" class=\"cap\"><span>Keep playing</span></button>\n  <button id=\"exit\" class=\"plank\">Exit game</button><p id=\"saved\"></p>\n  <div class=\"row\"><button id=\"pSnd\" class=\"opt\" role=\"switch\" aria-checked=\"true\"><i></i>Sound</button><button class=\"opt\" data-gentle role=\"switch\" aria-checked=\"false\"><i></i>Gentler visuals</button></div>\n  <button id=\"restart\" class=\"txt\">Start over</button></div>\n<div id=\"end\" class=\"veil sheet\" hidden><h2 id=\"eTitle\">Merry Christmas</h2><p id=\"eText\"></p>\n  <dl><div><dt>To get airborne</dt><dd id=\"eA\"></dd></div><div><dt>Mushrooms eaten</dt><dd id=\"eM\"></dd></div><div><dt>Chimneys filled</dt><dd id=\"eC\"></dd></div><div><dt>Presents found</dt><dd id=\"eT\"></dd></div></dl>\n  <button id=\"again\" class=\"cap\"><span>Again</span></button><button id=\"eExit\" class=\"txt\">Exit game</button></div>\n\n\n\n"},
run: function (VR, VR_ENV, window, document, location, localStorage, addEventListener, removeEventListener, requestAnimationFrame, cancelAnimationFrame, innerWidth, innerHeight, devicePixelRatio, matchMedia, fetch, Image, Audio, self, THREE) {
/* ---------- 1. Helpers, tuning, painted textures, materials ---------- */
const T = THREE, TAU = Math.PI * 2;

/* Every number worth tuning lives here. */
const TUNE = {
  sledLogs: 8, sleighLogs: 48, deerNeeded: 8, mushNeed: 12, giftNeed: 12, giftAll: 18,   // what Act 1 asks for: all four, or the sleigh stays down
  chops: 5, chopTime: .56, logsPerTree: 4, carryBack: 4, carrySled: 16,
  run: 5.4, creep: 2.0, boostRun: 6.9, boostTime: 14,            // speeds are units a second; he is 1.8 tall
  mushEvery: 10, mushMax: 4, mushGrow: 9,                         // seconds between mushrooms, most at once, seconds from button to open cap
  rideAfter: 1.0, ride: 8.6,                                      // seconds of straight running before he jumps on the sled, and how fast it goes
  grazeT: [2.7, 4.3], lookT: [1.5, 2.2], sight: 12, earshot: 10, noticeT: .5, ropeR: 2.6,
  houses: 40, lapTime: 78, laps: 2, latMax: 9.5, hitAlong: 4.2, hitAcross: 3.3, nudge: 1.6
};
/* He changes in four steps, three mushrooms apart. */
const STAGES = [0, 3, 6, 9, 12], STAGE_NAMES = ['Woodsman', 'The Red Coat', 'The White Beard', 'Ho Ho Ho', 'Santa Claus'];
const stage = () => G.mode === 'title' || G.mode === 'boot' ? 0 : ['launch', 'fly', 'moon', 'end'].includes(G.mode) ? 4 : Math.min(4, G.mush / 3 | 0);
const WOOD_ALL = TUNE.sledLogs + TUNE.sleighLogs, CHIMNEYS = TUNE.houses;

const stat = (n, t) => { if (window.njStat) njStat('fliegenpilz/' + n, 'Fliegenpilz: ' + t); };   // counted only on nomadjackalope.io
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 13);
const PHONE = matchMedia('(pointer:coarse)').matches;
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* rnd is seeded, so the forest is the same every game. MR is for play. */
let seed = 1763;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a = 1, b) => b === undefined ? rnd() * a : a + rnd() * (b - a);
const MR = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[(rnd() * a.length) | 0], mpick = a => a[(Math.random() * a.length) | 0];

const hash2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return mix(mix(hash2(xi, yi), hash2(xi + 1, yi), u), mix(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
function fbm(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; }
function fbmTile(x, y, f) { // tiling noise over 256 pixels
  let s = 0, a = .5;
  for (let o = 0; o < 4; o++) {
    const c = 256 / f, u = x / c, v = y / c, xi = Math.floor(u), yi = Math.floor(v), q = u - xi, r = v - yi, i = q * q * (3 - 2 * q), j = r * r * (3 - 2 * r);
    const H = (X, Y) => hash2((X % f + f) % f + o * 131, (Y % f + f) % f);
    s += a * mix(mix(H(xi, yi), H(xi + 1, yi), i), mix(H(xi, yi + 1), H(xi + 1, yi + 1), i), j); f *= 2; a *= .5;
  }
  return s;
}

/* ---------- textures, drawn on canvases ---------- */
function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping;
  t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
function pixels(g, w, h, fn) {
  const d = g.createImageData(w, h), p = d.data;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = fn(x, y); p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; p[i + 3] = c[3] === undefined ? 255 : c[3]; }
  g.putImageData(d, 0, 0);
}
const wrapDraw = (w, h, x, y, r, fn) => { for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) if (x + ox > -r && x + ox < w + r && y + oy > -r && y + oy < h + r) fn(x + ox, y + oy); };

const TX = {};
async function makeTextures() {
  await VR.breath(); TX.noise = canvasTex(256, 256, (g, w, h) => pixels(g, w, h, (x, y) => [hash2(x, y) * 255, fbmTile(x, y, 8) * 255, fbmTile(x + 91, y + 37, 16) * 255, 255]), { data: true });
  await VR.breath(); TX.wood = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = grey(205); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { const x = R(w), l = R(40, 240), y = R(-40, h); g.strokeStyle = grey(R(90, 245), R(.06, .3)); g.lineWidth = R(.5, 2.4); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + R(-4, 4), y + l * .3, x + R(-4, 4), y + l * .6, x + R(-3, 3), y + l); g.stroke(); }
    for (let i = 0; i < 6; i++) { const x = R(w), y = R(h), r = R(3, 7); for (let k = 5; k > 0; k--) { g.strokeStyle = grey(70 + k * 18, .35); g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, r * k * .32, r * k * .55, 0, 0, TAU); g.stroke(); } }
  });
  // spruce bark: short scales in warm grey-brown
  await VR.breath(); TX.bark = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = grey(120); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { const x = R(w), y = R(h), a = R(5, 15), b = R(8, 26), v = R(85, 230); wrapDraw(w, h, x, y, 30, (X, Y) => { g.fillStyle = grey(30, .5); g.beginPath(); g.ellipse(X + 1.5, Y + 2.5, a * .5, b * .5, R(-.2, .2), 0, TAU); g.fill(); g.fillStyle = grey(v, .8); g.beginPath(); g.ellipse(X, Y, a * .46, b * .46, 0, 0, TAU); g.fill(); }); }
  });
  // birch bark: chalk white with dark lenticels and a few black scars
  await VR.breath(); TX.birch = canvasTex(256, 256, (g, w, h) => {
    pixels(g, w, h, (x, y) => { const v = 214 + fbmTile(x, y, 8) * 46 + (hash2(x, y) - .5) * 12; return [v, v * .985, v * .95]; });
    for (let i = 0; i < 150; i++) { const x = R(w), y = R(h), l = R(6, 44); wrapDraw(w, h, x, y, 50, (X, Y) => { g.fillStyle = rgb(52, 42, 36, R(.35, .85)); g.beginPath(); g.ellipse(X, Y, l * .5, R(.7, 2.1), 0, 0, TAU); g.fill(); }); }
    for (let i = 0; i < 9; i++) { const x = R(w), y = R(h), s = R(8, 20); wrapDraw(w, h, x, y, 40, (X, Y) => { g.fillStyle = rgb(30, 24, 22, .92); g.beginPath(); g.moveTo(X - s, Y + s * .3); g.quadraticCurveTo(X, Y - s * 1.3, X + s, Y + s * .3); g.quadraticCurveTo(X, Y - s * .1, X - s, Y + s * .3); g.fill(); }); }
  });
  await VR.breath(); TX.cloth = canvasTex(64, 64, (g, w, h) => pixels(g, w, h, (x, y) => { const v = 208 + ((x >> 1) + (y >> 1) & 1) * 30 + (hash2(x, y) - .5) * 44 + (x % 4 === 0) * -22 + (y % 4 === 0) * -22; return [v, v, v]; }));
  await VR.breath(); TX.wool = TX.cloth.clone(); TX.wool.repeat.set(7, 7); TX.wool.needsUpdate = true;
  // hair and beard: long wavy strands. Pelt: short overlapping hairs.
  await VR.breath(); TX.hair = canvasTex(256, 256, (g, w, h) => { g.fillStyle = grey(150); g.fillRect(0, 0, w, h); g.lineCap = 'round'; for (let i = 0; i < 520; i++) { const x = R(w), v = R(105, 255), k = R(4, 11), f = i % 3 + 1, p = R(TAU); g.strokeStyle = grey(v, R(.35, .85)); g.lineWidth = R(.8, 2.8); for (const o of [-w, 0, w]) { g.beginPath(); for (let y = 0; y <= h; y += 8) g[y ? 'lineTo' : 'moveTo'](x + o + Math.sin(y / h * TAU * f + p) * k, y); g.stroke(); } } });
  await VR.breath(); TX.pelt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = grey(196); g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const x = R(w), y = R(h), l = R(7, 17), a = R(-2.4, 2.4); wrapDraw(w, h, x, y, 20, (X, Y) => { g.strokeStyle = grey(R(120, 255), R(.3, .7)); g.lineWidth = R(.7, 1.7); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + a, Y + l); g.stroke(); }); } });
  // prints: boot, hoof, runners, soft disc
  await VR.breath(); TX.print = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.fillStyle = '#fff'; const at = (x, y, fn) => { g.save(); g.beginPath(); g.rect(x, y, 128, 128); g.clip(); g.translate(x + 64, y + 64); fn(); g.restore(); };
    at(0, 0, () => { g.filter = 'blur(4px)'; g.beginPath(); g.ellipse(0, -18, 19, 32, 0, 0, TAU); g.ellipse(0, 36, 15, 16, 0, 0, TAU); g.fill(); });
    at(128, 0, () => { g.filter = 'blur(3px)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 13, 0, 9, 36, s * .16, 0, TAU); g.fill(); } });
    at(0, 128, () => { g.filter = 'blur(2px)'; g.fillRect(-9, -64, 18, 128); });
    at(128, 128, () => { const q = g.createRadialGradient(0, 0, 4, 0, 0, 60); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); });
  }, { data: true, clamp: true });
}

/* Rendered in Blender from modelled needles, leaves and moss: colour, plus a surface map (the ground's third channel is height). */
const PICS = [['fir', 1, 1], ['fir_n', 0, 1], ['plant', 1, 1], ['plant_n', 0, 1], ['g_leaf', 1, 0], ['g_leaf_n', 0, 0], ['g_moss', 1, 0], ['g_moss_n', 0, 0], ['cloth_n', 0, 0]];
function loadPics(tell) { let k = 0; const L = new T.TextureLoader(); return Promise.all(PICS.map(([n, col, cl]) => new Promise((ok, no) => L.load('a/' + n + '.webp', t => { t.colorSpace = col ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = cl ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = 8; TX[n] = t; tell && tell(++k / PICS.length); ok(); }, undefined, () => no(new Error('A picture did not load. Check the connection and open the page again.')))))); }

/* ---------- shared shader values ---------- */
const U = {
  uTime: { value: 0 }, uTrip: { value: 0 }, uGent: { value: 1 }, uSnow: { value: 0 }, uXmas: { value: 0 }, uFur: { value: 0 }, uFly: { value: 0 },
  uFocus: { value: V() }, uSeen: { value: new T.Vector4() }, uHaze: { value: new T.Color(.4, .3, .2) }, uHazeR: { value: new T.Vector2(14, 46) }, uRim: { value: new T.Color(.5, .4, .2) },
  uLF: { value: null }, uLFr: { value: new T.Vector4(-45, -45, 90, 90) }, uLFOn: { value: 0 }, uWarm: { value: new T.Color(1, .5, .18) },
  uDecal: { value: null }, uRect: { value: new T.Vector4(-45, -45, 1 / 90, 1 / 90) }, uTx: { value: 1 / 2048 }, uNoise: { value: null }, uMask: { value: null }, uLeaf: { value: null }, uLeafN: { value: null }, uMoss: { value: null }, uMossN: { value: null }, uSunD: { value: V(-.6, .6, -.4) }, uSunC: { value: new T.Color(1, .8, .5) },
  uPulse: { value: new T.Vector4(0, 0, 0, 0) }, uBend: { value: new T.Vector2() }
};
const GLSL = `
uniform float uTime, uTrip, uGent, uSnow, uXmas, uFur, uFly, uLFOn, uTx; uniform vec2 uBend, uHazeR; uniform vec3 uFocus, uHaze, uRim, uWarm, uSunD, uSunC; uniform vec4 uSeen, uLFr, uRect, uPulse; uniform sampler2D uNoise, uLF;
vec3 pal(float t){ return .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); }
vec3 hue(vec3 c, float a){ const vec3 k = vec3(.57735); return c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1. - cos(a)); }
vec4 bend(vec4 m){ float d = m.z * m.z; m.y -= d * uBend.x; m.x += d * uBend.y; return m; }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
`;
const SMALL_GLSL = `uniform float uTime, uTrip, uGent, uXmas; uniform vec2 uBend; vec3 pal(float t){ return .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); } vec4 bend(vec4 m){ float d = m.z * m.z; m.y -= d * uBend.x; m.x += d * uBend.y; return m; }\n`;
const smallU = o => ({ uTime: U.uTime, uTrip: U.uTrip, uGent: U.uGent, uXmas: U.uXmas, uBend: U.uBend, uNoise: U.uNoise, ...o });

/* Turns a plain material into a painted one: snow, candlelight, haze, rim light, the trip, and see-through trees.
   o.snow: how white it goes. o.sway: bends in the wind. o.see: opens a hole over the woodsman. o.grow: decoration that swells with Christmas. */
function painted(m, o = {}) {
  m.customProgramCacheKey = () => 'p' + JSON.stringify(o, (k, v) => k === 'uniforms' ? undefined : v);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vWP, vWN; varying float vK; ${GLSL} ${o.vHead || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vK = 0.; ${o.vBody || ''}`)
      .replace('#include <project_vertex>', `
vec4 wp_ = vec4(transformed, 1.); vec3 wn_ = objectNormal;
#ifdef USE_INSTANCING
wp_ = instanceMatrix * wp_; wn_ = mat3(instanceMatrix) * wn_;
#endif
wp_ = modelMatrix * wp_; wn_ = mat3(modelMatrix) * wn_;
${o.sway ? `{ float h_ = max(position.y, 0.); vec2 id_ = vec2(0.);
#ifdef USE_INSTANCING
id_ = instanceMatrix[3].xz;
#endif
float a_ = (.012 + uTrip * uTrip * .05 * uGent) * h_ * ${o.sway.toFixed(2)}; float p_ = uTime * (.9 + uTrip * .5) + id_.x * .23 + id_.y * .19;
wp_.x += sin(p_) * a_ + sin(p_ * 2.3 + position.y) * a_ * .3; wp_.z += cos(p_ * .8) * a_ * .7; wp_.y += sin(uTime * .8 + length(id_) * .22) * uTrip * uTrip * uGent * h_ * .035; }` : ''}
${o.vWorld || ''}
vWP = wp_.xyz; vWN = normalize(wn_); vec4 mvPosition = bend(viewMatrix * wp_); gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP, vWN; varying float vK; ${GLSL} ${o.fHead || ''}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
float cov_ = 1.; ${o.see ? `if (uSeen.z > 0. && vWP.z > uFocus.z + .45 && vWP.y > uFocus.y + .35) { float r_ = length((gl_FragCoord.xy - uSeen.xy) * vec2(1., .72)) / (uSeen.z * mix(2.5, 1., smoothstep(.38, .86, length(vWP - cameraPosition) / uSeen.w))); cov_ = smoothstep(.55, 1.2, r_); cov_ = mix(${o.leafy ? '0.' : '.0'}, 1., cov_); if (cov_ < .02) discard; }` : ''}`)
      .replace('#include <alphatest_fragment>', `${o.leafy ? `{ float a_ = diffuseColor.a; a_ = (a_ - .42) / max(fwidth(a_), .0001) + .5; if (a_ <= .02) discard; cov_ *= clamp(a_, 0., 1.); }` : ''}
#ifdef USE_ALPHATEST
if (diffuseColor.a < alphaTest) discard;
#endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float snow_ = 0.; ${o.fColor || ''}
${o.snow ? `{ float n_ = texture2D(uNoise, vWP.xz * .21 + vWP.y * .13).g; float u_ = smoothstep(.12, .75, normalize(vWN).y + (n_ - .5) * .5); snow_ = max(snow_, u_ * smoothstep(n_ * .7 + .08, n_ * .7 + .3, uSnow * 1.15) * ${o.snow.toFixed(2)}); }` : ''}
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .87, .97), snow_);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${o.fNormal || ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ vec4 lf_ = texture2D(uLF, (vWP.xz - uLFr.xy) / uLFr.zw); float fl_ = .92 + .08 * sin(uTime * 5. + vWP.x * .7) * sin(uTime * 3.3 + vWP.z * .6);
reflectedLight.directDiffuse += uWarm * lf_.r * lf_.r * .95 * uLFOn * fl_ * exp(-max(vWP.y - .8, 0.) * .3) * diffuseColor.rgb * (.45 + .55 * abs(normalize(vWN).y));
${o.trans ? `{ vec3 vd2_ = normalize(vWP - cameraPosition); float b_ = pow(clamp(dot(vd2_, uSunD) * .5 + .5, 0., 1.), 3.); reflectedLight.directDiffuse += diffuseColor.rgb * uSunC * (b_ * .9 + .1) * ${o.trans.toFixed(2)} * (1. - snow_ * .8) * smoothstep(-.5, 3., vWP.y - uFocus.y); }` : ''} }`)
      .replace('#include <opaque_fragment>', `
{ vec3 vd_ = normalize(cameraPosition - vWP); vec3 n_ = normalize(vWN); float d_ = length(vWP.xz - uFocus.xz);
  float ph_ = d_ * .045 - uTime * .11 + texture2D(uNoise, vWP.xz * .017).g * 1.6 + vWP.y * .03; vec3 rb_ = pal(ph_);
  float rim_ = pow(1. - abs(dot(n_, vd_)), 3.); outgoingLight += mix(uRim, rb_ * 1.5, uTrip * uTrip * .8 * uGent) * rim_ * ${(o.rim === undefined ? .3 : o.rim).toFixed(2)} * (1. + uTrip * uGent) * (.3 + diffuseColor.rgb);
  ${o.fGlow || ''}
  float l_ = dot(outgoingLight, vec3(.3, .59, .11)); outgoingLight = max(mix(vec3(l_), outgoingLight, 1. + uTrip * ${(o.sat === undefined ? .38 : o.sat).toFixed(2)}), 0.);
  float ht_ = uTrip * uTrip * uGent; outgoingLight = max(hue(outgoingLight, sin(ph_ * 6.2832) * ht_ * ${(o.hue === undefined ? .7 : o.hue).toFixed(2)}), 0.); outgoingLight = mix(outgoingLight, l_ * 1.5 * rb_ + rb_ * .03, ht_ * ${(o.tint === undefined ? .22 : o.tint).toFixed(2)});
  float pr_ = length(vWP.xz - uPulse.xy) - uPulse.z; float pk_ = exp(-pr_ * pr_ * .55) * uPulse.w; outgoingLight = mix(outgoingLight, (l_ * 1.6 + .12) * pal(d_ * .12 + uTime * .2) * 1.7, pk_ * ${(o.wave === undefined ? .75 : o.wave).toFixed(2)});
  float hz_ = smoothstep(uHazeR.x, uHazeR.y, d_) ; vec3 hc_ = mix(uHaze, uHaze * .7 + pal(ph_ * .5 + .1) * .16, ht_); { float s_ = pow(clamp(dot(-vd_, uSunD) * .5 + .5, 0., 1.), 5.); hc_ += uSunC * s_ * .16; hz_ *= 1. - .35 * smoothstep(1., 9., vWP.y); } outgoingLight = mix(outgoingLight, hc_, hz_ * .92); }
#include <opaque_fragment>
gl_FragColor.a = clamp(cov_ + (ign(gl_FragCoord.xy) - .5) * .24 * step(.001, cov_) * step(cov_, .999), 0., 1.);`);
  };
  if (o.see || o.leafy || o.fur) m.alphaToCoverage = true;
  return m;
}

/* What he has trodden shows in every season: dark earth first, blue hollows in the snow later. */
const GROUND = {
  fHead: `uniform sampler2D uMask, uLeaf, uLeafN, uMoss, uMossN, uDecal; vec4 gn_ = vec4(0.);
float frost(vec2 p){ float v = 0., k = 1.; for (int i = 0; i < 6; i++) { p = abs(p) - .46; p = mat2(.79, .613, -.613, .79) * p * 1.42; v += k * smoothstep(.09, .0, abs(p.y)) * smoothstep(1.6, .1, abs(p.x)); k *= .76; } return v; }`,
  vWorld: `{ float n_ = texture2D(uNoise, wp_.xz * .07).g; wp_.y += uSnow * (.07 + .2 * n_) * GROUNDLIFT; }`,
  fColor: `
{ vec2 mu_ = (vWP.xz - uRect.xy) * uRect.zw; vec4 mk_ = texture2D(uMask, mu_); float pr_ = texture2D(uDecal, mu_).r;
  float n_ = texture2D(uNoise, vWP.xz * .16).g, n2_ = texture2D(uNoise, vWP.xz * .73).b, n3_ = texture2D(uNoise, vWP.xz * .043).g;
  // two copies of each picture, one turned, swapped by patches so the tile never shows
  vec2 a_ = vWP.xz * .25, c_ = vec2(vWP.z, -vWP.x) * .25 + .37; float sw_ = smoothstep(.47, .53, n3_ * .55 + n_ * .45);
  vec3 lf_ = mix(texture2D(uLeaf, a_).rgb, texture2D(uLeaf, c_).rgb, sw_), ms_ = mix(texture2D(uMoss, a_).rgb, texture2D(uMoss, c_).rgb, sw_);
  vec3 l1_ = texture2D(uLeafN, a_).rgb, l2_ = texture2D(uLeafN, c_).rgb, m1_ = texture2D(uMossN, a_).rgb, m2_ = texture2D(uMossN, c_).rgb; l1_.xy = l1_.xy * 2. - 1.; l2_.xy = l2_.xy * 2. - 1.; m1_.xy = m1_.xy * 2. - 1.; m2_.xy = m2_.xy * 2. - 1.;
  vec3 ln_ = mix(l1_, vec3(-l2_.y, l2_.x, l2_.z), sw_), mn_ = mix(m1_, vec3(-m2_.y, m2_.x, m2_.z), sw_);
  float mo_ = smoothstep(.40, .60, mk_.g * .62 + n_ * .5 + (mn_.z - ln_.z) * .22); vec3 b_ = mix(lf_ * (.66 + .62 * n3_), ms_ * (.75 + .6 * n_), mo_); vec3 nn_ = mix(ln_, mn_, mo_);
  float pa_ = smoothstep(.34, .72, mk_.r + (n_ - .5) * .4 - nn_.z * .28); b_ = mix(b_, mix(vec3(.105, .066, .038), vec3(.2, .132, .078), n2_), pa_ * .85); nn_.xy *= 1. - pa_ * .6;
  b_ *= 1. - pr_ * .45; b_ = mix(b_, vec3(.62, .68, .7), smoothstep(.62, .82, mk_.b * .5 + n2_ * .55) * .25 * step(.02, uSnow));
  // snow settles between the leaves first, then over them
  float th_ = n_ * .5 + nn_.z * .34 + n2_ * .14 + mk_.r * .16 + pr_ * .1; float s_ = smoothstep(th_ - .03, th_ + .13, uSnow * 1.42 - .06);
  vec3 sn_ = mix(vec3(.70, .79, .95), vec3(.86, .90, .97), n_); sn_ *= 1. - .07 * smoothstep(.5, .8, n2_); sn_ = mix(sn_, vec3(.42, .53, .80), clamp(pr_ * .8, 0., 1.));
  float g_ = texture2D(uNoise, vWP.xz * 1.9).r * texture2D(uNoise, vWP.xz * 1.13 + .5).r; sn_ += step(.93, g_) * (.5 + .5 * sin(uTime * 2.4 + g_ * 400.)) * .9;
  diffuseColor.rgb = mix(b_, sn_, s_); vK2_ = s_; gn_ = vec4(nn_.xy, nn_.z, s_); }`,
  fNormal: `
{ vec2 mu_ = (vWP.xz - uRect.xy) * uRect.zw; float gx_ = texture2D(uDecal, mu_ + vec2(uTx, 0.)).r - texture2D(uDecal, mu_ - vec2(uTx, 0.)).r, gz_ = texture2D(uDecal, mu_ + vec2(0., uTx)).r - texture2D(uDecal, mu_ - vec2(0., uTx)).r;
  float e_ = .07; float hx_ = texture2D(uNoise, (vWP.xz + vec2(e_, 0.)) * .17).g - texture2D(uNoise, (vWP.xz - vec2(e_, 0.)) * .17).g, hz_ = texture2D(uNoise, (vWP.xz + vec2(0., e_)) * .17).g - texture2D(uNoise, (vWP.xz - vec2(0., e_)) * .17).g; vec2 fz_ = texture2D(uNoise, vWP.xz * .9).gb - texture2D(uNoise, vWP.xz * .9 + .013).gb;
  vec2 q_ = mix(gn_.xy * 1.35, vec2(-hx_, -hz_) * 3.4 + fz_ * 1.1 + gn_.xy * .2, gn_.w); normal = normalize(normal + mat3(viewMatrix) * vec3(q_.x + gx_ * (.6 + uSnow * 1.1), 0., q_.y + gz_ * (.6 + uSnow * 1.1))); }`,
  // from the middle of the trip on, frost draws glowing patterns over the ground
  fGlow: `{ float w_ = smoothstep(.42, .95, uTrip) * uGent * (1. - .9 * uFly); if (w_ > .001) { vec2 q_ = mod(vWP.xz * FROSTSCALE + 1.7, 3.4) - 1.7; float t_ = uTime * .05; q_ = mat2(cos(t_), sin(t_), -sin(t_), cos(t_)) * q_; float f_ = frost(q_ * 1.25); float cr_ = .55 + .45 * sin(length(vWP.xz - uFocus.xz) * .35 - uTime * .7); outgoingLight = mix(outgoingLight, outgoingLight * .72, w_ * .6) + pal(f_ * .22 + ph_ + .1) * f_ * w_ * (.12 + .34 * cr_); } }`
};
const groundOpts = (lift, scale) => ({ rim: .12, tint: .16, fHead: GROUND.fHead + ' float vK2_ = 0.;', vWorld: GROUND.vWorld.replace('GROUNDLIFT', lift), fColor: GROUND.fColor, fNormal: GROUND.fNormal, fGlow: GROUND.fGlow.replace('FROSTSCALE', scale) });

const M = {};
function makeMaterials() {
  U.uNoise.value = TX.noise; U.uLeaf.value = TX.g_leaf; U.uLeafN.value = TX.g_leaf_n; U.uMoss.value = TX.g_moss; U.uMossN.value = TX.g_moss_n;
  const lam = (o, p) => painted(new T.MeshLambertMaterial({ vertexColors: true, ...o }), p), pho = (o, p) => painted(new T.MeshPhongMaterial({ vertexColors: true, ...o }), p);
  M.wood = lam({ map: TX.wood, bumpMap: TX.wood, bumpScale: 1.5 }, { snow: .9, see: 1 });
  M.woodIn = lam({ map: TX.wood, bumpMap: TX.wood, bumpScale: 1.2 }, { rim: .5 });                                // things he carries and rides
  M.bark = lam({ map: TX.bark, bumpMap: TX.bark, bumpScale: 2.5 }, { snow: .8, see: 1, sway: .3 });
  M.birch = lam({ map: TX.birch, bumpMap: TX.birch, bumpScale: 1 }, { snow: .8, see: 1, sway: .5 });
  const LN = k => `normal = normalize(normalize(vNormal) + (tbn[0] * mapN.x + tbn[1] * mapN.y) * ${k});`, leaf = (n, o, p) => lam({ map: TX[n], normalMap: TX[n + '_n'], side: T.DoubleSide, ...o }, { leafy: 1, fNormal: LN('1.'), ...p });
  M.fir = leaf('fir', {}, { snow: .96, see: 1, sway: 1, rim: .12, trans: .28 });
  M.twig = leaf('plant', {}, { see: 1, sway: 1, snow: .5, rim: .1, trans: .62, fColor: 'if (diffuseColor.r > .3 && texture2D(uNoise, vWP.xz * 1.3 + vWP.y).g + .06 < uSnow * 1.25) discard;' });
  M.plant = leaf('plant', {}, { snow: .85, sway: 2, rim: .12, trans: .4, vBody: 'transformed.y *= 1. - uSnow * .45;' });
  M.holly = leaf('plant', {}, { snow: .5, rim: .4, trans: .1 });
  M.stone = lam({ map: TX.bark, bumpMap: TX.bark, bumpScale: 1.2 }, { snow: 1, see: 1, fColor: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .15, .035), smoothstep(.5, .7, texture2D(uNoise, vWP.xz * .5 + vWP.y * .3).g + vWN.y * .22) * .8);' });
  M.cloth = lam({ map: TX.cloth, bumpMap: TX.cloth, bumpScale: .6 }, { rim: .55 });
  M.matte = lam({}, { snow: .7, rim: .4 });
  M.toy = pho({ specular: 0x998877, shininess: 60 }, { rim: .9, fGlow: 'outgoingLight += diffuseColor.rgb * .16;' });
  M.metal = pho({ specular: 0xffffff, shininess: 70 }, { rim: 1.1, snow: .2 });
  M.glow = painted(new T.MeshLambertMaterial({ vertexColors: true }), { rim: 0, fGlow: 'outgoingLight = diffuseColor.rgb;', hue: .3, tint: .1 }); // colours above 1 bloom
  // the woodsman: colours move from brown wool to scarlet as he changes
  TX.cloth_n.repeat.set(2, 1.4); TX.hair.repeat.set(3, 1); TX.pelt.repeat.set(5, 4);
  const fig = (c, p, map) => lam({ color: c, ...(map ? { normalMap: TX.cloth_n } : {}) }, { rim: .75, ...(map ? { fColor: 'diffuseColor.rgb *= mix(.5, 1.12, texture2D(normalMap, vNormalMapUv).b);', fNormal: '{ vec3 q_ = texture2D(normalMap, vNormalMapUv).xyz; normal = normalize(normalize(vNormal) * faceDirection + (tbn[0] * (q_.x * 2. - 1.) + tbn[1] * (q_.y * 2. - 1.)) * 1.1); }' } : {}), hue: .06, tint: .02, wave: .08, fGlow: 'outgoingLight += diffuseColor.rgb * (.05 + uFly * .3);', ...p });
  M.coat = fig(0x6a4a30, {}, 1); M.hat = fig(0x4b3d2c, {}, 1); M.trouser = fig(0x4d4a3c, {}, 1); M.scarf = fig(0xb23a1c, {}, 1); M.skin = pho({ specular: 0x442211, shininess: 20 }, { rim: .7, hue: .15, tint: .03, wave: .08, sat: .1, fGlow: 'outgoingLight += diffuseColor.rgb * .17;' });
  M.hair = painted(new T.MeshLambertMaterial({ vertexColors: true, color: 0x3a2413, map: TX.hair, bumpMap: TX.hair, bumpScale: 2.2 }), { fColor: 'diffuseColor.rgb *= 1.55;', hue: .06, tint: .02, wave: .08, rim: .8, sat: -.35, fGlow: 'outgoingLight += diffuseColor.rgb * diffuseColor.b * vec3(.1, .12, .17);' }); M.leather = fig(0x3b2616, {}); M.boot = pho({ color: 0x4a3018, specular: 0x222222, shininess: 24 }, { rim: .6, hue: .2, tint: .05 });
  const SHELL = { vHead: 'attribute vec3 aC; attribute float aS; varying float vSh; varying vec2 vFu;', fHead: 'varying float vSh; varying vec2 vFu;', fColor: '{ float h_ = texture2D(uNoise, vFu * vec2(1.7, .55)).r * .75 + texture2D(uNoise, vFu * vec2(.6, .2) + .3).b * .5; cov_ *= vSh < .01 ? 1. : clamp((h_ - vSh * .92) * 5., 0., 1.); if (cov_ < .02) discard; diffuseColor.rgb *= mix(.62, 1.1, vSh); }', rim: .5, leafy: 0, see: 0, fur: 1, sat: -.35 };
  M.furW = fig(0xeef1fb, { ...SHELL, fGlow: 'outgoingLight += vec3(.06, .075, .115);', vBody: 'vSh = aS; vFu = uv * vec2(5., 1.6); transformed = mix(aC, transformed, uFur);' });
  M.furS = fig(0xf0f3fb, { ...SHELL, fGlow: 'outgoingLight += diffuseColor.rgb * vec3(.07, .085, .13);', vBody: 'vSh = aS; vFu = uv * vec2(5., 1.6);' }); M.furW.alphaToCoverage = M.furS.alphaToCoverage = true;
  M.wart = fig(0xfff4de, { rim: .3, sat: -.3, fGlow: 'outgoingLight += vec3(.08, .09, .11);' });
  // fly agaric: wet scarlet cap, everything on it by vertex colour. It glows a little from the first bite on.
  M.agaric = pho({ specular: 0x9a8a80, shininess: 150 }, { rim: .5, hue: .12, tint: 0, fGlow: 'outgoingLight += diffuseColor.rgb * (.1 + uTrip * .55 + .12 * sin(uTime * 1.6 + vWP.x * 3.));' });
  M.agaricS = pho({ specular: 0xffe0d0, shininess: 95 }, { rim: .5, hue: .12, tint: 0, vHead: 'attribute float aT;', vBody: '{ float g_ = smoothstep(aT, aT + .07, uTrip); transformed *= g_; }', fGlow: 'outgoingLight += diffuseColor.rgb * (.06 + uTrip * .5);' });
  M.deer = lam({ map: TX.pelt, bumpMap: TX.pelt, bumpScale: 1.6 }, { rim: .55, hue: .1, tint: .04, snow: .1, fGlow: 'outgoingLight += diffuseColor.rgb * uFly * .4;' });
  M.antler = lam({ bumpMap: TX.noise, bumpScale: 2 }, { rim: .6, tint: .05, fGlow: 'outgoingLight += pal(uTime * .12 + vWP.y * .35 + vWP.x * .1) * smoothstep(.5, 1., uTrip) * mix(1.1, .75, uFly) * (.5 + .5 * uGent);' });
  M.sleigh = pho({ specular: 0x884433, shininess: 40, color: 0x8a5a34 }, { rim: .7, hue: .08, tint: .02, fGlow: 'outgoingLight += diffuseColor.rgb * (.05 + uFly * .32);' });
  M.gold = pho({ specular: 0xffffff, shininess: 80 }, { rim: 1.2, hue: .15, tint: .05, fGlow: 'outgoingLight += diffuseColor.rgb * .16;' });
  // baubles and stars swell out of the trees as Christmas comes
  M.bauble = pho({ specular: 0xffffff, shininess: 120 }, { rim: 1.4, hue: .5, tint: .1, vHead: 'attribute float aT;', vBody: 'transformed *= smoothstep(aT, aT + .08, uXmas);', fGlow: 'outgoingLight += diffuseColor.rgb * (.14 + uTrip * .35);' });
  M.garland = leaf('fir', {}, { snow: .5, rim: .2, vHead: 'attribute float aT;', vBody: 'transformed *= smoothstep(aT, aT + .05, uXmas);' });
  M.berry = pho({ specular: 0xffffff, shininess: 90 }, { rim: .8, fColor: 'diffuseColor.rgb = mix(vec3(.12, .13, .03), diffuseColor.rgb, smoothstep(.1, .5, uXmas));', fGlow: 'outgoingLight += diffuseColor.rgb * uXmas * .25;' });
  M.drift = lam({}, { rim: .5, fColor: 'diffuseColor.rgb = vec3(.79, .86, .97);', vBody: 'transformed.y *= smoothstep(.3, 1., uSnow); transformed.y -= (1. - smoothstep(.25, .5, uSnow)) * 2.;' });
  M.stream = pho({ specular: 0xffffff, shininess: 60, transparent: true, opacity: .9 }, { rim: 1.2, fColor: `{ float f_ = texture2D(uNoise, vec2(vUv2_.x * .35 - uTime * .035, vUv2_.y * .9)).g, h_ = texture2D(uNoise, vec2(vUv2_.x * .8 - uTime * .09, vUv2_.y * 2.1 + .4)).b; vec3 v_ = normalize(cameraPosition - vWP); float fr_ = pow(1. - max(v_.y, 0.), 3.); float rp_ = texture2D(uNoise, vWP.xz * .55 + vec2(uTime * .05, -uTime * .03)).g + texture2D(uNoise, vWP.xz * 1.3 - vec2(uTime * .07, uTime * .02)).b * .6; vec3 w_ = mix(vec3(.012, .03, .032), vec3(.05, .07, .05), f_) + mix(vec3(.16, .2, .22), uSunC * .5, .25) * smoothstep(.62, 1.02, rp_) * (.25 + fr_ * 1.6) + smoothstep(.74, .8, h_) * .1; float n_ = texture2D(uNoise, vWP.xz * .4).g; float ic_ = smoothstep(n_ * .8, n_ * .8 + .25, uSnow * 1.3 - .35); vec3 i_ = mix(vec3(.3, .46, .6), vec3(.75, .86, .95), smoothstep(.45, .7, n_ + texture2D(uNoise, vWP.xz * 2.).b * .3 - .1)); diffuseColor.rgb = mix(w_, i_, ic_); }`, vHead: 'varying vec2 vUv2_;', vBody: 'vUv2_ = uv;', fHead: 'varying vec2 vUv2_;', vWorld: 'wp_.y += uSnow * .1;' });
  M.ground = painted(new T.MeshLambertMaterial(), groundOpts('1.', '.24'));
}

/* ---------- shape building: everything static is merged by material ---------- */
const _v = V(), _n = V(), _q = new T.Quaternion(), _e = new T.Euler(), _s = V(1, 1, 1), _m = new T.Matrix4(), _c = new T.Color(), _nm = new T.Matrix3();
function mat4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { return new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz)); }
const UVS = { wood: .55, woodIn: 1.1, bark: .5, birch: .42, stone: .35, cloth: 2.4, coat: 2.2, hat: 2.6, trouser: 2.4 };
class Batch {
  constructor() { this.b = {}; this.top = new T.Matrix4(); }
  // geo is consumed. colour: hex, or [hex, brightness]. m: a Matrix4 relative to this.top
  add(mat, geo, m, colour = 0xffffff, o = {}) {
    const b = this.b[mat] || (this.b[mat] = { p: [], n: [], u: [], c: [], i: [], a: [] });
    const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, AC = geo.attributes.aC, base = b.p.length / 3;
    const M4 = m ? _m.multiplyMatrices(this.top, m) : _m.copy(this.top); _nm.getNormalMatrix(M4);
    let k = 1; if (Array.isArray(colour)) { k = colour[1]; colour = colour[0]; }
    _c.set(colour); if (!o.exact) k *= R(.9, 1.1);
    const r = _c.r * k, g = _c.g * k, l = _c.b * k, own = o.uv || !UVS[mat], sc = (o.scale || 1) * (UVS[mat] || 1);
    let ax = 1; if (!own) { geo.computeBoundingBox(); const d = geo.boundingBox.getSize(V()); ax = d.x > d.y && d.x > d.z ? 0 : d.z > d.y ? 2 : 1; }
    const ou = own ? 0 : R(), ov = own ? 0 : R();
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
      _v.set(px, py, pz).applyMatrix4(M4); b.p.push(_v.x, _v.y, _v.z);
      _n.set(nx, ny, nz).applyMatrix3(_nm).normalize(); b.n.push(_n.x, _n.y, _n.z);
      if (AC) { _v.set(AC.getX(i), AC.getY(i), AC.getZ(i)).applyMatrix4(M4); b.a.push(_v.x, _v.y, _v.z); }
      if (o.tint) { const q = o.tint(px, py, pz, i); b.c.push(q[0], q[1], q[2]); } else { const sh = o.shade ? o.shade(px, py, pz) : 1; b.c.push(r * sh, g * sh, l * sh); }
      if (own) b.u.push(UV ? UV.getX(i) : 0, UV ? UV.getY(i) : 0);
      else { const a = Math.abs(nx), d = Math.abs(ny), e = Math.abs(nz); let u, v; if (a >= d && a >= e) { u = ax === 2 ? py : pz; v = ax === 2 ? pz : py; } else if (d >= e) { u = ax === 0 ? pz : px; v = ax === 0 ? px : pz; } else { u = ax === 0 ? py : px; v = ax === 0 ? px : py; } b.u.push(u * sc + ou, v * sc + ov); }
    }
    if (geo.index) for (let i = 0, I = geo.index; i < I.count; i++) b.i.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) b.i.push(base + i);
    geo.dispose(); return this;
  }
  geo(k) {
    const b = this.b[k], g = new T.BufferGeometry(), set = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s));
    set('position', b.p, 3); set('normal', b.n, 3); set('uv', b.u, 2); set('color', b.c, 3); if (b.a.length) set('aC', b.a, 3); g.setIndex(b.i); return g;
  }
  build(parent, o = {}) {
    const out = {};
    for (const k in this.b) { const me = new T.Mesh(this.geo(k), M[k]); me.castShadow = !['glow', 'berry'].includes(k) && o.cast !== false; me.receiveShadow = k !== 'glow'; me.name = k; parent.add(me); out[k] = me; }
    this.b = {}; return out;
  }
}
/* An InstancedMesh with optional per-item colour and threshold (aT) */
function inst(geo, mat, n, o = {}) {
  const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false; m.count = o.count === undefined ? n : o.count;
  if (o.aT) geo.setAttribute('aT', m.aT = new T.InstancedBufferAttribute(new Float32Array(n), 1)); return m;
}
// Box with softened edges. j wobbles it so nothing looks machine-made.
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
function rbox(w, h, d, r = .04, j = 0) {
  r = Math.min(r, w * .48, h * .48, d * .48); const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)], o = [0, 0, 0];
    for (let a = 0; a < 3; a++) { const s = q[a], inner = H[a] - r, pos = Math.abs(s) > .4 ? Math.sign(s) * H[a] : Math.sign(s) * inner; q[a] = pos; o[a] = clamp(pos, -inner, inner); }
    const dx = q[0] - o[0], dy = q[1] - o[1], dz = q[2] - o[2], l = Math.hypot(dx, dy, dz) || 1;
    p.setXYZ(i, o[0] + dx / l * r + R(-j, j), o[1] + dy / l * r + R(-j, j), o[2] + dz / l * r + R(-j, j)); n.setXYZ(i, dx / l * .6 + n.getX(i) * .4, dy / l * .6 + n.getY(i) * .4, dz / l * .6 + n.getZ(i) * .4);
  }
  return g;
}
const cyl = (r0, r1, h, s = 10, open) => new T.CylinderGeometry(r1, r0, h, s, 1, !!open);          // r0 is the bottom
const ball = (r, s = 10) => new T.SphereGeometry(r, s, Math.max(6, s * .7 | 0));
const cone = (r, h, s = 10) => new T.ConeGeometry(r, h, s);
const lathe = (pts, s = 14) => new T.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts).map(p => new T.Vector2(Math.max(p[0], .0001), p[1])), s);
function tube(pts, rad, seg = 14, rs = 7) { // rad: number or t => radius
  const c = new T.CatmullRomCurve3(pts), g = new T.TubeGeometry(c, seg, 1, rs, false), p = g.attributes.position;
  for (let i = 0; i <= seg; i++) { const t = i / seg, o = c.getPointAt(t), r = typeof rad === 'function' ? rad(t) : rad; for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j; p.setXYZ(k, o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r); } }
  return g;
}
/* A smooth body through elliptical slices: [x, y, z, halfWidth, halfHeight, tilt]. Used for deer, faces and boots. */
function loft(sl, seg = 12, o = {}) {
  const n = sl.length, p = [], ix = [], uv = [];
  for (let i = 0; i < n; i++) { const s = sl[i], a = sl[Math.max(0, i - 1)], b = sl[Math.min(n - 1, i + 1)], t = _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); const up = V(0, 1, 0).addScaledVector(t, -t.y); if (up.lengthSq() < .02) up.set(0, 0, t.y > 0 ? -1 : 1).addScaledVector(t, t.z * (t.y > 0 ? 1 : -1)); up.normalize(); const sd = V().crossVectors(up, t).normalize(); for (let k = 0; k <= seg; k++) { const q = k / seg * TAU, c = Math.cos(q), d = Math.sin(q); p.push(s[0] + sd.x * c * s[3] + up.x * d * s[4], s[1] + sd.y * c * s[3] + up.y * d * s[4], s[2] + sd.z * c * s[3] + up.z * d * s[4]); uv.push(k / seg, i / (n - 1)); } }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  for (const [i, s] of [[0, 1], [n - 1, 0]]) { const c = p.length / 3, q = sl[i]; p.push(q[0], q[1], q[2]); uv.push(.5, i ? 1 : 0); for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k; s ? ix.push(c, a + 1, a) : ix.push(c, a, a + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < n; i++) { const a = i * (seg + 1), b = a + seg; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } return g;
}
/* A lumpy roll of fur along a curve. aC keeps its centre line, so the material can grow it out of nothing. */
function furRoll(pts, rad, closed, seg = 40, rs = 8, shells = PHONE ? 6 : 9) {
  const c = new T.CatmullRomCurve3(pts, closed), P = [], N = [], A = [], S = [], UVs = [], ix = [], o = V(), base = new T.TubeGeometry(c, seg, 1, rs, closed), p = base.attributes.position, n = base.attributes.normal, u = base.attributes.uv, len = c.getLength();
  for (let s = 0; s < shells; s++) { const f = s / (shells - 1), b0 = P.length / 3; for (let i = 0; i <= seg; i++) { c.getPointAt((i / seg) % 1 || (closed ? 0 : i / seg), o); for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j, ii = closed ? i % seg : i, r = rad * (.7 + hash2(ii * 7 + 3, (j % rs) * 13 + 5) * .3) * (1 + f * .72); P.push(o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r - f * f * rad * .16, o.z + (p.getZ(k) - o.z) * r); N.push(n.getX(k), n.getY(k), n.getZ(k)); A.push(o.x, o.y, o.z); S.push(f); UVs.push(i / seg * len, j / rs * rad * 6.28); } } for (let i = 0, I = base.index; i < I.count; i++) ix.push(b0 + I.getX(i)); }
  const g = new T.BufferGeometry(), set = (k, a, z) => g.setAttribute(k, new T.Float32BufferAttribute(a, z)); set('position', P, 3); set('normal', N, 3); set('aC', A, 3); set('aS', S, 1); set('uv', UVs, 2); g.setIndex(ix); return g;
}
const ringPts = (r, y, n = 10, sq = 1) => Array.from({ length: n }, (_, i) => V(Math.cos(i / n * TAU) * r, y, Math.sin(i / n * TAU) * r * sq));
function lumpy(geo, a, f = 3) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + (vnoise(x * f + 9, y * f + z * f * 1.7 + 4) - .5) * a; p.setXYZ(i, x * n, y * n, z * n); } geo.computeVertexNormals(); return geo; }
const G3 = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };

/* ---------- 2. The forest: ground, trees, stream, camp, and the Christmas hiding in it ---------- */
const EDGE = 35.5;                                             // how far he can walk from the fire
const FIRE = { x: 0, z: .6 }, PILE = { x: 1.9, z: -5.6 }, STOCKS = { x: 6.3, z: .2 }, RAIL = { x: -6.7, z: 1 }, BIGTREE = { x: -2.6, z: -7.4, h: 7.2 };
const GLADES = Array.from({ length: 7 }, (_, i) => { const a = .45 + i / 7 * TAU, r = 24 + (i % 3) * 3; return { x: Math.cos(a) * r, z: Math.sin(a) * r, r: 5.4 }; });
const STREAM = [[-46, -17], [-34, -13], [-24, -17], [-13, -14.5], [-3, -18], [9, -17], [18, -11.5], [28, -14], [46, -8]].map(p => V(p[0], 0, p[1]));
const streamPts = new T.CatmullRomCurve3(STREAM).getSpacedPoints(110);
function streamD(x, z) { let b = 1e9; for (const p of streamPts) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); }
function groundH(x, z) {
  const d = Math.hypot(x, z), h = (fbm(x * .085 + 40, z * .085 + 40, 3) - .45) * 1.5 * sstep(8, 17, d) + sstep(32, 48, d) * 1.6;
  return h * sstep(1, 5, streamD(x, z)) - .3 * (1 - sstep(.5, 1.7, streamD(x, z)));
}
const lift = (x, z) => groundH(x, z) + U.uSnow.value * .13;       // top of the snow, for small things that sit on it

const forest = { scene: null, solids: [], sets: {}, trees: [], keep: [], flames: [], lamps: [], perch: [] };

/* One spruce. Returns the tips of its boughs, where candles and baubles go. */
function spruce(B, x, y, z, h, o = {}) {
  B.add('bark', cyl(h * .026 + .05, h * .006, h * .9, 8), mat4(x, y + h * .45, z), 0x7a5a3e);
  const tiers = o.tiers || 9, low = o.low === undefined ? .13 : o.low, tips = [];
  // a bough: a card with a ridge down the middle, hanging at its sides and drooping toward the tip
  const bough = (yy, a, len, wid, dr, k, rise) => {
    const g = new T.PlaneGeometry(wid, len, 2, o.lite ? 2 : 3), p = g.attributes.position, u = g.attributes.uv, nn = g.attributes.normal, ca = Math.cos(a), sa = Math.sin(a);
    for (let q = 0; q < p.count; q++) { const sx = p.getX(q), v = p.getY(q) / len + .5, r = v * len * .98 + .02, d = rise * len * v - dr * len * v * v - Math.abs(sx) * .55; p.setXYZ(q, ca * r - sa * sx, d, sa * r + ca * sx); u.setXY(q, .004 + u.getX(q) * .488, u.getY(q)); const e = Math.sign(sx) * .35; nn.setXYZ(q, ca * .62 - sa * e, .72, sa * .62 + ca * e); }
    B.add('fir', g, mat4(x, yy, z), [0xffffff, k], { uv: 1, shade: (X, Y, Z) => mix(.34, 1.16, clamp(Math.hypot(X, Z) / len)) });
  };
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1), yy = y + h * mix(low + .07, .95, f), len = h * mix(o.w || .32, .06, Math.pow(f, .86)) * R(.93, 1.07), n = Math.round(mix(o.full || 9, 4, f)), a0 = R(TAU), k = mix(.72, 1.1, f);
    // the dark mass inside, with a ragged hem
    const s = new T.ConeGeometry(len * .66, h / tiers * 2, o.lite ? 7 : 9, 1, true), sp = s.attributes.position, su = s.attributes.uv, sn = s.attributes.normal;
    for (let i = 0; i < sp.count; i++) { if (sp.getY(i) < 0) { const j = R(.8, 1.2); sp.setXYZ(i, sp.getX(i) * j, sp.getY(i) * R(.8, 1.2), sp.getZ(i) * j); } su.setXY(i, .53 + su.getX(i) * .45, .02 + su.getY(i) * .5); sn.setXYZ(i, sn.getX(i), .5, sn.getZ(i)); }
    B.add('fir', s, mat4(x, yy + h / tiers * .2, z, 0, R(TAU), 0), [0xffffff, k * .42], { uv: 1 });
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * TAU + R(-.16, .16), dr = R(.34, .56), L = len * R(.9, 1.1); bough(yy, a, L * 1.08, Math.max(L * .92, .24), dr, k, .06);
      if (!o.lite || i % 2) bough(yy - h / tiers * R(.3, .5), a + Math.PI / n, L * R(.78, .95), Math.max(L * .8, .2), dr + .12, k * .8, 0);
      tips.push([x + Math.cos(a) * len * .93, yy - (dr - .06) * len * .9, z + Math.sin(a) * len * .93, f]);
    }
  }
  for (let i = 0; i < 3; i++) { const g = new T.PlaneGeometry(h * .075, h * .2); g.translate(0, h * .06, 0); const u = g.attributes.uv; for (let q = 0; q < 4; q++) u.setXY(q, .13 + u.getX(q) * .24, .62 + u.getY(q) * .38); g.attributes.normal.array.fill(.57); B.add('fir', g, mat4(x, y + h * .9, z, 0, i * 1.05, 0), [0xffffff, 1.1], { uv: 1 }); }
  return tips;
}
function birch(B, h) {
  const bend = R(-.5, .5), top = V(bend, h, R(-.4, .4)), at = t => V(bend * t * t, h * t, top.z * t * t);
  B.add('birch', tube([0, .25, .5, .75, 1].map(at), t => mix(.17, .035, Math.pow(t, .8)), 10, 7), null, 0xffffff);
  B.add('birch', lumpy(cyl(.24, .15, .22, 8), .3), mat4(0, .1, 0), 0x5a4a40);
  for (let i = 0; i < 11; i++) {
    const t = mix(.36, .97, i / 10), o = at(t), a = i * 2.4 + R(.6), l = h * mix(.27, .1, t) * R(.8, 1.2), e = V(o.x + Math.cos(a) * l * .8, o.y + l * .85, o.z + Math.sin(a) * l * .8), mid = o.clone().lerp(e, .5).add(V(Math.cos(a) * l * .1, -l * .06, Math.sin(a) * l * .1));
    B.add('birch', tube([o, mid, e], q => mix(.045, .012, q), 4, 4), null, 0xb7a394);
    for (let k = 0; k < 4; k++) { const c = o.clone().lerp(e, .42 + k * .2), s = h * R(.17, .25), g = new T.PlaneGeometry(s, s); g.translate(0, s * .42, 0); const u = g.attributes.uv, n = g.attributes.normal; for (let q = 0; q < u.count; q++) { u.setXY(q, .5 + u.getX(q) * .5, .5 + u.getY(q) * .5); n.setXYZ(q, Math.cos(a) * .4, .85, Math.sin(a) * .4); } B.add('twig', g, mat4(c.x, c.y, c.z, R(-.9, .9), R(TAU), R(-.7, .7)), [0xffffff, R(.8, 1.25)], { uv: 1 }); }
  }
}
const plantCard = (cell, w, h) => { const g = new T.PlaneGeometry(w, h); g.translate(0, h / 2, 0); const u = g.attributes.uv, n = g.attributes.normal; for (let q = 0; q < u.count; q++) { u.setXY(q, (cell % 2) * .5 + .005 + u.getX(q) * .49, (cell < 2 ? .5 : 0) + .005 + u.getY(q) * .49); n.setXYZ(q, 0, 1, .25); } return g; };

/* ---------- Amanita muscaria, the fly agaric ----------
   Scarlet dome with raised white patches in rings, crowded white gills, a ragged skirt, a stem with a scaly bulb at the foot.
   The cap is 1 unit across before scaling. hi: the ones he picks and the title. */
function agaricGeo(hi, o = {}) {
  const B = new Batch(), open = o.open === undefined ? 1 : o.open, by = (a, b, c) => open < .5 ? mix(a, b, open * 2) : mix(b, c, open * 2 - 1), Rc = o.egg ? by(.25, .37, .52) : .5 * mix(.62, 1, open), H = o.egg ? by(.3, .56, .86) : mix(.62, .86, open), dome = o.egg ? by(.4, .47, .33) : mix(.46, .33, open), veil = o.egg ? by(1.55, 1.22, 1) : mix(1.12, 1, open), seg = hi ? 44 : 14, rows = hi ? 14 : 5;
  const capAt = a => { const s = Math.sin(a), c = Math.cos(a); return [Rc * Math.pow(s, .94), H + dome * Math.pow(Math.max(c, 0), .82)]; };
  // stem: bulb with broken rings of scales, slim neck
  B.add('agaric', lathe([[.0, -.06], [.12, -.05], [.165, .03], [.16, .1], [.115, .2], [.088, .34], [.08, H * .7], [.085, H + .04]], hi ? 18 : 7), null, 0xfff6e6, { exact: 1, shade: (x, y) => mix(.72, 1, sstep(0, .4, y)) * mix(1, .74, sstep(H * .6, H, y)) });
  if (hi) for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + r * .4, q = [.168, .15, .122][r]; B.add('agaric', lumpy(new T.IcosahedronGeometry(.03, 0), .8, 19), mat4(Math.cos(a) * q, .07 + r * .06, Math.sin(a) * q, R(1), R(3), 0, 1, .6, .8), 0xffefd2); }
  // skirt
  { const g = lathe([[.086, H * .74], [.13, H * .7], [.175, H * .6], [.18, H * .585]], hi ? 30 : 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < H * .65) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, y - (Math.sin(a * 7) * .5 + Math.sin(a * 13 + 1) * .5) * .022); } } B.add('agaric', g, null, 0xfff3dc, { exact: 1 }); const g2 = lathe([[.084, H * .73], [.13, H * .685], [.172, H * .58]], hi ? 30 : 8), n = g2.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -Math.abs(n.getY(i)), -n.getZ(i)); if (g2.index) { const ix = g2.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } B.add('agaric', g2, null, [0xe9d6b4, .8]); }
  // gills
  { const n = hi ? 120 : 14, g = lathe([[Rc * .985, H + .012], [Rc * .8, H + .05], [Rc * .4, H + .075], [.07, H + .03]], n), p = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i < p.count; i++) nn.setXYZ(i, nn.getX(i) * .3, -1, nn.getZ(i) * .3); if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } B.add('agaric', g, null, 0xfff0d6, { exact: 1, tint: (x, y, z) => { const k = Math.round((Math.atan2(z, x) / TAU + 1) * n) % 2 ? .95 : .62; return [k, k * .9, k * .74]; } }); }
  // cap: deep scarlet crown, warmer and a little orange toward the grooved rim
  { const pr = []; for (let i = 0; i <= rows; i++) pr.push(capAt(i / rows * Math.PI * .5)); pr.push([Rc * .992, H - .012], [Rc * .965, H + .004]); const g = lathe(pr, seg), p = g.attributes.position; g.computeVertexNormals(); { const N = g.attributes.normal, st = pr.length; for (let j = 0; j < st; j++) { const a = j, b = seg * st + j, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } }
    B.add('agaric', g, null, 0xffffff, { exact: 1, tint: (x, y, z) => { const r = Math.hypot(x, z) / Rc, a = Math.atan2(z, x), n = vnoise(x * 9 + 5, z * 9 + 5), e = sstep(.55, 1, r), gr = 1 - .16 * sstep(.82, 1, r) * (.5 + .5 * Math.sin(a * 48)); return [mix(.62, .86, e) * (.86 + n * .22) * gr, mix(.012, .075, e) * (.8 + n * .5) * gr, mix(.008, .012, e) * gr]; } }); }
  // the white patches: broken pieces of its veil, big and crowded on the crown, smaller at the rim
  const rings = hi ? [[.05, 1, .078], [.36, 5, .07], [.68, 8, .062], [.98, 11, .052], [1.22, 14, .04], [1.42, 15, .027]] : [[.05, 1, .11], [.55, 5, .092], [1.0, 7, .075], [1.32, 7, .055]];
  for (const [a0, n, s0] of rings) for (let i = 0; i < n; i++) {
    const a = clamp(a0 + R(-.07, .07), 0, 1.5), b = i / n * TAU + R(-.5, .5) / Math.max(1, n) * 3 + a0 * 5, [r, y] = capAt(a), [r2, y2] = capAt(a + .02), [r0, yq] = capAt(Math.max(0, a - .02)), s = s0 * R(.68, 1.3) * veil;
    if (hi && R() < .06 && a0 > .5) continue;
    const g = hi ? new T.SphereGeometry(1, 11, 7) : new T.SphereGeometry(1, 5, 3), p = g.attributes.position, sd = R(99); for (let k = 0; k < p.count; k++) { const x = p.getX(k), Y = p.getY(k), z = p.getZ(k), an = Math.atan2(z, x), w = 1 + (vnoise(Math.cos(an) * 1.7 + sd, Math.sin(an) * 1.7 + sd) - .5) * .95; p.setXYZ(k, x * w, Y > 0 ? Math.min(Y, .62) * (1 + (vnoise(x * 3 + sd, z * 3) - .5) * .7) : Y * .4, z * w); } g.computeVertexNormals();
    const tilt = Math.atan2(yq - y2, Math.max(1e-4, r2 - r0)); const m = new T.Matrix4().makeRotationY(-b).multiply(mat4(r, y, 0, 0, 0, -tilt, s, s * .42, s * R(.75, 1.05))); B.add('agaric', g, m, [0xfff3dc, 1.05]);
  }
  return B.geo('agaric');
}

/* ---------- decoration that swells out of the forest as uXmas climbs ---------- */
const BAUBLE = [0xc8161c, 0xe0aa3a, 0xc8161c, 0x2f6fb0, 0xf0ead8, 0x1c7a4a, 0xe0aa3a, 0xb04a9a];
function starGeo(r, d) { const s = new T.Shape(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + Math.PI / 2, q = i % 2 ? r * .36 : i % 4 ? r * .66 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d * .3, bevelEnabled: true, bevelSize: r * .05, bevelThickness: d * .4, bevelSegments: 1 }); g.translate(0, 0, -d * .15); return g; }
const white = g => { g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
const Decor = {
  b: [], g: [], s: [],                                         // baubles, garland tufts, stars: [x, y, z, size, threshold, colour]
  bauble(p, t, r = .1) { this.b.push([p.x, p.y, p.z, r * R(.8, 1.25), t, pick(BAUBLE)]); },
  rope(a, b, sag, t0, t1, fl) { const L = a.distanceTo(b), n = Math.ceil(L / .15); for (let i = 0; i <= n; i++) { const q = i / n, p = a.clone().lerp(b, q); p.y -= sag * 4 * q * (1 - q); const t = mix(t0, t1, q); this.g.push([p.x, p.y, p.z, R(.36, .54), t, R(.75, 1.2)]); if (i % 7 === 3) this.bauble(V(p.x, p.y - .16, p.z), t + .05, .09); if (i % 7 === 6) fl.push({ x: p.x, y: p.y + .1, z: p.z, s: .3, t: t + .06 }); } },
  build(sc) {
    const mk = (geo, mat, L, fn) => { const m = inst(geo, mat, L.length, { aT: 1, cast: false }); L.forEach((q, i) => { fn(q); m.setMatrixAt(i, _m); m.aT.setX(i, q[4]); if (typeof q[5] === 'number' && q[5] < 9) _c.setScalar(q[5]); else _c.set(q[5]); m.setColorAt(i, _c); }); sc.add(m); return m; };
    const tuft = new Batch(); for (let i = 0; i < 3; i++) { const g = new T.PlaneGeometry(.8, 1); g.translate(0, .4, 0); const u = g.attributes.uv, n = g.attributes.normal; for (let q = 0; q < u.count; q++) { u.setX(q, u.getX(q) * .49); n.setXYZ(q, 0, 1, .2); } tuft.add('fir', g, mat4(0, 0, 0, i * 2.1 + .4, i * 1.3, 0), 0xffffff, { uv: 1 }); }
    if (this.b.length) mk(white(ball(1, PHONE ? 7 : 10)), M.bauble, this.b, q => _m.compose(_v.set(q[0], q[1], q[2]), _q.identity(), _s.setScalar(q[3])));
    if (this.g.length) mk(tuft.geo('fir'), M.garland, this.g, q => _m.compose(_v.set(q[0], q[1], q[2]), _q.setFromEuler(_e.set(R(TAU), R(TAU), R(TAU))), _s.setScalar(q[3])));
    if (this.s.length) mk(white(starGeo(1, .5)), M.bauble, this.s, q => _m.compose(_v.set(q[0], q[1], q[2]), _q.setFromEuler(_e.set(-.35, 0, 0)), _s.setScalar(q[3])));
    this.b = []; this.g = []; this.s = [];
  }
};
function dressTree(tips, m, t, fl, k = 1) { // candles and glass on one spruce. m places the tree.
  const kk = _v.setFromMatrixScale(m).x; tips.forEach((q, i) => { const p = V(q[0], q[1], q[2]).applyMatrix4(m), at = t + q[3] * .12 + R(.03); if (i % 2 === 0) fl.push({ x: p.x, y: p.y + .06, z: p.z, s: .34 * k, t: at }); else Decor.bauble(V(p.x, p.y - .1 * kk, p.z), at, .105 * k); });
}

/* ---------- building ---------- */
function placeAll() { // where every tree, stone and bush stands
  const S = forest, out = [], ok = (x, z, gap) => { for (const t of out) if (Math.hypot(t.x - x, t.z - z) < gap + t.gap) return false; return true; };
  const open = (x, z, m = 0) => Math.hypot(x, z) > 12.2 + m && GLADES.every(g => Math.hypot(g.x - x, g.z - z) > g.r + m) && streamD(x, z) > 1.9 + m && !(Math.abs(x - STOCKS.x) < 3.2 && z < 0 && z > -30);
  // spruces that will be dressed: around the clearing and on the way to each glade
  const kp = [[-9.6, -8.6], [-11.8, -1.6], [-10.4, 8.8], [-3.6, 11.6], [4.4, 12.2], [11.2, 8.4], [12.6, .6], [11.2, -7.6]]; for (const g of GLADES) kp.push([g.x * .72 + g.z * .1, g.z * .72 - g.x * .1]);
  for (const [x, z] of kp) if (streamD(x, z) > 1.6) { out.push({ x, z, kind: 'keep', gap: 1.6, s: R(.85, 1.15) }); }
  let tries = 0; const want = PHONE ? 165 : 200; while (out.length < want && tries++ < 9000) { const a = R(TAU), r = Math.sqrt(R(.1, 1)) * 36, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!open(x, z) || !ok(x, z, 1.15)) continue; const n = vnoise(x * .11 + 7, z * .11 + 3); if (n < .33 && R() < .7) continue; out.push({ x, z, kind: vnoise(x * .09 + 60, z * .09 + 20) > .53 ? pick(['birchA', 'birchB']) : pick(['sprA', 'sprA', 'sprB']), gap: 1.15, s: R(.82, 1.25) }); }
  return { out, open };
}
function buildForest() {
  const S = forest, sc = S.scene = new T.Scene(), { out, open } = placeAll(), Bs = new Batch(), fl = S.flames;

  // ground, and a small map of bare earth, moss and shade
  U.uMask.value = canvasTex(256, 256, (g, w) => {
    const X = x => (x + 45) / 90 * w, soft = (x, z, r, c, a) => { const q = g.createRadialGradient(X(x), X(z), 0, X(x), X(z), r / 90 * w); q.addColorStop(0, c + a + ')'); q.addColorStop(.6, c + a * .8 + ')'); q.addColorStop(1, c + '0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); };
    pixels(g, w, w, (x, y) => [0, clamp(fbm(x * .04 + 3, y * .04 + 8, 3) * 1.5 - .3) * 255, 0]); g.globalCompositeOperation = 'lighter';
    for (const t of out) soft(t.x, t.z, t.kind[0] === 'b' ? 1.6 : 2.6, 'rgba(0,0,255,', .6); for (const p of streamPts) soft(p.x, p.z, 3.4, 'rgba(0,120,0,', .14);
    g.lineCap = 'round'; for (const G of GLADES) { g.strokeStyle = 'rgba(200,0,0,.5)'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(X(0), X(0)); g.quadraticCurveTo(X(G.x * .5 - G.z * .12), X(G.z * .5 + G.x * .12), X(G.x), X(G.z)); g.stroke(); } soft(0, 0, 12, 'rgba(255,0,0,', .75); soft(FIRE.x, FIRE.z, 3, 'rgba(255,0,0,', .6);
  }, { data: true, clamp: true });
  { const n = PHONE ? 130 : 170, g = new T.PlaneGeometry(124, 124, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const m = new T.Mesh(g, M.ground); m.receiveShadow = true; sc.add(m); }
  { // stream: a ribbon with length along u
    const n = streamPts.length, p = [], u = [], ix = []; let L = 0; streamPts.forEach((c, i) => { const a = streamPts[Math.max(0, i - 1)], b = streamPts[Math.min(n - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), w = 1.15 + Math.sin(i * .7) * .22; if (i) L += c.distanceTo(streamPts[i - 1]); for (const s of [-1, 1]) { p.push(c.x - dz / l * w * s, -.13, c.z + dx / l * w * s); u.push(L, s * .5 + .5); } if (i < n - 1) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); white(g); if (g.attributes.normal.getY(0) < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } g.computeVertexNormals(); } const m = new T.Mesh(g, M.stream); m.receiveShadow = true; m.renderOrder = 1; sc.add(m);
  }

  // trees: a few shapes, many copies
  const shapes = {
    sprA: b => spruce(b, 0, 0, 0, 5.8, { tiers: 9, full: 8, w: .29, lite: PHONE }), sprB: b => spruce(b, 0, 0, 0, 4.6, { tiers: 8, full: 8, w: .34, lite: PHONE }), birchA: b => birch(b, 6.2), birchB: b => birch(b, 5.2),
    keep: b => spruce(b, 0, 0, 0, 4, { tiers: 8, full: 11, w: .37, low: .08 }), giant: b => spruce(b, 0, 0, 0, 10.5, { tiers: 9, full: 7, w: .27, low: .2, lite: 1 })
  };
  const ring = []; for (let i = 0; i < 118; i++) { const a = i / 118 * TAU + R(-.02, .02), r = [37.2, 40, 43.5][i % 3] + R(-.7, .7); if (Math.abs(Math.cos(a) * r - STOCKS.x) < 3.1 && Math.sin(a) < 0) continue; ring.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, kind: 'giant', s: R(.8, 1.25), edge: 1 }); }
  const all = out.concat(ring); S.tips = {};
  for (const k in shapes) {
    const L = all.filter(t => t.kind === k), b = new Batch(); S.tips[k] = shapes[k](b); const set = S.sets[k] = [];
    for (const mt in b.b) { const m = inst(b.geo(mt), M[mt], L.length, { cast: !(PHONE && k === 'giant') }); sc.add(m); set.push(m); }
    L.forEach((t, i) => { t.i = i; t.set = set; t.ry = R(TAU); t.y = groundH(t.x, t.z) - .04; t.hp = TUNE.chops; t.r = (k === 'giant' ? .8 : .3) * t.s; t.shake = 0; t.m = mat4(t.x, t.y, t.z, 0, t.ry, 0, t.s); set.forEach(m => m.setMatrixAt(i, t.m)); });
  }
  S.trees = out.filter(t => t.kind !== 'keep'); S.keep = out.filter(t => t.kind === 'keep');
  S.keep.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).forEach((t, i) => { t.at = .36 + i * .034; dressTree(S.tips.keep, t.m, t.at, fl, 1.05); S.lamps.push({ x: t.x, z: t.z, r: 5, k: 1 }); Decor.s.push([t.x, t.y + 4.12 * t.s, t.z, .24, t.at + .12, 0xffcf52]); S.solids.push({ x: t.x, z: t.z, r: .5 * t.s }); });
  S.stumps = inst(stumpGeo(), M.wood, S.trees.length, { count: 0 }); sc.add(S.stumps);

  // saplings, bracken, grass, stones, holly, drifts
  const scatter = (n, gap, fn, near) => { let k = 0, t = 0; while (k < n && t++ < n * 30) { const a = R(TAU), r = Math.sqrt(R(near ? .02 : .1, 1)) * 38, x = Math.cos(a) * r, z = Math.sin(a) * r; if (near ? Math.hypot(x, z) < 9 || streamD(x, z) < 1.5 : !open(x, z, gap)) continue; fn(k++, x, z); } return k; };
  const many = (geo, mat, n, gap, s0, s1, near, o) => { const m = inst(geo, mat, n, o); m.count = scatter(n, gap, (i, x, z) => { const s = R(s0, s1); m.setMatrixAt(i, _m.compose(_v.set(x, groundH(x, z) - .02, z), _q.setFromEuler(_e.set(R(-.08, .08), R(TAU), R(-.08, .08))), _s.set(s, s * R(.85, 1.2), s))); }, near); sc.add(m); return m; };
  { const b = new Batch(); spruce(b, 0, 0, 0, 1.5, { tiers: 5, full: 6, w: .4, low: .02 }); many(b.geo('fir'), M.fir, PHONE ? 60 : 100, -.6, .5, 1.05); }
  { const b = new Batch(); for (let i = 0; i < 6; i++) b.add('plant', plantCard(0, .52, .85), mat4(0, 0, 0, .75 + R(.25), i / 6 * TAU, 0, 1).premultiply(mat4(0, 0, 0)), [0xffffff, R(.75, 1.15)], { uv: 1 }); const g = b.geo('plant'); many(g, M.plant, PHONE ? 130 : 220, -1, .7, 1.25); }
  { const b = new Batch(); for (let i = 0; i < 3; i++) b.add('plant', plantCard(2, .6, .5), mat4(0, 0, 0, 0, i / 3 * Math.PI, 0), [0xffffff, R(.8, 1.1)], { uv: 1 }); many(b.geo('plant'), M.plant, PHONE ? 240 : 420, 0, .55, 1.2, 1, { cast: false }); }
  { const g = lumpy(new T.IcosahedronGeometry(1, 2), .9, 1.6), b = new Batch(); b.add('stone', g, mat4(0, .2, 0, 0, 0, 0, 1, .72, .9), 0x8a8478); const m = inst(b.geo('stone'), M.stone, 60); let k = 0; m.count = scatter(60, -.8, (i, x, z) => { const s = i < 18 ? R(.55, 1.15) : R(.14, .34); m.setMatrixAt(i, _m.compose(_v.set(x, groundH(x, z), z), _q.setFromEuler(_e.set(0, R(TAU), 0)), _s.setScalar(s))); if (s > .5) { S.solids.push({ x, z, r: s * .95 }); S.perch.push(V(x, groundH(x, z) + s * .9, z)); } }); sc.add(m); }
  { const b = new Batch(); for (let i = 0; i < 7; i++) b.add('holly', plantCard(3, .95, .95), mat4(R(-.12, .12), 0, R(-.12, .12), R(-.1, .45), i / 7 * TAU, 0), [0xffffff, R(.75, 1.2)], { uv: 1 }); for (let i = 0; i < 26; i++) { const a = R(TAU), r = R(.16, .42), y = R(.25, .85); b.add('berry', new T.IcosahedronGeometry(.045, PHONE ? 0 : 1), mat4(Math.cos(a) * r, y, Math.sin(a) * r), 0xe01515); } const gh = b.geo('holly'), gb = b.geo('berry'), P = []; scatter(22, -.4, (i, x, z) => P.push([x, z])); P.push([-8.8, -5.6], [9.6, 4.8], [-7.4, 7.6]); const mh = inst(gh, M.holly, P.length), mb = inst(gb, M.berry, P.length, { cast: false }); P.forEach(([x, z], i) => { const m = mat4(x, groundH(x, z), z, 0, R(TAU), 0, R(.8, 1.3)); mh.setMatrixAt(i, m); mb.setMatrixAt(i, m); }); sc.add(mh, mb); }
  { const g = white(new T.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI / 2)), m = inst(g, M.drift, 90); let k = 0; for (const t of S.trees) { if (k >= 80 || R() < .45) continue; const a = R(TAU), d = R(.3, .9); m.setMatrixAt(k++, _m.compose(_v.set(t.x + Math.cos(a) * d, t.y, t.z + Math.sin(a) * d), _q.setFromEuler(_e.set(0, R(TAU), 0)), _s.set(R(.9, 1.7), R(.28, .5), R(.7, 1.2)))); } m.count = k; m.castShadow = false; sc.add(m); }
  // rings and strays of small fly agarics, more of them the more he has eaten
  { const m = inst(agaricGeo(false), M.agaricS, PHONE ? 70 : 120, { aT: 1, cast: !PHONE }); let k = 0; const put = (x, z, t) => { if (k >= m.instanceMatrix.count) return; const s = R(.22, .42); m.aT.setX(k, t); m.setMatrixAt(k++, _m.compose(_v.set(x, groundH(x, z) + .06, z), _q.setFromEuler(_e.set(R(-.16, .16), R(TAU), R(-.16, .16))), _s.setScalar(s))); }; for (const g of GLADES.slice(0, PHONE ? 3 : 5)) { const n = 11, t = R(.4, .62); for (let i = 0; i < n; i++) { const a = i / n * TAU; put(g.x + Math.cos(a) * 3.4 + R(-.2, .2), g.z + Math.sin(a) * 3.4 + R(-.2, .2), t + i * .012); } } for (const t of S.trees) { if (R() < .55) { const a = R(TAU); put(t.x + Math.cos(a) * .8, t.z + Math.sin(a) * .8, R(.12, .9)); } } m.count = k; sc.add(m); }

  buildCamp(Bs, fl); Bs.build(sc);
  // garlands: post to post round the clearing, then between the giants at the back
  { const n = 8, P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + .2, x = Math.cos(a) * 11, z = Math.sin(a) * 11; P.push(V(x, groundH(x, z) + 3.1, z)); } for (let i = 0; i < n; i++) { if (i === 5 || i === 6) continue; Decor.rope(P[i], P[(i + 1) % n], .9, .3 + i * .05, .36 + i * .05, fl); } S.posts = P; const b = new Batch(); for (const p of P) { b.add('bark', cyl(.09, .07, 3.3, 7), mat4(p.x, p.y - 1.55, p.z), 0x7a5a3c); S.solids.push({ x: p.x, z: p.z, r: .16 }); } b.build(sc); }
  { const t = S.trees, near = t.filter(a => Math.hypot(a.x, a.z) < 30); let k = 0; for (const a of ring) { const c = ring.find(b => b !== a && Math.hypot(b.x - a.x, b.z - a.z) < 5.5 && b.i > a.i); if (c && k < 14 && a.i % 7 === 0) { k++; Decor.rope(V(a.x * .97, a.y + 3.6, a.z * .97), V(c.x * .97, c.y + 3.6, c.z * .97), .8, .55 + k * .02, .6 + k * .02, fl); } } }
  { const tips = []; const b = new Batch(), T0 = spruce(b, 0, 0, 0, BIGTREE.h, { tiers: 11, full: 13, w: .34, low: .07 }); b.top = mat4(); b.build(S.big = G3(sc, BIGTREE.x, groundH(BIGTREE.x, BIGTREE.z), BIGTREE.z)); S.big.updateMatrixWorld(); dressTree(T0, S.big.matrixWorld, .22, fl, 1.25); Decor.s.push([BIGTREE.x, S.big.position.y + BIGTREE.h + .1, BIGTREE.z, .5, .3, 0xffcf52]); S.solids.push({ x: BIGTREE.x, z: BIGTREE.z, r: 1 }); S.lamps.push({ x: BIGTREE.x, z: BIGTREE.z, r: 9, k: 1 }); }
  Decor.build(sc);
  // robins: they turn up once the berries are red
  { const b = new Batch(); b.add('matte', loft([[0, 0, -.13, .02, .02], [0, .01, -.08, .07, .065], [0, .02, 0, .1, .1], [0, .05, .07, .085, .09], [0, .09, .12, .03, .03]], 9), null, 0x6b5138); b.add('matte', ball(.078, 9), mat4(0, .025, .055), 0xe04818); b.add('matte', ball(.066, 9), mat4(0, .125, .075), 0x7a5c40); b.add('matte', ball(.045, 8), mat4(0, .11, .115), 0xe04818); b.add('matte', cone(.014, .05, 5), mat4(0, .12, .165, Math.PI / 2, 0, 0), 0x2a1a10); b.add('matte', rbox(.05, .012, .14, .005), mat4(0, .01, -.18, .2, 0, 0), 0x4a3624); for (const s of [-1, 1]) { b.add('matte', ball(.009, 5), mat4(s * .038, .138, .12), 0x0c0806); b.add('matte', cyl(.006, .006, .09, 4), mat4(s * .03, -.1, .02), 0x3a2418); } const g = b.geo('matte'); S.robins = []; const at = [V(PILE.x + 1.2, 1.5, PILE.z), V(RAIL.x, 1.02, RAIL.z + 3.2), V(3, .62, 2.2), V(-5.2, 2.35, -4.4), V(6, 1.2, 4), ...S.perch.slice(0, 5)]; for (const p of at) { const m = new T.Mesh(g, M.matte); m.castShadow = true; m.position.copy(p); m.position.y += .1; m.visible = false; m.userData = { y: m.position.y, t: R(5), at: .3 + S.robins.length * .05 }; sc.add(m); S.robins.push(m); } }
  bakeLF(S);
}
function stumpGeo() { const b = new Batch(); b.add('wood', lumpy(cyl(.3, .24, .4, 10), .22), mat4(0, .16, 0), 0x6a4c34); b.add('wood', cyl(.215, .215, .03, 10), mat4(0, .365, 0), 0xe6bd80); b.add('wood', cyl(.11, .11, .035, 10), mat4(.01, .367, 0), 0xc4925a); return b.geo('wood'); }
function bakeLF(S) { // candlelight on the ground, one small picture
  S.lf = canvasTex(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.globalCompositeOperation = 'lighter'; for (const l of S.lamps) { const X = (l.x + 45) / 90 * w, Z = (l.z + 45) / 90 * w, r = l.r / 90 * w, q = g.createRadialGradient(X, Z, 0, X, Z, r); q.addColorStop(0, `rgba(210,0,0,${l.k})`); q.addColorStop(.35, `rgba(120,0,0,${l.k})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X - r, Z - r, 2 * r, 2 * r); } }, { data: true, clamp: true });
}

/* The camp: fire, shelter, chopping block, wood rack, hitching rail, and the stocks the sleigh grows on */
function buildCamp(B, fl) {
  const S = forest.solids, at = (x, z) => groundH(x, z), log = (x, y, z, l, r, ry, c = 0x7d5b3e, rz = Math.PI / 2) => { B.add('bark', cyl(r, r * .94, l, 9), mat4(x, y, z, 0, ry, rz), c); for (const s of [-1, 1]) { const d = l / 2 + .004; B.add('wood', cyl(r * .9, r * .9, .012, 9), mat4(x + Math.cos(ry) * d * s, y, z - Math.sin(ry) * d * s, 0, ry, rz), 0xdcae72); } };
  // fire
  for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; B.add('stone', lumpy(new T.IcosahedronGeometry(.19, 1), .7, 5), mat4(FIRE.x + Math.cos(a) * .82, .07, FIRE.z + Math.sin(a) * .82, R(3), R(3), 0), 0x7b756c); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; B.add('wood', cyl(.075, .06, .95, 7), mat4(FIRE.x + Math.cos(a) * .2, .26, FIRE.z + Math.sin(a) * .2, Math.sin(a) * -.75, 0, Math.cos(a) * .75), 0x33231a); } B.add('glow', cyl(.42, .3, .05, 10), mat4(FIRE.x, .06, FIRE.z), [0xff5a14, 1.7], { exact: 1 });
  for (const [x, y, z, s] of [[0, .1, 0, 1.5], [.24, .08, .1, 1], [-.22, .08, -.08, 1.05], [.06, .08, -.24, .9], [-.12, .08, .24, .85]]) fl.push({ x: FIRE.x + x, y, z: FIRE.z + z, s, t: -1 }); fl.push({ x: FIRE.x, y: .55, z: FIRE.z, s: 1.5, halo: 1, t: -1 });
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; B.add('wood', cyl(.035, .028, 2.2, 6), mat4(FIRE.x + Math.cos(a) * .52, .98, FIRE.z + Math.sin(a) * .52, Math.sin(a) * -.5, 0, Math.cos(a) * .5), 0x5a4028); } B.add('metal', lathe([[.02, .82], [.19, .86], [.24, 1], [.2, 1.15], [.215, 1.17]], 12), mat4(FIRE.x, .06, FIRE.z), 0x2a2624); B.add('metal', new T.TorusGeometry(.19, .012, 5, 14, Math.PI), mat4(FIRE.x, 1.22, FIRE.z), 0x2a2624);
  log(FIRE.x - .2, .22, FIRE.z + 2.3, 2.3, .22, .12); log(FIRE.x - 2.4, .2, FIRE.z - .5, 1.9, .2, 1.5); S.push({ x: FIRE.x, z: FIRE.z, r: 1.05 }, { x: -.9, z: 2.95, r: .4 }, { x: .5, z: 2.8, r: .4 }, { x: -2.4, z: -.3, r: .5 }, { x: -2.4, z: .7, r: .4 });
  // chopping block
  { const x = 3, z = 2.2, y = at(x, z); B.add('bark', cyl(.36, .34, .56, 12), mat4(x, y + .28, z), 0x7d5b3e); B.add('wood', cyl(.325, .325, .03, 12), mat4(x, y + .57, z), 0xe2b679); for (let i = 0; i < 16; i++) { const a = R(TAU), r = R(.45, 1); B.add('wood', rbox(.16, .03, .06, .01), mat4(x + Math.cos(a) * r, y + .02, z + Math.sin(a) * r, 0, R(TAU), R(-.3, .3)), 0xe6be84); } S.push({ x, z, r: .42 }); }
  // log shelter with a sod roof and a lantern
  { const x = -5.6, z = -5, ry = .55; B.top = mat4(x, at(x, z), z, 0, ry, 0); const w = 3.3, d = 2.1; for (let i = 0; i < 9; i++) { const y = .13 + i * .22; B.add('bark', cyl(.125, .125, w + .5, 8), mat4(0, y, -d / 2, 0, 0, Math.PI / 2), 0x86623f); for (const s of [-1, 1]) B.add('bark', cyl(.12, .12, d + .4, 8), mat4(s * w / 2, y + .1, 0, Math.PI / 2, 0, 0), 0x7c5a3a); }
    for (const s of [-1, 1]) B.add('bark', cyl(.09, .08, 2.3, 7), mat4(s * w / 2, 1.15, d / 2 + .1), 0x6e4f34); for (let i = 0; i < 15; i++) B.add('wood', rbox(.24, .06, d + 1.1, .02, .006), mat4(-w / 2 - .12 + i * .255, 2.24, .05, .22, 0, 0), 0x7a5a3a); for (let i = 0; i < 26; i++) B.add('stone', lumpy(ball(R(.16, .3), 7), .5), mat4(R(-w / 2, w / 2), 2.32 + R(.06), R(-.9, .9), .2, R(3), 0, 1, .3, 1), 0x5d6e30);
    B.add('cloth', rbox(1.5, .16, .8, .07), mat4(-.7, .42, -.4), 0x9b3a2c); B.add('wood', rbox(1.6, .3, .9, .03), mat4(-.7, .2, -.4), 0x6b4a2d); B.add('cloth', rbox(.4, .16, .55, .07), mat4(-1.25, .52, -.4), 0xe5d8bd); B.add('wood', cyl(.24, .24, .62, 12), mat4(1.1, .31, .1), 0x7e5631); for (const y of [.12, .5]) B.add('metal', cyl(.25, .25, .04, 12), mat4(1.1, y, .1), 0x3a3634); B.add('wood', rbox(.55, .4, .42, .02), mat4(.45, .2, -.6), 0x8a6238);
    lantern(B, -1.5, 1.85, d / 2 + .22, 1); B.top = mat4(); fl.push({ x: x + Math.cos(ry) * -1.5 + Math.sin(ry) * 1.27, y: at(x, z) + 1.75, z: z + Math.sin(ry) * 1.5 + Math.cos(ry) * 1.27, s: .8, halo: 1, t: -1 }); forest.lamps.push({ x: x - .6, z: z + 1.9, r: 4.5, k: 1.2 }); for (const [a, b] of [[-1.5, -.6], [-.7, -1], [.2, -1], [1.1, -1], [1.6, -.4], [1.6, .6], [-1.6, .5]]) S.push({ x: x + Math.cos(ry) * a + Math.sin(ry) * b, z: z - Math.sin(ry) * a + Math.cos(ry) * b, r: .5 }); }
  // wood rack
  { const y = at(PILE.x + 1.5, PILE.z), w = 3.5; for (const s of [0, 1]) for (const d of [-.3, .3]) B.add('wood', cyl(.06, .05, 1.5, 7), mat4(PILE.x - .25 + s * (w + .1), y + .75, PILE.z + d), 0x5f4229); for (const d of [-.3, .3]) B.add('wood', cyl(.05, .05, w + .3, 7), mat4(PILE.x + w / 2 - .2, y + .06, PILE.z + d, 0, 0, Math.PI / 2), 0x5f4229); B.add('wood', rbox(w + .8, .05, 1.3, .02), mat4(PILE.x + w / 2 - .2, y + 1.62, PILE.z, .16, 0, 0), 0x7a5a3a); for (let i = 0; i < 4; i++) S.push({ x: PILE.x + .2 + i, z: PILE.z, r: .55 }); }
  // hitching rail, eight places
  { const y = at(RAIL.x, RAIL.z); for (let i = 0; i < 5; i++) B.add('bark', cyl(.09, .075, 1.15, 7), mat4(RAIL.x, y + .56, RAIL.z - 4.2 + i * 2.1), 0x715237); B.add('bark', cyl(.065, .06, 9, 7), mat4(RAIL.x, y + .95, RAIL.z, Math.PI / 2, 0, 0), 0x8a6443); for (let i = 0; i < 10; i++) S.push({ x: RAIL.x, z: RAIL.z - 4.3 + i * .96, r: .3 }); for (let i = 0; i < 3; i++) B.add('plant', plantCard(2, 1.2, .5), mat4(RAIL.x + .4, y, RAIL.z - 3 + i * 3, -.6, 1.2 + i, 0), [0xffffff, 1.3], { uv: 1 }); }
  // the stocks: two trestles
  { const y = at(STOCKS.x, STOCKS.z); for (const d of [-.95, .95]) { B.add('wood', rbox(2, .16, .2, .03), mat4(STOCKS.x, y + .42, STOCKS.z + d), 0x7a5836); for (const s of [-1, 1]) for (const q of [-1, 1]) B.add('wood', rbox(.1, .5, .1, .02), mat4(STOCKS.x + s * .75, y + .2, STOCKS.z + d + q * .16, q * .3, 0, s * -.12), 0x694a2c); } B.add('wood', rbox(1.3, .09, .5, .02), mat4(STOCKS.x + 2, y + .62, STOCKS.z + 1.5, 0, .3, 0), 0x8f683f); for (const s of [-1, 1]) B.add('wood', rbox(.08, .6, .4, .02), mat4(STOCKS.x + 2 + s * .5, y + .3, STOCKS.z + 1.5 - s * .15, 0, .3, 0), 0x694a2c); B.add('metal', rbox(.06, .06, .34, .02), mat4(STOCKS.x + 1.8, y + .7, STOCKS.z + 1.5, 0, .9, 0), 0x55585c); S.push({ x: STOCKS.x, z: STOCKS.z - .9, r: .85 }, { x: STOCKS.x, z: STOCKS.z + .7, r: .85 }, { x: STOCKS.x + 2, z: STOCKS.z + 1.5, r: .6 }); }
}
function lantern(B, x, y, z, s = 1) {
  B.add('metal', cone(.15 * s, .13 * s, 6), mat4(x, y + .2 * s, z), 0x3a3432); B.add('metal', cyl(.12 * s, .12 * s, .04 * s, 6), mat4(x, y - .15 * s, z), 0x3a3432); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.add('metal', cyl(.012 * s, .012 * s, .3 * s, 4), mat4(x + Math.cos(a) * .105 * s, y, z + Math.sin(a) * .105 * s), 0x3a3432); }
  B.add('glow', cyl(.075 * s, .085 * s, .25 * s, 6), mat4(x, y, z), [0xffa040, 2.4], { exact: 1 });
}

/* ---------- 3. Fire, snow, stars, aurora, small bits, ropes, tracks, and the final picture ---------- */
let renderer, camera, scene;                                   // scene: whichever place is on stage

/* Tracks are stamped into one texture and never fade, so keeping them all costs nothing. */
const Stamps = {
  max: 160, q: [], init(size) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new T.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); this.b = new T.InstancedBufferAttribute(new Float32Array(this.max * 3), 3); g.setAttribute('aA', this.a); g.setAttribute('aB', this.b); this.g = g;
    this.m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, side: T.DoubleSide, uniforms: { uP: { value: TX.print }, uRect: U.uRect },
      vertexShader: 'attribute vec4 aA; attribute vec3 aB; uniform vec4 uRect; varying vec2 vU; varying float vK; void main(){ float c = cos(aB.x), s = sin(aB.x); vec2 p = position.xy * aA.zw; p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y); vec2 w = (aA.xy + p - uRect.xy) * uRect.zw; vU = (vec2(mod(aB.y, 2.), floor(aB.y / 2.)) + clamp(position.xy * .5 + .5, .01, .99)) * .5; vU.y = 1. - vU.y; vK = aB.z; gl_Position = vec4(w * 2. - 1., 0., 1.); }',
      fragmentShader: 'uniform sampler2D uP; varying vec2 vU; varying float vK; void main(){ float a = texture2D(uP, vU).r * vK; gl_FragColor = vec4(a, a, a, a); }' });
    const mesh = new T.Mesh(g, this.m); mesh.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(mesh); this.cam = new T.Camera();
    this.rt = new T.WebGLRenderTarget(size, size, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.fresh = true; U.uDecal.value = this.rt.texture; U.uTx.value = 1 / size;
  },
  // cell: 0 boot, 1 hoof, 2 runner, 3 soft disc
  add(x, z, sx, sz, rot, cell, k = 1) { if (this.q.length < 600) this.q.push([x, z, sx, sz, rot, cell, k]); },
  flush() {
    if (!this.q.length && !this.fresh) return; const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(this.rt);
    if (this.fresh) { renderer.setClearColor(0, 0); renderer.clear(); this.fresh = false; }
    while (this.q.length) { const n = Math.min(this.max, this.q.length); for (let i = 0; i < n; i++) { const s = this.q[i]; this.a.setXYZW(i, s[0], s[1], s[2], s[3]); this.b.setXYZ(i, s[4], s[5], s[6]); } this.q.splice(0, n); this.a.needsUpdate = this.b.needsUpdate = true; this.g.instanceCount = n; renderer.render(this.sc, this.cam); }
    renderer.setRenderTarget(old); renderer.autoClear = ac;
  }
};

/* Flames and halos: camera-facing quads. t is the uXmas level at which each one lights. */
class Flames {
  constructor(sc, L, extra = 0) {
    const n = L.length + extra, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.p = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.s = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('aP', this.p); g.setAttribute('aS', this.s);
    L.forEach((f, i) => this.set(i, f)); this.base = L.length; this.n = n; g.instanceCount = L.length; this.g = g;
    const m = this.mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: smallU(),
      vertexShader: SMALL_GLSL + 'attribute vec4 aP; attribute vec3 aS; varying vec2 vU; varying vec3 vS; void main(){ vU = uv; vS = aS; float on = smoothstep(aS.z, aS.z + .06, uXmas); vec4 c = viewMatrix * modelMatrix * vec4(aP.xyz, 1.); vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); vec3 rt = normalize(cross(up, vec3(0., 0., 1.))); vec2 q = vec2(uv.x - .5, uv.y - (aS.y > .5 ? .5 : .06)); if (aS.y > .5) { rt = vec3(1., 0., 0.); up = vec3(0., 1., 0.); q *= 3.6; } c.xyz += (rt * q.x * .8 + up * q.y) * aP.w * on; c.z += .12; gl_Position = projectionMatrix * bend(c); if (on < .01) gl_Position = vec4(2., 2., 2., 1.); }',
      fragmentShader: SMALL_GLSL + `uniform sampler2D uNoise; varying vec2 vU; varying vec3 vS; void main(){ vec3 rb = pal(vS.x * 3. + uTime * .13); float tr = uTrip * uTrip * uGent; if (vS.y > .5) { float d = length(vU - .5) * 2.; float a = pow(max(1. - d, 0.), 2.6); gl_FragColor = vec4(mix(vec3(1., .56, .2), rb, tr * .5) * a * .5, 1.); return; }
        vec2 p = vec2(vU.x * 2. - 1., vU.y); float t = uTime + vS.x * 31.; float n = texture2D(uNoise, vec2(p.x * .13 + vS.x, p.y * .2 - t * .3)).g, n2 = texture2D(uNoise, vec2(p.x * .3 - vS.x, p.y * .42 - t * .55)).b;
        p.x += (n - .5) * p.y * 1.5; float w = .56 * sqrt(clamp(p.y / .16, 0., 1.)) * pow(max(1. - p.y, 0.), .8) + .001; float d = abs(p.x) / w + (n2 - .5) * 1.5 * p.y; float b = 1. - smoothstep(.25, 1., d); if (b < .01) discard;
        float core = 1. - smoothstep(0., .62, d + p.y * .7); vec3 c = mix(vec3(1.5, .2, .02), vec3(2.6, 1.05, .16), b); c = mix(c, vec3(3.4, 2.6, 1.2), core); c = mix(c, rb * 2.6, tr * .6 * (1. - core * .5)); gl_FragColor = vec4(c * b * 1.1, 1.); }` })); m.frustumCulled = false; m.renderOrder = 6; sc.add(m);
  }
  set(i, f) { this.p.setXYZW(i, f.x, f.y, f.z, f.s); this.s.setXYZ(i, (i * .618) % 1, f.halo ? 1 : 0, f.t === undefined ? -1 : f.t); }
}

/* Falling things around the point of interest. Snowflakes that turn into drifting stars as he eats. */
function addFlakes(sc, n, box, o = {}) {
  const g = new T.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); s.set([Math.random(), Math.random(), Math.random()], i * 3); } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 3));
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smallU({ uSnow: U.uSnow, uC: { value: V() }, uB: { value: V(...box) }, uPx: { value: 1 }, uMode: { value: o.leaf ? 1 : o.plain ? -1 : 0 }, uWind: { value: V(.5, -1.5, .1) } }),
    vertexShader: SMALL_GLSL + `attribute vec3 aS; uniform float uPx, uMode, uSnow; uniform vec3 uC, uB, uWind; varying float vA, vR, vH; void main(){
      vec3 v = uMode > .5 ? vec3(.7 + aS.x * .4, -(.5 + aS.y * .5), .2) : vec3(uWind.x + aS.x * .5, uWind.y * (.7 + aS.y * .6) * (1. - uTrip * .45 * uGent), uWind.z);
      vec3 q = position * uB + v * uTime; float w = uMode > .5 ? 1.1 : .35 + uTrip * .8; q.x += sin(uTime * (.7 + aS.x) + aS.y * 30.) * w; q.z += cos(uTime * (.6 + aS.y) + aS.x * 30.) * w * .85; q = mod(q - uC, uB) - uB * .5 + uC;
      vec4 c = bend(viewMatrix * vec4(q, 1.)); gl_Position = projectionMatrix * c; float st = uTrip * uTrip * uGent * (uMode < -.5 ? .12 : 1.); float sz = uMode > .5 ? mix(.07, .13, aS.x) : mix(.05, .13, aS.x * aS.x) * (1. + st * 1.5 * step(.72, aS.z)); gl_PointSize = max(sz * uPx * projectionMatrix[1][1] / -c.z, 1.5);
      float on = uMode > .5 ? step(aS.z, .8 - uSnow * 2.) : smoothstep(aS.z * .8 + .02, aS.z * .8 + .16, uSnow * 1.05); vA = on * mix(.6, 1., aS.y); vR = aS.x * 6.28 + uTime * (aS.y - .5) * (uMode > .5 ? 5. : 1.6); vH = aS.z * 3. + uTime * .08; if (on < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: SMALL_GLSL + `uniform float uMode; varying float vA, vR, vH; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float c = cos(vR), s = sin(vR); p = mat2(c, s, -s, c) * p;
      if (uMode > .5) { float d = length(vec2(p.x * .8, p.y * (2.4 + sin(vR * 3.) * 1.1) + p.x * p.x * .5)); if (d > .72) discard; gl_FragColor = vec4(mix(vec3(.42, .17, .03), vec3(.6, .36, .06), fract(vH * 7.)), vA); return; }
      float st = uTrip * uTrip * uGent * (uMode < -.5 ? .12 : 1.); float d = length(p); float disc = smoothstep(1., .25, d); float a = atan(p.y, p.x); float r = .34 + .3 * pow(abs(cos(a * 2.5)), 5.); float star = smoothstep(r + .1, r - .08, d) + .35 * smoothstep(.95, .0, d); float k = clamp(st * 1.4, 0., 1.); gl_FragColor = vec4(mix(vec3(.84, .91, 1.05), pal(vH) * 1.25 + .12, k), mix(disc, star, k) * vA); }` }));
  m.frustumCulled = false; m.renderOrder = 8; sc.add(m); return m;
}

/* Smoke from the camp fire and from chimneys. In the trip it curls into paisley ribbons. */
function addSmoke(sc, pts) {
  const per = 12, n = pts.length * per, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const a = new Float32Array(n * 4); pts.forEach((p, i) => { for (let k = 0; k < per; k++) a.set([p[0], p[1], p[2], k / per + i * .13], (i * per + k) * 4); }); g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smallU({ uK: { value: .32 } }), vertexShader: SMALL_GLSL + 'attribute vec4 aP; varying vec2 vU; varying float vL, vS; void main(){ vU = uv; float l = fract(uTime * .065 + aP.w); vL = l; vS = aP.w; vec3 p = aP.xyz + vec3(l * l * 3. + sin(l * 7. + aP.w * 9.) * .25, l * 6., -l * .8); vec4 c = viewMatrix * vec4(p, 1.); float a = aP.w * 40. + l * 1.6; vec2 q = (uv - .5) * mix(.6, 3., l); q = vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y); c.xy += q; gl_Position = projectionMatrix * bend(c); }',
    fragmentShader: SMALL_GLSL + 'uniform float uK; varying vec2 vU; varying float vL, vS; uniform sampler2D uNoise; void main(){ float d = length(vU - .5) * 2.; float n = texture2D(uNoise, vU * .45 + vS * 3.).g; float a = smoothstep(1., .1, d + (n - .5) * 1.1) * smoothstep(0., .1, vL) * pow(max(1. - vL, 0.), 1.3) * uK; vec3 c = mix(vec3(.6, .45, .36), vec3(.42, .44, .52), smoothstep(0., .3, vL)); c = mix(c, pal(vL * 1.4 + vS + n) * .8, uTrip * uTrip * uGent * .7); gl_FragColor = vec4(c, a); }' })); m.frustumCulled = false; m.renderOrder = 7; sc.add(m); return m;
}

/* Curtains of aurora that drift between the camera and the forest once he is well into it */
function addAurora(sc) {
  const g = new T.PlaneGeometry(1, 1, 70, 1), grp = G3(sc); for (let i = 0; i < 3; i++) { const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: smallU({ uI: { value: i } }),
    vertexShader: SMALL_GLSL + 'uniform float uI; varying vec2 vU; void main(){ vU = uv; float x = (uv.x - .5) * 62.; float t = uTime * .13 + uI * 2.1; vec3 p = vec3(x, 5.5 + uv.y * 7. + sin(x * .13 + t * 1.3) * 1.2, (uI - 1.) * 9. + sin(x * .11 + t) * 4.5 + sin(x * .27 - t * 1.7) * 1.4); gl_Position = projectionMatrix * bend(modelViewMatrix * vec4(p, 1.)); }',
    fragmentShader: SMALL_GLSL + 'uniform float uI; uniform sampler2D uNoise; varying vec2 vU; void main(){ float r = texture2D(uNoise, vec2(vU.x * 1.7 + uTime * .006 + uI * .3, vU.y * .03 + uTime * .01)).b; float r2 = texture2D(uNoise, vec2(vU.x * 5. - uTime * .01, .3 + uI * .2)).g; float a = smoothstep(.3, .75, r) * (.55 + .6 * r2) * smoothstep(0., .18, vU.y) * pow(max(1. - vU.y, 0.), 1.5) * smoothstep(0., .1, vU.x) * smoothstep(1., .9, vU.x); float k = smoothstep(.3, .8, uTrip) * mix(.55, 1., uGent); vec3 c = mix(vec3(.12, .95, .5), pal(vU.x * 1.3 + uI * .33 + vU.y * .5 + uTime * .04), .35 + .6 * uTrip * uGent); gl_FragColor = vec4(c * a * k * .2, 1.); }' })); m.frustumCulled = false; m.renderOrder = 9; grp.add(m); } return grp;
}
/* Morning mist low between the trunks, gone once the snow comes */
function addMist(sc) {
  const n = 22, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const t = R(TAU), r = R(13, 34); a.set([Math.cos(t) * r, R(.5, 1.3), Math.sin(t) * r, R()], i * 4); } g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smallU({ uSnow: U.uSnow, uFlat: { value: 0 } }), vertexShader: SMALL_GLSL + 'attribute vec4 aP; uniform float uFlat; varying vec2 vU; varying float vS; void main(){ vU = uv; vS = aP.w; vec3 q = aP.xyz + vec3(sin(uTime * .05 + aP.w * 9.) * 3., uFlat * .3, 0.); q.xz += (uv - .5) * vec2(15., 9.) * uFlat; vec4 c = viewMatrix * vec4(q, 1.); c.xy += (uv - .5) * vec2(13., 4.2) * (1. - uFlat); gl_Position = projectionMatrix * bend(c); }', fragmentShader: SMALL_GLSL + 'uniform float uSnow; uniform sampler2D uNoise; varying vec2 vU; varying float vS; void main(){ vec2 p = vU * 2. - 1.; float n = texture2D(uNoise, vU * vec2(.5, .2) + vec2(uTime * .006 + vS, vS)).g; float a = smoothstep(1., .0, length(p)) * smoothstep(.25, .7, n) * .26 * (1. - smoothstep(.1, .6, uSnow)); gl_FragColor = vec4(mix(vec3(.85, .62, .36), pal(vS + uTime * .05), uTrip * .5), a); }' })); m.frustumCulled = false; m.renderOrder = 7; sc.add(m); return m;
}

/* Shafts of low sun between the trunks, and later of moonlight */
function addShafts(sc) {
  const n = 16, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([R(), R(), R(), R()], i * 4); g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: smallU({ uSunD: U.uSunD, uSunC: U.uSunC, uC: { value: V() }, uK: { value: 1 } }), vertexShader: SMALL_GLSL + 'attribute vec4 aP; uniform vec3 uSunD, uC; varying vec2 vU; varying float vS, vD; void main(){ vU = uv; vS = aP.w; vec3 b = vec3(aP.x * 46., 0., aP.y * 40.); b.xz = mod(b.xz - uC.xz, vec2(46., 40.)) - vec2(23., 27.) + uC.xz; vec3 up = normalize(uSunD), sd = normalize(cross(up, cameraPosition - b)); vec3 p = b + up * uv.y * 21. + sd * (uv.x - .5) * mix(1.2, 4.2, aP.z); vD = length(b.xz - uC.xz); gl_Position = projectionMatrix * bend(viewMatrix * vec4(p, 1.)); }',
    fragmentShader: SMALL_GLSL + 'uniform vec3 uSunC; uniform float uK; uniform sampler2D uNoise; varying vec2 vU; varying float vS, vD; void main(){ float n = texture2D(uNoise, vec2(vU.x * .35 + vS * 7., uTime * .012 + vS)).g; float a = smoothstep(0., .5, vU.x) * smoothstep(1., .5, vU.x) * smoothstep(0., .22, vU.y) * smoothstep(1., .45, vU.y) * smoothstep(.34, .7, n) * smoothstep(3., 9., vD) * (.7 + .3 * sin(uTime * .3 + vS * 20.)); gl_FragColor = vec4(mix(uSunC, pal(vS + uTime * .04) * .6, uTrip * uTrip * uGent * .6) * a * uK, 1.); }' })); m.frustumCulled = false; m.renderOrder = 7; sc.add(m); return m;
}

/* Chips, sparks, snow puffs, leaves: small bits with weight */
const Bits = {
  init() {
    this.n = PHONE ? 420 : 760; this.k = 0; this.d = Array.from({ length: this.n }, () => ({ on: 0, p: V(), v: V(), s: 0, t: 0, kind: 0, r: MR(TAU), c: new T.Color() }));
    const mk = (geo, mat) => { const m = new T.InstancedMesh(white(geo), mat, this.n); m.frustumCulled = false; m.count = 0; m.setColorAt(0, _c.set(0xffffff)); return m; }, P = p => painted(new T.MeshLambertMaterial({ vertexColors: true, side: p.two ? T.DoubleSide : T.FrontSide }), { rim: 0 });
    this.all = [mk(new T.BoxGeometry(1, .3, .5), P({})), mk(new T.IcosahedronGeometry(1, 0), M.glow), mk(new T.IcosahedronGeometry(1, 0), P({})), mk(new T.PlaneGeometry(1.4, .8), P({ two: 1 })), mk(starGeo(1, .4), M.glow)];
  },
  to(sc) { this.all.forEach(m => sc.add(m)); for (const d of this.d) d.on = 0; },
  one(kind, x, y, z, vx, vy, vz, s, t, c) { const d = this.d[this.k = (this.k + 1) % this.n]; d.on = 1; d.kind = kind; d.p.set(x, y, z); d.v.set(vx, vy, vz); d.s = s; d.t = t; if (c !== undefined) typeof c === 'number' ? d.c.set(c) : d.c.copy(c); else d.c.setScalar(1); return d; },
  // kind: 0 chip, 1 spark, 2 snow, 3 leaf, 4 star
  burst(kind, p, n, sp, o = {}) { const dir = o.dir || _n.set(0, 1, 0), dx = dir.x, dy = dir.y, dz = dir.z, w = o.wide === undefined ? .7 : o.wide; for (let i = 0; i < n; i++) { const a = MR(TAU), u = MR(-1, 1), q = Math.sqrt(1 - u * u), k = sp * MR(.35, 1.15), j = o.spread || .1; this.one(kind, p.x + MR(-j, j), p.y + MR(-j, j), p.z + MR(-j, j), (dx + Math.cos(a) * q * w) * k, (dy + u * w) * k, (dz + Math.sin(a) * q * w) * k, (o.s || .06) * MR(.5, 1.4), (o.t || 1.2) * MR(.6, 1), typeof o.c === 'function' ? o.c() : o.c); } },
  step(dt, floor) {
    for (const d of this.d) { if (!d.on) continue; d.t -= dt; if (d.t <= 0) { d.on = 0; continue; } const k = d.kind, soft = k === 1 || k === 4; d.v.y -= (soft ? .4 : k === 3 ? 2.2 : k === 2 ? 5 : 13) * dt; if (soft || k > 1) d.v.multiplyScalar(Math.max(0, 1 - (soft ? 1.5 : 1.8) * dt)); if (k === 3) { d.v.x += Math.sin(d.t * 5 + d.r) * 3 * dt; d.v.z += Math.cos(d.t * 4 + d.r) * 3 * dt; } d.p.addScaledVector(d.v, dt); const f = floor(d.p.x, d.p.z); if (!soft && d.p.y < f + .02) { if (k === 2) d.on = 0; else { d.p.y = f + .02; d.v.multiplyScalar(.3); d.v.y = Math.abs(d.v.y) * .4; } } }
  },
  draw() { const c = [0, 0, 0, 0, 0]; for (const d of this.d) { if (!d.on) continue; const m = this.all[d.kind]; _q.setFromEuler(_e.set(d.kind === 4 ? 0 : d.t * 7 + d.r, d.r, d.t * (d.kind === 4 ? 2 : 6))); _s.setScalar(d.s * Math.min(1, d.t * 2.4)); m.setMatrixAt(c[d.kind], _m.compose(d.p, _q, _s)); m.setColorAt(c[d.kind]++, d.c); } this.all.forEach((m, i) => { m.count = c[i]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }); }
};
const glowPal = (k = 2.4) => { const t = Math.random(); return new T.Color(k * (.5 + .5 * Math.cos(TAU * t)), k * (.5 + .5 * Math.cos(TAU * (t + .33))), k * (.5 + .5 * Math.cos(TAU * (t + .67)))); };
const gold = () => new T.Color(3.4, MR(1.6, 2.4), MR(.3, .8));

/* Ropes: lead lines, the lasso, reins. All in one strip mesh rewritten each frame. */
const Ropes = {
  init() { const n = this.max = 26, s = this.seg = 9, g = new T.BufferGeometry(); this.p = new Float32Array(n * (s + 1) * 2 * 3); const nn = new Float32Array(this.p.length), ix = []; for (let i = 0; i < nn.length; i += 3) nn[i + 1] = 1; for (let r = 0; r < n; r++) for (let i = 0; i < s; i++) { const a = (r * (s + 1) + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setIndex(ix); this.mesh = new T.Mesh(white(g), painted(new T.MeshLambertMaterial({ vertexColors: true, color: 0xb08a55, side: T.DoubleSide }), { rim: 0, fNormal: 'normal = normalize(vNormal);' })); this.mesh.frustumCulled = false; this.k = 0; },
  begin() { this.k = 0; },
  add(a, b, sag, w = .028) { if (this.k >= this.max) return; const s = this.seg, o = this.k++ * (s + 1) * 6; _n.copy(camera.position).sub(a); _v.copy(b).sub(a); _n.cross(_v).normalize().multiplyScalar(w); for (let i = 0; i <= s; i++) { const t = i / s, x = mix(a.x, b.x, t), y = mix(a.y, b.y, t) - sag * 4 * t * (1 - t), z = mix(a.z, b.z, t), q = o + i * 6; this.p[q] = x + _n.x; this.p[q + 1] = y + _n.y; this.p[q + 2] = z + _n.z; this.p[q + 3] = x - _n.x; this.p[q + 4] = y - _n.y; this.p[q + 5] = z - _n.z; } },
  end() { this.mesh.geometry.setDrawRange(0, this.k * this.seg * 6); this.mesh.geometry.attributes.position.needsUpdate = true; }
};

/* The final picture: bloom, tilt-shift, light trails, the warp and kaleidoscope, grade, brushwork */
const Post = {
  init() {
    const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }, rt = (x = {}) => new T.WebGLRenderTarget(4, 4, { ...o, ...x });
    this.main = rt({ depthBuffer: true, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }); this.ao = [rt({ type: T.UnsignedByteType }), rt({ type: T.UnsignedByteType })]; this.aoOn = true; this.lv = [0, 1, 2, 3, 4].map(() => rt()); this.up = [0, 1, 2, 3].map(() => rt()); this.b1 = rt(); this.b2 = rt(); this.tr = [rt(), rt()]; this.ldr = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', mk = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 vUv;\n' + f, depthTest: false, depthWrite: false }), HUE = 'vec3 hue(vec3 c, float a){ const vec3 k = vec3(.57735); return c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1. - cos(a)); }\n';
    this.down = mk({ t: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = texture2D(t, vUv).rgb * 4.; c += texture2D(t, vUv + px * vec2(1., 1.)).rgb + texture2D(t, vUv + px * vec2(-1., 1.)).rgb + texture2D(t, vUv + px * vec2(1., -1.)).rgb + texture2D(t, vUv - px).rgb; gl_FragColor = vec4(min(c / 8., vec3(14.)), 1.); }');
    this.upm = mk({ t: { value: null }, a: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t, a; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(t, vUv + px * vec2(x, y)).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(c / 16. + texture2D(a, vUv).rgb, 1.); }');
    this.blur = mk({ t: { value: null }, dir: { value: new T.Vector2() }, foc: { value: new T.Vector3(.5, .16, 1) } }, 'uniform sampler2D t; uniform vec2 dir; uniform vec3 foc; void main(){ float k = 1.; vec3 c = vec3(0.); float w = 0.; for (int i = -6; i <= 6; i++) { float f = float(i), g = exp(-f * f / 14.); c += min(texture2D(t, vUv + dir * f * k).rgb, vec3(7.)) * g; w += g; } gl_FragColor = vec4(c / w, 1.); }');
    // where surfaces meet it gets darker: read from the depth picture at half size, then smoothed without crossing edges
    const DEP = 'uniform highp sampler2D d; uniform vec4 pr; float lin(vec2 u){ float z = texture2D(d, u).r * 2. - 1.; return pr.z / (z + pr.w); } vec3 at(vec2 u){ float z = lin(u); return vec3((u * 2. - 1.) / pr.xy * z, -z); }\n';
    this.aom = mk({ d: { value: null }, pr: { value: new T.Vector4() }, px: { value: new T.Vector2() }, rad: { value: .7 } }, DEP + `uniform vec2 px; uniform float rad; void main(){ vec3 p = at(vUv); float z = -p.z; if (z > 90.) { gl_FragColor = vec4(1., 1., 0., 1.); return; }
      vec3 r = at(vUv + vec2(px.x, 0.)) - p, l = p - at(vUv - vec2(px.x, 0.)), u = at(vUv + vec2(0., px.y)) - p, b = p - at(vUv - vec2(0., px.y)); vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b));
      float R = rad * pr.y / z * .5, a0 = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0.; R = min(R, .22); for (int i = 0; i < 11; i++) { float f = (float(i) + .6) / 11., a = a0 + float(i) * 2.4; vec2 o = vec2(cos(a) * pr.x / pr.y, sin(a)) * R * f; vec3 v = at(vUv + o) - p; float vv = dot(v, v), vn = dot(v, n) - .012 * z * .1 - .012; float q = max(rad * rad - vv, 0.); s += q * q * q * max(vn / (vv + .012), 0.); }
      float k = max(0., 1. - s * 5. / (pow(rad, 6.) * 11.) * 1.15); gl_FragColor = vec4(k, k, min(z / 90., 1.), 1.); }`);
    this.aob = mk({ t: { value: null }, dir: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 dir; void main(){ vec4 c = texture2D(t, vUv); float z = c.b, s = c.r, w = 1.; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec4 q = texture2D(t, vUv + dir * float(i)); float k = exp(-float(i * i) / 6.) * max(0., 1. - abs(q.b - z) * 90. / (.25 + z * 6.)); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, s / w, z, 1.); }');
    // light trails: the last frame, slightly larger, turned and shifted in hue, wherever this frame is not brighter
    this.trail = mk({ t: { value: null }, p: { value: null }, uKeep: { value: 0 }, asp: { value: 1 } }, HUE + 'uniform sampler2D t, p; uniform float uKeep, asp; void main(){ vec2 q = (vUv - .5) * vec2(asp, 1.); q = mat2(.99998, .006, -.006, .99998) * q * .991; vec3 o = texture2D(p, q / vec2(asp, 1.) + .5).rgb; o = max(hue(o, .07), 0.) * uKeep; vec3 n = min(texture2D(t, vUv).rgb, vec3(5.)); float l = max(n.r, max(n.g, n.b)); n *= smoothstep(1.1, 2.4, l) * .8; gl_FragColor = vec4(min(max(n, o - .006), vec3(2.2)), 1.); }');
    this.fin = mk({ t: { value: null }, bl: { value: null }, bm: { value: null }, tr: { value: null }, ao: { value: null }, d: { value: null }, pr: this.aom.uniforms.pr, uAO: { value: 1 }, dof: { value: new T.Vector4(20, 9, 26, 1) }, uNoise: U.uNoise, foc: this.blur.uniforms.foc, uTime: U.uTime, uTrip: U.uTrip, uGent: U.uGent, uFly: U.uFly, uK: { value: 0 }, uTint: { value: V(1, 1, 1) }, uExp: { value: 1.2 }, uFade: { value: 0 }, res: { value: new T.Vector2() } }, HUE + DEP + `uniform sampler2D t, bl, bm, tr, ao, uNoise; uniform float uAO; uniform vec4 dof; uniform vec3 foc, uTint; uniform float uTime, uTrip, uGent, uFly, uK, uExp, uFade; uniform vec2 res;
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      vec3 look(vec2 uv, float k, vec2 ca){ vec3 c = vec3(texture2D(t, uv + ca).r, texture2D(t, uv).g, texture2D(t, uv - ca).b); return mix(c, texture2D(bl, uv).rgb, k); }
      void main(){ float asp = res.x / res.y; vec2 p = (vUv - .5) * vec2(asp, 1.); float r = length(p), rm = length(vec2(asp, 1.)) * .5, e = smoothstep(.12, .95, r / rm), T = uTime; float tw = uTrip * uTrip * uGent;
      vec2 nq = vUv * res; vec2 uv = vUv + (texture2D(uNoise, nq / 210.).gb - .5) * 2.6 / res;
      // slow ripples, strongest at the edges so the middle stays readable
      vec2 w = vec2(sin(p.y * 8. + T * .8) + .5 * sin(p.y * 15. - T * .55), cos(p.x * 7. - T * .7) + .5 * cos(p.x * 13. + T * .5)); w += p / (r + .05) * sin(r * 17. - T * 1.4) * 1.2; uv += w * (.0016 + .0125 * e) * tw;
      uv = (uv - .5) * (1. - tw * .02 * sin(T * .5) - tw * .03 * e) + .5; vec2 ca = p * e * tw * .016;
      float zz = lin(uv); float k = dof.w * clamp(max((zz - dof.x - dof.z * .28) / dof.z, (dof.x - dof.y - zz) / dof.y * 1.6), 0., 1.); vec3 c = look(uv, k, ca);
      if (uAO > .5) { float ao_ = texture2D(ao, uv).r; c *= mix(vec3(.16, .15, .22), vec3(1.), smoothstep(0., 1., ao_)); }
      // kaleidoscope folds creep in from the rim
      if (uK > .003) { float a = atan(p.y, p.x) + T * .045, sg = 6.28318 / 10.; a = abs(mod(a, sg) - sg * .5) + T * .03; float rr = r * .8 + .04 * sin(T * .3); vec2 q = vec2(cos(a), sin(a)) * rr / vec2(asp, 1.) + .5; q = abs(mod(q + 1., 2.) - 1.); float fr = r / rm; float m = smoothstep(mix(1.05, .12, uK), mix(1.3, .62, uK), fr + .05 * sin(a * 20.)) ; vec3 kc = look(q, .25, ca); kc = max(hue(kc, .9 * sin(T * .2 + fr * 4.)), 0.); c = mix(c, kc, m * min(1., uK * 2.)); }
      vec3 tl = texture2D(tr, uv).rgb; c = c * .93 + texture2D(bm, uv).rgb * (.03 + .008 * tw); c += tl * .30 * tw * (1. - .55 * clamp(dot(c, vec3(.33)), 0., 1.)); c = max(hue(c, sin(T * .17) * .5 * tw * e), 0.);
      c *= uTint * uExp; c = aces(c); float l = dot(c, vec3(.299, .587, .114)); c = max(mix(vec3(l), c, mix(1., 1.2, uTrip)), 0.); c = mix(c, c * vec3(1.05, 1.01, .93), smoothstep(.4, .95, l) * .5);
      vec2 q2 = vUv - .5; c *= 1. - dot(q2, q2) * mix(.75, .45, uTrip); c = pow(max(c, 0.), vec3(1. / 2.2)); c = mix(c, vec3(.98, .93, .85), uFade); gl_FragColor = vec4(c, 1.); }`);
    // last: a little sharpening and grain. The brushwork only creeps in with the mushrooms.
    this.paint = mk({ t: { value: null }, res: this.fin.uniforms.res, uNoise: U.uNoise, amt: { value: 0 }, shp: { value: .5 } }, `uniform sampler2D t, uNoise; uniform vec2 res; uniform float amt, shp; void main(){ vec2 px = 1. / res; vec3 o = texture2D(t, vUv).rgb, a = texture2D(t, vUv + vec2(px.x, 0.)).rgb, b = texture2D(t, vUv - vec2(px.x, 0.)).rgb, d = texture2D(t, vUv + vec2(0., px.y)).rgb, e = texture2D(t, vUv - vec2(0., px.y)).rgb;
      vec3 lo = min(o, min(min(a, b), min(d, e))), hi = max(o, max(max(a, b), max(d, e))); vec3 c = clamp(o + (o * 4. - a - b - d - e) * shp * .25, lo - .03, hi + .03);
      if (amt > .02) { vec3 best = c; float bv = 9.; for (int q = 0; q < 4; q++) { vec2 s = vec2(q == 0 || q == 2 ? -1. : 1., q < 2 ? -1. : 1.); vec3 m = vec3(0.), v = vec3(0.); for (int x = 0; x <= 2; x++) for (int y = 0; y <= 2; y++) { vec3 k = texture2D(t, vUv + px * s * vec2(x, y)).rgb; m += k; v += k * k; } m /= 9.; v = abs(v / 9. - m * m); float ee = v.r + v.g + v.b; if (ee < bv) { bv = ee; best = m; } } c = mix(c, best, amt); }
      float n = texture2D(uNoise, vUv * res / 256.).r - .5; c *= 1. + n * .028; gl_FragColor = vec4(c, 1.); }`);
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2), this.fin); this.q.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.q); this.cam = new T.Camera(); this.flip = 0;
  },
  size(w, h) { this.w = w; this.h = h; this.main.setSize(w, h); this.ldr.setSize(w, h); let a = w, b = h; this.lv.forEach((r, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); r.setSize(a, b); if (i < 4) this.up[i].setSize(a, b); if (i === 0) { this.ao.forEach(t => t.setSize(a, b)); this.b1.setSize(a, b); this.b2.setSize(a, b); this.tr.forEach(t => t.setSize(a, b)); } }); this.fin.uniforms.res.value.set(w, h); },
  pass(m, to) { this.q.material = m; renderer.setRenderTarget(to); renderer.render(this.sc, this.cam); },
  render(sc, cam, dt) {
    renderer.setRenderTarget(this.main); renderer.render(sc, cam); let src = this.main; const e = cam.projectionMatrix.elements, f0 = this.fin.uniforms; this.aom.uniforms.pr.value.set(e[0], e[5], e[14], e[10]); f0.d.value = this.main.depthTexture;
    if (this.aoOn) { const a = this.aom.uniforms, q = this.aob.uniforms, W = this.ao[0].width, H = this.ao[0].height; a.d.value = this.main.depthTexture; a.px.value.set(1 / W, 1 / H); this.pass(this.aom, this.ao[0]); q.t.value = this.ao[0].texture; q.dir.value.set(1 / W, 0); this.pass(this.aob, this.ao[1]); q.t.value = this.ao[1].texture; q.dir.value.set(0, 1 / H); this.pass(this.aob, this.ao[0]); f0.ao.value = this.ao[0].texture; } f0.uAO.value = this.aoOn ? 1 : 0; this.paint.uniforms.amt.value = clamp((U.uTrip.value - .35) * .7) * .45; const d = this.down.uniforms; for (const l of this.lv) { d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); this.pass(this.down, l); src = l; }
    const u = this.upm.uniforms; src = this.lv[4]; for (let i = 3; i >= 0; i--) { u.t.value = src.texture; u.a.value = this.lv[i].texture; u.px.value.set(1 / src.width, 1 / src.height); this.pass(this.upm, this.up[i]); src = this.up[i]; }
    const b = this.blur.uniforms, k = this.lv[0].height / 420; b.t.value = this.lv[0].texture; b.dir.value.set(k * 1.9 / this.lv[0].width, 0); this.pass(this.blur, this.b1); b.t.value = this.b1.texture; b.dir.value.set(0, k * 1.9 / this.lv[0].height); this.pass(this.blur, this.b2);
    const tr = this.trail.uniforms, x = U.uTrip.value * U.uGent.value; tr.t.value = this.lv[0].texture; tr.p.value = this.tr[this.flip].texture; tr.asp.value = this.w / this.h; tr.uKeep.value = x < .12 ? 0 : Math.pow(mix(.5, .955, clamp(x)), dt * 60); this.flip ^= 1; this.pass(this.trail, this.tr[this.flip]);
    const f = this.fin.uniforms; f.t.value = this.main.texture; f.bl.value = this.b2.texture; f.bm.value = this.up[0].texture; f.tr.value = this.tr[this.flip].texture; this.pass(this.fin, this.ldr); this.paint.uniforms.t.value = this.ldr.texture; this.pass(this.paint, null);
  }
};

/* ---------- 4. The woodsman, the reindeer, the sled and the sleigh ---------- */
const COL = { wool: _c.clone().set(0x3f5f7e), red: new T.Color(0xb80f12), wine: new T.Color(0x4a1622), felt: new T.Color(0x4b3d2c), hairD: new T.Color(0x3a2413), hairW: new T.Color(0xf3efe6), trouser: new T.Color(0x6a4a30), trouserR: new T.Color(0x7c1114), bootB: new T.Color(0x4a3018), bootK: new T.Color(0x15110f), skin: new T.Color(0xe3a982), rosy: new T.Color(0xe8503c), wood: new T.Color(0x9a693d), sleigh: new T.Color(0xb3121a) };

class Woodsman {
  constructor() {
    M.blush = painted(new T.MeshLambertMaterial({ color: COL.skin.clone() }), { rim: .4, hue: .12, tint: 0, wave: .08, sat: .1, fGlow: 'outgoingLight += diffuseColor.rgb * .17;' });
    const n = this.n = {}, root = this.root = new T.Group(), hip = n.hip = G3(root, 0, .8, 0);
    const mesh = (mat, geo, p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (!geo.attributes.color) white(geo); const m = new T.Mesh(geo, M[mat]); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
    // legs
    for (const [k, s] of [['L', 1], ['R', -1]]) {
      const th = n['leg' + k] = G3(hip, s * .125, 0, 0), sh = n['shin' + k] = G3(th, 0, -.38, 0);
      mesh('trouser', cyl(.085, .115, .42, 10), th, 0, -.19, 0); mesh('trouser', cyl(.07, .088, .26, 10), sh, 0, -.11, 0); mesh('trouser', ball(.087, 9), sh);
      const bt = n['shaft' + k] = G3(sh, 0, -.32, 0); mesh('boot', cyl(.082, .1, .27, 10), bt, 0, .135, 0); mesh('boot', loft([[0, .05, -.1, .05, .045], [0, .055, -.06, .078, .06], [0, .055, .03, .08, .058], [0, .045, .13, .078, .046], [0, .035, .19, .05, .034], [0, .03, .21, .02, .015]], 10), sh, 0, -.42, 0);
      n['bfur' + k] = mesh('furW', furRoll(ringPts(.098, 0, 8), .042, true, 16, 6), sh, 0, -.05, 0);
    }
    // trunk: coat, belly, belt, long skirt
    const tr = n.torso = G3(hip, 0, 0, 0);
    { const g = lathe([[.24, -.06], [.262, .06], [.285, .22], [.275, .37], [.215, .49], [.13, .57], [.09, .6]], 18); g.scale(1, 1, .84); mesh('coat', g, tr); }
    n.belly = mesh('coat', ball(.26, 16), tr, 0, .13, .05); for (const s of [-1, 1]) mesh('coat', ball(.125, 12), tr, s * .255, .455, 0);
    n.skirt = G3(tr, 0, .02, 0); { const g = lathe([[.25, .04], [.27, -.06], [.305, -.2], [.345, -.36], [.3, -.355], [.22, -.1]], 18); g.scale(1, 1, .9); const m = mesh('coat', g, n.skirt); m.material.side = T.DoubleSide; }
    n.hem = mesh('furW', furRoll(ringPts(.352, 0, 12, .9), .062, true, 30, 7), tr, 0, -.34, 0);
    n.front = mesh('furW', furRoll([V(0, .5, .2), V(0, .36, .262), V(0, .16, .33), V(0, 0, .31), V(0, -.16, .3), V(0, -.36, .315)], .05, false, 18, 7), tr);
    n.collar = mesh('furW', furRoll(ringPts(.155, 0, 9, .95), .072, true, 20, 7), tr, 0, .53, .01, .12);
    n.scarf = mesh('scarf', furRoll(ringPts(.135, 0, 9), .07, true, 20, 8, 2), tr, 0, .545, .01, .1);
    n.belt = mesh('leather', (() => { const g = cyl(.272, .272, .075, 20, true); g.scale(1, 1, .92); return g; })(), tr, 0, .015, 0); M.leather.side = T.DoubleSide; n.buckle = mesh('gold', (() => { const b = new Batch(); for (const s of [-1, 1]) { b.add('gold', rbox(.03, .13, .03, .008), mat4(s * .06, 0, 0), 0xe9b64c); b.add('gold', rbox(.15, .03, .03, .008), mat4(0, s * .055, 0), 0xe9b64c); } return b.geo('gold'); })(), tr, 0, .015, .3);
    for (let i = 0; i < 4; i++) mesh('woodIn', new T.TorusGeometry(.085 + i * .006, .014, 5, 14), tr, -.27, -.06, .06 - i * .012, 0, 1.2, .2).material = M.rope || (M.rope = painted(new T.MeshLambertMaterial({ color: 0xb58a50, vertexColors: true }), { rim: .3 }));
    n.buttons = G3(tr); for (let i = 0; i < 4; i++) mesh('leather', ball(.018, 7), n.buttons, .05, .42 - i * .11, .235 + [.0, .035, .075, .07][i]);
    // arms
    for (const [k, s] of [['L', 1], ['R', -1]]) {
      const a = n['arm' + k] = G3(tr, s * .285, .455, 0), f = n['fore' + k] = G3(a, 0, -.29, 0);
      mesh('coat', cyl(.082, .1, .3, 10), a, 0, -.14, 0); mesh('coat', ball(.083, 9), f); mesh('coat', cyl(.076, .083, .24, 10), f, 0, -.11, 0); n['cuff' + k] = mesh('furW', furRoll(ringPts(.078, 0, 8), .043, true, 16, 6), f, 0, -.215, 0);
      const h = n['hand' + k] = G3(f, 0, -.29, 0); mesh('leather', loft([[0, .06, 0, .05, .05], [0, .02, 0, .062, .06], [0, -.05, .01, .058, .052], [0, -.09, .012, .03, .03]], 9), h); mesh('leather', loft([[-s * .03, .02, .03, .02, .02], [-s * .055, -.02, .055, .022, .022], [-s * .06, -.05, .07, .012, .012]], 7), h);
    }
    // head
    const hd = n.head = G3(tr, 0, .63, .01); mesh('skin', cyl(.085, .08, .12, 10), hd, 0, -.03, 0).geometry.attributes.color.array.fill(1); this.skinMeshes = [];
    const face = loft([[0, -.055, .015, .1, .1], [0, 0, .02, .152, .152], [0, .07, .012, .17, .172], [0, .14, .004, .172, .176], [0, .22, -.005, .15, .155], [0, .285, -.01, .08, .08]], 18); mesh('skin', face, hd);
    n.nose = mesh('blush', loft([[0, .16, .165, .018, .016], [0, .125, .19, .026, .026], [0, .098, .208, .036, .032], [0, .078, .198, .024, .02]], 9), hd); for (const s of [-1, 1]) { mesh('skin', ball(.034, 8), hd, s * .172, .1, 0).scale.set(.5, 1, .8); { const w = mesh('wart', ball(.029, 12), hd, s * .064, .143, .151); w.scale.set(1.05, .95, .8); } n['eye' + s] = mesh('leather', ball(.0175, 10), hd, s * .062, .142, .1665); mesh('skin', ball(.0335, 10), hd, s * .064, .157, .1465).scale.set(1.12, .62, .85); n['eye' + s].material = M.eye || (M.eye = new T.MeshPhongMaterial({ color: 0x120a06, specular: 0xffffff, shininess: 120 })); n['ck' + s] = mesh('blush', ball(.05, 10), hd, s * .092, .072, .13); n['ck' + s].scale.set(1, .8, .62); n['br' + s] = mesh('hair', loft([[s * .022, .196, .172, .011, .012], [s * .062, .204, .174, .017, .019], [s * .104, .184, .155, .014, .013], [s * .128, .166, .128, .005, .006]], 9), hd); }
    n.mouth = mesh('leather', ball(.045, 10), hd, 0, .018, .15); n.mouth.scale.set(1, .1, .5);
    { const g = ball(.196, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > .02) p.setZ(i, .02 + (p.getZ(i) - .02) * .1); mesh('hair', lumpy(g, .12, 14), hd, 0, .12, -.025).scale.set(1, 1.02, 1); }
    // beard and moustache. The geometry is the long white one; it starts out short and dark.
    n.beard = G3(hd, 0, .035, .06); { const g = loft([[0, .06, -.02, .172, .08], [0, .0, .035, .168, .115], [0, -.09, .07, .16, .125], [0, -.19, .1, .142, .105], [0, -.3, .115, .11, .08], [0, -.4, .11, .065, .05], [0, -.47, .09, .015, .015]], 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(x * 62 + Math.sin(y * 21) * 1.6) * .07 * sstep(.05, -.1, y); p.setXYZ(i, x * k, y, .05 + (z - .05) * (k * 1.03)); } g.computeVertexNormals(); mesh('hair', g, n.beard); }
    n.stache = G3(hd, 0, .058, .185); for (const s of [-1, 1]) mesh('hair', loft([[0, 0, .005, .012, .02], [s * .045, -.004, .012, .02, .032], [s * .1, -.03, -.012, .018, .027], [s * .15, -.035, -.05, .007, .01]], 9), n.stache);
    for (const s of [-1, 1]) mesh('hair', loft([[s * .158, .16, .03, .02, .03], [s * .164, .08, .045, .03, .045], [s * .14, .0, .07, .045, .05], [s * .09, -.05, .09, .04, .04]], 8), hd);
    // felt hat, which spots itself like a fly agaric halfway through
    n.hat = G3(hd, 0, .215, -.012); n.hat.rotation.x = -.2; n.hat.position.y += .012; mesh('hat', lathe([[.0, .215], [.1, .21], [.155, .17], [.178, .08], [.187, .015], [.3, -.005], [.345, -.035], [.335, -.05], [.18, -.02]], 24), n.hat); mesh('leather', cyl(.19, .186, .035, 20, true), n.hat, 0, .035, 0);
    n.spots = G3(n.hat); for (const [a, r, y, s] of [[0, .02, .21, .05], [.6, .115, .195, .042], [1.9, .12, .19, .05], [3.1, .11, .198, .04], [4.3, .12, .19, .048], [5.4, .118, .192, .04], [.1, .17, .115, .038], [1.25, .172, .12, .042], [2.5, .17, .11, .036], [3.7, .172, .115, .042], [4.9, .17, .11, .038], [.7, .265, .008, .042], [1.7, .28, .002, .046], [2.8, .262, .008, .04], [3.9, .28, .002, .046], [5, .265, .006, .042], [5.9, .282, .0, .04]]) { const g = lumpy(new T.SphereGeometry(s, 10, 7), .9, 30); g.scale(1, .36, 1); mesh('wart', g, n.spots, Math.cos(a) * r, y, Math.sin(a) * r, y > .05 && y < .15 ? Math.sin(a) * 1.3 : 0, 0, y > .05 && y < .15 ? -Math.cos(a) * 1.3 : 0); }
    // hood with a fur edge and a sprig of holly
    n.hood = G3(hd, 0, .12, -.02); { const g = ball(.232, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > .06) p.setZ(i, .06 + (p.getZ(i) - .06) * .05); mesh('hat', g, n.hood); mesh('hat', tube([V(0, .16, -.04), V(0, .29, -.13), V(0, .3, -.28), V(.02, .16, -.38), V(.03, .02, -.4)], t => mix(.15, .035, Math.pow(t, .7)), 12, 10), n.hood); mesh('hat', lathe([[.17, -.15], [.235, -.2], [.27, -.27]], 16), n.hood, 0, 0, -.03); }
    { const g = furRoll(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU; return V(Math.sin(a) * .198, Math.cos(a) * .225 + .01, .075 + Math.cos(a) * -.02); }), .056, true, 34, 8); mesh('furS', g, n.hood); mesh('furS', furRoll([V(-.02, 0, 0), V(.02, 0, 0)], .06, false, 4, 9), n.hood, .03, -.02, -.41); }
    n.sprig = G3(n.hood, .13, .2, .11); { const b = new Batch(); for (const [a, s] of [[.3, 1], [1.9, .9], [-1.2, .85]]) { const g = loft([[0, 0, 0, .006, .004], [.03, 0, 0, .03, .006], [.07, 0, 0, .034, .006], [.11, 0, 0, .018, .005], [.14, 0, 0, .003, .003]], 6); b.add('matte', g, mat4(0, 0, 0, 0, 0, a, s), 0x1d6b34); } for (const [x, y] of [[0, .01], [.03, -.012], [-.012, -.028]]) b.add('matte', ball(.021, 8), mat4(x, y, .02), 0xe01818); mesh('matte', b.geo('matte'), n.sprig); }
    // the axe
    n.axe = G3(n.handR, 0, -.02, .02); { const b = new Batch(); b.add('woodIn', tube([V(0, -.12, 0), V(0, .2, .012), V(0, .5, -.008), V(0, .74, .01)], t => mix(.024, .02, t), 10, 7), null, 0xb98350); const g = loft([[0, 0, -.06, .034, .05], [0, 0, 0, .036, .055], [0, 0, .07, .024, .068], [0, 0, .15, .012, .1], [0, 0, .19, .003, .118]], 8); b.add('metal', g, mat4(0, .7, .01), 0xb9c2c8); const o = b.build(n.axe); o.woodIn.castShadow = o.metal.castShadow = true; }
    n.back = G3(tr, 0, .2, -.3);                               // where logs ride before there is a sled
    this.P = {}; this.phase = 0; this.t = -1; this.grow(0); this.jolly = 0; this.laugh = 0;
  }
  /* The change, driven by the trip from 0 to 1. Each part has its own stretch of it. */
  grow(t) {
    if (Math.abs(t - this.t) < .0015) return; this.t = t; const n = this.n, k = (a, b) => sstep(a, b, t), red = k(.15, .28);
    M.coat.color.copy(COL.wool).lerp(COL.wine, clamp(red * 2)).lerp(COL.red, clamp(red * 2 - 1)); M.sleigh.color.copy(COL.wood).lerp(COL.sleigh, k(.4, .95)); M.hat.color.copy(COL.felt).lerp(COL.red, k(.3, .42)); M.hair.color.copy(COL.hairD).lerp(COL.hairW, k(.38, .53)); M.trouser.color.copy(COL.trouser).lerp(COL.trouserR, k(.6, .76)); M.boot.color.copy(COL.bootB).lerp(COL.bootK, k(.62, .77)); M.leather.color.set(0x3b2616).lerp(COL.bootK, k(.55, .8)); M.blush.color.copy(COL.skin).lerp(COL.rosy, .12 + .62 * k(0, .5)); M.skin.color.copy(COL.skin).lerp(COL.rosy, .1 * k(.2, .8));
    U.uFur.value = k(.42, .78); const b = .55 * k(.36, .8) + .45 * k(.8, 1), be = .55 * k(.38, .54) + .45 * k(.62, .98);
    n.belly.scale.set(mix(.8, 1.22, b), mix(.8, 1.12, b), mix(.62, 1.28, b)); n.torso.scale.set(mix(.94, 1.13, b), 1, mix(.92, 1.12, b)); n.head.scale.set(1.06 / n.torso.scale.x, 1.06, 1.06 / n.torso.scale.z);
    n.beard.scale.set(mix(.93, 1.1, be), mix(.34, 1.12, be), mix(.82, 1.05, be)); n.stache.scale.setScalar(mix(.85, 1.3, be)); for (const s of [-1, 1]) { n['br' + s].scale.setScalar(1); n['ck' + s].scale.set(mix(.86, 1.2, b), mix(.7, 1, b), mix(.5, .8, b)); } n.nose.scale.setScalar(1); 
    const long = .5 * k(.6, .78) + .5 * k(.84, .98), sy = mix(1, 1.36, long); n.skirt.scale.set(mix(1, 1.08, long), sy, mix(1, 1.08, long)); n.hem.position.y = .02 - .36 * sy; n.hem.scale.set(mix(1, 1.08, long), 1, mix(1, 1.08, long));
    n.front.scale.set(1, 1, mix(.9, 1.2, b)); n.belt.scale.set(mix(1, 1.1, b), mix(1, 1.9, k(.64, .77)), mix(1, 1.2, b)); n.buckle.scale.setScalar(.001 + k(.66, .78)); n.buckle.position.z = mix(.27, .372, b); n.buttons.scale.setScalar(1 - k(.3, .44) + .001); n.scarf.scale.setScalar(1 - .999 * k(.44, .56));
    for (const s of 'LR') { n['shaft' + s].scale.set(1, mix(.45, 1.02, k(.62, .82)), 1); n['bfur' + s].visible = t > .9; }
    const hood = k(.88, .97); n.spots.children.forEach((m, i) => m.scale.setScalar(.001 + sstep((.38 + i * .008), (.48 + i * .008), t))); n.hat.scale.setScalar(Math.max(.001, 1 - k(.85, .92))); n.hood.scale.setScalar(Math.max(.001, spring(hood))); n.sprig.scale.setScalar(.001 + spring(k(.94, 1)) * 1.15);
  }
  set(o, dt, k = 14) { // ease every joint toward a pose
    const D = { y: 0, z: 0, lean: 0, tw: 0, roll: 0, hx: 0, hy: 0, hz: 0, lx: 0, lz: .16, lf: -.25, rx: 0, rz: -.16, rf: -.25, ll: 0, ls: 0, rl: 0, rs: 0, ax: 1.5, az: 0, mo: .1, sk: 0 }, P = this.P, n = this.n, e = 1 - Math.exp(-k * dt);
    for (const q in D) { const v = o[q] === undefined ? D[q] : o[q]; P[q] = P[q] === undefined ? v : P[q] + (v - P[q]) * e; }
    n.hip.position.set(0, .8 + P.y, P.z); n.torso.rotation.set(P.lean, P.tw, P.roll); n.head.rotation.set(P.hx, P.hy, P.hz); n.armL.rotation.set(P.lx, 0, P.lz); n.foreL.rotation.x = P.lf; n.armR.rotation.set(P.rx, 0, P.rz); n.foreR.rotation.x = P.rf;
    n.legL.rotation.x = P.ll; n.shinL.rotation.x = P.ls; n.legR.rotation.x = P.rl; n.shinR.rotation.x = P.rs; n.axe.rotation.set(P.ax, 0, P.az); n.skirt.rotation.x = -P.lean * .6 + P.sk; n.mouth.scale.y = Math.max(P.mo, Snd.mouthV * 1.25); n.beard.rotation.x = -P.hx * .5 - Math.max(P.mo, Snd.mouthV) * .16;
  }
}

/* ---------- reindeer ---------- */
const DEER = {
  init(n) {
    const B = new Batch(), mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], dark = [.13, .075, .042], mid = [.26, .165, .095], pale = [.66, .58, .47], out = {};
    B.add('body', loft([[0, .06, -.77, .05, .06], [0, .07, -.68, .19, .19], [0, .05, -.46, .25, .26], [0, 0, -.1, .262, .275], [0, -.005, .2, .255, .295], [0, .04, .45, .215, .27], [0, .11, .62, .13, .17], [0, .13, .68, .04, .05]], 16), null, 0xffffff, { exact: 1, tint: (x, y, z) => { const n = vnoise(x * 14 + 4, z * 9 + y * 13); let c = mixc(mid, dark, sstep(-.02, .22, y + n * .1)); c = mixc(c, pale, sstep(-.08, -.24, y + n * .08)); c = mixc(c, pale, sstep(-.58, -.7, z + n * .06)); return mixc(c, pale, sstep(.44, .6, z + n * .08) * .85); } }); B.add('body', loft([[0, .16, -.72, .04, .03], [0, .1, -.82, .045, .045], [0, 0, -.84, .02, .02]], 8), null, 0xf2e8d8);
    B.add('neck', lumpy(loft([[0, -.14, -.04, .15, .19], [0, .06, .03, .15, .19], [0, .3, .17, .125, .16], [0, .52, .3, .1, .115], [0, .66, .37, .07, .07]], 14), .16, 9), null, 0xffffff, { exact: 1, tint: (x, y, z) => { const n = vnoise(x * 16, y * 14 + z * 8); return mixc(pale, mid, sstep(.1, -.12, z - y * .5 + n * .12) * .8); } });
    B.add('neck', lumpy(loft([[0, .42, .4, .05, .06], [0, .24, .33, .085, .12], [0, .04, .24, .08, .12], [0, -.1, .14, .03, .05]], 10), .5, 13), null, 0xd9cdb8);
    B.add('head', loft([[0, .01, -.13, .05, .06], [0, .04, -.05, .108, .118], [0, .03, .05, .102, .112], [0, -.012, .16, .07, .08], [0, -.045, .27, .06, .062], [0, -.055, .335, .03, .035]], 14), null, 0xffffff, { exact: 1, tint: (x, y, z) => mixc(mixc(dark, mid, .5), pale, sstep(.17, .3, z) * .8) }); B.add('head', ball(.036, 9), mat4(0, -.022, .33, 0, 0, 0, 1.1, .8, .8), 0x1c1210); for (const s of [-1, 1]) { B.add('head', ball(.021, 8), mat4(s * .09, .055, .07), 0x0b0705); B.add('head', ball(.006, 5), mat4(s * .107, .064, .082), 0xffffff); B.add('head', loft([[s * .06, .1, -.06, .02, .02], [s * .14, .13, -.09, .045, .022], [s * .22, .13, -.11, .03, .014], [s * .26, .125, -.12, .004, .004]], 8), null, 0x6e4c32); }
    for (const s of [-1, 1]) { const a = (P, r0, r1, sg = 8) => B.add('antler', tube(P.map(p => V(p[0] * s, p[1], p[2])), t => mix(r0, r1, t), sg, 6), null, 0xcdb48c, { shade: (x, y) => mix(.72, 1.25, clamp(y - .1)) }); a([[.045, .1, -.03], [.13, .3, -.15], [.27, .53, -.22], [.35, .77, -.12], [.29, .98, .08]], .03, .013, 14); a([[.05, .12, -.02], [.06, .21, .12], [.045, .25, .25], [.02, .33, .31]], .02, .009); a([[.06, .22, .12], [.1, .27, .2], [.11, .35, .25]], .014, .007, 5); a([[.17, .37, -.18], [.24, .46, -.02], [.25, .6, .1]], .02, .009); a([[.23, .47, -.04], [.31, .53, .04], [.35, .64, .06]], .013, .006, 5); a([[.33, .66, -.18], [.42, .76, -.26], [.44, .9, -.27]], .018, .008, 5); a([[.35, .8, -.1], [.45, .92, -.06], [.46, 1.05, 0]], .016, .007, 5); a([[.33, .9, 0], [.36, 1.02, .1], [.31, 1.12, .17]], .014, .006, 5); }
    B.add('up', loft([[0, .12, 0, .1, .13], [0, 0, 0, .095, .125], [0, -.16, .0, .068, .085], [0, -.34, -.005, .043, .05], [0, -.45, 0, .04, .043]], 10), null, 0x7a5438); B.add('lo', loft([[0, .02, 0, .04, .043], [0, -.12, .004, .031, .033], [0, -.32, .004, .029, .031], [0, -.38, .012, .04, .043]], 9), null, 0x8d6a4c); B.add('lo', loft([[0, -.37, .012, .042, .046], [0, -.42, .022, .05, .058], [0, -.46, .03, .055, .068]], 9), null, 0x1d1512);
    B.add('tack', new T.TorusGeometry(.245, .03, 7, 24), mat4(0, .08, .5, .5, 0, 0, .84, 1.1, 1), 0xa51318); B.add('tack', new T.TorusGeometry(.27, .017, 6, 24), mat4(0, 0, .02, 0, 0, 0, 1, 1.06, 1), 0xa51318); for (let i = 0; i < 7; i++) { const a = Math.PI + (i + .5) / 7 * Math.PI; B.add('tack', ball(.036, 9), mat4(Math.cos(a) * .22, .1 + Math.sin(a) * .29, .5 + Math.sin(a) * -.16 + .06), 0xf0bd50); }
    const mats = { body: M.deer, neck: M.deer, head: M.deer, up: M.deer, lo: M.deer, antler: M.antler, tack: M.gold }; this.mesh = {}; for (const k in mats) { this.mesh[k] = inst(B.geo(k), mats[k], n * (k === 'up' || k === 'lo' ? 4 : 1)); if (k !== 'antler' && k !== 'tack') this.mesh[k].setColorAt(0, _c.set(0xffffff)); }
    this.list = Array.from({ length: n }, (_, i) => this.make(i)); return this;
  },
  make(i) { const d = { i, root: new T.Object3D(), n: {}, col: new T.Color().setScalar(R(.82, 1.25)), phase: R(TAU), up: 0, tackS: 0, s: R(.93, 1.08) }; d.col.r *= R(.95, 1.08); const g = (p, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); p.add(o); return o; }; d.n.body = g(d.root, 0, 1.02, 0); d.n.neck = g(d.n.body, 0, .13, .46); d.n.head = g(d.n.neck, 0, .62, .37); d.n.up = []; d.n.lo = []; for (const [x, z] of [[.14, .43], [-.14, .43], [.15, -.5], [-.15, -.5]]) { const u = g(d.n.body, x, -.1, z); d.n.up.push(u); d.n.lo.push(g(u, 0, -.44, 0)); } d.n.tack = g(d.n.body, 0, 0, 0); return d; },
  /* up: 0 grazing to 1 alert. v: speed. fly: legs gallop in the air. */
  pose(d, dt, v, o = {}) {
    const n = d.n, run = v > 3.2 || o.fly, f = o.fly ? 9.5 : run ? 5.2 + v * .55 : v * 3.1; d.phase += f * dt; const p = d.phase, a = o.fly ? .85 : clamp(v * .16, 0, .75), up = d.up; const L = run ? [0, .5, 3.3, 3.8] : [0, Math.PI, Math.PI, 0];
    for (let i = 0; i < 4; i++) { const q = p + L[i], s = Math.sin(q); n.up[i].rotation.x = -s * a + (o.fly ? (i < 2 ? -.35 : .3) : 0); n.lo[i].rotation.x = (i < 2 ? .1 : -.05) * 0 + Math.max(0, Math.cos(q + .4)) * a * (i < 2 ? 1.5 : 1.2); }
    n.body.position.y = 1.02 + (run ? Math.sin(p * 1 + .6) * .07 : Math.abs(Math.sin(p)) * .02 * a * 3) + (o.fly ? .05 : 0); n.body.rotation.x = run ? Math.sin(p + 2) * .085 : (1 - up) * .05; const br = Math.sin(U.uTime.value * 1.3 + d.i) * .02;
    n.neck.rotation.x = mix(2.02, run ? .5 : .05, up) + br + (run ? Math.sin(p + 1) * .08 : 0); n.neck.rotation.y = damp(n.neck.rotation.y, o.look || 0, 6, dt); n.head.rotation.x = mix(-.95, run ? -.25 : .12, up) - br + (up < .3 ? Math.sin(U.uTime.value * 5 + d.i * 2) * .06 : 0); n.head.rotation.z = Math.sin(U.uTime.value * .7 + d.i * 3) * .05 * up;
  },
  sync() { const c = { body: 0, neck: 0, head: 0, antler: 0, up: 0, lo: 0, tack: 0 }, M_ = this.mesh; for (const d of this.list) { if (d.gone) continue; d.root.scale.setScalar(d.s); d.root.updateMatrixWorld(true); const n = d.n, put = (k, o) => { M_[k].setMatrixAt(c[k], o.matrixWorld); if (M_[k].instanceColor) M_[k].setColorAt(c[k], d.col); c[k]++; }; put('body', n.body); put('neck', n.neck); put('head', n.head); put('antler', n.head); for (let i = 0; i < 4; i++) { put('up', n.up[i]); put('lo', n.lo[i]); } if (d.tackS > .01) { n.tack.scale.setScalar(d.tackS); n.tack.updateMatrixWorld(true); put('tack', n.tack); } } for (const k in M_) { M_[k].count = c[k]; M_[k].instanceMatrix.needsUpdate = true; if (M_[k].instanceColor) M_[k].instanceColor.needsUpdate = true; } },
  to(sc) { for (const k in this.mesh) sc.add(this.mesh[k]); }
};

/* ---------- push sled, logs, sleigh, presents ---------- */
function makeSled() {
  const g = new T.Group(), b = new Batch(); for (const s of [-1, 1]) { b.add('woodIn', tube([V(s * .33, .05, -.75), V(s * .33, .045, 0), V(s * .33, .05, .62), V(s * .33, .16, .86), V(s * .33, .34, .92)], .034, 16, 7), null, 0xa87343); for (const z of [-.5, 0, .5]) b.add('woodIn', cyl(.026, .026, .2, 6), mat4(s * .33, .15, z), 0x8a5c34); b.add('woodIn', tube([V(s * .3, .24, -.55), V(s * .3, .6, -.78), V(s * .28, .93, -.9)], .028, 8, 6), null, 0xa87343); }
  for (let i = 0; i < 6; i++) b.add('woodIn', rbox(.78, .045, .19, .015), mat4(0, .27, -.56 + i * .23), 0xb98350); b.add('woodIn', cyl(.03, .03, .66, 7), mat4(0, .94, -.9, 0, 0, Math.PI / 2), 0xc79160); b.add('woodIn', cyl(.026, .026, .7, 6), mat4(0, .34, .92, 0, 0, Math.PI / 2), 0xa87343); b.build(g); return g;
}
const SLED_SLOT = i => [(-.27 + (i % 4) * .18), .38 + (i >> 2) * .165, ((i * 7) % 5 - 2) * .02];
const PILE_SLOT = i => [PILE.x + .02 + (i % 14) * .235 + ((i / 14 | 0) % 2) * .05, groundH(PILE.x + 1.5, PILE.z) + .2 + (i / 14 | 0) * .2, PILE.z + ((i * 7) % 5 - 2) * .02];
const logGeo = () => { const b = new Batch(); b.add('wood', cyl(.1, .096, .86, 9), mat4(0, 0, 0, Math.PI / 2, 0, 0), 0x74512f); for (const s of [-1, 1]) { b.add('wood', cyl(.088, .088, .012, 9), mat4(0, 0, s * .432, Math.PI / 2, 0, 0), 0xf0c78c); b.add('wood', cyl(.045, .045, .014, 8), mat4(0, 0, s * .434, Math.PI / 2, 0, 0), 0xc9965c); } return b.geo('wood'); };

class Sleigh { // faces +z. Pieces appear as wood arrives.
  constructor() {
    const root = this.root = new T.Group(), P = this.pieces = []; const piece = (th, fn) => { const g = G3(root), b = new Batch(); fn(b); const o = b.build(g); for (const k in o) if (k === 'sleigh' || k === 'gold') o[k].castShadow = true; g.userData = { th, t: 0 }; P.push(g); };
    const run = s => b => { b.add('sleigh', tube([V(s * .56, .09, -1.5), V(s * .56, .07, 0), V(s * .56, .08, 1.35), V(s * .56, .26, 1.85), V(s * .56, .62, 1.98), V(s * .56, .84, 1.78), V(s * .56, .72, 1.6)], .046, 30, 8), null, 0xffffff); b.add('gold', tube([V(s * .56, .03, -1.52), V(s * .56, .012, 0), V(s * .56, .02, 1.36), V(s * .56, .22, 1.9)], .024, 18, 6), null, 0xe2aa45); b.add('gold', ball(.075, 10), mat4(s * .56, .7, 1.62), 0xf0c060); };
    const side = s => b => { const h = new T.Shape(); h.moveTo(-1.2, .46); h.bezierCurveTo(-1.42, .8, -1.36, 1.2, -1.62, 1.62); h.bezierCurveTo(-1.3, 1.62, -1.12, 1.36, -.86, 1.18); h.bezierCurveTo(-.5, .95, .2, .86, .72, 1.0); h.bezierCurveTo(1.05, 1.1, 1.2, 1.3, 1.42, 1.46); h.bezierCurveTo(1.6, 1.2, 1.42, .72, 1.12, .46); h.closePath(); const g = new T.ExtrudeGeometry(h, { depth: .05, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1, curveSegments: 14 }); b.add('sleigh', g, mat4(s * .66 + .025, 0, 0, 0, -Math.PI / 2, 0, 1, 1, 1).multiply(mat4(0, 0, 0, 0, Math.PI, 0)).multiply(mat4(0, 0, 0, 0, Math.PI, 0)), 0xffffff);
      const top = [[-1.62, 1.62], [-1.3, 1.56], [-1.05, 1.3], [-.78, 1.12], [-.3, .95], [.3, .92], [.72, 1.0], [1.08, 1.15], [1.42, 1.47]].map(p => V(s * .67, p[1] + .02, p[0])); b.add('gold', tube(top, .032, 30, 7), null, 0xeab54e); b.add('gold', ball(.07, 10), mat4(s * .67, 1.67, -1.64), 0xf0c060); b.add('gold', ball(.06, 10), mat4(s * .67, 1.52, 1.45), 0xf0c060); const sc = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU * 1.4, r = .23 * (1 - i / 19); sc.push(V(s * .7, .78 + Math.sin(a) * r, .15 + Math.cos(a) * r)); } b.add('gold', tube(sc, .017, 34, 5), null, 0xeab54e); const s2 = sc.map(p => V(p.x, p.y, -.5 - (p.z - .15))); b.add('gold', tube(s2, .017, 34, 5), null, 0xeab54e); };
    piece(4, run(1)); piece(8, run(-1)); piece(14, b => { for (const s of [-1, 1]) for (const z of [-1, 0, 1]) { b.add('sleigh', tube([V(s * .56, .1, z), V(s * .5, .28, z + .05), V(s * .56, .46, z)], .036, 8, 6), null, 0xffffff); } for (const z of [-1, 0, 1]) b.add('sleigh', cyl(.034, .034, 1.1, 7), mat4(0, .36, z, 0, 0, Math.PI / 2), 0xffffff); });
    piece(20, b => { for (let i = 0; i < 8; i++) b.add('sleigh', rbox(1.3, .06, .27, .015), mat4(0, .49, -1.0 + i * .285), 0xffffff); }); piece(27, side(1)); piece(33, side(-1)); piece(37, b => { b.add('sleigh', rbox(1.28, 1.05, .07, .03), mat4(0, 1.0, -1.33, -.22, 0, 0), 0xffffff); b.add('gold', starGeo(.26, .08), mat4(0, 1.1, -1.41, -.22, Math.PI, 0), 0xeab54e); b.add('gold', tube([V(-.64, 1.5, -1.46), V(0, 1.66, -1.5), V(.64, 1.5, -1.46)], .034, 12, 7), null, 0xeab54e); });
    piece(41, b => { b.add('sleigh', rbox(1.26, .34, .5, .03), mat4(0, .67, -.12), 0xffffff); b.add('coat', rbox(1.22, .16, .56, .07), mat4(0, .9, -.12), 0x2f5a3a); b.add('coat', rbox(1.22, .5, .14, .06), mat4(0, 1.16, -.4, -.18, 0, 0), 0x2f5a3a); b.add('sleigh', rbox(1.26, .52, .06, .03), mat4(0, .74, 1.1, .5, 0, 0), 0xffffff); });
    piece(45, b => { for (const s of [-1, 1]) b.add('gold', tube([V(s * .5, .95, 1.25), V(s * .4, 1.35, 1.6), V(s * .2, 1.6, 1.62), V(s * .08, 1.5, 1.45), V(s * .16, 1.36, 1.5)], .03, 18, 7), null, 0xeab54e); b.add('gold', starGeo(.17, .07), mat4(0, 1.62, 1.62), 0xf5cf66); lantern(b, .74, 1.12, 1.42, .9); lantern(b, -.74, 1.12, 1.42, .9); });
    piece(48, b => { for (const s of [-1, 1]) { b.add('sleigh', tube([V(s * .4, .34, 1.3), V(s * .3, .5, 2.0), V(s * .06, .72, 2.7)], .036, 12, 7), null, 0xffffff); for (let i = 0; i < 5; i++) b.add('gold', ball(.045, 9), mat4(s * .7, 1.0 + Math.abs(i - 2) * .06, -.7 + i * .35), 0xf3c25a); } });
    this.sack = G3(root, 0, .55, -.86); { const b = new Batch(); b.add('leatherS', lumpy(loft([[0, 0, 0, .3, .28], [0, .16, 0, .48, .42], [0, .42, 0, .5, .44], [0, .7, .02, .38, .34], [0, .92, .04, .2, .18], [0, 1.0, .05, .26, .24]], 18), .16, 4), null, 0xffffff); M.leatherS = M.leatherS || painted(new T.MeshLambertMaterial({ map: TX.cloth, bumpMap: TX.cloth, bumpScale: 1, color: 0xa77a48, vertexColors: true }), { rim: .7, hue: .2, tint: .05 }); b.build(this.sack); [[.05, 1.02, .05, .3, 0], [-.22, .98, .02, .24, 1], [.26, .95, -.02, .22, 2], [.02, 1.0, -.2, .2, 1]].forEach(([x, y, z, s, k], i) => { const m = present(k); m.position.set(x, y, z); m.scale.setScalar(s / .34); m.rotation.set(.2 * i, i, .15); this.sack.add(m); }); } this.sack.scale.setScalar(.001);
  }
  step(dt, logs) { const n = this.pieces.length; let hit = 0; for (const p of this.pieces) { const u = p.userData, was = u.t; if (logs >= u.th) u.t = Math.min(1, u.t + dt * 1.6); else u.t = 0; if (was === 0 && u.t > 0) hit++; p.scale.setScalar(Math.max(.001, spring(u.t))); p.visible = u.t > 0; } return hit; }
}
const GIFT_COL = [[0xc8161c, 0xf3c050], [0x1d7a48, 0xf4ead2], [0x2d5fae, 0xf3c050], [0xf0e6cf, 0xc8161c], [0x8a3fa0, 0xf6d77a]], giftGeo = [];
function present(k) { if (!M.gift) M.gift = painted(new T.MeshPhongMaterial({ vertexColors: true, specular: 0x777777, shininess: 40 }), { rim: .8, hue: .2, tint: 0, fGlow: 'outgoingLight += diffuseColor.rgb * (.12 + uFly * .4);' }); k %= GIFT_COL.length; if (!giftGeo[k]) { const [a, c] = GIFT_COL[k], b = new Batch(), s = .34; b.add('gift', rbox(s, s * .82, s, .02), null, a); b.add('gift', rbox(s * 1.03, s * .85, s * .2, .01), null, c); b.add('gift', rbox(s * .2, s * .85, s * 1.03, .01), null, c); for (const q of [-1, 1]) b.add('gift', new T.TorusGeometry(s * .17, s * .05, 6, 12), mat4(q * s * .17, s * .5, 0, 0, 0, q * .5, 1, .8, 1), c); giftGeo[k] = b.geo('gift'); } const m = new T.Mesh(giftGeo[k], M.gift); m.castShadow = true; return m; }

/* ---------- 5. The sky, and the snowbound village he flies over ---------- */
const Sky = {
  make() {
    this.u = { uTime: U.uTime, uTrip: U.uTrip, uGent: U.uGent, uFly: U.uFly, uSnow: U.uSnow, uNoise: U.uNoise, uFwd: { value: V(0, 0, 1) }, uMoon: { value: V(-.4, .35, -.85).normalize() }, uMoonS: { value: .0014 } };
    this.mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: this.u, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform float uTime, uTrip, uGent, uFly, uSnow, uMoonS; uniform vec3 uFwd, uMoon; uniform sampler2D uNoise; vec3 pal(float t){ return .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); }
      void main(){ vec3 n = normalize(d); float h = max(n.y, 0.), hh = smoothstep(-.05, .6, n.y);
        vec3 au = mix(vec3(1.05, .62, .26), vec3(.42, .5, .52), smoothstep(0., .5, h)), ni = mix(vec3(.045, .085, .23), vec3(.006, .012, .05), hh); vec3 c = mix(au, ni, smoothstep(.15, .85, uSnow)); float night = smoothstep(.6, 1., uSnow);
        vec2 uv = n.xz / (h + .28); float cl = texture2D(uNoise, uv * .12 + uTime * .0012).g * .6 + texture2D(uNoise, uv * .31).b * .4; c += mix(vec3(.3, .2, .1), vec3(.06, .09, .17), night) * smoothstep(.45, .75, cl) * smoothstep(-.02, .1, n.y);
        float st = texture2D(uNoise, uv * 1.7).r; c += step(.9962, st) * night * smoothstep(.03, .25, h) * (1.2 + .5 * sin(uTime * 2. + st * 900.)) * mix(vec3(1.), pal(st * 60.) * 1.6, uTrip * uGent);
        // aurora in long folded curtains
        float fold = texture2D(uNoise, vec2(atan(n.x, n.z) * .55, uTime * .006)).g * 1.4 + atan(n.x, n.z) * .8; float ray = texture2D(uNoise, vec2(fold * 1.3, uTime * .012)).b * .65 + texture2D(uNoise, vec2(fold * 5., .3 + uTime * .02)).b * .35; float cu = smoothstep(.36, .8, ray) * smoothstep(.03, .2, n.y) * smoothstep(1.05, .25, n.y); float kA = smoothstep(.3, 1., uTrip) * night; c += mix(vec3(.08, .85, .42), pal(fold * .45 + n.y * 1.3 + uTime * .05), .3 + .6 * uTrip * uGent) * cu * kA * .8;
        // in flight the whole sky draws together into a tunnel of light ahead of him
        if (uFly > .01) { float ca = clamp(dot(n, uFwd), -1., 1.), r = acos(ca); vec3 sx = normalize(cross(vec3(0., 1., 0.), uFwd)), sy = cross(uFwd, sx); float a = atan(dot(n, sy), dot(n, sx)); float z = .55 / (r + .12); float w = texture2D(uNoise, vec2(a / 6.2832 * 2., z * .12 - uTime * .035)).g + texture2D(uNoise, vec2(a / 6.2832 * 3., z * .3 - uTime * .07)).b * .6; float bands = .5 + .5 * sin(z * 5.5 - uTime * 1.25 + w * 6. + a * 3.); vec3 tc = pal(z * .16 - uTime * .045 + a / 6.2832 + w * .35); c = mix(c, c * .6 + tc * pow(bands, 2.) * (.12 + 1.1 * smoothstep(.12, .62, r)) * (.5 + .8 * w), uFly * mix(.3, .8, uGent) * smoothstep(-.12, .2, n.y)); }
        float md = 1. - dot(n, uMoon); float ds = smoothstep(uMoonS, uMoonS * .965, md); vec3 mx = normalize(cross(vec3(0., 1., 0.), uMoon)), my = cross(uMoon, mx); vec2 mp = vec2(dot(n, mx), dot(n, my)) / sqrt(2. * uMoonS); float cr = texture2D(uNoise, mp * .23 + .4).g * .7 + texture2D(uNoise, mp * .6).b * .3; float cr2 = texture2D(uNoise, mp * .11 + .13).g; vec3 mc = mix(vec3(.38, .35, .3), vec3(1.0, .92, .68), smoothstep(.36, .6, cr * .6 + cr2 * .45)) * (.85 + .3 * texture2D(uNoise, mp * 1.4).b) * (1. - .3 * dot(mp, mp)); c = mix(c, mc, ds * night); c += vec3(.5, .5, .62) * exp(-max(md - uMoonS, 0.) / (uMoonS * 1.1 + .002)) * .38 * night * (1. - ds);
        gl_FragColor = vec4(c, 1.); }` });
    const mk = () => { const m = new T.Mesh(this.geo || (this.geo = new T.SphereGeometry(10, 40, 24)), this.mat); m.renderOrder = -10; m.frustumCulled = false; return m; }; forest.scene.add(mk()); village.scene.add(mk());
  }
};

/* The course: a closed winding loop just above the roofs. s is distance along it, lat is how far right of it. */
const course = { P: [], N: 1500, L: 0,
  init() { const n = this.N; let L = 0; for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = 125 + 14 * Math.sin(6 * a + .4), p = { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 10.6 + 1 * Math.sin(3 * a) + .6 * Math.sin(5 * a + 1) }; if (i) { const q = this.P[i - 1]; L += Math.hypot(p.x - q.x, p.z - q.z); } p.s = L; this.P.push(p); } this.L = L; },
  at(s, o) { const L = this.L, n = this.N; s = (s % L + L) % L; let i = Math.min(n - 1, s / L * n | 0); while (i > 0 && this.P[i].s > s) i--; while (i < n - 1 && this.P[i + 1].s < s) i++; const a = this.P[i], b = this.P[i + 1], t = (s - a.s) / (b.s - a.s || 1), h = Math.hypot(b.x - a.x, b.z - a.z) || 1; o = o || {}; o.x = mix(a.x, b.x, t); o.y = mix(a.y, b.y, t); o.z = mix(a.z, b.z, t); const c = this.P[(i + 6) % n], e = this.P[(i - 5 + n) % n], q = Math.hypot(c.x - e.x, c.z - e.z) || 1; o.tx = (c.x - e.x) / q; o.tz = (c.z - e.z) / q; o.rx = -o.tz; o.rz = o.tx; return o; }
};
const SEG = 8, segL = () => course.L / SEG;
/* Between the runs of houses the rail climbs a hill of air and dives off it. */
function hump(s) { const u = ((s / segL()) % 1 + 1) % 1, q = (u > .5 ? u - .74 : u + .26) / .29; return q <= 0 || q >= 1 ? 0 : 9 * Math.pow(Math.sin(q * Math.PI), 1.7); }
const vilH = (x, z) => { const r = Math.hypot(x, z), d = Math.abs(r - 125); return (fbm(x * .02 + 9, z * .02 + 3, 3) - .45) * 16 * sstep(22, 60, d) + sstep(175, 230, r) * 14; };

const village = { scene: null, houses: [], obst: [], lit: 0 };
function buildVillage() {
  course.init(); const S = village, sc = S.scene = new T.Scene(), L = course.L, N = TUNE.houses;
  const vmask = canvasTex(1024, 1024, (g, w) => { const X = x => (x + 190) / 380 * w; g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(210,0,0,.9)'; g.lineWidth = 9; g.lineJoin = 'round'; g.filter = 'blur(2px)'; g.beginPath(); for (let i = 0; i <= 300; i++) { const p = course.at(i / 300 * L), o = Math.sin(i * .35) * 3; g[i ? 'lineTo' : 'moveTo'](X(p.x + p.rx * o), X(p.z + p.rz * o)); } g.stroke(); g.fillStyle = 'rgba(0,230,0,1)'; g.beginPath(); g.ellipse(X(30), X(18), 72, 48, .4, 0, TAU); g.fill(); g.beginPath(); g.ellipse(X(-52), X(-40), 40, 62, .7, 0, TAU); g.fill(); g.filter = 'none'; }, { data: true, clamp: true });
  const base = groundOpts('0.', '.06'), vg = painted(new T.MeshLambertMaterial(), { rim: .1, tint: .12, hue: .42, fHead: base.fHead + ' uniform sampler2D uVM;', uniforms: { uVM: { value: vmask } }, fGlow: base.fGlow,
    fColor: `{ vec4 m_ = texture2D(uVM, (vWP.xz + 190.) / 380.); float n_ = texture2D(uNoise, vWP.xz * .035).g, n2_ = texture2D(uNoise, vWP.xz * .19).b; vec3 s_ = mix(vec3(.5, .62, .9), vec3(.74, .82, .97), n_ * .6 + n2_ * .4); s_ = mix(s_, vec3(.42, .5, .72), smoothstep(.3, .7, m_.r + (n2_ - .5) * .3) * .75); s_ = mix(s_, mix(vec3(.2, .36, .56), vec3(.6, .76, .9), n2_), smoothstep(.4, .6, m_.g)); float g_ = texture2D(uNoise, vWP.xz * .9).r * texture2D(uNoise, vWP.xz * .57 + .5).r; s_ += step(.94, g_) * (.5 + .5 * sin(uTime * 2.4 + g_ * 400.)) * .8; diffuseColor.rgb = s_; }` });
  { const g = new T.PlaneGeometry(520, 520, 150, 150); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, vilH(p.getX(i), p.getZ(i))); g.computeVertexNormals(); sc.add(new T.Mesh(g, vg)); }

  const lam = (o, p) => painted(new T.MeshLambertMaterial({ vertexColors: true, ...o }), p), pho_ = (o, p) => painted(new T.MeshPhongMaterial({ vertexColors: true, ...o }), p), LIT = 'attribute float aLit; varying float vLit;';
  M.vwall = lam({}, { snow: .95, tint: .1, hue: .35 }); M.vwallL = lam({}, { vHead: 'attribute float aLit;', vBody: 'transformed *= aLit;' }); M.vroof = lam({}, { snow: 0, tint: .15, hue: .5, rim: .5, fGlow: '{ vec3 cp_ = pal(vWP.x * .022 + vWP.z * .017 + vWP.y * .06 - uTime * .09); float b_ = .5 + .5 * sin(vWP.y * 3.2 - uTime * 1.5); outgoingLight = mix(outgoingLight, outgoingLight * (.35 + 1.5 * cp_) + cp_ * .1 * b_, uFly * mix(.25, .8, uGent)); }' });
  M.pane = lam({}, { vHead: LIT, vBody: 'vLit = aLit;', fHead: 'varying float vLit;', rim: 0, hue: .15, tint: 0, fGlow: 'outgoingLight = mix(vec3(.02, .035, .09), diffuseColor.rgb * vec3(2.7, 1.45, .5) * (.9 + .1 * sin(uTime * 5. + vWP.x)), clamp(vLit, 0., 1.));' });
  M.vdress = lam({ map: TX.fir, normalMap: TX.fir_n, side: T.DoubleSide }, { leafy: 1, vHead: 'attribute float aLit;', vBody: 'transformed *= aLit;', snow: .7, rim: .2, fNormal: 'normal = normalize(vNormal);' }); M.vbulb = lam({}, { vHead: 'attribute float aLit;', vBody: 'transformed *= aLit;', rim: 0, hue: .4, tint: 0, fGlow: 'outgoingLight = diffuseColor.rgb * (1. + .25 * sin(uTime * 3. + vWP.x * 5. + vWP.y * 7.));' });

  M.star = painted(new T.MeshLambertMaterial({ vertexColors: true }), { rim: 0, fGlow: 'outgoingLight = mix(vec3(2.6, 1.7, .5), pal(vWP.x * .05 + vWP.z * .05 + uTime * .2) * 2.2, .35 * uGent) * (.75 + .25 * sin(uTime * 6. + vWP.x));', hue: 0, tint: 0, wave: 0 }); M.garl = lam({ map: TX.fir, normalMap: TX.fir_n, side: T.DoubleSide }, { leafy: 1, rim: .3, fNormal: 'normal = normalize(vNormal);' }); M.bigA = pho_({ specular: 0xffe0d0, shininess: 90 }, { rim: .7, hue: .25, tint: .04, fGlow: 'outgoingLight += diffuseColor.rgb * (.55 + .35 * sin(uTime * 1.7 + vWP.x * .3));' });

  // four house shapes, ridge along z, snow thick on the roof
  const styles = [{ w: 4.6, d: 5.6, h: 2.7, r: 3.5, wall: 0xe9d9b8, cx: 1.0, cz: 1.3 }, { w: 5, d: 5, h: 2.5, r: 3.9, wall: 0xd9b088, cx: -1.1, cz: -.9 }, { w: 4.3, d: 6.2, h: 3.1, r: 3.2, wall: 0xc98d78, cx: .9, cz: -1.6 }, { w: 4.8, d: 5.2, h: 2.8, r: 3.6, wall: 0xb9c0a0, cx: -1, cz: 1.2 }];
  const geos = styles.map(o => {
    const B = new Batch(), { w, d, h, r } = o, tw = .15, dk = 0x4c3322; const gable = new T.Shape(); gable.moveTo(-w / 2, 0); gable.lineTo(w / 2, 0); gable.lineTo(w / 2, h); gable.lineTo(0, h + r * .97); gable.lineTo(-w / 2, h); gable.closePath(); const g = new T.ExtrudeGeometry(gable, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); B.add('vwall', g, null, o.wall); B.add('vwall', rbox(w + .3, .5, d + .3, .06), mat4(0, .2, 0), 0x7d776e);
    for (const z of [-d / 2 - .02, d / 2 + .02]) { for (const x of [-w / 2 + .08, -w / 6, w / 6, w / 2 - .08]) B.add('vwall', box(tw, h, .1), mat4(x, h / 2, z), dk); for (const y of [.5, h * .55, h]) B.add('vwall', box(w, tw, .1), mat4(0, y, z), dk); for (const s of [-1, 1]) B.add('vwall', box(tw, h * .55, .08), mat4(s * w / 3, h * .76, z, 0, 0, s * .6), dk); B.add('vwall', box(tw, r * .8, .1), mat4(0, h + r * .4, z), dk); B.add('vwall', box(w * .5, tw, .1), mat4(0, h + r * .42, z), dk); }
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) B.add('vwall', box(.1, h, tw), mat4(s * (w / 2 + .02), h / 2, -d / 2 + .1 + i * (d - .2) / 3), dk); const a = Math.atan2(r, w / 2), l = Math.hypot(r, w / 2) + .75, sl = new T.BoxGeometry(l, .16, d + 1.1); const mx = s * (w / 4 + .22), my = h + r / 2 - .26; B.add('vwall', sl, mat4(mx, my, 0, 0, 0, -s * a), 0x5b3d2a); const sn = rbox(l + .12, .42, d + 1.2, .18), p = sn.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + (vnoise(p.getX(i) * 1.3 + 9, p.getZ(i) * 1.1 + s) - .4) * .24); B.add('vroof', sn, mat4(mx + s * Math.sin(a) * .22, my + Math.cos(a) * .24, 0, 0, 0, -s * a), 0xeaf2ff); for (let i = 0; i < 9; i++) B.add('vroof', cone(.045, R(.22, .6), 5), mat4(s * (w / 2 + .58), h - .72, -d / 2 + i * d / 8, Math.PI, 0, 0), 0xcfe2f8); }
    B.add('vroof', new T.CapsuleGeometry(.24, d + .7, 3, 8), mat4(0, h + r + .16, 0, Math.PI / 2, 0, 0), 0xf2f7ff);
    const win = (x, y, z, ry, s = 1) => { const m = mat4(x, y, z, 0, ry, 0, s), at = (g, q, c, k = 'vwall') => B.add(k, g, m.clone().multiply(q), c); at(new T.PlaneGeometry(.62, .78), mat4(0, 0, .07), [0xffffff, 1], 'pane'); for (const q of [-1, 1]) { at(box(.08, .94, .1), mat4(q * .35, 0, .06), 0xf0e6d0); at(box(.34, .88, .06), mat4(q * .57, 0, .06), 0x37614e); } for (const q of [-1, 0, 1]) at(box(.74, .06, .1), mat4(0, q * .43, .07), 0xf0e6d0); at(box(.05, .8, .09), mat4(0, 0, .07), 0xf0e6d0); at(box(.9, .14, .26), mat4(0, -.5, .13), 0xeaf2ff, 'vroof'); };
    for (const [z, ry] of [[d / 2 + .05, 0], [-d / 2 - .05, Math.PI]]) { win(-w * .31, h * .57, z, ry); win(w * .31, h * .57, z, ry); win(0, h + r * .26, z, ry, .85); } for (const s of [-1, 1]) for (const z of [-d * .26, d * .26]) win(s * (w / 2 + .05), h * .56, z, s * Math.PI / 2);
    B.add('vwall', rbox(.96, 1.75, .12, .03), mat4(0, .95, d / 2 + .05), 0x7b2f22); B.add('vwall', rbox(1.5, .12, .7, .03), mat4(0, .1, d / 2 + .4), 0x8b8379); B.add('vroof', rbox(1.6, .16, .8, .07), mat4(0, 2.02, d / 2 + .28, .25, 0, 0), 0xeaf2ff);
    const cy = h + r + 1.05; B.add('vwall', rbox(.95, r + 1.2, .95, .05, .02), mat4(o.cx, cy - (r + 1.2) / 2, o.cz), 0x8f5a44); B.add('vwall', rbox(1.12, .16, 1.12, .04), mat4(o.cx, cy - .04, o.cz), 0x6f665e); for (const [x, z, a] of [[0, .5, 0], [0, -.5, 0], [.5, 0, 1], [-.5, 0, 1]]) B.add('vroof', rbox(1.2, .24, .22, .09), mat4(o.cx + x, cy + .12, o.cz + z, 0, a * Math.PI / 2, 0), 0xf4f8ff); B.add('vwall', rbox(.72, .04, .72, .01), mat4(o.cx, cy + .02, o.cz), 0x120c0a); o.top = V(o.cx, cy + .2, o.cz);
    // what appears when a present lands: wreath, swags of light, a dressed tree at the door
    const D = new Batch(); const tips = spruce(D, 0, 0, 0, 3.1, { tiers: 6, full: 8, w: .37, low: .04, lite: 1 }); const bulb = (x, y, z, s, c) => D.add('vbulb', new T.IcosahedronGeometry(s, 0), mat4(x, y, z), [c, 1.5], { exact: 1 }); const cs = [0xff3a2a, 0xffc040, 0x3aa0ff, 0x4ae070, 0xff70d0, 0xfff0c0]; const tx = w / 2 + 1.7, tz = d / 2 + 1; const shift = (b, x, z) => { for (let i = 0; i < b.p.length; i += 3) { b.p[i] += x; b.p[i + 2] += z; } }; shift(D.b.fir, tx, tz); shift(D.b.bark, tx, tz); tips.forEach((t, i) => bulb(t[0] + tx, t[1], t[2] + tz, .085, cs[i % 6])); D.add('vbulb', starGeo(.4, .16), mat4(tx, 3.3, tz), [0xffd050, 2.4], { exact: 1 });
    for (const z of [d / 2 + .62, -d / 2 - .62]) for (const s of [-1, 1]) for (let i = 0; i <= 13; i++) { const t = i / 13; bulb(s * mix(0, w / 2 + .6, t), mix(h + r + .1, h - .62, t) - Math.abs(Math.sin(t * Math.PI * 3)) * .12, z, .075, cs[(i + (s > 0 ? 3 : 0)) % 6]); } for (const s of [-1, 1]) for (let i = 0; i <= 14; i++) bulb(s * (w / 2 + .66), h - .66 - Math.abs(Math.sin(i / 14 * Math.PI * 3)) * .15, mix(-d / 2 - .5, d / 2 + .5, i / 14), .07, cs[i % 6]);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, g = new T.PlaneGeometry(.3, .4), u = g.attributes.uv; for (let q = 0; q < 4; q++) u.setX(q, u.getX(q) * .49); D.add('fir', g, mat4(Math.cos(a) * .3, 1.35 + Math.sin(a) * .3, d / 2 + .16, 0, 0, a + R(-.4, .4)), 0xffffff, { uv: 1 }); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; bulb(Math.cos(a) * .3, 1.35 + Math.sin(a) * .3, d / 2 + .22, .05, 0xff3a2a); }
    return { B, D };
  });
  // set them along the course, never further apart sideways than he can steer
  let lat = 0; const per = styles.map(() => []); for (let i = 0; i < N; i++) { let nl; do nl = R(-6.2, 6.2); while (Math.abs(nl - lat) > 4.8 || Math.abs(nl - lat) < 1.6); const s = ((i / 5 | 0) + .10 + (i % 5) * .145 + R(-.008, .008)) * segL(); if (Math.abs(s - L * .14) < 17) nl = Math.abs(nl) * .5 + 1.5; lat = nl; const p = course.at(s), k = i % 4, ry = Math.atan2(p.tx, p.tz) + R(-.7, .7) + (R() < .5 ? Math.PI : 0), t = styles[k].top, c = Math.cos(ry), sn = Math.sin(ry); const ox = c * t.x + sn * t.z, oz = -sn * t.x + c * t.z, x = p.x + p.rx * lat - ox, z = p.z + p.rz * lat - oz, y = vilH(x, z) - .1; const h = { i, k, s, lat, x, z, y, ry, top: V(x + ox, y + t.y, z + oz), lit: 0, t: 0, j: per[k].length }; per[k].push(h); S.houses.push(h); }
  S.sets = styles.map((o, k) => { const L_ = per[k], a = new T.InstancedBufferAttribute(new Float32Array(L_.length), 1), ms = []; for (const b of [geos[k].B, geos[k].D]) for (const mt in b.b) { const g = b.geo(mt), m = inst(g, M[b === geos[k].D ? (mt === 'vbulb' ? 'vbulb' : mt === 'fir' ? 'vdress' : 'vwallL') : mt], L_.length, { cast: false, receive: false }); if (b === geos[k].D || mt === 'pane') g.setAttribute('aLit', a); L_.forEach((h, j) => m.setMatrixAt(j, mat4(h.x, h.y, h.z, 0, h.ry, 0))); sc.add(m); ms.push(m); } return { a, ms }; });

  S.obst = []; S.all = S.houses;

  // the church, and a forest round about that keeps clear of the lane
  { const s = L * .14, p = course.at(s), x = p.x - p.rx * 12.4, z = p.z - p.rz * 12.4, y = vilH(x, z); const B = new Batch(); B.top = mat4(x, y, z, 0, Math.atan2(p.tx, p.tz), 0); const st = 0xcfc3ae; B.add('vwall', rbox(3.8, 12, 3.8, .08), mat4(0, 6, 0), st); for (const yy of [3.6, 7.4, 11.8]) B.add('vwall', rbox(4.1, .3, 4.1, .06), mat4(0, yy, 0), 0x9c9180); B.add('vroof', new T.ConeGeometry(2.9, 8, 4, 1), mat4(0, 16, 0, 0, Math.PI / 4, 0), 0xe4eefc); B.add('gold', cyl(.05, .05, 1.5, 6), mat4(0, 20.5, 0), 0xf0c060); B.add('gold', starGeo(.55, .16), mat4(0, 21.4, 0), 0xf7cf63); for (const a of [0, 1, 2, 3]) { const q = a * Math.PI / 2; B.add('vwall', rbox(1.1, 2, .1, .04), mat4(Math.sin(q) * 1.92, 9.6, Math.cos(q) * 1.92, 0, q, 0), 0x3a2c24); B.add('gold', new T.TorusGeometry(.62, .07, 6, 24), mat4(Math.sin(q) * 1.95, 5.6, Math.cos(q) * 1.95, 0, q, 0), 0xe9b64c); B.add('glow', new T.CircleGeometry(.58, 20), mat4(Math.sin(q) * 1.93, 5.6, Math.cos(q) * 1.93, 0, q, 0), [0xffd690, 1.3]); } B.add('vwall', rbox(6.4, 5, 10, .08), mat4(-.2, 2.5, -6.6), st); for (const q of [-1, 1]) { B.add('vroof', rbox(5.2, .5, 10.8, .18), mat4(-.2 + q * 1.9, 6.7, -6.7, 0, 0, -q * .82), 0xeaf2ff); for (let i = 0; i < 4; i++) B.add('glow', rbox(.1, 1.9, .8, .04), mat4(-.2 + q * 3.2, 2.9, -3.2 - i * 2.2), [0xffb050, 1.5]); } B.build(sc); S.obst.push({ s, lat: -12.4, r: 3.5, top: 99, k: 'steeple' }); }
  { const src = [[5.4, 7, .32], [4.4, 6, .37]].map(([h, tiers, w]) => { const b = new Batch(); spruce(b, 0, 0, 0, h, { tiers, full: 7, w, lite: 1 }); return Object.keys(b.b).map(k => ({ geometry: b.geo(k), material: M[k] })); }), P = [[], []]; let t = 0; const want = PHONE ? 230 : 380; while (P[0].length + P[1].length < want && t++ < 6000) { const a = R(TAU), r = R(60, 205), x = Math.cos(a) * r, z = Math.sin(a) * r, w = Math.abs(r - (125 + 14 * Math.sin(6 * a + .4))); if (w < 15 || (w > 34 && R() < .4)) continue; if (S.houses.some(h => Math.hypot(h.x - x, h.z - z) < 6)) continue; P[t & 1].push([x, z, R(.9, 1.7)]); } P.forEach((l, i) => src[i].forEach(sm => { const m = inst(sm.geometry, sm.material, l.length, { cast: false, receive: false }); l.forEach(([x, z, k], j) => m.setMatrixAt(j, mat4(x, vilH(x, z) - .1, z, 0, j * 2.4, 0, k))); sc.add(m); })); }
  // garden fences, and lanterns on posts along the lane
  { const b = new Batch(); for (const x of [-1.2, -.4, .4, 1.2]) b.add('vwall', box(.12, 1, .1), mat4(x, .5, 0), 0x6a4c36); for (const y of [.4, .78]) b.add('vwall', box(2.9, .1, .07), mat4(0, y, .06), 0x7a5a42); b.add('vroof', box(3, .12, .16), mat4(0, .88, .06), 0xeaf2ff); const P = []; for (const h of S.houses) { const c = Math.cos(h.ry), q = Math.sin(h.ry), n = 3 + h.i % 3; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const lx = -5.2 + i * 2.95, lz = s * 6.4; if (R() < .3) continue; P.push([h.x + c * lx + q * lz, h.z - q * lx + c * lz, h.ry]); } } const g1 = b.geo('vwall'), g2 = b.geo('vroof'); for (const [g, k] of [[g1, 'vwall'], [g2, 'vroof']]) { const m = inst(g, M[k], P.length, { cast: false, receive: false }); P.forEach((p, i) => m.setMatrixAt(i, mat4(p[0], vilH(p[0], p[1]) - .05, p[1], 0, p[2], 0))); sc.add(m); }
    const l = new Batch(); l.add('vwall', cyl(.07, .05, 2.5, 6), mat4(0, 1.25, 0), 0x3d2c22); l.add('vwall', cone(.3, .24, 6), mat4(0, 2.88, 0), 0x2a2624); l.add('vroof', mound3(.3, .16), mat4(0, 2.92, 0), 0xf2f7ff); l.add('glow', cyl(.13, .16, .34, 6), mat4(0, 2.6, 0), [0xffa040, 2.3], { exact: 1 }); const Q = []; for (let i = 0; i < 40; i++) { const s = (i + .5) / 40 * L, p = course.at(s), o = Math.sin(i / 40 * 300 * .35) * 3 + (i % 2 ? 2.8 : -2.8), x = p.x + p.rx * o, z = p.z + p.rz * o; if (S.houses.some(h => Math.hypot(h.x - x, h.z - z) < 4.6)) continue; Q.push([x, z]); } for (const k in l.b) { const m = inst(l.geo(k), M[k], Q.length, { cast: false, receive: false }); Q.forEach((p, i) => m.setMatrixAt(i, mat4(p[0], vilH(p[0], p[1]), p[1]))); sc.add(m); } }
  // the great tree lights when half the village is awake
  { const p = course.at(L * .64), x = p.x + p.rx * 15, z = p.z + p.rz * 15, b = new Batch(), tips = spruce(b, 0, 0, 0, 12, { tiers: 13, full: 13, w: .33, low: .06 }); const g = S.great = G3(sc, x, vilH(x, z), z); b.build(g, { cast: false }); const b2 = new Batch(); tips.forEach((t, i) => b2.add('glow', new T.IcosahedronGeometry(.19, 0), mat4(t[0], t[1], t[2]), [[0xff3a2a, 0xffc040, 0x3aa0ff, 0x4ae070, 0xff70d0, 0xfff0c0][i % 6], 2.2], { exact: 1 })); b2.add('glow', starGeo(1.2, .4), mat4(0, 12.6, 0), [0xffd050, 2.6], { exact: 1 }); S.greatL = G3(g); b2.build(S.greatL); S.greatL.visible = false; }
  // smoke in paisley ribbons
  { const n = N, sg = 26, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1, 3, sg); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const a = new Float32Array(n * 4); S.houses.forEach((h, i) => a.set([h.top.x, h.top.y, h.top.z, i * .37], i * 4)); g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: smallU(), vertexShader: SMALL_GLSL + 'attribute vec4 aP; varying vec2 vU; varying float vS; void main(){ vU = uv; vS = aP.w; float l = uv.y, a = l * 7.5 - uTime * .5 + aP.w * 9.; vec3 p = aP.xyz + vec3(cos(a) * l * l * 2.9 + l * 1.6, l * 9.5, sin(a) * l * l * 2.9); vec4 c = viewMatrix * vec4(p, 1.); float b = a * .5; c.xy += (uv.x - .5) * vec2(cos(b), sin(b) * .5 + .25) * mix(.35, 2.6, l); gl_Position = projectionMatrix * bend(c); }', fragmentShader: SMALL_GLSL + 'uniform sampler2D uNoise; varying vec2 vU; varying float vS; void main(){ float y = vU.y * 5.5 - uTime * .28 + vS; float id = floor(y); vec2 q = vec2(vU.x * 2. - 1., fract(y) * 2. - 1.); float s = mod(id, 2.) < .5 ? 1. : -1.; q.x = q.x * s - .42 * q.y * abs(q.y) + .06; float d = length(vec2(q.x * 1.25, (q.y + .18) * .95)) * (1. + .75 * max(q.y, 0.)); float rings = .5 + .5 * cos(d * 21. - uTime * 1.1); float in_ = smoothstep(.78, .7, d); vec3 c = pal(d * .7 + id * .17 + vS + uTime * .06); vec3 bg = pal(vS + vU.y * .8 - uTime * .05 + .5) * .5; vec3 col = mix(bg, mix(c * .45, c * 1.5, rings), in_); float al = smoothstep(0., .08, vU.y) * pow(max(1. - vU.y, 0.), .8) * smoothstep(0., .22, vU.x) * smoothstep(1., .78, vU.x) * mix(.4, .72, uGent); gl_FragColor = vec4(mix(vec3(.5, .54, .66), col, .3 + .7 * uTrip * uGent), al); }' })); m.frustumCulled = false; m.renderOrder = 7; sc.add(m); }
  // a soft beam and halo over every chimney still waiting, always drawn on top, so he can see what he is aiming at
  { const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const a = new Float32Array(CHIMNEYS * 4); S.all.forEach((h, i) => a.set([h.top.x, h.top.y, h.top.z, 1], i * 4)); S.beamA = new T.InstancedBufferAttribute(a, 4); g.setAttribute('aP', S.beamA); g.instanceCount = CHIMNEYS; const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: smallU({ uFar: { value: 85 } }), vertexShader: SMALL_GLSL + 'attribute vec4 aP; uniform float uFar; varying vec2 vU; varying float vA; void main(){ vU = uv; vec4 c = viewMatrix * vec4(aP.xyz, 1.); float z = -c.z; vA = aP.w * smoothstep(uFar, uFar * .55, z) * smoothstep(1.5, 5., z); vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); c.xyz += vec3(1., 0., 0.) * (uv.x - .5) * 3.2 + up * (uv.y * 11. - 1.6); gl_Position = projectionMatrix * bend(c); if (vA < .01) gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: SMALL_GLSL + 'varying vec2 vU; varying float vA; void main(){ vec2 h = vec2((vU.x - .5) * 3.2, vU.y * 11. - 1.6); float d = length(h * vec2(1., 1.5)); float ring = smoothstep(.22, .0, abs(d - 1.05 - .12 * sin(uTime * 2.2))) + .5 * smoothstep(1.2, 0., d); float beam = smoothstep(.55, 0., abs(h.x)) * smoothstep(0., .5, h.y) * pow(max(1. - vU.y, 0.), 1.6) * .75; gl_FragColor = vec4(vec3(1.5, .82, .16) * (ring + beam) * vA, 1.); }' })); m.frustumCulled = false; m.renderOrder = 20; sc.add(m); }
  // where a present dropped now would land
  { const m = S.aim = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: smallU({ uHot: { value: 0 } }), vertexShader: SMALL_GLSL + 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * bend(modelViewMatrix * vec4(position, 1.)); }', fragmentShader: SMALL_GLSL + 'uniform float uHot; varying vec2 vU; void main(){ vec2 p = vU * 2. - 1.; float d = length(p), a = atan(p.y, p.x) + uTime * .8; float r = smoothstep(.1, .03, abs(d - .82)) * mix(smoothstep(-.35, .1, sin(a * 8.)), 1., uHot) + smoothstep(.09, .03, abs(d - .32)) * uHot + smoothstep(.14, .06, d); vec3 c = mix(vec3(1.), vec3(1.6, 1.05, .25), uHot); gl_FragColor = vec4(c, clamp(r, 0., 1.) * mix(.62, 1., uHot)); }' })); m.rotation.x = -Math.PI / 2; m.scale.setScalar(4.2); m.frustumCulled = false; m.renderOrder = 21; sc.add(m); }
  const lc = document.createElement('canvas'); lc.width = lc.height = 256; S.lfc = lc.getContext('2d'); S.lf = new T.CanvasTexture(lc); S.lf.colorSpace = T.NoColorSpace; villageDark();
}
const mound3 = (r, h) => { const g = new T.SphereGeometry(1, 8, 5, 0, TAU, 0, Math.PI / 2); g.scale(r, h, r); return g; };
function villageDark() { const S = village, g = S.lfc; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); S.lf.needsUpdate = true; S.lit = 0; S.greatL.visible = false; for (const h of S.houses) { h.lit = 0; h.t = 0; S.sets[h.k].a.setX(h.j, 0); S.beamA.setW(h.i, 1); } S.sets.forEach(s => s.a.needsUpdate = true); S.beamA.needsUpdate = true; }
function wakeHouse(h) { const S = village, g = S.lfc; h.lit = 1; h.t = 0; S.lit++; S.beamA.setW(h.i, 0); S.beamA.needsUpdate = true; const X = (h.x + 190) / 380 * 256, Z = (h.z + 190) / 380 * 256, r = 9.5; g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(X, Z, 0, X, Z, r); q.addColorStop(0, 'rgb(190,0,0)'); q.addColorStop(.4, 'rgb(120,0,0)'); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.fillRect(X - r, Z - r, 2 * r, 2 * r); S.lf.needsUpdate = true; if (S.lit >= TUNE.houses / 2 && !S.greatL.visible) { S.greatL.visible = true; return true; } }
function stepVillage(dt) { for (const h of village.all) if (h.lit && h.t < 1) { h.t = Math.min(1, h.t + dt * .9); const a = village.sets[h.k].a; a.setX(h.j, spring(h.t)); a.needsUpdate = true; } }

/* ---------- 6. Sound: recorded voice, orchestra and effects, with bells he rings himself ---------- */
const CLIPS = {"voice":{"v0_0":[0.1,0.839],"v0_1":[1.059,3.012],"v0_2":[4.191,2.845],"v0_3":[7.156,3.452],"v0_4":[10.727,1.842],"v0_5":[12.69,2.429],"v0_6":[15.238,1.83],"v0_7":[17.188,2.176],"v0_8":[19.484,0.784],"v0_9":[20.388,1.266],"v0_10":[21.773,5.415],"v0_11":[27.309,1.509],"v1_0":[28.938,0.842],"v1_1":[29.899,3.501],"v1_2":[33.52,3.122],"v1_3":[36.762,3.007],"v1_4":[39.889,2.051],"v1_5":[42.059,3.314],"v1_6":[45.493,2.978],"v1_7":[48.591,2.949],"v1_8":[51.66,2.947],"v1_9":[54.727,2.683],"v2_0":[57.53,6.888],"v2_1":[64.538,5.21],"v2_2":[69.868,3.692],"v2_3":[73.679,4.133],"v2_4":[77.932,3.542],"v2_5":[81.594,2.876],"v2_6":[84.59,3.575],"v2_7":[88.285,5.152],"v2_8":[93.557,3.538],"v3_0":[97.214,4.55],"v3_1":[101.884,4.016],"v3_2":[106.02,2.991],"v3_3":[109.131,3.882],"v3_4":[113.133,3.662],"v3_5":[116.915,3.023],"v3_6":[120.058,3.188],"v3_7":[123.366,3.152],"v3_8":[126.638,2.965],"v3_9":[129.723,2.984],"vg_0":[132.827,0.58],"vg_1":[133.526,1.123],"vg_2":[134.769,2.495],"vg_3":[137.384,1.66],"vg_4":[139.164,1.725],"vg_5":[141.009,1.949],"v4_0":[143.079,2.568],"v4_1":[145.766,2.407],"v4_2":[148.293,1.796],"v4_3":[150.209,1.868],"v4_4":[152.197,2.039],"v4_5":[154.356,3.815],"v4_6":[158.292,2.905],"v4_7":[161.316,3.053],"v4_8":[164.489,3.695],"v4_9":[168.304,2.813],"v4_10":[171.237,2.986],"v4_11":[174.343,2.992],"v4_12":[177.455,3.52],"v4_13":[181.095,1.844],"v4_14":[183.059,2.485],"v4_15":[185.664,7.774]},"sfx":{"chop_0":[0.1,0.95],"chop_1":[1.17,0.95],"chop_2":[2.24,0.95],"chop_3":[3.31,1.036],"chop_4":[4.466,1.036],"chop_5":[5.621,1.036],"leaf_0":[6.777,0.46],"leaf_1":[7.357,0.46],"leaf_2":[7.937,0.46],"leaf_3":[8.517,0.46],"leaf_4":[9.097,0.46],"leaf_5":[9.677,0.46],"leaf_6":[10.257,0.46],"snow_0":[10.837,0.5],"snow_1":[11.457,0.5],"snow_2":[12.077,0.5],"snow_3":[12.697,0.5],"snow_4":[13.317,0.5],"snow_5":[13.937,0.5],"snow_6":[14.557,0.5],"bell_0":[15.177,0.85],"bell_1":[16.147,0.85],"bell_2":[17.117,0.85],"bell_3":[18.087,0.85],"bell_4":[19.057,0.85],"log_0":[20.027,0.5],"log_1":[20.647,0.5],"log_2":[21.267,0.34],"log_3":[21.727,0.34],"log_4":[22.187,0.34],"log_5":[22.647,0.34],"crack_0":[23.107,0.95],"crack_1":[24.177,0.95],"crack_2":[25.247,0.95],"fall_0":[26.317,3.18],"fall_1":[29.617,3.18],"pop_0":[32.917,1.68],"grunt_0":[34.717,1.4],"drop_0":[36.237,0.95],"thump_0":[37.307,0.5],"ding_0":[37.927,2.12],"squirrel_0":[40.167,0.85],"owl_0":[41.137,0.85],"got_0":[42.307,1.75],"gift_0":[44.537,1.09],"glass_0":[46.507,1.24],"chim_0":[48.167,1.966],"munch_0":[50.772,1.762],"shimmer_0":[52.654,2.387],"shimmer_1":[55.161,2.061],"bolt_0":[58.002,2.748],"rope_0":[61.231,0.825],"hammer_0":[62.176,2.532],"reward_0":[64.827,1.879],"reward_1":[66.826,1.594],"bonk_0":[68.541,0.471],"riser_0":[69.131,6.218],"church_0":[75.469,5.315],"stage_1":[80.905,3.829],"stage_2":[84.854,3.545],"stage_3":[88.519,3.667],"stage_4":[92.306,5.449]},"beds":{"autumn":[0.22,19.3],"winter":[20.12,17.3],"fire":[38.02,11.3],"wind":[49.92,11.3],"sled":[61.82,5.3],"sneak":[67.72,9.3]}};
/* His lines, in five clear stages: 0 a grumbling woodsman who never laughs, 1 merry, 2 maniacal, 3 the first ho ho hos, 4 Father Christmas. */
const LINES = {
  idle: [['v0_0', 'v0_1', 'v0_2', 'v0_3', 'v0_0'], ['v1_0', 'v1_2', 'v1_3', 'v1_8', 'v1_9'], ['v2_0', 'v2_1', 'v2_4', 'v2_7', 'v2_3'], ['v3_1', 'v3_2', 'v3_3', 'v3_0'], ['v4_0', 'v4_1', 'v4_2', 'v4_9', 'v4_14']],
  first: [['v0_5'], ['v1_4'], ['v2_6'], ['v3_6'], ['v4_2']],
  found: [['v0_4', 'v0_5', 'v0_0'], ['v1_4', 'v1_0'], ['v2_6', 'v2_0'], ['v3_6', 'v3_2'], ['v4_2', 'v4_3']],
  spy: [['v0_4'], ['v1_6'], ['v2_8', 'v2_2'], ['v3_8'], ['v4_0']],
  eat: [['v1_1'], ['v1_1', 'v1_8', 'v1_3', 'v1_2'], ['v2_2', 'v2_4', 'v2_1', 'v2_7'], ['v3_8', 'v3_3'], ['v4_0']],
  smell: [['v0_10']],
  timber: [['v0_6'], ['v1_5'], ['v2_5'], ['v3_5'], ['v4_7']],
  chain: [['v0_5'], ['v1_2'], ['v2_1', 'v2_7'], ['v3_3'], ['v4_9']],
  home: [['v0_9', 'v0_3'], ['v1_9', 'v1_0'], ['v2_6'], ['v3_2'], ['v4_3']],
  creep: [['v0_7'], ['v1_6'], ['v2_8', 'v2_3'], ['v3_9'], ['v4_12']],
  got: [['v0_8'], ['v1_7'], ['v2_6', 'v2_8'], ['v3_7'], ['v4_4']],
  lost: [['v0_11'], ['v0_11'], ['v2_3'], ['v3_0'], ['v4_9']],
  ride: [['v0_0'], ['v1_2'], ['v2_1'], ['v3_3'], ['v4_13']],
  // the moment he steps up a stage
  up1: [['v1_2']], up2: [['v2_0']], up3: [['v3_0']], up4: [['v4_5']], beard: [['v3_4']],
  fly: [['v4_6']], off: [['v4_7']], drop: [['v4_8', 'v4_11', 'v4_12']], bull: [['v4_10', 'v4_11', 'v4_2']], whee: [['v4_13', 'v4_7']], merry: [['v4_5']], last: [['v4_15']]
};
/* The music is seven old carols, arranged and recorded for the game (see _fliegenpilz/carols on the site's repo).
   end: where it loops, in seconds. ch: the chord from each moment on, so that every bell in the game can ring in tune with it. */
const CUES = [ // one for each stage, then the flight and the end
  { f: 'c0', g: 1.55, end: 65.455, name: 'O Tannenbaum', ch: '0.34:059 3.75:0269 4.43:27a 5.8:047a 7.16:059 11.93:0269 12.61:27a 13.98:047a 15.34:059 17.39:25a 18.07:059 18.75:047a 22.84:059 28.3:0269 28.98:27a 30.34:047a 31.7:059 36.48:0269 37.16:27a 38.52:047a 39.89:059 44.66:0269 45.34:27a 46.7:047a 48.07:059 50.11:25a 50.8:059 51.48:047a 55.57:059 61.02:0269 61.7:27a 63.07:047a 64.43:059' },
  { f: 'c1', g: 1.4, end: 65.455, name: 'Deck the Halls', ch: '0:059 2.73:047a 3.41:059 4.43:047a 4.77:059 8.18:047a 8.86:059 9.89:047a 10.23:059 10.91:047a 12.27:059 13.3:047 13.64:257b 13.98:047 14.32:257b 14.66:059 15:047 15.34:257b 15.68:047 16.36:059 19.09:25a 19.77:059 20.28:047a 20.45:059 20.8:047a 21.14:059 24.55:047a 25.23:059 26.25:047a 26.59:059 30:047a 30.68:059 31.7:047a 32.05:059 32.73:047a 34.09:059 35.11:047 35.45:257b 35.8:047 36.14:257b 36.48:059 36.82:047 37.16:257b 37.5:047 38.18:059 40.91:25a 41.59:059 42.1:047a 42.27:059 42.61:047a 42.95:059 46.36:047a 47.05:059 48.07:047a 48.41:059 51.82:047a 52.5:059 53.52:047a 53.86:059 54.55:047a 55.91:059 56.93:047 57.27:257b 57.61:047 57.95:257b 58.3:059 58.64:047 58.98:257b 59.32:047 60:059 62.73:25a 63.41:059 63.92:047a 64.09:059 64.43:047a 64.77:059' },
  { f: 'c2', g: 1.45, end: 63.297, name: 'Carol of the Bells', ch: '0:27a 9.89:37a 10.88:0269 11.87:27a 13.85:37a 14.84:0269 15.82:37a 16.81:25a 17.8:037 18.79:27a 19.78:37a 20.77:25a 21.76:037 22.75:27a 24.73:037 25.71:0269 26.7:27a 28.68:037 29.67:0269 30.66:27a 33.63:37a 34.62:0269 35.6:27a 37.58:37a 38.57:0269 39.56:37a 40.55:25a 41.54:037 42.53:27a 44.51:037 45.49:0269 46.48:27a 47.47:0269 51.43:27a 57.36:37a 58.35:0269 59.34:27a' },
  { f: 'c3', g: 1.4, end: 79.024, name: 'We Wish You a Merry Christmas', ch: '0.37:059 1.46:25a 2.56:257b 3.66:047 4.76:1479 5.85:259 6.95:25a 7.32:27a 7.68:047a 8.05:059 10.24:047 11.34:257b 12.44:047 13.54:059 14.63:047 15.73:25a 16.1:27a 16.46:047a 16.83:059 19.02:25a 20.12:257b 21.22:047 22.32:1479 23.41:259 24.51:25a 24.88:27a 25.24:047a 25.61:059 27.8:25a 28.9:257b 30:047 31.1:1479 32.2:259 33.29:25a 33.66:27a 34.02:047a 34.39:059 36.59:047 37.68:257b 38.78:047 39.88:059 40.98:047 42.07:25a 42.44:27a 42.8:047a 43.17:059 45.37:25a 46.46:257b 47.56:047 48.66:1479 49.76:259 50.85:25a 51.22:27a 51.59:047a 51.95:059 54.15:25a 55.24:257b 56.34:047 57.44:1479 58.54:259 59.63:25a 60:27a 60.37:047a 60.73:059 62.93:047 64.02:257b 65.12:047 66.22:059 67.32:047 68.41:25a 68.78:27a 69.15:047a 69.51:059 71.71:25a 72.8:257b 73.9:047 75:1479 76.1:259 77.2:25a 77.56:27a 77.93:047a 78.29:059' },
  { f: 'c4', g: 1.4, end: 75.294, name: 'Jingle Bells', ch: '0:27b 3.53:047 4.71:049 5.88:0269 8.24:27b 12.94:047 14.12:049 15.29:269 16.47:0269 17.65:27b 18.24:0269 18.82:27b 22.35:257b 23.53:047 24.71:27b 25.88:1479 27.06:0269 28.24:27b 31.76:257b 32.94:047 34.12:27b 35.29:0269 36.47:27b 41.18:047 42.35:049 43.53:0269 45.88:27b 50.59:047 51.76:049 52.94:269 54.12:0269 55.29:27b 55.88:0269 56.47:27b 60:257b 61.18:047 62.35:27b 63.53:1479 64.71:0269 65.88:27b 69.41:257b 70.59:047 71.76:27b 72.94:0269 74.12:27b' },
  { f: 'c5', g: 1.5, end: 114.127, name: 'Joy to the World, Angels We Have Heard on High, Jingle Bells', ch: '0:269 1.81:27b 2.07:269 2.59:1479 3.1:269 4.14:27b 5.17:149 6.21:269 13.45:1479 15.52:269 16.29:27b 16.55:269 17.33:47b 17.59:269 18.1:1479 18.62:269 22.5:27b 22.76:269 23.28:1479 23.79:269 24.83:27b 25.86:149 26.9:269 34.14:1479 36.21:269 36.98:27b 37.24:269 38.02:47b 38.28:269 38.79:1479 39.31:269 41.38:059 43.12:047a 43.99:059 45.29:047 45.73:059 47.03:047a 47.47:059 50.07:047a 50.94:059 52.25:047 52.68:059 53.99:047a 54.42:059 56.16:0269 57.03:27a 57.9:047a 58.77:059 59.64:25a 60.51:047 62.25:059 62.68:047 63.12:059 63.55:25a 63.99:059 64.86:047a 65.73:059 66.6:0269 67.47:27a 68.34:047a 69.21:059 70.07:25a 70.94:047 72.68:059 73.12:047 73.55:059 73.99:25a 74.42:059 75.29:047a 76.16:059 77.9:27b 81.3:257b 82.43:047 83.56:27b 84.69:1479 85.83:0269 86.96:27b 90.35:257b 91.49:047 92.62:27b 93.75:0269 94.88:27b 96.01:149 99.41:1479 100.54:269 101.67:149 102.81:369b 103.94:248b 105.07:149 108.47:1479 109.6:269 110.73:149 111.86:248b 113:149' },
  { f: 'c6', g: 1.5, end: 93.913, name: 'Silent Night', ch: '0:047 7.83:257b 11.74:047 15.65:059 19.57:047 23.48:059 27.39:047 31.3:257b 35.22:047 41.09:257b 43.04:047 54.78:257b 58.7:047 62.61:059 66.52:047 70.43:059 74.35:047 78.26:257b 82.17:047 88.04:257b 90:047' }
];
for (const q of CUES) q.ch = q.ch.split(' ').map(w => { const [t, p] = w.split(':'); return [+t, [...p].map(c => parseInt(c, 16))]; });
const Snd = {
  on: true, ctx: null, raw: {}, buf: {}, cur: -1, voices: [], recent: [], mouthV: 0, notes: { deck: 0, jingle: 0, joy: 0 }, began: 0,
  fetch(n) { return this.raw[n] || (this.raw[n] = fetch('a/' + ({ voice: 'voice3', sfx: 'sfx3', beds: 'beds3' }[n] || n) + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => null)); },
  preload() { for (const n of ['sfx', 'voice', 'c0', 'beds']) this.fetch(n); },
  async load(n) { if (this.buf[n] !== undefined || !this.ctx) return this.buf[n]; this.buf[n] = null; const a = await this.fetch(n); if (!a) { delete this.buf[n]; delete this.raw[n]; return; } try { this.buf[n] = await new Promise((ok, no) => { const p = this.ctx.decodeAudioData(a.slice(0), ok, no); if (p && p.catch) p.catch(no); }); } catch (e) { delete this.buf[n]; } delete this.raw[n]; return this.buf[n]; },
  start() { // called from every tap and key press, because phones suspend audio freely
    if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } this.ctx = new A(); this.build(); this.keepAlive(); }
    if (this.ctx.state !== 'running' && G.mode !== 'pause') this.ctx.resume().catch(() => { }); if (this.tag && this.tag.paused && this.on) this.tag.play().catch(() => { });
  },
  keepAlive() { // a silent looping clip keeps an iPhone playing with its ring switch off
    const n = 4000, b = new Uint8Array(44 + n), w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); }, d = new DataView(b.buffer);
    w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); b.fill(128, 44);
    let s = ''; for (const x of b) s += String.fromCharCode(x); this.tag = new Audio('data:audio/wav;base64,' + btoa(s)); this.tag.loop = true; this.tag.setAttribute('playsinline', '');
  },
  link(...a) { for (let i = 1; i < a.length; i++) a[i - 1].connect(a[i]); return a[0]; },
  gain(v) { const n = this.ctx.createGain(); n.gain.value = v; return n; },
  build() {
    const c = this.ctx, g = v => this.gain(v), link = this.link, lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 9; lim.attack.value = .004; lim.release.value = .18;
    this.out = g(this.on ? .95 : 0); link(this.out, lim, c.destination); this.duck = g(1); this.mus = g(.86); link(this.mus, this.duck, this.out); this.fx = g(.8); this.fx.connect(this.out); this.bed = g(1); this.bed.connect(this.out); this.vox = g(1.25); this.vox.connect(this.out);
    this.an = c.createAnalyser(); this.an.fftSize = 512; this.wave = new Float32Array(512); this.vox.connect(this.an);
    // a hall for the bells and the voice, and echoes that grow with the trip
    const rl = c.sampleRate * 2.6 | 0, ir = c.createBuffer(2, rl, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < rl; i++) { const t = i / rl; y += (Math.random() * 2 - 1 - y) * mix(.6, .12, t); d[i] = y * Math.pow(1 - t, 2.8); } }
    const rev = c.createConvolver(); rev.buffer = ir; this.wet = g(1); link(this.wet, rev, g(.5), this.out); this.vw = g(.12); link(this.vox, this.vw, this.wet);
    const dl = c.createDelay(1), fb = g(.44), lp = c.createBiquadFilter(); dl.delayTime.value = .29; lp.type = 'lowpass'; lp.frequency.value = 2400; this.echo = g(0); link(this.echo, dl, lp, fb, dl); lp.connect(this.out); lp.connect(this.wet); this.vox.connect(this.echo); this.fx.connect(this.echo);
    this.wob = c.createOscillator(); this.wobG = g(0); this.wob.frequency.value = .31; this.wob.connect(this.wobG); this.wob.start(); this.beds = {};
    this.load('sfx').then(() => this.load('voice')).then(() => this.load('beds')).then(b => { if (b) for (const k in CLIPS.beds) { const s = c.createBufferSource(), a = g(0), [t, d] = CLIPS.beds[k]; s.buffer = b; s.loop = true; s.loopStart = t; s.loopEnd = t + d; link(s, a, this.bed); s.start(0, t); this.beds[k] = a; } }); this.load('c0').then(() => this.load('c1'));
  },
  mute(v) { this.on = !v; if (this.ctx) this.out.gain.setTargetAtTime(v ? 0 : .95, this.ctx.currentTime, .05); if (this.tag) v ? this.tag.pause() : this.tag.play().catch(() => { }); },
  live() { return this.ctx && this.on && this.ctx.state === 'running'; },

  /* one slice of a sprite. o: v level, rate, wet, delay, to */
  clip(bank, k, o = {}) { const b = this.buf[bank], m = CLIPS[bank][k]; if (!b || !m || !this.live()) return null; const c = this.ctx, s = c.createBufferSource(), a = this.gain(o.v === undefined ? 1 : o.v), t = c.currentTime + (o.delay || 0), r = o.rate || 1; s.buffer = b; s.playbackRate.value = r; if (this.pan && bank === 'sfx' && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = this.pan; this.link(s, a, p, this.fx); } else this.link(s, a, o.to || this.fx); if (o.wet) this.link(a, this.gain(o.wet), this.wet); s.start(t, m[0], m[1]); return { s, a, d: m[1] / r }; },
  any(k, o = {}) { const n = CLIPS.sfx[k + '_1'] ? Object.keys(CLIPS.sfx).filter(q => q.startsWith(k + '_')).length : 1; let i = Math.random() * n | 0; if (n > 1 && i === this['z' + k]) i = (i + 1) % n; this['z' + k] = i; return this.clip('sfx', k + '_' + i, { ...o, rate: (o.rate || 1) * MR(.94, 1.06) }); },

  /* He speaks one line at a time. force: 2 cuts in, 1 waits for nothing but a line already running. */
  say(kind, force = 0) {
    if (!this.live() || !this.buf.voice) return 0; const now = this.ctx.currentTime, st = stage(), A = LINES[kind];
    if (this.line && now < this.line.end) { if (force < 2) return 0; this.line.a.gain.setTargetAtTime(0, now, .03); } else if (!force && now < (this.quiet || 0)) return 0;
    const all = A[Math.min(st, A.length - 1)]; let L = all.filter(k => !this.recent.includes(k)); if (!L.length) { L = all; if (!force && L.length < 3) return 0; } const k = mpick(L); this.recent.push(k); if (this.recent.length > 5) this.recent.shift();
    const q = this.clip('voice', k, { to: this.vox, v: [1.35, 1.2, 1.12, 1.05, 1.05][st], rate: st === 2 ? MR(.97, 1.04) : 1 }); if (!q) return 0; this.line = { a: q.a, end: now + q.d }; this.quiet = now + q.d + (G.mode === 'fly' ? 2.2 : 3.6); this.duck.gain.setTargetAtTime(.58, now, .08); this.duck.gain.setTargetAtTime(1, now + q.d - .15, .45); return q.d;
  },
  mouth() { if (!this.an || !this.line || this.ctx.currentTime > this.line.end) return 0; this.an.getFloatTimeDomainData(this.wave); let s = 0; for (let i = 0; i < 512; i += 2) s += this.wave[i] * this.wave[i]; return clamp(Math.sqrt(s / 256) * 5.5); },

  /* a bell, on the next note up of the chord the orchestra is playing just then */
  ring(name, o = {}) {
    const q = CUES[this.cur < 0 ? 0 : this.cur], at = this.cur < 0 ? 0 : (this.ctx.currentTime + (o.delay || 0) - this.began) % q.end; let c = q.ch[0][1]; for (const [t, p] of q.ch) if (t <= at + .03) c = p; else break;
    const L = c.map(p => (p + 10) % 12).sort((a, b) => a - b), i = this.notes[name]++ % (L.length + 2); this.bell(L[i % L.length] + (i >= L.length ? 12 : 0), o);
  },
  bell(n, o = {}) { const hz = 293.66 * Math.pow(2, n / 12) * (o.oct === undefined ? 2 : o.oct); return this.clip('sfx', 'ding_0', { v: .55 * (o.v || 1), rate: hz / 1087, wet: .7, delay: o.delay }); },

  /* change cue. The two overlap, and a shimmer usually covers the join. */
  cue(i, fade = 2.6) {
    if (!this.ctx || this.cur === i) return; const q = CUES[i], b = this.buf[q.f]; if (!b) { this.load(q.f); return; } const t = this.ctx.currentTime; for (const v of this.voices) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, fade / 3); v.s.stop(t + fade * 1.8); } this.voices = []; this.cur = i; this.play1(i, t + .02, fade * .35); if (CUES[i + 1]) this.load(CUES[i + 1].f); if (i > 1) for (const p of CUES.slice(0, i - 1)) if (p.f !== q.f && this.buf[p.f]) delete this.buf[p.f];
  },
  play1(i, at, fade) { // at: the moment it starts. A loop is set going a little early, so it lands on the beat
    const q = CUES[i], c = this.ctx, s = c.createBufferSource(), g = this.gain(0); s.buffer = this.buf[q.f]; if (s.detune) this.wobG.connect(s.detune); this.link(s, g, this.mus); g.gain.setValueAtTime(fade ? .0001 : q.g, at); if (fade) g.gain.linearRampToValueAtTime(q.g, at + fade); s.start(at); this.voices.push({ s, g }); if (this.voices.length > 2) this.voices.shift(); this.began = at; this.nextT = at + q.end;
  },

  last: {}, ok(k, gap) { const n = this.ctx.currentTime; if (n - (this.last[k] || -9) < gap) return false; this.last[k] = n; return true; },
  play(k, o = {}) { this.pan = o.x === undefined ? 0 : clamp((o.x - K.x) / 10, -.7, .7); this.sfx(k, o); this.pan = 0; },   // heard from where it happens
  sfx(k, o) {
    if (!this.live() || !this.buf.sfx) return; const v = o.v === undefined ? 1 : o.v, d = o.delay || 0;
    switch (k) {
      case 'step': { const s = o.snow || 0; if (s < .75) this.any('leaf', { v: .25 * v * (1 - s * .9) }); if (s > .2) this.any('snow', { v: .55 * v * Math.min(1, s * 1.3) }); break; }
      case 'splash': this.any('thump', { v: .3, rate: 1.8 }); this.any('leaf', { v: .3, rate: 1.4 }); break;
      case 'swing': this.clip('sfx', 'rope_0', { v: .3 * v, rate: 1.9 }); break;
      case 'chop': this.any('chop', { v: .95 * v, wet: .1 }); if (!(this.line && this.ctx.currentTime < this.line.end) && Math.random() < .62) this.clip('voice', mpick(['vg_0', 'vg_2', 'vg_3', 'vg_4']), { to: this.vox, v: .5, rate: MR(.95, 1.06) }); break;
      case 'crack': this.any('crack', { v: .75 * v, wet: .18 }); break;
      case 'creak': this.any('fall', { v: 1.05 * v, wet: .12, rate: 1 }); break;   // cut so the crash comes as it lands
      case 'crash': this.any('thump', { v: .8, rate: .55 }); this.any('leaf', { v: .5, rate: .6 }); break;
      case 'log': if (!this.ok(k, .045)) return; this.any('log', { v: .5 * v, rate: 1 + ((o.n || 0) % 8) * .035 }); break;
      case 'pop': this.clip('sfx', 'pop_0', { v: .8 * v, wet: .2, rate: o.rate || MR(.92, 1.12) }); break;
      case 'pick': this.clip('sfx', 'pop_0', { v: .5, rate: 1.7 }); break;
      case 'munch': if (o.i === 1) this.clip('sfx', 'munch_0', { v: .85 }); break;
      case 'shimmer': this.any('shimmer', { v: .75 * v, wet: .3 }); break;
      case 'bells': if (!this.ok(k, .09)) return; this.any('bell', { v: Math.min(.7, .22 + (o.n || 3) * .05) * v, delay: d }); break;
      case 'grunt': this.clip('sfx', 'grunt_0', { v: .4 * v, rate: MR(.9, 1.1) }); break;
      case 'snort': this.any('grunt', { v: .7, rate: 1.35 }); this.clip('sfx', 'bolt_0', { v: 1.25 }); break; case 'got': this.clip('sfx', 'got_0', { v: .8, wet: .1 }); break; case 'gift': this.clip('sfx', 'gift_0', { v: .85 }); break; case 'glass': this.clip('sfx', 'glass_0', { v: .8, wet: .3 }); break;
      case 'hooves': this.clip('sfx', 'bolt_0', { v: .55 * v, rate: 1.05, delay: d }); break;
      case 'rope': this.clip('sfx', 'rope_0', { v: .75 }); break;
      case 'hammer': this.clip('sfx', 'hammer_0', { v: .75, delay: d }); break;
      case 'born': this.any('reward', { v: .6, wet: .3 }); this.play('bells', { n: 6 }); break; case 'stage': this.clip('sfx', 'stage_' + o.i, { v: .95, wet: .25 }); for (const q of this.voices) q.g.gain.setTargetAtTime(0, this.ctx.currentTime, .3); this.hold = this.ctx.currentTime + 2.6; break;   // the old piece dies away, the swell plays alone, then the new one begins
      case 'find': this.any('reward', { v: .5, wet: .3, rate: 1.12 }); break;
      case 'drop': this.clip('sfx', 'drop_0', { v: .42, rate: MR(1.1, 1.35) }); break;
      case 'chime': this.clip('sfx', 'chim_0', { v: .7, wet: .15 }); for (let i = 0; i < 3; i++) this.ring('jingle', { v: 1.05, delay: .1 + i * .2 }); break;   // each chimney rings the next three notes of the carol
      case 'miss': this.any('thump', { v: .8 }); break;
      case 'clonk': this.clip('sfx', 'bonk_0', { v: 1 }); this.play('bells', { n: 8 }); break;
      case 'riser': this.clip('sfx', 'riser_0', { v: .95, delay: .3 }); break;
      case 'squirrel': this.clip('sfx', 'squirrel_0', { v: .3, rate: 1.1 }); break; case 'owl': this.clip('sfx', 'owl_0', { v: .22, wet: .4 }); break;
      case 'bigbell': this.clip('sfx', 'church_0', { v: .7 * v, wet: .2 }); break;
    }
  },
  /* the running mix. s: trip, fly, winter, fire, sled, title */
  tick(dt, s) {
    if (!this.live()) return; const t = this.ctx.currentTime, set = (p, v, k = .5) => p.setTargetAtTime(v, t, k), x = s.trip, B = this.beds;
    if (B.autumn) { set(B.autumn.gain, .32 * (1 - s.fly) * sstep(.55, .15, s.winter)); set(B.winter.gain, .4 * (1 - s.fly) * sstep(.2, .7, s.winter)); set(B.fire.gain, .55 * s.fire); set(B.wind.gain, s.fly * (.32 + (s.rush || 0) * .5), .25); set(B.sled.gain, .5 * (s.sled || 0), .08); }
    if (B.sneak) { set(B.sneak.gain, s.sneak ? .95 : 0, s.sneak ? .5 : .35); set(this.mus.gain, s.sneak ? .42 : .86, .5); } set(this.echo.gain, .05 + x * x * .26); this.wobG.gain.value = x * x * (s.fly ? 3 : 7) + (s.stage === 'play' && stage() === 2 ? 9 : 0); set(this.vw.gain, .1 + x * .25);   // only the maniac hears it bend
    const want = s.stage === 'fly' ? 5 : s.stage === 'end' ? 6 : s.stage === 'launch' ? -1 : s.stage === 'title' ? 0 : stage();
    if (want < 0) { this.load('c5'); this.load('c6'); if (this.cur >= 0 && this.cur < 5) { for (const v of this.voices) v.g.gain.setTargetAtTime(0, t, 1.2); this.voices = []; this.cur = -1; } } else if (want !== this.cur && t > (this.hold || 0)) this.cue(want, want >= 5 ? 1.2 : 1.8);
    if (this.cur >= 0 && t > this.nextT - .25 && t > (this.hold || 0)) this.play1(this.cur, Math.max(t + .005, this.nextT), 0);
    const m = this.mouth(); this.mouthV = m > this.mouthV ? m : Math.max(m, this.mouthV - dt * 7); if (s.fly < .5 && x < .5 && s.winter > .35) { this.owlT = (this.owlT || 20) - dt; if (this.owlT < 0) { this.owlT = MR(24, 50); this.play('owl'); } }
  }
};

/* ---------- 7. The game: Act 1 in the forest, the take-off, Act 2 over the roofs ---------- */
const G = { mode: 'boot', t: 0, wood: 0, deer: 0, mush: 0, trip: 0, tripT: 0, winter: 0, boost: 0, snap: 1, trauma: 0, mushT: 6, herd: null, sneak: false, sled: false, parked: false, toys: 0, ready: 0, airT: 0, laughT: 9, said: {}, seen: {}, gentle: CALM };
const K = { x: .6, z: 4.4, y: 0, vx: 0, vz: 0, rot: 0, act: null, carry: 0, creep: 0, sa: 0, sx: 0, sz: 0, foot: 0, side: 1, trail: [], lead: [], still: 0 };
const In = { x: 0, z: 0, keys: {}, axe: 0, creep: 0, go: null, to: null };   // go: something he was sent to. to: a point he is walking toward
const F = { want: null, boost: 0, surge: 0, rush: 0, roll: 0, barrel: 0, bdir: 1, star: 0, stars: 0, gold: 0, lap: 0, p: 0, s: 0, s0: 0, lat: 0, v: 0, alt: 0, spin: 0, t: 0, gifts: [], streak: 0, best: 0, cool: 0, missed: 0 };
let man, sled, sleigh, logsM, sun, hemi, fireL, manL, moonL, vHemi, vLamp, flamesF;
const shrooms = [], logs = [], groups = [], facing = a => V(Math.sin(a), 0, Math.cos(a));
const reached = (k) => G.said[k];
const trip01 = () => clamp(G.mush / TUNE.mushNeed);

/* ---------- captions: one tradition at a time ---------- */
const sayQ = [];
function tradition(name, sub) { if (G.said[name]) return; G.said[name] = 1; sayQ.push([name, sub]); }
function laughNow(kind = 'idle', force = 0) { const L = Snd.say(kind, force); if (stage() && (L || force)) man.laugh = Math.max(man.laugh, L || .9); return L; }   // the plain woodsman grumbles, he does not laugh
const hasSled = () => G.sled && !G.parked;

/* What is still to do, counted fresh every time it is asked for. One thing at a time; the counters show the rest. */
const herdHomeN = () => DEER.list.filter(d => d.st === 'home').length, todo = () => ({ wood: Math.max(0, (G.sled ? WOOD_ALL : TUNE.sledLogs) - G.wood), deer: Math.max(0, TUNE.deerNeeded - G.deer), gift: Math.max(0, TUNE.giftNeed - G.toys), mush: Math.max(0, TUNE.mushNeed - G.mush) });
function goal() {
  if (G.mode !== 'play') return ''; const q = todo(), pl = (n, a, b) => `${n} more ${n === 1 ? a : b}`, coming = logs.reduce((n, l) => n + (l.st === 'toPile'), 0), w = Math.max(0, q.wood - coming - K.carry), d = Math.max(0, q.deer - herdHomeN() - K.lead.length);
  if (G.ready) return 'Climb into the sleigh'; if (K.lead.length && d && G.herd) return `Sneak up on the next one, or lead ${K.lead.length === 1 ? 'it' : 'them'} home`; if (K.lead.length) return d ? `Lead ${K.lead.length === 1 ? 'it' : 'them'} home, then ${pl(d, 'reindeer', 'reindeer')}` : `Lead ${K.lead.length === 1 ? 'it' : 'them'} home to the rail`;
  if (!G.sled) return w ? pl(w, 'log', 'logs') + ' for a sled' : 'Take the wood home to the fire'; if (q.wood - coming > 0) return w ? pl(w, 'log', 'logs') + ' for the sleigh' : 'Take the wood home to the fire'; if (d) return 'Sneak up on ' + pl(d, 'reindeer', 'reindeer'); if (q.gift) return `Find ${pl(q.gift, 'present', 'presents')} for the sack`; if (q.mush) return `Eat ${pl(q.mush, 'mushroom', 'mushrooms')} to become Santa`; return 'Almost there';
}

/* ---------- trees and logs ---------- */
function setTree(t, m) { for (const s of t.set) { s.setMatrixAt(t.i, m); s.instanceMatrix.needsUpdate = true; } }
function nearestTree(r) { let b = null, bs = 1e9; for (const t of forest.trees) { if (t.st) continue; const dx = t.x - K.x, dz = t.z - K.z, d = Math.hypot(dx, dz) - t.r; if (d > r) continue; const s = d + Math.abs(angDiff(K.rot, Math.atan2(dx, dz))) * .55; if (s < bs) { bs = s; b = t; } } return b; }
function beat() { // a tap in time with the axe makes a clean stroke
  const A = K.act; if (!A || A.k !== 'chop' || !A.tree || A.sweet) return false; const at = TUNE.chopTime * .56, d = A.t - at; if (d < 0) { if (d > -.17) A.good = 1; else A.early = 1; } else if (d < .13 && A.hit) sweet(A); return true;
}
function sweet(A) { A.sweet = 1; const tr = A.tree; tr.hp--; tr.shake = 1.5; G.combo = (G.combo || 0) + 1; Snd.play('crack'); Snd.ring('deck', { v: 1.25 }); G.trauma = Math.min(1, G.trauma + .16); const p = V(tr.x + (K.x - tr.x) * .32, K.y + .95, tr.z + (K.z - tr.z) * .32); Bits.burst(0, p, 14, 6, { s: .09, t: 1.3, c: () => _c.clone().set(mpick([0xf2cf95, 0xe0b070])) }); Bits.burst(1, p, 10, 5, { s: .05, t: .7, c: gold }); if (tr.hp <= 0 && !tr.st) fell(tr); }
function axe() { // the axe button, on the ground
  if (K.act) { beat(); return; } const t = nearestTree(1.75);
  if (!t) { const keep = forest.keep.concat([{ ...BIGTREE }]).find(q => Math.hypot(q.x - K.x, q.z - K.z) < 2.3); if (keep) hint('Not this one. It looks as if it is waiting for something.', 'keep'); K.act = { k: 'chop', t: 0, tree: null }; Snd.play('swing'); return; }
  K.act = { k: 'chop', t: 0, tree: t };
}
function fell(t) {
  push(t, Math.atan2(t.x - K.x, t.z - K.z) + MR(-.12, .12)); G.chain = 1; if (Math.random() < .75 || G.wood < 5) laughNow('timber', 1); if (t.kind[0] === 's' && Math.random() < .5) Snd.play('squirrel');
}
function push(t, a) { t.st = 'fall'; t.f = 0; t.ax = V(Math.cos(a), 0, -Math.sin(a)); t.dir = V(Math.sin(a), 0, Math.cos(a)); t.ang = a; t.hit = 0; Snd.play('creak', { v: G.chain > 1 ? .6 : 1, x: t.x }); }
function domino(t) { // a falling tree takes down whatever it lands on
  const len = (t.kind[0] === 'b' ? 5.2 : 4.9) * t.s; for (const q of forest.trees) { if (q.st || q === t) continue; const dx = q.x - t.x, dz = q.z - t.z, along = dx * t.dir.x + dz * t.dir.z, side = Math.abs(dx * t.dir.z - dz * t.dir.x); if (along > .9 && along < len && side < .95 && Math.hypot(q.x - K.x, q.z - K.z) > 1.3) { G.chain = (G.chain || 1) + 1; push(q, t.ang + MR(-.3, .3)); G.trauma = Math.min(1, G.trauma + .25); Snd.play('crack', { v: .7 }); Snd.ring('deck', { v: 1.3 }); if (G.chain > 1) { say(['', '', 'Two at once', 'Three at once', 'Four at once'][G.chain] || G.chain + ' at once'); G.sayT = 1.5; if (G.chain === 2) laughNow('chain', 2); } if (G.chain > 4) return; return; } }
}
function stepTrees(dt) {
  for (const t of forest.trees) {
    if (t.shake > 0) { t.shake = Math.max(0, t.shake - dt * 3.4); if (!t.st) { _q.setFromAxisAngle(_v.set(1, 0, .4).normalize(), Math.sin(t.shake * 26) * t.shake * .035); setTree(t, _m.compose(_v.set(t.x, t.y, t.z), _q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), t.ry)), _s.setScalar(t.s))); } }
    if (t.st === 'fall') {
      t.f += dt / 1.25; const u = Math.min(1, t.f), ang = 1.5 * Math.pow(u, 2.7) + (u >= 1 ? 0 : Math.sin(u * 20) * .012 * (1 - u)); const q = new T.Quaternion().setFromAxisAngle(t.ax, ang).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), t.ry)); setTree(t, _m.compose(_v.set(t.x, t.y + .25 * u, t.z), q, _s.setScalar(t.s))); if (!t.hit && u > .8) { t.hit = 1; domino(t); }
      if (u >= 1) {
        t.st = 'down'; t.f = 0; t.q = q; Snd.play('crash', { x: t.x }); G.trauma = Math.min(1, G.trauma + .42); if (Math.random() < .55) hide(t.x + t.dir.x * 1.5 + t.dir.z * .9, t.z + t.dir.z * 1.5 - t.dir.x * .9); scare(t.x, t.z, 9); const st = forest.stumps; st.setMatrixAt(st.count++, mat4(t.x, t.y, t.z, 0, t.ry, 0, t.s)); st.instanceMatrix.needsUpdate = true; const len = 4.6 * t.s, birchy = t.kind[0] === 'b';
        for (let i = 0; i < 7; i++) { const d = .7 + i / 6 * len, p = V(t.x + t.dir.x * d, groundH(t.x, t.z) + .35, t.z + t.dir.z * d); if (U.uSnow.value > .12) Bits.burst(2, p, 9, 3.2, { s: .13, t: 1.1, c: 0xe8f0ff, spread: .5 }); Bits.burst(3, p, 5, 2.6, { s: .1, t: 1.8, c: () => _c.clone().set(birchy ? mpick([0xd89a2c, 0xe2b04a]) : mpick([0x2f4a26, 0x3c5a2c, 0x6b4a22])), spread: .6 }); }
        for (let i = 0; i < TUNE.logsPerTree; i++) { const d = 1.1 + i * .82; let lx = t.x + t.dir.x * d + MR(-.12, .12), lz = t.z + t.dir.z * d + MR(-.12, .12); { const r = Math.hypot(lx, lz), e = EDGE - .8; if (r > e) { lx *= e / r; lz *= e / r; } } logs.push({ st: 'ground', x: lx, z: lz, y: .5, vy: MR(1.4, 2.4), ry: Math.atan2(t.dir.x, t.dir.z) + MR(-.35, .35), age: -i * .05, g: groundH(t.x + t.dir.x * d, t.z + t.dir.z * d) }); }
      }
    } else if (t.st === 'down') { t.f += dt * 2.2; const k = Math.max(.0001, 1 - t.f); setTree(t, _m.compose(_v.set(t.x + t.dir.x * t.f * 1.2, t.y + .25 - t.f * .3, t.z + t.dir.z * t.f * 1.2), t.q, _s.set(t.s * k, t.s * mix(1, k, .5), t.s * k))); if (t.f >= 1) t.st = 'gone'; }
  }
}
const cap = () => hasSled() ? TUNE.carrySled : TUNE.carryBack, onWay = () => logs.reduce((n, l) => n + (l.st === 'toMe'), 0);
function stepLogs(dt) {
  const inCamp = Math.hypot(K.x, K.z) < 9.4, room = cap() - K.carry - onWay(); let free = G.parked ? 0 : room, full = 0;
  for (const l of logs) {
    l.age += dt; if (l.age < 0) continue;
    if (l.st === 'ground') { l.vy -= 11 * dt; l.y += l.vy * dt; const f = .1 + U.uSnow.value * .1; if (l.y < f) { l.y = f; if (l.vy < -1) Snd.play('log', { v: .5, n: 3 }); l.vy = Math.abs(l.vy) * .32; if (l.vy < .4) l.vy = 0; } if (G.mode === 'play' && l.age > .4) { const d = Math.min(Math.hypot(l.x - K.x, l.z - K.z), hasSled() ? Math.hypot(l.x - K.sx, l.z - K.sz) : 9); if (d < 1.9) { if (free > 0) { free--; l.st = 'toMe'; l.f = 0; l.o = V(l.x, l.g + l.y, l.z); l.slot = cap() - free - 1; } else full = 1; } } }
    else if (l.st === 'toMe') { l.f += dt * 3.4; if (l.f >= 1) { l.st = 'dead'; K.carry++; pulse('cW'); Snd.play('log', { n: K.carry }); if (K.carry === cap()) hint(hasSled() ? 'The sled is full. Push it home to the fire.' : 'That is all he can carry. Take it home to the fire.', 'full'); } }
    else if (l.st === 'toPile') { l.f += dt * 2.3; if (l.f >= 1) { l.st = 'dead'; G.wood++; G.pile++; pulse('cW'); Snd.play('log', { n: G.wood + 2, v: 1.1 }); woodIn(); } }
  }
  if (full && K.full === undefined) K.full = 0; for (let i = logs.length - 1; i >= 0; i--) if (logs[i].st === 'dead') logs.splice(i, 1);
  if (G.mode === 'play' && inCamp && K.carry > 0) { K.give = (K.give || 0) - dt; if (K.give <= 0) { const coming = logs.reduce((n, l) => n + (l.st === 'toPile'), 0); if (G.wood + coming < WOOD_ALL) { K.give = .085; K.carry--; const p = hasSled() ? V(K.sx, K.y + .6, K.sz) : V(K.x, K.y + 1.1, K.z); logs.push({ st: 'toPile', age: 0, f: 0, o: p, slot: G.pile + coming, ry: K.rot, x: 0, z: 0, y: 0, g: 0 }); } else K.carry = 0; if (!K.carry && Math.random() < .5) laughNow('home', 0); } }
  if (G.sled && !G.parked && G.wood >= WOOD_ALL && !K.carry) { G.parked = true; hint('That is all the wood. The sled can rest.', 'enough', 5); }
}
function woodIn() {
  if (!G.sled && G.wood >= TUNE.sledLogs) { G.sled = true; G.pile -= TUNE.sledLogs; sled.visible = true; sled.userData.t = 0; K.sx = K.x + 1.4; K.sz = K.z; Snd.play('hammer'); Snd.play('hammer', { delay: .5 }); Bits.burst(0, V(K.sx, K.y + .4, K.sz), 18, 3, { s: .07, c: 0xe0b070 }); hint('A push sled. It carries sixteen logs at a time.', 'sled', 6); laughNow('home', 1); }
  hud.dirty = 1; checkSleigh();
}
function checkSleigh() { // logs, reindeer, presents and mushrooms: the sleigh flies when it has all four
  const q = todo(), all = !q.wood && !q.deer && !q.gift && !q.mush && G.sled; for (const [k, t] of [['wood', 'The sleigh is built'], ['deer', 'Eight reindeer'], ['gift', 'The sack is full']]) if (G.sled && !q[k] && !G.said['done' + k]) { G.said['done' + k] = 1; if (!all) { say(t); G.sayT = 2; Snd.play('born'); } }
  if (all && !G.ready) { G.ready = 1; tradition('The Sleigh', 'Climb in'); hint('The sleigh is ready. Climb in.', 'climb', 9); }
}
function drawLogs() {
  let c = 0; const put = (m) => { if (c < logsM.instanceMatrix.count) logsM.setMatrixAt(c++, m); }, up = V(0, 1, 0), home = new T.Matrix4();
  const carrySlot = i => { if (hasSled()) { const s = SLED_SLOT(i); return home.multiplyMatrices(sled.matrixWorld, mat4(s[0], s[1], s[2] + .02)); } const b = man.n.back; return home.multiplyMatrices(b.matrixWorld, mat4((i % 2 - .5) * .2, (i >> 1) * .19, 0, Math.PI / 2 - .12, 0, 0)); };
  for (const l of logs) { if (l.age < 0) continue; if (l.st === 'ground') put(_m.compose(_v.set(l.x, l.g + l.y, l.z), _q.setFromAxisAngle(up, l.ry), _s.setScalar(1.05))); else { let e; if (l.st === 'toMe') e = V().setFromMatrixPosition(carrySlot(Math.min(l.slot, cap() - 1))); else { const p = PILE_SLOT(Math.min(l.slot, 55)); e = V(...p); } const f = clamp(l.f), p = l.o.clone().lerp(e, f); p.y += Math.sin(f * Math.PI) * 1.3; put(_m.compose(p, _q.setFromEuler(_e.set(f * 6, mix(l.ry, 0, f), 0)), _s.setScalar(1))); } }
  for (let i = 0; i < K.carry; i++) put(carrySlot(i)); for (let i = 0; i < Math.min(G.pile, 56); i++) { const p = PILE_SLOT(i); put(mat4(p[0], p[1], p[2])); } logsM.count = c; logsM.instanceMatrix.needsUpdate = true;
}

/* ---------- toys, presents and glass baubles lying about the forest. Twelve fill the sack. ---------- */
const finds = [], TOYS = ['A tin star', 'A silver bell', 'A wooden horse', 'A spinning top', 'A little drum', 'A rag doll', 'A candle', 'A nutcracker', 'A red bauble', 'A gold bauble', 'A blue bauble', 'A green bauble', 'A violet bauble', 'A present', 'A present', 'A present', 'A present', 'A present'];
function toyGeos() {
  const mk = fn => { const b = new Batch(); fn((g, c, m) => b.add('toy', g, m, c, { exact: 1 })); return b.geo('toy'); }, P = Math.PI; return [
    mk(a => a(starGeo(.3, .1), 0xf0bd4a, mat4(0, .3, 0))), mk(a => { a(lathe([[.03, .5], [.1, .47], [.15, .3], [.19, .14], [.25, .06], [.24, .03]], 16), 0xd8e0ea); a(ball(.06), 0xb9862e, mat4(0, .04, 0)); a(new T.TorusGeometry(.05, .015, 6, 12), 0xc8161c, mat4(0, .54, 0)); }),
    mk(a => { a(rbox(.4, .2, .16, .05), 0xc98a4a, mat4(0, .32, 0)); a(rbox(.13, .28, .12, .04), 0xc98a4a, mat4(.2, .5, 0, 0, 0, -.35)); a(rbox(.24, .12, .11, .04), 0xc98a4a, mat4(.32, .62, 0, 0, 0, -.3)); for (const x of [-.14, .14]) for (const z of [-.05, .05]) a(cyl(.022, .026, .24, 6), 0xa06a34, mat4(x, .14, z)); for (const z of [-.08, .08]) a(new T.TorusGeometry(.32, .02, 5, 14, 1.5), 0xc8161c, mat4(0, .34, z, 0, 0, -P / 2 - .75)); a(rbox(.16, .06, .19, .02), 0xc8161c, mat4(-.02, .44, 0)); a(rbox(.06, .22, .05, .02), 0x3a2414, mat4(.13, .6, 0, 0, 0, -.3)); }),
    mk(a => { a(lathe([[.01, 0], [.05, .06], [.24, .24], [.25, .3], [.1, .38], [.03, .4], [.03, .52], [.05, .54]], 18), 0x2f6fb0); a(cyl(.252, .252, .035, 18), 0xf0bd4a, mat4(0, .27, 0)); a(cyl(.19, .22, .03, 18), 0xc8161c, mat4(0, .2, 0)); }),
    mk(a => { a(cyl(.22, .22, .24, 18), 0xb3161c, mat4(0, .2, 0)); for (const y of [.09, .31]) a(cyl(.235, .235, .045, 18), 0xf0bd4a, mat4(0, y, 0)); a(cyl(.21, .21, .02, 18), 0xf4ead2, mat4(0, .335, 0)); for (const s of [-1, 1]) { a(cyl(.014, .014, .42, 5), 0xc98a4a, mat4(s * .05, .38, 0, 0, s * .5, P / 2 + s * .1)); a(ball(.03, 7), 0xc98a4a, mat4(s * .24, .38 + .02, -s * .1)); } }),
    mk(a => { a(lathe([[.2, .02], [.17, .18], [.08, .34], [.05, .37]], 14), 0x4a7a4a); a(ball(.11, 12), 0xf0c8a0, mat4(0, .46, 0)); a(ball(.118, 12), 0xb0602a, mat4(0, .485, -.025)); for (const s of [-1, 1]) { a(ball(.045, 8), 0xb0602a, mat4(s * .12, .44, 0)); a(cyl(.03, .04, .2, 7), 0xf4ead2, mat4(s * .14, .28, 0, 0, 0, s * .9)); a(ball(.014, 6), 0x20140c, mat4(s * .04, .47, .1)); } }),
    mk(a => { a(cyl(.055, .06, .34, 12), 0xfff0d0, mat4(0, .24, 0)); a(lathe([[.0, .02], [.17, .03], [.19, .07], [.17, .05], [.05, .07]], 16), 0xf0bd4a); a(cone(.03, .1, 8), 0xffb040, mat4(0, .47, 0)); }),
    mk(a => { a(rbox(.18, .24, .13, .03), 0xc8161c, mat4(0, .34, 0)); a(rbox(.15, .16, .13, .03), 0xf0c8a0, mat4(0, .54, 0)); a(cyl(.085, .09, .17, 12), 0x1c1a24, mat4(0, .7, 0)); a(cyl(.092, .092, .03, 12), 0xf0bd4a, mat4(0, .63, 0)); a(rbox(.1, .07, .03, .01), 0xffffff, mat4(0, .5, .06)); a(rbox(.1, .09, .05, .02), 0xf4f0e8, mat4(0, .44, .05)); for (const s of [-1, 1]) { a(cyl(.04, .035, .24, 8), 0x24407a, mat4(s * .05, .13, 0)); a(rbox(.08, .05, .13, .02), 0x14100e, mat4(s * .05, .025, .02)); a(cyl(.032, .032, .22, 8), 0xc8161c, mat4(s * .125, .35, 0)); a(ball(.05, 8), 0xf0bd4a, mat4(s * .1, .45, 0)); a(ball(.014, 6), 0x14100e, mat4(s * .035, .57, .066)); } }) ]; }
const baubleGeo = c => { const b = new Batch(); b.add('toy', ball(.24, 20), mat4(0, .25, 0), c, { exact: 1 }); b.add('toy', cyl(.07, .08, .08, 12), mat4(0, .51, 0), 0xf0bd4a, { exact: 1 }); b.add('toy', new T.TorusGeometry(.05, .013, 6, 14), mat4(0, .58, 0), 0xf0bd4a, { exact: 1 }); for (const y of [.17, .33]) b.add('toy', new T.TorusGeometry(Math.sqrt(.0576 - (y - .25) * (y - .25)) + .004, .014, 6, 24), mat4(0, y, 0, Math.PI / 2, 0, 0), 0xffe9b0, { exact: 1 }); return b.geo('toy'); };
function initToys() {
  const g = toyGeos().concat([0xd01218, 0xf2b632, 0x2a6fd6, 0x1f9a4c, 0x9a3fd0].map(baubleGeo)); forest.toys = g.map(q => new T.Mesh(q, M.toy)).concat([0, 1, 2, 3, 4].map(k => { const m = present(k); m.userData.big = 1.75; return m; }));
  const gl = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: smallU(), vertexShader: SMALL_GLSL + 'varying vec2 vU; varying float vI; void main(){ vU = uv * 2. - 1.; vec4 c = viewMatrix * modelMatrix * vec4(0., .42, 0., 1.); vI = modelMatrix[3].x + modelMatrix[3].z; c.xy += position.xy * 2.6; c.z += .7; gl_Position = projectionMatrix * bend(c); }', fragmentShader: SMALL_GLSL + 'varying vec2 vU; varying float vI; void main(){ float d = length(vU), p = .75 + .25 * sin(uTime * 2.4 + vI); float ray = max(0., 1. - abs(vU.x * vU.y) * 90.) * smoothstep(.95, .1, d) * pow(.5 + .5 * sin(uTime * 1.7 + vI * 1.7), 6.); gl_FragColor = vec4(vec3(1.25, .78, .25) * (pow(max(1. - d, 0.), 2.2) * .62 * p + ray * .55), 1.); }' }), pl = new T.PlaneGeometry(1, 1);
  forest.toys.forEach(m => { m.castShadow = true; m.visible = false; forest.scene.add(m); const h = m.userData.halo = new T.Mesh(pl, gl); h.renderOrder = 7; h.visible = false; h.frustumCulled = false; forest.scene.add(h); }); strew();
}
const nextToy = () => { const L = forest.toys.map((m, i) => i).filter(i => !forest.toys[i].userData.used); return L.length ? mpick(L) : -1; };
function hide(x, z) { const i = nextToy(); if (i < 0 || Math.hypot(x, z) > EDGE - 1.5) return false; const m = forest.toys[i]; m.userData.used = 1; m.visible = m.userData.halo.visible = true; m.userData.halo.position.set(x, lift(x, z), z); m.scale.setScalar(m.userData.big || .95); finds.push({ m, i, x, z, t: 0, st: 'lie', ry: MR(TAU) }); return true; }
function strew(n = 13) { // spread evenly round the forest, clear of trunks and water, some near and some far
  for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) { const a = (i + MR(.15, .85)) / n * TAU, r = i < 3 ? MR(11.5, 14) : MR(13, 31), x = Math.sin(a * 5 % TAU) * r, z = Math.cos(a * 5 % TAU) * r; if (streamD(x, z) < 1.6 || forest.trees.some(t => !t.st && (Math.hypot(t.x - x, t.z - z) < 1.8 || (Math.abs(t.x - x) < 1.5 && t.z > z && t.z - z < 4))) || forest.solids.some(q => Math.hypot(q.x - x, q.z - z) < q.r + .8) || finds.some(q => Math.hypot(q.x - x, q.z - z) < 5)) continue; if (hide(x, z)) break; }
}
function stepFinds(dt) {
  for (let i = finds.length - 1; i >= 0; i--) { const f = finds[i]; f.t += dt; if (f.st === 'lie') { f.m.position.set(f.x, lift(f.x, f.z) - .02, f.z); f.m.rotation.set(-.5, f.ry, .28); if (Math.random() < dt * 9) Bits.one(1, f.x + MR(-.35, .35), f.m.position.y + MR(.2, .9), f.z + MR(-.35, .35), 0, .7, 0, .04, 1.1, gold()); if (G.mode === 'play' && !K.act && Math.hypot(f.x - K.x, f.z - K.z) < 1.15) { f.st = 'up'; f.t = 0; f.m.userData.halo.visible = false; K.act = { k: 'find', t: G.toys ? .12 : 0, quick: G.toys > 0, f, face: Math.atan2(f.x - K.x, f.z - K.z) }; } } }
}
function pocket(f) { G.toys++; hud.dirty = 1; f.m.visible = false; finds.splice(finds.indexOf(f), 1); pulse('cT'); if (G.toys === 1) hint('Presents for the sack. The sleigh needs twelve.', 'sack', 6); checkSleigh(); }

/* ---------- fly agarics: a white-warted button, then a red dome, then an open cap ---------- */
const openTo = (m, g) => { const I = m.morphTargetInfluences; I[0] = g < .5 ? g * 2 : 2 - g * 2; I[1] = Math.max(0, g * 2 - 1); };
function initShrooms() {
  const keep = seed, all = [1, 2, 3].map(k => { const L = [0, .5, 1].map(o => { seed = 90 + k; return agaricGeo(true, { open: o, egg: 1 }); }), g = L[0]; g.morphAttributes.position = [L[1].attributes.position, L[2].attributes.position]; g.morphAttributes.normal = [L[1].attributes.normal, L[2].attributes.normal]; return g; }); seed = keep;
  for (let i = 0; i < 9; i++) { const m = new T.Mesh(all[i % 3], M.agaric); m.castShadow = m.receiveShadow = true; m.visible = false; m.frustumCulled = false; forest.scene.add(m); shrooms.push({ mesh: m, st: 'off', t: 0, x: 0, z: 0, g: 0 }); } forest.heroGeo = all;
}
function sprout(x, z) { // one pushes up within sight, close to a birch or a spruce, always clear of the camp
  const s = shrooms.find(q => q.st === 'off'); if (!s) return; if (x === undefined) { let best = null, bs = -1e9; for (let i = 0; i < 60; i++) { const a = MR(TAU), r = MR(3.2, 6.2), px = K.x + Math.sin(a) * r * (camera.aspect < 1 ? .62 : 1), pz = K.z + Math.cos(a) * r; if (Math.hypot(px, pz) > EDGE - 2 || Math.hypot(px, pz) < 10 || streamD(px, pz) < 1.7) continue; let near = 9, bad = 0; for (const t of forest.trees) if (!t.st) { const d = Math.hypot(t.x - px, t.z - pz); near = Math.min(near, d); if (d < .75) bad = 1; } if (bad || forest.solids.some(q => Math.hypot(q.x - px, q.z - pz) < q.r + .5) || shrooms.some(q => q.st !== 'off' && Math.hypot(q.x - px, q.z - pz) < 1.6)) continue; const sc = -Math.abs(near - 1.2) - Math.abs(a - Math.PI) * .12 + MR(.6); if (sc > bs) { bs = sc; best = [px, pz]; } } if (!best) return false; [x, z] = best; }
  Object.assign(s, { st: 'up', t: 0, g: 0, hop: 0, x, z, ry: MR(TAU), s: MR(.86, 1.08), tilt: MR(-.12, .12) }); s.mesh.visible = true; Snd.play('pop', { x }); const p = V(x, lift(x, z) + .1, z); Bits.burst(U.uSnow.value > .3 ? 2 : 3, p, 12, 2.4, { s: .07, t: .9, c: U.uSnow.value > .3 ? 0xeaf2ff : 0x8a5a2a }); Bits.burst(1, p, 8, 1.6, { s: .03, t: 1.1, c: () => glowPal(2) });
  if (G.trip > .55) for (let i = 0; i < 3; i++) Bits.burst(4, p, 3, 1.4, { s: .07, t: 1.4, c: () => glowPal(2) });
  hint('A fly agaric is coming up. He needs twelve to become Santa Claus.', 'mush', 7); if (Math.random() < .4) laughNow('spy'); return true;
}
function stepShrooms(dt) {
  if (G.mode === 'play' && !K.act) { G.mushT -= dt; if (G.mushT <= 0) { // they come as fast as the work goes, so the change lasts the whole of the forest
    const up = shrooms.filter(s => s.st === 'up').length, q = todo(), p = (1 - q.wood / WOOD_ALL * (G.sled ? 1 : 0) - (G.sled ? 0 : 1)) * .4 + (1 - q.deer / TUNE.deerNeeded) * .3 + (1 - q.gift / TUNE.giftNeed) * .3, last = !q.wood && !q.deer && !q.gift, let_ = last ? TUNE.mushNeed : Math.min(TUNE.mushNeed, 2.2 + p * 11.5); G.mushT = up >= (last ? 3 : TUNE.mushMax) || G.mush + up + 1 > let_ ? .8 : sprout() ? (last ? 2.2 : TUNE.mushEvery * MR(.8, 1.1)) : 1; } }
  for (const s of shrooms) { // it swells in little hops you can watch
    if (s.st !== 'up') continue; s.t += dt; const m = s.mesh, far = Math.hypot(s.x - K.x, s.z - K.z), N = 7, q = clamp((s.t - .9) / TUNE.mushGrow) * N, n = Math.floor(q), f = q - n, up = sstep(.72, .98, f), was = s.g; s.g = Math.min(1, (n + up) / N); if (n + (f > .72) > s.hop && s.g < 1) { s.hop = n + 1; if (far < 13) { Snd.play('pop', { x: s.x, v: .22, rate: 1.5 - s.g * .5 }); Bits.burst(1, _v.set(s.x, lift(s.x, s.z) + .4, s.z), 4, 1.2, { s: .025, t: .7, c: () => glowPal(1.6) }); } }
    openTo(m, s.g); const k = spring(clamp(s.t / .9)), sq = Math.sin(clamp((f - .72) / .28) * Math.PI) * (s.g < 1 ? .16 : 0), big = s.s * mix(.62, 1.12, s.g) * k, w = 1 + G.trip * 2 + (s.g >= 1 ? .8 : 0); m.position.set(s.x, lift(s.x, s.z) - .3 * (1 - Math.min(1, s.t * 3)), s.z); m.rotation.set(s.tilt + Math.sin(s.t * 2.1) * .03 * w, s.ry, Math.sin(s.t * 1.7) * .03 * w); m.scale.set(big * (1 - sq * .7), big * (1 + sq), big * (1 - sq * .7));
    if (s.g >= 1 && was < 1 && far < 15) { Snd.play('find', { v: .6 }); Bits.burst(4, _v.set(s.x, m.position.y + 1, s.z), 8, 2.2, { s: .07, t: 1.1, c: () => glowPal(2) }); }
    if (Math.random() < dt * (2.2 + (s.g >= 1 ? 4 : 0))) Bits.one(1, s.x + MR(-.35, .35), m.position.y + .7, s.z + MR(-.35, .35), 0, .4, 0, .024, 1.2, glowPal(1.6)); if (far > 34) { s.st = 'off'; m.visible = false; } }
}
function swallow() {
  const was = stage(); G.mush++; const now = stage(), up = now > was; G.tripT = trip01(); G.boost = TUNE.boostTime; Object.assign(U.uPulse.value, { x: K.x, y: K.z, z: 0, w: 1 }); pulse('cM'); hud.dirty = 1; const p = V(K.x, K.y + 1.6, K.z); Bits.burst(4, p, (PHONE ? 14 : 22) * (up ? 1.8 : 1), up ? 5 : 3.2, { s: up ? .14 : .1, t: 1.7, c: () => glowPal(2.2), spread: .3 }); man.jolly = up ? 2.6 : 1.4;
  if (up) { // one step nearer: a banner, a swell from the orchestra, and a different man
    say(STAGE_NAMES[now], ['', 'He has begun to laugh', 'He cannot stop laughing', 'He is not himself any more', 'All twelve mushrooms'][now]); G.sayT = 3.4; G.said[STAGE_NAMES[now]] = 1; if (now === 4) stat('santa', 'all twelve mushrooms'); Snd.play('stage', { i: now }); Bits.burst(1, p, 40, 6, { s: .07, t: 1.5, c: gold, spread: .5 }); G.trauma = .35; G.laughT = 9;
  } else Snd.play('shimmer');
  const m = G.mush; setTimeout(() => { if (G.mode === 'play') laughNow(up ? 'up' + now : m === 10 ? 'beard' : 'eat', up ? 2 : 1); }, up ? 700 : 160);
  if (m === 1) hint('Quick feet for a while. The reindeer still hear him run.', 'boost', 6); checkSleigh();
}

/* ---------- reindeer: heads down, heads up, gone ---------- */
function initDeer() {
  DEER.init(14); DEER.to(forest.scene); let i = 0;
  [3, 3, 3, 3, 2].forEach((n, g) => { const gl = [0, 2, 3, 5, 6][g], gr = { g: gl, d: [], st: 'graze', t: MR(1, 4), notice: 0 }; for (let k = 0; k < n; k++) { const d = DEER.list[i++]; d.gr = gr; gr.d.push(d); } groups.push(gr); }); herdHome();
}
function herdHome() { [0, 2, 3, 5, 6].forEach((gl, g) => { const gr = groups[g]; Object.assign(gr, { g: gl, x: GLADES[gl].x, z: GLADES[gl].z, st: 'graze', t: MR(1, 4), notice: 0, up: 0 }); gr.d.forEach((d, k) => { const a = k / gr.d.length * TAU + g; Object.assign(d, { st: 'graze', x: GLADES[gl].x + Math.cos(a) * 1.9, z: GLADES[gl].z + Math.sin(a) * 1.9, rot: a + 1.4 + k, up: 0, tackS: 0, v: 0, gone: false, look: 0, slot: -1 }); }); }); }
function bolt(gr) { // to the emptiest glade far from him
  let b = -1, bs = -1e9; GLADES.forEach((g, i) => { if (i === gr.g) return; const s = Math.hypot(g.x - K.x, g.z - K.z) - (groups.some(q => q !== gr && q.g === i && q.d.some(d => d.st !== 'rail' && d.st !== 'lead')) ? 40 : 0) - Math.hypot(g.x - GLADES[gr.g].x, g.z - GLADES[gr.g].z) * .35; if (s > bs) { bs = s; b = i; } });
  flee(gr, GLADES[b].x, GLADES[b].z); gr.g = b; { const q = gr.d.find(d => d.st === 'bolt') || K; Snd.play('snort', { x: q.x }); } if (stage() < 2 || Math.random() < .5) setTimeout(() => { if (G.mode === 'play') laughNow('lost', 1); }, 700); hint('They bolted. Creep, and stand quite still when their heads come up.', 'bolted', 6);
}
function flee(gr, x, z) { gr.x = x; gr.z = z; gr.st = 'bolt'; gr.notice = 0; gr.t = 0; let k = 0; for (const d of gr.d) if (d.st === 'graze' || d.st === 'bolt') { d.st = 'bolt'; d.to = V(x + Math.cos(k * 2.3) * 1.9, 0, z + Math.sin(k * 2.3) * 1.9); d.wait = k++ * .08; } }
function scare(x, z, r) { for (const gr of groups) if (gr.d.some(d => d.st === 'graze' && Math.hypot(d.x - x, d.z - z) < r)) bolt(gr); }
function steer(d, tx, tz, v, dt) { // walk or run toward a point, round the trees
  let dx = tx - d.x, dz = tz - d.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; for (const t of forest.trees) { if (t.st) continue; const ex = d.x - t.x, ez = d.z - t.z, e = Math.hypot(ex, ez); if (e < 1.7) { const k = (1.7 - e) * 1.5; dx += ex / e * k; dz += ez / e * k; } } const a = Math.atan2(dx, dz); d.rot = dampAng(d.rot, a, 7, dt); d.v = damp(d.v, v, 5, dt); d.x += Math.sin(d.rot) * d.v * dt; d.z += Math.cos(d.rot) * d.v * dt; return l;
}
function stepDeer(dt) {
  const sp = Math.hypot(K.vx, K.vz), A = K.act, loud = sp > 2.7 || (A && A.k === 'chop' && A.tree); let nb = null, nd = 1e9;   // running and chopping carry; nothing he has eaten makes him quiet
  for (const gr of groups) {
    const wild = gr.d.filter(d => d.st === 'graze'); gr.near = 1e9; if (!wild.length) { if (gr.st === 'bolt' && !gr.d.some(d => d.st === 'bolt')) gr.st = 'graze'; continue; }
    let near = 1e9; for (const d of wild) near = Math.min(near, Math.hypot(d.x - K.x, d.z - K.z)); gr.near = near; gr.t -= dt; if (near < nd) { nd = near; nb = gr; }
    if (gr.t <= 0) { gr.st = gr.st === 'look' ? 'graze' : 'look'; const q = gr.st === 'look' ? TUNE.lookT : TUNE.grazeT; gr.t = MR(q[0], q[1]); if (gr.st === 'look' && near < 14) Snd.play('grunt', { v: .8, x: wild[0].x }); }
    gr.up = damp(gr.up || 0, gr.st === 'look' ? 1 : 0, 6, dt); const seen = gr.st === 'look' && gr.up > .6 && sp > .7 && near < TUNE.sight, heard = loud && near < TUNE.earshot; const rate = (seen ? mix(1.3, .8, near / TUNE.sight) : 0) + (heard ? mix(1.5, .75, near / TUNE.earshot) : 0);
    if (G.mode === 'play') { if (rate) gr.notice += rate * dt / TUNE.noticeT; else gr.notice = Math.max(0, gr.notice - dt * .8); if (gr.notice >= 1) { bolt(gr); continue; } } else gr.notice = 0;
    if (near < 13 && wanted()) hint(TOUCH() ? 'Hold Creep while their heads are down. Let go when they look up.' : 'Hold the button to creep while their heads are down. Let go when they look up.', 'creep', 8); if (near < 8 && K.creep > .5 && (G.whis || 0) < G.t) { G.whis = G.t + 40; laughNow('creep', 1); }
  }
  G.herd = G.mode === 'play' && wanted() && nd < 14 ? nb : null; G.sneak = !!G.herd && nd < 12 && sp < 2.7 && !A && (K.creep > .4 || G.sneak);
  for (const d of DEER.list) {
    if (d.gone) continue; let look = 0;
    if (d.st === 'graze') { d.up = damp(d.up, d.gr.st === 'look' ? 1 : 0, 5 + d.i % 3, dt); const dist = Math.hypot(d.x - K.x, d.z - K.z), toMe = Math.atan2(K.x - d.x, K.z - d.z); if (d.up > .5) look = clamp(angDiff(d.rot, toMe), -1.1, 1.1); if (d.up < .3 && Math.sin(G.t * .35 + d.i * 2.1) > .55) { const h = d.gr; steer(d, h.x + Math.cos(d.i * 2.4 + G.t * .05) * 2.4, h.z + Math.sin(d.i * 2.4 + G.t * .05) * 2.4, .45, dt); } else d.v = damp(d.v, 0, 6, dt); for (const e of DEER.list) if (e !== d && e.st === 'graze') { const x = d.x - e.x, z = d.z - e.z, l = Math.hypot(x, z); if (l < 1.5 && l > .01) { d.x += x / l * dt * (1.5 - l); d.z += z / l * dt * (1.5 - l); } } }
    else if (d.st === 'bolt') { d.wait -= dt; d.up = damp(d.up, 1, 12, dt); if (d.wait < 0) { const l = steer(d, d.to.x, d.to.z, 9.2, dt); d.bt = (d.bt || 0) + dt; if (l < 1.8 || d.bt > 14) { d.bt = 0; d.st = 'graze'; if (!d.gr.d.some(e => e.st === 'bolt')) { d.gr.st = 'look'; d.gr.t = 1.2; } } if (Math.random() < dt * 7) Bits.burst(U.uSnow.value > .3 ? 2 : 3, V(d.x, groundH(d.x, d.z) + .1, d.z), 3, 2, { s: .08, t: .7, c: U.uSnow.value > .3 ? 0xeaf2ff : 0x8a5a2a }); } }
    else if (d.st === 'lead') { const k = K.lead.indexOf(d), gap = (hasSled() && K.behind ? 3 : 1.9) + k * 2.1; let L = 0, p = V(K.x, 0, K.z), tx = K.x, tz = K.z; for (let i = K.trail.length - 1; i >= 0; i--) { const q = K.trail[i], s = Math.hypot(q[0] - p.x, q[1] - p.z); L += s; p.set(q[0], 0, q[1]); tx = q[0]; tz = q[1]; if (L >= gap) break; } const l = Math.hypot(tx - d.x, tz - d.z); d.up = damp(d.up, 1, 5, dt); if (l > .35) steer(d, tx, tz, Math.min(7.6, l * 2.6), dt); else d.v = damp(d.v, 0, 8, dt); if (Math.hypot(d.x, d.z) < 9.6 && Math.hypot(K.x, K.z) < 9.6) { d.st = 'home'; d.slot = nextSlot(); K.lead.splice(k, 1); } }
    else if (d.st === 'home') { const tx = RAIL.x - 1.25, tz = RAIL.z - 3.9 + d.slot * 1.1, far = d.x > RAIL.x - .6; const gx = far ? RAIL.x + .3 : tx, gz = far ? RAIL.z + (d.z > RAIL.z ? 6 : -5.6) : tz; const round = far && Math.abs(d.z - gz) > .9; const l = steer(d, round ? gx + .6 : (far ? RAIL.x - 1.6 : tx), round ? gz : (far ? gz : tz), 4.2, dt); d.up = 1; d.ht = (d.ht || 0) + dt; if ((!far && l < .5) || d.ht > 6) { d.st = 'rail'; d.ht = 0; G.deer++; pulse('cD'); hud.dirty = 1; Snd.play('bells', { n: 8 }); Bits.burst(1, V(d.x, d.y + 1.3, d.z), 14, 2, { s: .03, c: gold }); if (G.deer === 1) tradition('The Bells'); laughNow('home'); checkSleigh(); } }
    else if (d.st === 'rail') { const tx = RAIL.x - 1.25, tz = RAIL.z - 3.9 + d.slot * 1.1; d.x = damp(d.x, tx, 5, dt); d.z = damp(d.z, tz, 5, dt); d.rot = dampAng(d.rot, Math.PI / 2, 6, dt); d.v = 0; d.up = damp(d.up, Math.sin(G.t * .4 + d.i * 1.9) > -.2 ? 1 : .15, 3, dt); d.tackS = damp(d.tackS, 1, 6, dt); look = Math.sin(G.t * .5 + d.i * 3) * .5; }
    if (d.st !== 'team') { d.y = groundH(d.x, d.z) + U.uSnow.value * .05; d.root.position.set(d.x, d.y, d.z); d.root.rotation.set(0, d.rot, 0); DEER.pose(d, dt, d.v, { look }); d.trk = (d.trk || 0) + d.v * dt; if (d.trk > .42) { d.trk = 0; const s = (d.hs = -(d.hs || 1)); Stamps.add(d.x + Math.cos(d.rot) * .13 * s, d.z - Math.sin(d.rot) * .13 * s, .13, .15, d.rot, 1, .8); } }
  }
}
const nextSlot = () => { const used = DEER.list.map(d => d.slot); for (const i of [4, 3, 5, 2, 6, 1, 7, 0]) if (!used.includes(i)) return i; return 0; };

/* ---------- one button: whatever makes sense where he stands ---------- */
const wanted = () => G.deer + K.lead.length + DEER.list.filter(d => d.st === 'home').length < TUNE.deerNeeded;
function target() {
  if (G.mode !== 'play' || K.act) return null; if (G.ready && Math.hypot(K.x - STOCKS.x, K.z - STOCKS.z) < 3.6) return { k: 'climb', x: STOCKS.x, y: 2.4, z: STOCKS.z };
  let b = null, bd = 2.1; for (const s of shrooms) if (s.st === 'up' && s.t > .35) { const d = Math.hypot(s.x - K.x, s.z - K.z); if (d < bd) { bd = d; b = { k: 'mush', s, x: s.x, y: lift(s.x, s.z) + 1.35, z: s.z }; } } if (b) return b;
  bd = TUNE.ropeR; if (wanted()) for (const d of DEER.list) if (d.st === 'graze') { const l = Math.hypot(d.x - K.x, d.z - K.z); if (l < bd) { bd = l; b = { k: 'deer', d, x: d.x, y: d.y + 2.3, z: d.z }; } } return b;
}
function grab() {
  const t = target(); if (!t) return false; K.rot0 = Math.atan2(t.x - K.x, t.z - K.z); In.go = null;
  if (t.k === 'climb') { launch(); return true; } if (t.k === 'mush') { K.act = { k: 'eat', t: 0, s: t.s, face: K.rot0 }; t.s.st = 'held'; Snd.play('pick'); if (!G.mush) laughNow('smell', 2); } else { K.act = { k: 'rope', t: 0, d: t.d, face: K.rot0 }; Snd.play('rope'); } return true;
}
const nearHerd = () => { let b = null, bd = 14; if (G.mode === 'play' && wanted()) for (const d of DEER.list) if (d.st === 'graze') { const l = Math.hypot(d.x - K.x, d.z - K.z); if (l < bd) { bd = l; b = d; } } return b; };
function act() { if (G.mode !== 'play') return; if (K.act) { beat(); return; } if (grab()) return; const d = context() === 'creep' && nearHerd(); if (d) { send({ k: 'stalk', o: d, x: d.x, z: d.z }); return; } axe(); }
const letGo = () => { if (In.go && In.go.k === 'stalk') { In.go = null; } };   // let go of Creep and he stands still
const context = () => { const t = target(); if (t) return t.k; if (K.act && K.act.k === 'chop') return 'chop'; const tr = nearestTree(1.75), h = nearHerd(); if (h && !(tr && Math.hypot(h.x - K.x, h.z - K.z) > 11.5)) return 'creep'; return tr ? 'chop' : 'axe'; };

/* Sent by a tap or a click: he finds a way there by himself and does what the thing is for.
   The forest is a grid of half-unit cells; the way is the shortest one (A*), then pulled straight. */
const NAV = { n: 148, c: .5, b: new Uint8Array(148 * 148), g: new Float32Array(148 * 148), from: new Int32Array(148 * 148), at: v => clamp(Math.floor(v / .5) + 74, 0, 147), pos: i => (i - 73.5) * .5 };
function navMap() { const { n, c, b } = NAV; b.fill(0); const put = (x, z, r) => { const R_ = r + .4, i0 = NAV.at(x - R_), i1 = NAV.at(x + R_), j0 = NAV.at(z - R_), j1 = NAV.at(z + R_); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(NAV.pos(i) - x, NAV.pos(j) - z) < R_) b[j * n + i] = 1; }; for (const t of forest.trees) if (!t.st) put(t.x, t.z, t.r); for (const q of forest.solids) put(q.x, q.z, q.r); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(NAV.pos(i), NAV.pos(j)) > EDGE + .3) b[j * n + i] = 1; }
function clearLine(x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), k = Math.ceil(l / .22); for (let i = 1; i < k; i++) { const t = i / k; if (NAV.b[NAV.at(mix(z0, z1, t)) * NAV.n + NAV.at(mix(x0, x1, t))]) return false; } return true; }
function route(x1, z1, stop) {
  const { n, b, g, from } = NAV, x0 = K.x, z0 = K.z; navMap(); if (clearLine(x0, z0, x1, z1)) return [[x1, z1]]; let si = NAV.at(x0), sj = NAV.at(z0); if (b[sj * n + si]) { let bd = 1e9, q = null; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const I = si + i, J = sj + j; if (I < 0 || J < 0 || I >= n || J >= n || b[J * n + I]) continue; const d = i * i + j * j; if (d < bd) { bd = d; q = [I, J]; } } if (q) [si, sj] = q; }
  g.fill(1e9); const heap = [], push_ = (k, f) => { let i = heap.length; heap.push([f, k]); while (i) { const p = i - 1 >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; heap[p] = [f, k]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return r; };
  const s = sj * n + si; g[s] = 0; from[s] = -1; const H = (i, j) => Math.hypot(NAV.pos(i) - x1, NAV.pos(j) - z1); push_(s, H(si, sj)); let end = -1, best = s, bh = 1e9, it = 0; while (heap.length && it++ < 16000) { const [f, k] = pop(), i = k % n, j = (k - i) / n, h = H(i, j); if (f > g[k] + h + 1e-3) continue; if (h < bh) { bh = h; best = k; } if (h <= Math.max(.36, stop * .85)) { end = k; break; } for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const I = i + di, J = j + dj; if (I < 0 || J < 0 || I >= n || J >= n) continue; const q = J * n + I; if (b[q] || (di && dj && (b[j * n + I] || b[J * n + i]))) continue; const c = g[k] + (di && dj ? .7071 : .5); if (c < g[q] - 1e-4) { g[q] = c; from[q] = k; push_(q, c + H(I, J)); } } }
  const raw = []; for (let k = end >= 0 ? end : best; k >= 0; k = from[k]) raw.push([NAV.pos(k % n), NAV.pos((k - k % n) / n)]); raw.reverse(); if (end >= 0 && clearLine(raw[raw.length - 1][0], raw[raw.length - 1][1], x1, z1)) raw.push([x1, z1]); const out = []; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !clearLine(raw[i][0], raw[i][1], raw[j][0], raw[j][1])) j--; out.push(raw[j]); i = j; } return out.length ? out : raw;
}
function send(go) { In.go = go; Object.assign(go, { t: 0, far: 1e9, stuck: 0, way: null, i: 0, again: 0 }); }
function autoWalk(dt) {
  const g = In.go; if (!g) return null; g.t += dt; let x = g.x, z = g.z, stop = .3; const done = () => { In.go = null; return null; };
  if (g.k === 'tree') { if (g.o.st) return done(); stop = g.o.r + 1.0; } else if (g.k === 'mush') { if (g.o.st !== 'up') return done(); stop = 1.1; } else if (g.k === 'deer' || g.k === 'stalk') { if (g.o.st !== 'graze' || !wanted()) return done(); x = g.o.x; z = g.o.z; stop = g.k === 'deer' ? TUNE.earshot + 1.2 : TUNE.ropeR - .3; } else if (g.k === 'climb') stop = 2.9; else if (g.k === 'find') { if (g.o.st !== 'lie') return done(); }
  const l = Math.hypot(x - K.x, z - K.z); if (l < stop) { K.rot = Math.atan2(x - K.x, z - K.z); if (g.k === 'tree') { axe(); return [0, 0, 0]; } if (g.k === 'deer' && l < TUNE.ropeR) grab(); else if (g.k === 'deer') hint(TOUCH() ? 'Close enough. Now hold Creep, and let go when they look up.' : 'Close enough. Now hold the button to creep, and let go when they look up.', 'edge', 6); if (g.k === 'mush' || g.k === 'stalk' || g.k === 'climb') grab(); return done(); }
  g.again -= dt; if (!g.way || ((g.k === 'deer' || g.k === 'stalk') && g.again < 0 && Math.hypot(x - g.wx, z - g.wz) > .8) || g.stuck > .7) { if (g.stuck > .7 && ++g.tries > 4) return done(); g.tries = g.tries || 0; g.way = route(x, z, stop); g.i = 0; g.again = .8; g.wx = x; g.wz = z; g.stuck = 0; }
  while (g.i < g.way.length && Math.hypot(g.way[g.i][0] - K.x, g.way[g.i][1] - K.z) < .32) g.i++; const p = g.way[g.i]; if (!p) { if (g.k === 'spot' || g.k === 'find' || g.ends) return done(); g.ends = 1; g.way = null; return [0, 0, 0]; }
  let m = 1; if (g.k === 'stalk') m = .5; else if (l < 1) m = .75;
  const v = Math.hypot(K.vx, K.vz), mv = Math.hypot(K.x - (g.px === undefined ? 1e9 : g.px), K.z - (g.pz || 0)); if (m && dt > 0 && mv < .3 * dt * (m < .62 ? TUNE.creep : TUNE.run)) g.stuck += dt; else g.stuck = Math.max(0, g.stuck - dt); g.px = K.x; g.pz = K.z; const dx = p[0] - K.x, dz = p[1] - K.z, n = Math.hypot(dx, dz) || 1; return [dx / n, dz / n, m];
}
const gr_near = gr => gr.d.filter(q => q.st === 'graze').map(q => [Math.hypot(q.x - K.x, q.z - K.z), q]).sort((a, b) => a[0] - b[0]).map(q => q[1])[0];
function roped(d) { d.st = 'lead'; K.lead.push(d); { const gr = d.gr; gr.st = 'graze'; gr.t = Math.max(gr.t, 2.4); gr.notice = 0; }   // the rest go on grazing: he can take the whole herd if he keeps sneaking
  if (In.axe && wanted()) { const o = gr_near(d.gr); if (o) send({ k: 'stalk', o, x: o.x, z: o.z }); } Snd.play('got'); Snd.play('bells', { n: 4 }); man.jolly = .8; hint(wanted() && gr_near(d.gr) ? 'Got one. Keep sneaking and he can take the others too.' : 'Lead them home to the rail by the fire.', wanted() && gr_near(d.gr) ? 'got' : 'gothome', 6); laughNow('got', 2); }

/* ---------- the woodsman, step by step ---------- */
function collide(o, r) {
  const push = (x, z, R_) => { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz), m = R_ + r; if (d < m && d > 1e-4) { o.x = x + dx / d * m; o.z = z + dz / d * m; } };
  for (const s of forest.solids) push(s.x, s.z, s.r); for (const t of forest.trees) if (!t.st) push(t.x, t.z, t.r); const d = Math.hypot(o.x, o.z); if (d > EDGE) { o.x *= EDGE / d; o.z *= EDGE / d; }
}
function stepMan(dt) {
  const n = man.n, A = K.act; let mx = In.x, mz = In.z, m = Math.min(1, Math.hypot(mx, mz)); if (m > .05) In.go = null; else if (In.to) { mx = In.to[0] - K.x; mz = In.to[1] - K.z; const l_ = Math.hypot(mx, mz); m = l_ < .45 ? 0 : l_ < 2.3 || (G.herd && G.herd.near < TUNE.earshot + 1.5) ? .5 : 1; In.go = null; } else if (In.go && !A && G.mode === 'play') { const w = autoWalk(dt); if (K.act) return stepMan(0); if (w) { mx = w[0]; mz = w[1]; m = w[2]; } } if (G.mode !== 'play') m = 0; const creep = m > 0 && (In.creep || m < .62); K.creep = damp(K.creep, creep ? 1 : 0, 10, dt); let top = creep ? TUNE.creep : G.boost > 0 ? TUNE.boostRun : TUNE.run; if (K.lead.length) top = Math.min(top, 5.2);
  // running straight with the sled, he hops on the back and rides
  { const turn = m ? Math.abs(angDiff(K.rot, Math.atan2(mx, mz))) : 9, go = hasSled() && !A && !creep && m > .9 && !K.lead.length && !K.behind && Math.hypot(K.vx, K.vz) > 4.2; if (go && turn < (K.ride > 0 ? 1.1 : .5)) K.str = (K.str || 0) + dt; else K.str = 0; const on = K.str > TUNE.rideAfter; if (on && !K.on) { Snd.play('swing'); if ((G.wheeT || 0) < G.t) { G.wheeT = G.t + 16; laughNow('ride', 1); } hint('Hop on! Run straight and the sled carries him.', 'ride', 4); } K.on = on; K.ride = damp(K.ride || 0, on ? 1 : 0, 7, dt); if (K.ride > .02) top = mix(top, TUNE.ride, K.ride); if (on && Math.random() < dt * 40) for (const q of [-1, 1]) Bits.one(U.uSnow.value > .25 ? 2 : 3, K.sx + Math.cos(K.rot) * .35 * q, K.y + .1, K.sz - Math.sin(K.rot) * .35 * q, Math.cos(K.rot) * q * 1.6 - K.vx * .1, MR(.8, 2), -Math.sin(K.rot) * q * 1.6 - K.vz * .1, MR(.04, .09), .7, U.uSnow.value > .25 ? 0xeaf2ff : 0xb0702c); }
  if (A) m = 0; const l = Math.hypot(mx, mz) || 1, k = A ? 16 : 11; K.vx = damp(K.vx, m ? mx / l * top : 0, k, dt); K.vz = damp(K.vz, m ? mz / l * top : 0, k, dt); K.x += K.vx * dt; K.z += K.vz * dt; if (m) K.rot = dampAng(K.rot, Math.atan2(mx, mz), 12, dt); collide(K, .32); K.y = groundH(K.x, K.z) + U.uSnow.value * .05; const v = Math.hypot(K.vx, K.vz); K.still = v < .3 ? K.still + dt : 0;
  const tl = K.trail[K.trail.length - 1]; if (!tl || Math.hypot(tl[0] - K.x, tl[1] - K.z) > .22) { K.trail.push([K.x, K.z]); if (K.trail.length > 160) K.trail.shift(); }
  // tracks and footsteps
  if (K.ride < .5 || !K.ride) K.foot += v * dt; if (K.foot > (creep ? .42 : .74)) { K.foot = 0; K.side *= -1; const wet = streamD(K.x, K.z) < 1.2 && U.uSnow.value < .5; Snd.play(wet ? 'splash' : 'step', { snow: U.uSnow.value, v: creep ? .3 : 1 }); Stamps.add(K.x + Math.cos(K.rot) * .13 * K.side, K.z - Math.sin(K.rot) * .13 * K.side, .3, .34, K.rot, 0, 1); if (!creep) Bits.burst(U.uSnow.value > .25 ? 2 : 3, V(K.x, K.y + .08, K.z), U.uSnow.value > .25 ? 3 : 1, 1.3, { s: .055, t: .6, c: U.uSnow.value > .25 ? 0xeaf2ff : 0xa8702c }); }
  // the push sled swings round him: in front to push, behind when he creeps, ropes a deer or chops
  if (G.parked) { sled.userData.t = 1; const P = V(PILE.x + 2.6, 0, PILE.z + 1.5); K.sx = damp(K.sx, P.x, 2.2, dt); K.sz = damp(K.sz, P.z, 2.2, dt); sled.userData.r = dampAng(sled.userData.r || 0, .5, 3, dt); sled.position.set(K.sx, groundH(K.sx, K.sz) + U.uSnow.value * .1, K.sz); sled.rotation.set(0, sled.userData.r, 0); sled.scale.setScalar(1); sled.updateMatrixWorld(true); }
  if (hasSled()) { K.behind = K.creep > .5 || (A && A.k !== 'eat') || (K.still > .2 && K.behind); const want = K.rot + (K.behind ? Math.PI : 0), old = [K.sx, K.sz]; K.sa = dampAng(K.sa, want, K.behind ? 5 : 8, dt); const o = { x: K.x + Math.sin(K.sa) * 1.42, z: K.z + Math.cos(K.sa) * 1.42 }; collide(o, .3); K.sx = damp(K.sx, o.x, 18, dt); K.sz = damp(K.sz, o.z, 18, dt); sled.userData.t = Math.min(1, (sled.userData.t || 0) + dt * 1.5); const h = groundH(K.sx, K.sz) + U.uSnow.value * .1, r = Math.atan2(K.sx - K.x, K.sz - K.z) + (K.behind ? Math.PI : 0); sled.userData.r = dampAng(sled.userData.r === undefined ? r : sled.userData.r, r, 12, dt); sled.position.set(K.sx, h, K.sz); const f = facing(sled.userData.r); sled.rotation.set(Math.atan2(groundH(K.sx - f.x * .6, K.sz - f.z * .6) - groundH(K.sx + f.x * .6, K.sz + f.z * .6), 1.2), sled.userData.r, 0, 'YXZ'); sled.scale.setScalar(Math.max(.01, spring(sled.userData.t))); sled.updateMatrixWorld(true); K.sl = (K.sl || 0) + Math.hypot(K.sx - old[0], K.sz - old[1]); if (K.sl > .3) { K.sl = 0; for (const s of [-1, 1]) Stamps.add(K.sx + Math.cos(sled.userData.r) * .33 * s, K.sz - Math.sin(sled.userData.r) * .33 * s, .42, .4, sled.userData.r, 2, .85); } }
  man.root.position.set(K.x, K.y, K.z); man.root.rotation.y = K.rot; n.axe.visible = true;
  // poses
  man.jolly = Math.max(0, man.jolly - dt); man.laugh = Math.max(0, man.laugh - dt); const lg = man.laugh > 0 ? 1 : 0, hop = lg * (.2 + Snd.mouthV) * Math.abs(Math.sin(G.t * 15)) * .035, pushing = hasSled() && !K.behind && !A; const P = { mo: lg && !Snd.live() ? .7 + .35 * Math.sin(G.t * 22) : .1 };
  if (A) {
    A.t += dt; const t = A.t; if (A.face !== undefined) K.rot = dampAng(K.rot, A.face, 14, dt);
    if (A.k === 'chop') {
      const T0 = TUNE.chopTime, tr = A.tree, u = t / T0; if (tr && !tr.st) { const a = Math.atan2(tr.x - K.x, tr.z - K.z); K.rot = dampAng(K.rot, a, 18, dt); const d = Math.hypot(tr.x - K.x, tr.z - K.z), w = tr.r + .86; K.x += Math.sin(a) * (d - w) * Math.min(1, dt * 12); K.z += Math.cos(a) * (d - w) * Math.min(1, dt * 12); }
      const back = u < .5, q = back ? sstep(0, .42, u) : 1 - sstep(.5, .64, u); Object.assign(P, { tw: mix(.42, -.95, q), lean: mix(.2, -.06, q), rx: mix(-1.42, -1.75, q), rz: mix(.42, -.5, q), rf: mix(-.12, -1.05, q), lx: mix(-1.35, -1.5, q), lz: mix(-.5, -.62, q), lf: mix(-.25, -.9, q), ax: mix(3.35, 2.5, q), az: mix(-1.35, -.9, q), ll: -.32, ls: .3, rl: .3, rs: .22, y: -.05, hy: mix(-.3, .6, q) });
      if (!A.hit && u > .56) { A.hit = 1; if (tr && !tr.st) { tr.hp--; tr.shake = 1; Snd.play('chop'); G.trauma = Math.min(1, G.trauma + .1); const p = V(tr.x + (K.x - tr.x) * .32, K.y + .95, tr.z + (K.z - tr.z) * .32), dir = V(K.x - tr.x, 1.2, K.z - tr.z).normalize(); Bits.burst(0, p, 9, 4.4, { dir, wide: .6, s: .07, t: 1.2, c: () => _c.clone().set(mpick([0xe8bd80, 0xd8a562, 0x7a5636])) }); Bits.burst(U.uSnow.value > .2 ? 2 : 3, V(tr.x, K.y + 2.6, tr.z), 7, 1.2, { s: .09, t: 1.6, spread: 1, c: U.uSnow.value > .2 ? 0xeaf2ff : tr.kind[0] === 'b' ? 0xd89a2c : 0x3a5a28 }); if (A.good && !A.early) sweet(A); else if (!A.good) G.combo = 0; if (tr.hp <= 0) { if (!tr.st) fell(tr); hint('Timber! Walk over the logs to pick them up.', 'fell'); } else if (G.wood < 9) hint('Tap again just as the axe lands: one clean stroke does the work of two.', 'beat', 6); } }
      if (u >= 1) { K.act = null; if ((In.axe || (In.go && In.go.k === 'tree' && !In.go.o.st)) && nearestTree(1.75)) axe(); }
      man.set(P, dt, back ? 20 : 34);
    } else if (A.k === 'eat') {
      const m = A.s.mesh; openTo(m, A.s.g); if (t < .42) { Object.assign(P, { y: -.34, lean: .85, ll: -1.15, ls: 1.35, rl: -.35, rs: 1.3, lx: -1.15, lz: .1, lf: -.25, hx: -.1 }); if (t > .28 && !A.up) { A.up = 1; } } else { const c = Math.sin(t * 26) * .5 + .5; Object.assign(P, { lean: -.06, lx: -1.12, lz: -.42, lf: -1.72, hx: -.12 + c * .1, mo: .25 + c * .7 }); }
      if (A.up) { n.handL.getWorldPosition(_v); m.position.lerp(_v.setY(_v.y - .02), Math.min(1, dt * 16)); m.rotation.set(-.4, K.rot, 0); const s = A.s.s * mix(mix(.4, .62, A.s.g), 0, A.b ? A.b / 3 : 0); m.scale.setScalar(Math.max(.001, damp(m.scale.x, s, 14, dt))); }
      for (const [i, at] of [[1, .68], [2, .9], [3, 1.1]]) if (t > at && (A.b || 0) < i) { A.b = i; Snd.play('munch', { i }); n.head.getWorldPosition(_v); Bits.burst(0, _v.clone().add(facing(K.rot).multiplyScalar(.3)), 5, 1.6, { s: .035, t: .7, c: () => _c.clone().set(mpick([0xd81a12, 0xfff3dc])) }); }
      if (t > 1.24) { m.visible = false; A.s.st = 'off'; K.act = null; swallow(); } man.set(P, dt, 15);
    } else if (A.k === 'find') { // stoop, then hold it up and laugh
      const m = A.f.m, up = sstep(.42, .62, t); if (t < .42) Object.assign(P, { y: -.34, lean: .85, ll: -1.15, ls: 1.35, rl: -.35, rs: 1.3, lx: -1.15, lz: .1, lf: -.25, hx: -.1 }); else Object.assign(P, { lean: -.12, lx: -2.75, lz: .1, lf: -.25, hx: -.42, y: Math.abs(Math.sin(t * 9)) * .06 * lg, ax: 1.42, rx: -.55, rf: -2, rz: -.12 }); n.handL.getWorldPosition(_v); if (t > .3) { m.position.lerp(_v.setY(_v.y + .06 * up), Math.min(1, dt * 18)); m.rotation.set(0, mix(m.rotation.y, K.rot + Math.sin(t * 3) * .5, .2), 0); m.scale.setScalar(damp(m.scale.x, (m.userData.big || .95) * .9, 10, dt)); }
      if (t > .46 && !A.said) { A.said = 1; if (!A.quick || (G.sayT || 0) < .2) { say(TOYS[A.f.i], `${G.toys + 1} of ${TUNE.giftNeed} for the sack`); G.sayT = 1.5; } Snd.play(A.f.i > 12 ? 'gift' : A.f.i > 7 ? 'glass' : 'find'); Snd.ring('joy', { v: 1, delay: .1 }); if (A.quick) { if (Math.random() < .45) laughNow('found', 0); } else laughNow('first', 2); Bits.burst(1, _v, 18, 3, { s: .035, t: 1.1, c: gold }); } if (t > (A.quick ? .95 : 1.7)) { K.act = null; pocket(A.f); } man.set(P, dt, 14);
    } else if (A.k === 'rope') { const q = t < .3 ? 1 : 0; Object.assign(P, { rx: q ? -2.6 : -1.35, rf: q ? -.7 : -.1, rz: q ? -.4 : 0, lx: -.6, lf: -.7, tw: q ? -.45 : .3, lean: q ? -.05 : .16, ll: -.25, rl: .25, ax: 1.5 }); n.axe.visible = false; A.u = clamp((t - .26) / .2); if (t > .52) { K.act = null; if (A.d.st === 'graze') roped(A.d); } man.set(P, dt, 18); }
  } else {
    man.phase += v * dt * mix(2.05, 3.3, K.creep); const p = man.phase, w = clamp(v / 4.6), s = Math.sin(p), c = Math.cos(p), cr = K.creep, idle = Math.sin(G.t * 1.6); const j = man.jolly > 0 ? 1 : 0;
    Object.assign(P, { y: Math.abs(c) * .055 * w - cr * .16 + hop + idle * .004, lean: .15 * w + cr * .46 + (pushing ? .16 : 0) - lg * .1, tw: s * .12 * w, roll: s * .03 * w + (G.trip > .5 ? Math.sin(G.t * 2) * .04 * G.trip : 0), ll: -s * .78 * w - cr * .3, ls: Math.max(0, c) * 1.0 * w + cr * .5, rl: s * .78 * w - cr * .3, rs: Math.max(0, -c) * 1.0 * w + cr * .5, hx: -cr * .38 - .06 * w - lg * .3, hy: (1 - w) * Math.sin(G.t * .5) * .3, lx: s * .75 * w - cr * .55, lf: -.35 - .5 * w - cr * .5, lz: .16 + cr * .2, sk: -Math.abs(s) * .05 * w });
    if (pushing && K.ride > .3) { const kick = Math.max(0, Math.sin(G.t * 5)); Object.assign(P, { y: .2 + Math.abs(Math.sin(G.t * 11)) * .02, lean: .34, ll: -.25, ls: .3, rl: .55 * kick, rs: .5 * kick, lx: -1.2, lf: -.3, lz: -.05, rx: -1.2, rf: -.3, rz: .05, hx: -.4, tw: 0, sk: -.2 }); } else if (pushing) Object.assign(P, { lx: -1.02, lf: -.42, lz: -.05, rx: -1.02, rf: -.42, rz: .05 }); else Object.assign(P, { rx: -.55 - s * .1 * w, rf: -2.0, rz: -.12, ax: 1.42 }); if (pushing || K.lead.length) n.axe.visible = false; if (K.lead.length && !pushing) Object.assign(P, { rx: .35, rf: -.5, rz: -.3 }); if (j && v < 1) Object.assign(P, { lx: -2.5, lz: .5, lf: -.3 + Math.sin(G.t * 14) * .2, y: Math.abs(Math.sin(G.t * 9)) * .12 }); man.set(P, dt, 16);
  }
  man.root.updateMatrixWorld(true);
}

/* ---------- light, snow and mood follow the two dials ---------- */
const col = h => new T.Color(h), MOOD = [
  { at: 0, sun: col(0xffbe78), si: 7.4, sky: col(0x9db6d2), gr: col(0x6b5636), hi: 1.5, haze: col(0xb39464), rim: col(0x8a7038), ex: 1.12, tint: V(1.02, 1, .97) },
  { at: .3, sun: col(0xffdcb4), si: 4.9, sky: col(0xa9c0dc), gr: col(0x6f6a62), hi: 1.45, haze: col(0x9aa0a6), rim: col(0x8a8a80), ex: 1.06, tint: V(1.01, 1, 1) },
  { at: .62, sun: col(0xffbe9a), si: 2.6, sky: col(0x7f9ae0), gr: col(0x4c5490), hi: 1.05, haze: col(0x4a5890), rim: col(0x6f7cc0), ex: 1.04, tint: V(1, .99, 1.03) },
  { at: 1, sun: col(0x8fb0ff), si: 1.25, sky: col(0x3a5cc8), gr: col(0x223274), hi: .62, haze: col(0x0f1f48), rim: col(0x4a6ec0), ex: 1.14, tint: V(.97, 1, 1.06) }
];
function mood() {
  const w = clamp(G.winter); let i = 0; while (i < MOOD.length - 2 && w > MOOD[i + 1].at) i++; const a = MOOD[i], b = MOOD[i + 1], t = sstep(0, 1, (w - a.at) / (b.at - a.at)), c = (k, o) => o.copy(a[k]).lerp(b[k], t);
  c('sun', sun.color); sun.intensity = mix(a.si, b.si, t); c('sky', hemi.color); c('gr', hemi.groundColor); hemi.intensity = mix(a.hi, b.hi, t); c('haze', U.uHaze.value); c('rim', U.uRim.value); Post.fin.uniforms.uExp.value = mix(a.ex, b.ex, t); Post.fin.uniforms.uTint.value.copy(a.tint).lerp(b.tint, t);
  U.uSnow.value = w; U.uXmas.value = clamp(w * .62 + G.trip * .5); U.uLFOn.value = sstep(.3, .75, U.uXmas.value) * (.45 + .55 * w); fireL.intensity = (20 - w * 8) * (.93 + .07 * Math.sin(U.uTime.value * 9) * Math.sin(U.uTime.value * 5.3)); manL.intensity = 4 + w * 1.5;
}
const winterOf = () => Math.min(1, Math.min(G.wood, WOOD_ALL) / WOOD_ALL * .3 + Math.min(G.deer, TUNE.deerNeeded) / TUNE.deerNeeded * .25 + Math.min(G.toys, TUNE.giftNeed) / TUNE.giftNeed * .2 + Math.min(G.mush, TUNE.mushNeed) / TUNE.mushNeed * .25);
function stepWorld(dt) { // shared by every mode
  G.trip = damp(G.trip, G.tripT, .55, dt); if (Math.abs(G.trip - G.tripT) < .002) G.trip = G.tripT; const want = G.mode === 'title' ? 0 : winterOf(); if (G.mode === 'play' || G.mode === 'title') G.winter = damp(G.winter, want, .35, dt);
  U.uTrip.value = G.trip; U.uGent.value = damp(U.uGent.value, G.gentle ? .3 : 1, 3, dt); man.grow(G.trip); const p = U.uPulse.value; if (p.w > 0) { p.z += dt * 13; p.w = Math.max(0, 1 - p.z / 34); } G.trauma = Math.max(0, G.trauma - dt * 1.9);
  if (G.trip >= .3 && U.uXmas.value > .3) tradition('The Tree');
}

/* ---------- take-off ---------- */
const Lq = { t: 0 };
function hopY(t) { // height of the runners during the run-up: three bounds, then up
  const h = [1.0, 1.7, 2.7]; if (t < 0) return 0; const i = Math.floor(t / .78); if (i < 3) return Math.sin((t / .78 - i) * Math.PI) * h[i]; const u = t - 2.34; return u * 2.4 + u * u * 2.2;
}
function launch() {
  if (G.mode !== 'play') return; G.mode = 'launch'; stat('fly', 'take-off'); G.airT = G.t; Lq.t = 0; Lq.from = []; Lq.z = STOCKS.z; Lq.v = 0; In.axe = 0; $('hud').classList.remove('on'); hideHint(); const team = DEER.list.filter(d => d.st === 'rail').slice(0, 8); DEER.list.forEach(d => { if (!team.includes(d) && d.st !== 'graze') d.gone = true; }); team.forEach((d, i) => { d.st = 'team'; d.k = i; Lq.from[i] = [d.x, d.y, d.z, d.rot]; }); G.team = team; Lq.k0 = [K.x, K.y, K.z, K.rot]; sleigh.sack.scale.setScalar(.001); Lq.cam = null; Lq.v1 = 0; In.go = In.to = null; F.want = null; laughNow('up4', 2); Snd.play('riser'); Snd.play('bells', { n: 10 }); G.tripT = 1; clearSave();
}
/* Eight reindeer in pairs ahead of the sleigh. at(d) gives the place on the path d units ahead of it. */
function placeTeam(dt, at, fly, v) {
  G.team.forEach((d, i) => { const k = i >> 1, s = i % 2 ? -1 : 1, o = at(2.75 + k * 1.62), rx = Math.cos(o.rot), rz = -Math.sin(o.rot); { const r = o.roll || 0, c = Math.cos(r) * s * .56, h = Math.sin(r) * s * .56; d.root.position.set(o.x + rx * c, o.y + .12 + h + Math.sin(U.uTime.value * 3.1 + k * .9) * .1 * fly, o.z + rz * c); } d.root.rotation.set(o.pitch || 0, o.rot, o.roll || 0, 'YXZ'); d.up = 1; d.tackS = 1; if (fly > .5) DEER.pose(d, dt, v, { fly: 1 }); else DEER.pose(d, dt, v); });
}
function reins() { const p = (x, y, z, o) => V(x, y, z).applyMatrix4(o); const hl = man.n.handL.getWorldPosition(V()), hr = man.n.handR.getWorldPosition(V()); G.team.forEach((d, i) => { const s = i % 2 ? -1 : 1, m = d.n.body.matrixWorld; const c = p(-s * .1, .22, .55, m); if (i < 2) Ropes.add(s > 0 ? hl : hr, c, .1, .016); else Ropes.add(p(-s * .1, .22, .5, G.team[i - 2].n.body.matrixWorld), c, .03, .016); if (i < 2) Ropes.add(p(s * .3, .5, 2.0, sleigh.root.matrixWorld), p(s * .2, -.02, -.4, m), .04, .022); }); }
function sit(dt, wild) { // he rides, and cannot keep still
  const t = U.uTime.value, lg = man.laugh > 0 ? 1 : 0; man.laugh = Math.max(0, man.laugh - dt); man.jolly = Math.max(0, man.jolly - dt); const up = man.jolly > 0 ? 1 : 0; const n = man.n; n.axe.visible = false; man.root.position.set(0, .2 + Math.abs(Math.sin(t * 5.2)) * .05 * wild, -.1); man.root.rotation.set(0, 0, 0);
  man.set({ ll: -1.4, ls: 1.15, rl: -1.4, rs: 1.15, lean: -.05 + Math.sin(t * 2.6) * .07 * wild - lg * .14, tw: Math.sin(t * 1.7) * .22 * wild, roll: Math.sin(t * 2.1) * .1 * wild, lx: up ? -2.8 + Math.sin(t * 15) * .3 : -1.05 + Math.sin(t * 5) * .1, lz: up ? .45 : .1, lf: up ? -.2 : -.5, rx: F.throw > 0 ? -.4 : up ? -2.7 - Math.sin(t * 15) * .3 : -1.05 - Math.sin(t * 5) * .1, rz: F.throw > 0 ? -1.5 : up ? -.45 : -.1, rf: F.throw > 0 ? -.1 : up ? -.2 : -.5, hx: -.08 - lg * .32, hy: Math.sin(t * .9) * .4 * wild, hz: Math.sin(t * 2.3) * .08 * wild, mo: lg && !Snd.live() ? .7 + .4 * Math.sin(t * 22) : .15, sk: .5 }, dt, 13);
}
function stepLaunch(dt) {
  Lq.t += dt; const t = Lq.t, t0 = 1.75; const go = t - t0; if (go > 0) Lq.v = Math.min(15, Lq.v + dt * (go < 2.4 ? 4.2 : 6)); Lq.z -= Lq.v * dt; const y0 = groundH(STOCKS.x, STOCKS.z) + .52; const ground = z => groundH(STOCKS.x, z) + .1;
  const at = d => { const q = go + d / Math.max(6, Lq.v + 3) * (go > 0 ? 1 : 0), z = Lq.z - d, h = hopY(q); const b = d < 1.5 && go < .2 ? y0 * (1 - sstep(0, .2, go)) + ground(z) * sstep(0, .2, go) : ground(Math.max(z, -12)); return { x: STOCKS.x, y: Math.max(ground(Math.max(z, -12)) * (h > 3 ? 0 : 1), 0) * 0 + b + h, z, rot: Math.PI, pitch: 0 }; };
  const o = at(0), o2 = at(1.4); const pitch = go > 0 ? clamp(-(hopY(go + .12) - hopY(go - .02)) / .14 / Math.max(6, Lq.v) * .8, -.6, .5) : 0; sleigh.root.position.set(o.x, o.y, o.z); sleigh.root.rotation.set(-pitch * -1, Math.PI, 0, 'YXZ'); sleigh.step(dt, 99); sleigh.sack.scale.setScalar(Math.max(.001, spring(clamp((t - .5) / .9))));
  if (t < .55) { const f = sstep(0, .5, t), a = Lq.k0; man.root.position.set(mix(a[0], o.x, f), mix(a[1], o.y + .2, f) + Math.sin(f * Math.PI) * 1.2, mix(a[2], o.z, f)); man.root.rotation.y = a[3] + angDiff(a[3], Math.PI) * f; man.set({ ll: -.9, rl: -.4, ls: .9, rs: .9, lx: -2.6, rx: -2.4, rf: -.3 }, dt, 14); man.n.axe.visible = false; } else { if (man.root.parent !== sleigh.root) { sleigh.root.add(man.root); man.jolly = 1; } sit(dt, clamp((t - 1) / 2)); }
  placeTeam(dt, at, clamp((go - 1.8) / .8), go > 0 ? Math.max(4, Lq.v) : 0); if (t < 1.5) G.team.forEach((d, i) => { const f = sstep(.05 + i * .05, .95 + i * .06, t), a = Lq.from[i], p = d.root.position, r = d.root.rotation.y; d.root.position.set(mix(a[0], p.x, f), mix(a[1], p.y, f) + Math.sin(f * Math.PI) * 1.6, mix(a[2], p.z, f)); d.root.rotation.y = a[3] + angDiff(a[3], r) * f; if (f > 0 && f < 1) { DEER.pose(d, dt, 6); if (Math.random() < dt * 30) Bits.one(4, d.root.position.x, d.root.position.y + 1, d.root.position.z, MR(-1, 1), MR(1), MR(-1, 1), .07, .9, glowPal(2)); } });
  for (const [i, at_] of [[0, t0], [1, t0 + .78], [2, t0 + 1.56], [3, t0 + 2.34]]) if (t > at_ && (Lq.n || 0) <= i) { Lq.n = i + 1; Snd.play('hooves'); Snd.play('bells', { n: 6 }); if (i < 3) { Bits.burst(2, V(STOCKS.x, ground(Lq.z) + .1, Lq.z), 26, 4, { s: .14, t: 1.2, c: 0xeaf2ff, spread: .9 }); G.trauma = .3; } else { tradition('The Flying Reindeer'); laughNow('off', 2); man.jolly = 2.4; } }
  if (go > .4 && Math.random() < dt * 60) Bits.one(4, o.x + MR(-.7, .7), o.y + MR(.6), o.z + 1.4, MR(-.5, .5), MR(-.4, .4), 3, MR(.05, .11), 1.4, glowPal(2.4));
  if (t > 1.7 && !Lq.v1) { Lq.v1 = 1; laughNow('fly', 2); }
  G.winter = damp(G.winter, 1, 1.2, dt); if (t > 8) { Lq.n = 0; Lq.lg = 0; startFlight(); }
}

/* ---------- the flight: a rail through the night. Chimneys are the only thing to do up here ---------- */
function startFlight() {
  G.mode = 'fly'; for (let i = sayQ.length - 1; i >= 0; i--) if (sayQ[i][0] !== 'The Flying Reindeer') sayQ.splice(i, 1); scene = village.scene; for (const o of [sleigh.root, Ropes.mesh]) scene.add(o); DEER.to(scene); Bits.to(scene); DEER.list.forEach(d => d.gone = !G.team.includes(d)); villageDark(); U.uLF.value = village.lf; U.uLFr.value.set(-190, -190, 380, 380); U.uLFOn.value = 1; U.uSnow.value = 1; U.uXmas.value = 1; G.winter = 1; G.trip = G.tripT = 1; U.uTrip.value = 1; man.grow(1); if (man.root.parent !== sleigh.root) sleigh.root.add(man.root); sleigh.step(9, 99); sleigh.sack.scale.setScalar(1);
  F.gifts.forEach(g => g.m.removeFromParent()); const s0 = segL() * 7.7; Object.assign(F, { s: s0, s0, lat: 0, v: 0, alt: 34, spin: 0, t: 0, gifts: [], streak: 0, best: 0, cool: 0, missed: 0, throw: 0, laughT: 4, roll: 0, done: 0, aimY: 4, want: null, boost: 0, barrel: 0, dives: 0, lap: 0 });
  U.uFly.value = 1; $('oC').textContent = ' of ' + TUNE.houses; $('hud').classList.add('on'); document.body.classList.add('flying'); hud.dirty = 1; G.snap = 1; hint(TOUCH() ? 'Slide a finger to steer. Tap to drop a present when the ring turns gold.' : 'He follows the mouse. Click to drop a present when the ring turns gold.', 'fly', 7);
}
const speed = () => course.L / TUNE.lapTime * (1 + .5 * F.boost), railY = s => course.at(s).y + hump(s);
function aimAt() { return { s: F.s + 8 + Math.min(1, F.boost) * 2, lat: F.lat + F.v * .2 }; }     // a little ahead: just under the runners on screen, so he sees the house wake
function alongTo(h, s) { const L = course.L; return ((h.s - s) % L + L * 1.5) % L - L * .5; }
function chimneyIn(a, k = 1) { let b = null, bs = 1e9; for (const h of village.all) { if (h.lit || h.aimed) continue; const x = alongTo(h, a.s), y = h.lat - a.lat; if (Math.abs(x) < TUNE.hitAlong * k && Math.abs(y) < TUNE.hitAcross * k) { const q = Math.abs(x) + Math.abs(y); if (q < bs) { bs = q; b = h; } } } return b; }
function drop() {
  if (G.mode !== 'fly' || F.cool > 0 || F.done || hump(F.s) > 4.5) return; F.cool = .24; F.throw = .22; const a = aimAt(), h = chimneyIn(a);
  const m = present(Math.random() * 5 | 0), p = sleigh.root.localToWorld(V(-.8, 1, -.5)); m.position.copy(p); m.scale.setScalar(1.7); m.castShadow = false; scene.add(m); let e; if (h) { h.aimed = 1; e = h.top.clone(); } else { const c = course.at(a.s); e = V(c.x + c.rx * a.lat, 0, c.z + c.rz * a.lat); e.y = vilH(e.x, e.z) + .2; for (const q of village.houses) if (Math.hypot(q.x - e.x, q.z - e.z) < 2.8) e.y = q.y + 4.3; }
  F.gifts.push({ m, p, e, h, t: 0, T: h ? .42 : .6, c: glowPal(2.2), r: V(MR(3, 8), MR(3, 8), MR(-4, 4)) }); Snd.play('drop');
}
function stepGifts(dt) {
  for (let i = F.gifts.length - 1; i >= 0; i--) { const g = F.gifts[i]; g.t += dt; const u = Math.min(1, g.t / g.T); if (!g.end) { g.m.position.lerpVectors(g.p, g.e, u); g.m.position.y = mix(g.p.y, g.e.y, u * u) + (g.h ? Math.sin(u * Math.PI) * .8 : 0); g.m.rotation.set(g.r.x * g.t, g.r.y * g.t, g.r.z * g.t); if (g.h) g.m.scale.setScalar(1.7 * mix(1, .7, sstep(.6, 1, u))); if (Math.random() < .6) Bits.one(1, g.m.position.x + MR(-.1, .1), g.m.position.y + MR(-.1, .1), g.m.position.z + MR(-.1, .1), MR(-.3, .3), .2, MR(-.3, .3), MR(.05, .1), .8, g.c); }
    if (u >= 1 && !g.end) { g.end = 1; g.t = 0; if (g.h) { const h = g.h; h.aimed = 0; F.streak++; F.best = Math.max(F.best, F.streak); const great = wakeHouse(h); Snd.play('chime'); Bits.burst(1, h.top, PHONE ? 16 : 26, 6.5, { s: .1, t: 1.2, c: gold, wide: .5, spread: .3 }); pulse('cC'); hud.dirty = 1; Object.assign(U.uPulse.value, { x: h.top.x, y: h.top.z, z: 0, w: .8 }); if (village.lit === 1) tradition('The Chimney'); if (great) { say('The Village Wakes'); Snd.play('bigbell'); } if (F.streak % 5 === 0) { laughNow('bull', 1); man.jolly = 1.4; } else if (Math.random() < .3) laughNow(Math.random() < .5 ? 'drop' : 'bull', 0); g.m.visible = false; } else { if (F.streak) hud.dirty = 1; F.streak = 0; F.missed++; Snd.play('miss'); Bits.burst(2, g.e, 16, 3.4, { s: .16, t: 1, c: 0xeaf2ff, spread: .4 }); } }
    if (g.end && g.t > (g.h ? .05 : 5)) { g.m.removeFromParent(); F.gifts.splice(i, 1); } }
}
function sleighAt(d, o = {}) { const s = F.s + d, c = course.at(s), lat = F.lat + F.v * d * .045, dip = Math.sin(s * .1) * .5; o.x = c.x + c.rx * lat; o.z = c.z + c.rz * lat; o.y = c.y + hump(s) + F.alt + dip; o.rot = Math.atan2(c.tx, c.tz) - F.v * .028; const br = F.barrel > 0 ? sstep(0, 1, clamp(1 - F.barrel / 1.05 + d * .022)) * TAU * F.bdir : 0; o.roll = F.roll + br; o.pitch = -Math.atan2(railY(s + 1) - railY(s) + (F.vy || 0) * .06, 1) * .85; return o; }
function stepFly(dt) {
  F.t += dt; const L = course.L, S = village; const lap = Math.floor((F.s - F.s0) / L + .001); if (lap > F.lap && lap < TUNE.laps) { F.lap = lap; const n = CHIMNEYS - S.lit; if (n) { say('Once more round', n === 1 ? 'one chimney is still dark' : n + ' chimneys are still dark'); laughNow('idle', 1); } }
  let next = 1e9; for (const h of S.all) if (!h.lit && !h.aimed) { const x = alongTo(h, F.s + 6); if (x > -4 && x < next) next = x; } const hurry = F.lap > 0 && F.alt < 3 ? sstep(26, 60, Math.min(next, 60)) * 1.9 : 0;   // the second time round he hurries past the lit houses
  F.boost = damp(F.boost, Math.max(hurry, hump(F.s) > hump(F.s + 2) + .3 ? .55 : 0), 3, dt); F.s += speed() * dt;
  let inx = clamp(In.x, -1, 1); { let near = null, nx = 26; for (const h of S.all) if (!h.lit && !h.aimed) { const x = alongTo(h, F.s + 8); if (x > -3 && x < nx) { nx = x; near = h; } } // close to a chimney, a gentle hand on the reins
    if (Math.abs(inx) < .05) { if (F.want !== null) { const w = near ? F.want + clamp(near.lat - F.want, -TUNE.nudge, TUNE.nudge) * sstep(26, 12, nx) : F.want; inx = clamp((w - F.lat) * .5, -1, 1); } else if (near && Math.abs(near.lat - F.lat) < TUNE.nudge * 2) inx = clamp((near.lat - F.lat) * .3, -.5, .5); } }
  F.v = damp(F.v, inx * 12.5, 5, dt); F.lat += F.v * dt; if (Math.abs(F.lat) > TUNE.latMax) { F.lat = clamp(F.lat, -TUNE.latMax, TUNE.latMax); F.v *= .8; } const wasA = F.alt; F.alt = damp(F.alt, 0, 1.15, dt); F.vy = (F.alt - wasA) / Math.max(dt, .001); F.roll = damp(F.roll, clamp(F.v * .055, -.7, .7), 6, dt); F.cool -= dt; F.throw -= dt; F.barrel = Math.max(0, F.barrel - dt);
  { const top = hump(F.s) > 7.5 && hump(F.s + 3) < hump(F.s); if (top && !F.top) { F.top = 1; if (F.dives++ % 2 === 0) { F.barrel = 1.05; F.bdir = F.v >= 0 ? 1 : -1; } Snd.play('bells', { n: 10 }); laughNow('whee', 1); man.jolly = 1.6; } else if (hump(F.s) < 1) F.top = 0; }   // over the top of every hill of air, and now and then right round
  const o = sleighAt(0); sleigh.root.position.set(o.x, o.y, o.z); sleigh.root.rotation.set(o.pitch, o.rot, o.roll, 'YXZ'); placeTeam(dt, d => sleighAt(d), 1, 9 + F.boost * 3); sit(dt, 1); F.laughT -= dt; if (F.laughT < 0) { F.laughT = MR(4, 7); laughNow(); if (Math.random() < .45) man.jolly = MR(.8, 1.7); }
  const a = aimAt(), h = chimneyIn(a), c = course.at(a.s), ax = c.x + c.rx * a.lat, az = c.z + c.rz * a.lat; const ay = h ? h.top.y + .3 : 6.6; F.aimY = damp(F.aimY, ay, 9, dt); S.aim.position.set(ax, F.aimY, az); S.aim.material.uniforms.uHot.value = damp(S.aim.material.uniforms.uHot.value, h ? 1 : 0, 20, dt); S.aim.visible = F.alt < 6 && !F.done && hump(F.s) < 4; F.hot = !!h;
  if (Math.random() < dt * 13) { const q = sleigh.root.localToWorld(V(MR(-.7, .7), MR(.3, 1), -1.6)); Bits.one(4, q.x, q.y, q.z, MR(-.5, .5), MR(-.6, .3), MR(-.5, .5), MR(.07, .13), 1.2, glowPal(1.9)); }
  stepGifts(dt); stepVillage(dt); const p = (F.s - F.s0) / (L * TUNE.laps); F.p = S.lit / CHIMNEYS; if (!F.done && (p >= 1 || S.lit >= CHIMNEYS)) { F.done = .001; if (S.lit >= CHIMNEYS) say('Every Chimney'); } if (F.done) { F.done += dt; if (F.done > 2.6) startMoon(); }
}

/* ---------- across the moon ---------- */
const Mn = { t: 0 };
function startMoon() {
  G.mode = 'moon'; Mn.t = 0; Mn.sh = 0; const c = course.at(F.s), o = sleighAt(0); Mn.p = V(o.x, o.y, o.z); Mn.rot = Math.atan2(c.tx, c.tz); Mn.lat = F.v; village.aim.visible = false; $('hud').classList.remove('on'); hideHint(); Mn.m0 = Sky.u.uMoon.value.clone(); Mn.dir = V(c.tx, .42, c.tz).normalize(); laughNow('merry', 2); Snd.play('bells', { n: 12 }); F.roll = 0;
}
function stepMoon(dt) {
  Mn.t += dt; const t = Mn.t, u = Sky.u; if (!Mn.sh) { // climb toward it as it rises
    const f = sstep(0, 5, t), sp = speed() * 1.25, fx = Math.sin(Mn.rot), fz = Math.cos(Mn.rot), up = .42 * sstep(0, 2.2, t); Mn.p.x += fx * sp * dt; Mn.p.z += fz * sp * dt; Mn.p.y += up * sp * 1.15 * dt; u.uMoon.value.copy(Mn.m0).lerp(Mn.dir, sstep(0, 1.4, t)).normalize(); u.uMoonS.value = mix(.0014, .03, f);
    const at = d => ({ x: Mn.p.x + fx * d, y: Mn.p.y + up * d * .95, z: Mn.p.z + fz * d, rot: Mn.rot, pitch: -Math.atan(up * 1.1), roll: 0 }), o = at(0); sleigh.root.position.set(o.x, o.y, o.z); sleigh.root.rotation.set(o.pitch, o.rot, Math.sin(t * 1.5) * .06, 'YXZ'); placeTeam(dt, at, 1, 9); if (t > 5.2) { Mn.sh = 1; Mn.t = 0; Mn.c = V(Mn.p.x, 95, Mn.p.z); }
  } else { // side on, a silhouette crossing the disc again and again
    const f = Mn.dir, h = V(f.x, 0, f.z).normalize(), r = V(-h.z, 0, h.x); u.uMoon.value.copy(V(h.x, .2, h.z).normalize()); u.uMoonS.value = camera.aspect < 1 ? .021 : .036; const w = .34, amp = camera.aspect < 1 ? 11 : 17, ph = -Math.PI / 2 + .3 + t * w, dirn = Math.cos(ph) >= 0 ? 1 : -1, y = 6 + Math.sin(ph * 2) * 1.8; const pos = q => { const X = Math.sin(ph) * amp + q * dirn - dirn * 2.5; return { x: Mn.c.x + h.x * 30 + r.x * X, y: Mn.c.y + y + Math.sin(X * .16 + t) * 1.1, z: Mn.c.z + h.z * 30 + r.z * X, rot: Math.atan2(r.x * dirn, r.z * dirn), pitch: -Math.cos(X * .16 + t) * .17, roll: 0 }; }, o = pos(0); sleigh.root.position.set(o.x, o.y, o.z); sleigh.root.rotation.set(o.pitch, o.rot, 0, 'YXZ'); placeTeam(dt, pos, 1, 9); if (t > 3.6 && G.mode === 'moon') finish();
  }
  sit(dt, 1); if (Math.random() < dt * 30) { const q = sleigh.root.localToWorld(V(MR(-.6, .6), MR(.2, 1), -1.7)); Bits.one(4, q.x, q.y, q.z, MR(-.4, .4), MR(-1, 0), MR(-.4, .4), MR(.1, .2), 2.2, glowPal(2.4)); } F.laughT -= dt; if (F.laughT < 0) { F.laughT = MR(4, 8); laughNow(); man.jolly = 1.2; } stepGifts(dt); stepVillage(dt);
}

/* ---------- one step of everything. No drawing here, so the game can be fast-forwarded. ---------- */
function step(real) {
  const dt = Math.min(real, .05); if (G.mode === 'boot' || G.mode === 'pause') return; U.uTime.value += dt; stepWorld(dt); const forestOn = scene === forest.scene;
  if (G.mode === 'play') { G.t += dt; G.boost = Math.max(0, G.boost - dt); G.laughT -= dt; if (G.laughT < 0) { const q = [[15, 24], [11, 17], [7, 11], [10, 15], [7, 11]][stage()]; G.laughT = MR(q[0], q[1]); if (!G.sneak) laughNow(); } }
  if (forestOn) { if (G.mode === 'play' || G.mode === 'title') { if (G.mode === 'title') { G.t += dt; titlePose(dt); } else stepMan(dt); stepLogs(dt); if (G.mode === 'play') { const hit = sleigh.step(dt, G.wood - TUNE.sledLogs); sleigh.sack.scale.setScalar(damp(sleigh.sack.scale.x, G.toys && G.wood - TUNE.sledLogs >= 20 ? mix(.45, 1, clamp(G.toys / TUNE.giftNeed)) : .001, 4, dt)); if (hit) { Snd.play('hammer'); Bits.burst(0, V(STOCKS.x, 1.2, STOCKS.z), 14, 3, { s: .07, c: 0xe0b070, spread: .8 }); } } } stepTrees(dt); stepShrooms(dt); stepFinds(dt); stepDeer(dt); if (G.mode === 'launch') stepLaunch(dt); mood(); for (const r of forest.robins) { const u = r.userData, on = U.uXmas.value > u.at + .18; r.visible = on; if (on) { u.t -= dt; if (u.t < 0) { u.t = MR(.8, 3.4); u.h = 1; r.rotation.y += MR(-1.4, 1.4); } u.h = Math.max(0, (u.h || 0) - dt * 4); r.position.y = u.y + Math.sin(u.h * Math.PI) * .13; } } }
  if (G.mode === 'fly') stepFly(dt); else if (G.mode === 'moon' || G.mode === 'end') stepMoon(dt);
  Bits.step(dt, forestOn ? groundH : vilH); const fd = Math.hypot(K.x - FIRE.x, K.z - FIRE.z); Snd.tick(dt, { stage: G.mode === 'fly' || (G.mode === 'launch' && Lq.t > 1.6) ? 'fly' : G.mode === 'moon' || G.mode === 'end' ? 'end' : G.mode === 'launch' ? 'launch' : 'woods', rush: F.boost || 0, sneak: G.mode === 'play' && G.sneak, sled: G.mode === 'play' && hasSled() && !K.behind ? clamp(Math.hypot(K.vx, K.vz) / 8) : 0, trip: G.trip, fly: G.mode === 'fly' || G.mode === 'moon' || G.mode === 'end' ? 1 : G.mode === 'launch' ? clamp((Lq.t - 3) / 3) : 0, winter: G.winter, fire: forestOn && G.mode !== 'launch' ? clamp(1.25 - fd / 11) : 0, water: forestOn && G.mode === 'play' ? clamp(1 - streamD(K.x, K.z) / 7) : 0 });
}

/* ---------- 8. Camera, HUD, controls, saving, the loop ---------- */
const TOUCH = () => !document.body.classList.contains('mouse');
const cam = { t: V(), p: V(0, 20, 20), l: V(), d: 30, orbit: 0, k: 0 }, hud = { dirty: 1 }, TAN = Math.tan(13 * Math.PI / 180);
let vw = 1, vh = 1, quality = 1, shafts, mist, flakes, leaves, flakesF, hero, aurora;

function setStage() { // light and weather for the forest, then the village
  const s = forest.scene; sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; const q = PHONE ? 1536 : 2048; sun.shadow.mapSize.set(q, q); const c = sun.shadow.camera; c.left = c.bottom = -19; c.right = c.top = 19; c.near = 1; c.far = 90; sun.shadow.bias = -.0012; sun.shadow.normalBias = .05; sun.shadow.radius = 2.6; s.add(sun, sun.target); hemi = new T.HemisphereLight(0xffffff, 0x555555, 1); s.add(hemi);
  fireL = new T.PointLight(0xff7a2c, 20, 15, 1.5); fireL.position.set(FIRE.x, 1.4, FIRE.z); manL = new T.PointLight(0xffb070, 0, 7, 1.4); s.add(fireL, manL); new Flames(s, forest.flames); addSmoke(s, [[FIRE.x, 1.5, FIRE.z]]); mist = addMist(s); shafts = addShafts(s); aurora = addAurora(s); flakes = addFlakes(s, PHONE ? 1700 : 3200, [40, 22, 40]); leaves = addFlakes(s, PHONE ? 40 : 70, [34, 16, 34], { leaf: 1 });
  const v = village.scene, m = moonL = new T.DirectionalLight(0xa9c0ff, 1.15); m.position.set(-60, 80, -30); vHemi = new T.HemisphereLight(0x4f6ed8, 0x2a3a78, .85); vLamp = new T.PointLight(0xffb070, 7, 9, 1.4); const pl2 = new T.PointLight(0xff70c0, 0, 5, 1.5); v.add(m, m.target, vHemi, vLamp, pl2); flakesF = addFlakes(v, PHONE ? 900 : 1700, [70, 44, 70], { plain: 1 });
  // the title: a clump of fly agarics close up, and the woodsman beyond them
  hero = G3(s); for (const [k, x, z, sc, rx, rz, ry] of [[0, 2.62, 8.72, 1.18, .1, -.05, .4], [2, 3.42, 8.3, .86, .04, -.16, 2], [1, 1.98, 9.12, .62, .06, .16, 1], [1, 3.02, 9.3, .4, .02, -.1, 3], [2, -1.5, 7.2, .62, .05, .12, 4], [1, -2.0, 7.6, .42, .05, .1, 5], [0, -3.3, 5.4, .6, 0, .1, 1]]) { const m2 = new T.Mesh(forest.heroGeo[k], M.agaric); openTo(m2, sc > .7 ? 1 : sc > .5 ? .8 : .35); m2.position.set(x, groundH(x, z), z); m2.rotation.set(rx, ry, rz); m2.scale.setScalar(sc); m2.castShadow = m2.receiveShadow = true; hero.add(m2); }
}
function layoutHero() { const w = camera.aspect < 1, P = w ? [[.72, 9.2, 1.0], [1.42, 8.7, .74], [.06, 9.5, .5], [1.05, 9.95, .3], [-1.15, 8.3, .62], [-1.55, 8.7, .4], [-2.1, 7, .55]] : [[2.02, 8.5, 1.12], [2.72, 7.9, .84], [1.5, 9.0, .58], [2.3, 9.5, .3], [-1.0, 7.9, .66], [-1.5, 8.2, .42], [-2.6, 5.6, .62]]; hero.children.forEach((m, i) => { m.position.set(P[i][0], groundH(P[i][0], P[i][1]) + .02, P[i][1]); m.scale.setScalar(P[i][2]); }); }
function titlePose(dt) { const w = camera.aspect < 1; K.x = w ? -.5 : .12; K.z = w ? 6.1 : 5.9; K.rot = w ? .28 : .42; K.y = groundH(K.x, K.z); man.root.position.set(K.x, K.y, K.z); man.root.rotation.y = K.rot; const b = Math.sin(G.t * 1.5); man.set({ y: b * .006, lean: -.02 + b * .012, hy: Math.sin(G.t * .4) * .45, hx: -.04, rx: -.55, rf: -2.0, rz: -.12, ax: 1.42, lx: .1, lz: .22, lf: -.35, ll: .06, rl: -.05, rs: .05 }, dt, 10); }

function resize() {
  vw = innerWidth || 1; vh = innerHeight || 1; const top = PHONE ? 1.7e6 : 2.6e6, px = Math.min(Math.min(devicePixelRatio || 1, 2), Math.sqrt(top / (vw * vh))) * quality, w = Math.max(2, Math.round(vw * px)), h = Math.max(2, Math.round(vh * px)); renderer.setPixelRatio(1); renderer.setSize(w, h, false); Post.size(w, h); camera.aspect = vw / vh; for (const s of [flakes, leaves, flakesF]) s.material.uniforms.uPx.value = h; layoutHero(); restStick();
}
function moveCamera(real) {
  const a = camera.aspect, tall = a < 1, k = r => 1 - Math.exp(-r * real), foc = Post.blur.uniforms.foc.value, T_ = U.uTime.value, sh = G.trauma * G.trauma * (CALM ? 0 : 1), sx = Math.sin(T_ * 71) * sh * .4, sy = Math.sin(T_ * 83 + 2) * sh * .32; let near = .5, far = 160; const dof = Post.fin.uniforms.dof.value; dof.set(12, 9, 60, .7); const F0 = U.uFocus.value, tr = G.trip * G.trip * U.uGent.value;
  U.uSeen.value.z = 0; U.uBend.value.set(0, 0);
  if (G.mode === 'title' || G.mode === 'boot') { cam.orbit += real; const o = Math.sin(cam.orbit * .16) * .35; camera.fov = tall ? 50 : 33; camera.position.set((tall ? .1 : 1.15) + o, tall ? 1.25 : 1.02, tall ? 12.4 : 12); camera.up.set(0, 1, 0); camera.lookAt(tall ? .12 : .95, tall ? .2 : 1.62, 2); F0.set(0, 0, 4); dof.set(tall ? 6.6 : 6.2, 3.4, 13, 1); near = 1.3; }
  else if (G.mode === 'play' || (G.mode === 'launch' && Lq.t < .01)) {
    const fov = tall ? 42 : 37, tn = Math.tan(fov * Math.PI / 360), home = sstep(12, 6, Math.hypot(K.x, K.z)), wide = Math.max(mix(tall ? 5.6 : 4.5, tall ? 6.6 : 5.6, home), mix(2.95, 3.7, home) / a), d = wide / tn, pitch = mix(.60, .66, home); camera.fov = fov;
    const tx = mix(K.x + K.vx * .24, K.x * .62, home * .75), tz = mix(K.z + K.vz * .22 - (tall ? .9 : .7), K.z * .55 - 1.7, home * .75), ty = K.y + 1.15; if (G.snap) { cam.t.set(tx, ty, tz); cam.d = d; G.snap = 0; } cam.t.x += (tx - cam.t.x) * k(4.5); cam.t.z += (tz - cam.t.z) * k(4.5); cam.t.y += (ty - cam.t.y) * k(4.5); cam.d += (d - cam.d) * k(2.2);
    camera.position.set(cam.t.x + sx, cam.t.y + Math.sin(pitch) * cam.d + sy, cam.t.z + Math.cos(pitch) * cam.d); camera.up.set(Math.sin(T_ * .37) * .045 * tr, 1, 0); camera.lookAt(cam.t.x + sx * .6, cam.t.y, cam.t.z); near = 2.5; far = 150; F0.set(K.x, K.y, K.z); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); _v.set(K.x, K.y + 1, K.z); const hd = _v.distanceTo(camera.position); _v.project(camera); U.uSeen.value.set((_v.x * .5 + .5) * Post.w, (_v.y * .5 + .5) * Post.h, 2.6 / (hd * tn) * Post.h / 2, hd); dof.set(hd, hd * .5, 26, .85); U.uBend.value.set(0, Math.sin(T_ * .3) * .0004 * tr); U.uHazeR.value.set(15, 52); cam.p.copy(camera.position); cam.l.copy(cam.t);
  } else if (G.mode === 'launch') {
    const t = Lq.t, s = sleigh.root.position, f = sstep(.6, 2.6, t), up = sstep(4, 6.5, t); _v.set(s.x + Math.sin(t * .5) * .8, s.y + mix(3.6, 2.4, up), s.z + mix(tall ? 14 : 10.5, tall ? 15 : 11, up)); const p = cam.p.clone().lerp(_v, f), l = cam.l.clone().lerp(_v.set(s.x, s.y + mix(.9, 2.2, up), s.z - 7), f); camera.fov = mix(tall ? 42 : 37, tall ? 62 : 52, f); camera.position.copy(p).add(_n.set(sx, sy, 0)); camera.up.set(Math.sin(t * .9) * .1 * up, 1, 0); camera.lookAt(l); near = mix(2.5, .5, f); far = 260; dof.set(camera.position.distanceTo(s), 20, 60, .6); F0.set(s.x, 0, s.z); U.uHazeR.value.set(mix(16, 30, f), mix(44, 80, f)); foc.set(.5, .36, .6 * (1 - f)); U.uBend.value.set(0, 0);
  } else if (G.mode === 'fly') {
    const back = tall ? 14.2 : 12.6, c = course.at(F.s - back), l = course.at(F.s + 8), o = sleigh.root.position; const y = Math.max(course.at(F.s).y, 10) + hump(F.s - 4) * .9 + F.alt * .92 + (tall ? 8.8 : 6.7) - Math.min(1, F.boost) * .9; _v.set(c.x + c.rx * F.lat * .8, y, c.z + c.rz * F.lat * .8); if (G.snap) { cam.p.copy(_v); G.snap = 0; } cam.p.lerp(_v, k(7)); cam.p.y = damp(cam.p.y, y, 5, real); camera.fov = (tall ? 66 : 58) + Math.min(1.2, F.boost) * 10; camera.position.copy(cam.p).add(_n.set(sx, sy, 0)); const roll = -F.roll * .3 + Math.sin(T_ * .33) * .07 * U.uGent.value; camera.up.set(c.rx * roll, 1, c.rz * roll); camera.lookAt(l.x + l.rx * F.lat * .85, mix(o.y - (tall ? 3.4 : 4), o.y - 9, clamp(F.alt / 25)), l.z + l.rz * F.lat * .85); near = .6; far = 520; dof.set(16, 12, 130, .55); F0.copy(o); U.uHazeR.value.set(46, 150); foc.set(.48, .4, .5); U.uBend.value.set(.0016 + .0007 * Math.sin(T_ * .21) * U.uGent.value, Math.sin(T_ * .17) * .0013 * U.uGent.value); Sky.u.uFwd.value.set(l.tx, .06, l.tz).normalize();
  } else { // the moon
    const o = sleigh.root.position; if (!Mn.sh) { const f = facing(Mn.rot); _v.set(o.x - f.x * (tall ? 15 : 12), o.y + 1.2, o.z - f.z * (tall ? 15 : 12)); cam.p.lerp(_v, k(4)); camera.position.copy(cam.p); camera.up.set(0, 1, 0); camera.lookAt(o.x + f.x * 9, o.y + 4.4, o.z + f.z * 9); camera.fov = tall ? 62 : 54; Sky.u.uFwd.value.copy(Mn.dir); } else { const h = V(Mn.dir.x, 0, Mn.dir.z).normalize(); camera.position.copy(Mn.c); camera.up.set(0, 1, 0); camera.lookAt(Mn.c.x + h.x * 30, Mn.c.y + (tall ? 1.2 : 3.4), Mn.c.z + h.z * 30); camera.fov = tall ? 52 : 40; Sky.u.uFwd.value.set(h.x, .2, h.z).normalize(); }
    near = .5; far = 520; dof.set(16, 14, 400, .3); F0.copy(o); U.uHazeR.value.set(60, 170); foc.set(.5, .42, .3); U.uBend.value.set(.0012, 0);
  }
  camera.near = near; camera.far = far; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}

/* --- HUD --- */
const ptrs = { camp: $('pCamp'), deer: $('pDeer'), gift: $('pGift') };
function pulse(id) { const e = $(id); e.classList.add('hit'); clearTimeout(e.pt); e.pt = setTimeout(() => e.classList.remove('hit'), 180); hud.dirty = 1; }
function say(t, sub) { const e = $('say'); e.textContent = t; if (sub) { const s = document.createElement('span'); s.textContent = sub; e.appendChild(s); } e.classList.add('on'); G.sayT = 2.7; }
const hintSeen = {}; let hintKey = '', hintT = 0, hintP = 0;
function hint(t, key, dur = 5) { const h = hintSeen[key] || (hintSeen[key] = { n: 0, at: -99 }), now = U.uTime.value; if (h.n >= 3 || now - h.at < 24 || (hintT > 1.6 && hintKey !== key && h.n > 0)) return; h.n++; h.at = now; hintKey = key; hintT = dur; $('hint').textContent = t; $('hint').classList.add('on'); }
function hideHint() { hintT = 0; $('hint').classList.remove('on'); }
function drawHud(real) {
  if (hud.dirty) { hud.dirty = 0; const s = G.sled ? Math.max(0, G.wood - TUNE.sledLogs) : G.wood; $('nW').textContent = Math.min(s, G.sled ? TUNE.sleighLogs : TUNE.sledLogs); $('oW').textContent = ' of ' + (G.sled ? TUNE.sleighLogs : TUNE.sledLogs); $('nD').textContent = Math.min(G.deer, 8); $('nM').textContent = Math.min(TUNE.mushNeed, G.mush); $('nC').textContent = village.lit; $('nT').textContent = G.toys; const q = todo(); for (const [k, id] of [['wood', 'cW'], ['deer', 'cD'], ['gift', 'cT'], ['mush', 'cM']]) $(id).classList.toggle('full', !q[k] && (k !== 'wood' || G.sled)); const st = Math.min(4, G.mush / 3 | 0); $('stName').textContent = STAGE_NAMES[st]; $('pips').querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i < G.mush)); }
  const gl = goal(); if (hud.goal !== gl) $('goal').textContent = hud.goal = gl;
  const xw = K.carry ? '+' + K.carry : '', xd = K.lead.length ? '+' + K.lead.length : ''; if (hud.xw !== xw) $('xW').textContent = hud.xw = xw; if (hud.xd !== xd) $('xD').textContent = hud.xd = xd;
  const day = G.mode === 'fly' ? 24 : 1 + Math.round(clamp(G.winter * 1.02) * 23); if (hud.day !== day) $('day').textContent = hud.day = day; if (G.mode === 'fly') $('fly').firstElementChild.style.width = clamp(F.p || 0) * 100 + '%';
  if (G.sayT > 0) { if ((G.sayT -= real) <= 0) $('say').classList.remove('on'); } else if ((G.sayT = (G.sayT || 0) - real) < -.6 && sayQ.length && (G.mode === 'play' || G.mode === 'launch' || G.mode === 'fly')) { const q = sayQ.shift(); say(q[0], q[1]); Snd.play('born'); } if (hintT > 0 && (hintT -= real) <= 0) $('hint').classList.remove('on');
  const t = target(), act = $('act'); const cx = G.mode === 'fly' ? 'gift' : context(), watch = cx === 'creep' && G.herd && G.herd.st === 'look'; face(cx === 'chop' ? 'axe' : cx); { const nm = watch ? 'Stand still' : NAMES[faceNow]; if (hud.nm !== nm) { $('actL').textContent = hud.nm = nm; $('bAct').classList.toggle('stop', watch); } } $('bAct').classList.toggle('hot', G.mode === 'fly' ? !!F.hot : cx !== 'axe' && !watch);
  { const A = K.act, c = $('cut'); if (G.mode === 'play' && A && A.k === 'chop' && A.tree) { const tr = A.tree, at = TUNE.chopTime * .56, u = clamp(1 - A.t / at); _v.set(tr.x + (K.x - tr.x) * .34, K.y + .95, tr.z + (K.z - tr.z) * .34).project(camera); c.style.transform = `translate(${(_v.x * .5 + .5) * vw}px,${(-_v.y * .5 + .5) * vh}px)`; c.style.opacity = A.sweet ? Math.max(0, 1 - (A.t - at) * 4) : A.t < at + .13 ? .95 : 0; c.classList.toggle('good', !!A.sweet); c.firstElementChild.style.transform = `scale(${1 + u * 1.9})`; } else if (c.style.opacity !== '0') c.style.opacity = 0; } if (t) { _v.set(t.x, t.y, t.z).project(camera); act.style.transform = `translate(${(_v.x * .5 + .5) * vw}px,${(-_v.y * .5 + .5) * vh}px)`; act.style.opacity = 1; } else act.style.opacity = 0;
  let dp = null; if (G.mode === 'play' && G.deer + K.lead.length < TUNE.deerNeeded) { let b = 1e9; for (const d of DEER.list) if (d.st === 'graze' || d.st === 'bolt') { const l = Math.hypot(d.x - K.x, d.z - K.z); if (l < b) { b = l; dp = V(d.x, 1, d.z); } } }
  { const e = $('eye'), gr = G.herd; if (gr) { let x = 0, z = 0, n = 0, y = 0; for (const d of gr.d) if (d.st === 'graze') { x += d.x; z += d.z; y = Math.max(y, d.y); n++; } _v.set(x / n, y + 2.9, z / n).project(camera); e.style.transform = `translate(${clamp((_v.x * .5 + .5) * vw, 44, vw - 44)}px,${clamp((-_v.y * .5 + .5) * vh, (_v.x * .5 + .5) * vw < 280 ? Math.min(330, vh * .55) : 160, vh - 60)}px)`; const st = gr.notice > .12 ? 'bad' : gr.st === 'look' ? 'look' : gr.t < .7 ? 'soon' : 'safe'; if (hud.eye !== st) { e.className = 'eye ' + (hud.eye = st); } e.style.setProperty('--n', clamp(gr.notice)); } if (hud.eyeOn !== !!gr) e.style.opacity = (hud.eyeOn = !!gr) ? 1 : 0; }
  let gp = null; if (G.mode === 'play' && G.sled && G.wood >= WOOD_ALL && !K.lead.length && G.toys < TUNE.giftNeed) { let b = 1e9; for (const f of finds) if (f.st === 'lie') { const l = Math.hypot(f.x - K.x, f.z - K.z); if (l < b) { b = l; gp = V(f.x, 1, f.z); } } } point(ptrs.gift, gp);
  const far = Math.hypot(K.x, K.z) > 12.5; point(ptrs.camp, G.mode === 'play' && far ? V(0, 1.5, 0) : null); point(ptrs.deer, dp);
}
function point(e, to) { // an arrow at the edge of the screen when the thing is out of sight
  let on = 0; if (to) { _v.copy(to).project(camera); const m = 42 / vw * 2, mb = (TOUCH() ? 290 : 80) / vh * 2, x = clamp(_v.x, -1 + m, 1 - m), left = (x * .5 + .5) * vw < 270, y = clamp(_v.y, -1 + mb, 1 - Math.min(left ? 330 : 170, vh * .52) / vh * 2); if (Math.abs(_v.x) > 1 || Math.abs(_v.y) > 1) { on = 1; const an = Math.atan2(_v.x - x, (_v.y - y) / camera.aspect); e.style.transform = `translate(${(x * .5 + .5) * vw}px,${(-y * .5 + .5) * vh}px)`; e.firstElementChild.style.transform = `rotate(${an}rad)`; } } if (e.on !== on) { e.on = on; e.style.opacity = on; }
}

const NAMES = { axe: 'Chop', mush: 'Pick', deer: 'Rope it', creep: 'Creep', climb: 'Climb in', gift: 'Drop' }; let faceNow = 'axe';
function face(k) { if (k === faceNow) return; faceNow = k; $('bAct').querySelectorAll('svg').forEach(e => e.toggleAttribute('hidden', e.dataset.i !== k)); $('bAct').setAttribute('aria-label', NAMES[k]); }

/* --- controls ---
   Touch: drag anywhere to walk, a short drag to creep, a longer one to run. Tap a thing and he goes and does it. One button does whatever makes sense.
   Mouse: hold to walk toward the pointer, click a thing to send him, right button or the big button to act. In the air he follows the pointer and a click drops.
   Keyboard, for those who like it: WASD or arrows, Shift, Space. */
const stick = { id: null, x: 0, y: 0, on: false, t: 0 }, mouse = { down: 0, t: 0, x: 0, y: 0, hold: false };
function restStick() { const s = $('stick'); s.classList.remove('live'); s.style.opacity = 0; s.firstElementChild.style.transform = ''; }
function keysToMove() { const k = In.keys, x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), z = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0), l = Math.hypot(x, z) || 1; In.creep = !!(k.ShiftLeft || k.ShiftRight); if (stick.id === null) { In.x = x / l; In.z = z / l; } }
function press() { if (G.mode === 'play') act(); else if (G.mode === 'fly') drop(); }
const ray_ = new T.Raycaster(), pt_ = new T.Vector2();
function groundAt(x, y) { ray_.setFromCamera(pt_.set(x / vw * 2 - 1, 1 - y / vh * 2), camera); const o = ray_.ray.origin, d = ray_.ray.direction; if (d.y > -.02) return null; let h = K.y; for (let i = 0; i < 3; i++) { const t = (h - o.y) / d.y; h = groundH(o.x + d.x * t, o.z + d.z * t); } const t = (h - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t]; }
function pickAt(x, y) { // the thing nearest the finger, by how it looks on screen
  let b = null, bs = 1; const px = (X, Y, Z) => { _v.set(X, Y, Z).project(camera); return Math.hypot((_v.x * .5 + .5) * vw - x, (-_v.y * .5 + .5) * vh - y); }, see = (k, o, X, Z, y0, y1, r, w = 1) => { if (Math.hypot(X - K.x, Z - K.z) > 26) return; let d = 1e9; for (let i = 0; i <= 3; i++) d = Math.min(d, px(X, mix(y0, y1, i / 3), Z)); const s = d / r * w; if (s < bs) { bs = s; b = { k, o, x: X, z: Z }; } }, f = TOUCH() ? 1.25 : 1;
  if (G.ready) see('climb', 0, STOCKS.x, STOCKS.z, .4, 2, 80 * f, .5); for (const s of shrooms) if (s.st === 'up') { const h = lift(s.x, s.z); see('mush', s, s.x, s.z, h, h + 1, 42 * f, .7); } for (const q of finds) if (q.st === 'lie') see('find', q, q.x, q.z, q.m.position.y, q.m.position.y + .4, 40 * f, .7); if (wanted()) for (const d of DEER.list) if (d.st === 'graze' && !d.gone) see('deer', d, d.x, d.z, d.y + .3, d.y + 1.6, 52 * f, .8); if (!G.parked) for (const t of forest.trees) if (!t.st) see('tree', t, t.x, t.z, t.y, t.y + 2.6 * t.s, 40 * f); return b;
}
let markM = null; function mark(x, z, c) { if (!markM) { markM = new T.Mesh(new T.RingGeometry(.42, .54, 34).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0xffd766 })); markM.renderOrder = 5; forest.scene.add(markM); } markM.position.set(x, lift(x, z) + .06, z); markM.userData.t = 1; markM.material.color.set(c); }
function tap(x, y) {
  if (G.mode === 'fly') { drop(); return; } if (G.mode !== 'play') return; if (K.act && K.act.k === 'chop') { beat(); const q = pickAt(x, y); if (!q || (q.k === 'tree' && q.o === K.act.tree)) return; }
  const q = pickAt(x, y); if (q) { send(q); mark(q.x, q.z, 0xffd766); return; } const g = groundAt(x, y); if (g) { const l = Math.hypot(...g), e = EDGE - .5; if (l > e) { g[0] *= e / l; g[1] *= e / l; } send({ k: 'spot', x: g[0], z: g[1] }); mark(g[0], g[1], 0xfff3dc); }
}
const steerTo = x => { F.want = clamp((x / vw - .5) * 2.5, -1, 1) * TUNE.latMax; };
function mouseMode(on) { if (document.body.classList.contains('mouse') !== on) { document.body.classList.toggle('mouse', on); howTo(); } }
addEventListener('keydown', e => { Snd.start(); if (e.metaKey || e.ctrlKey) return; const c = e.code; if (/^(Arrow|Space$)/.test(c) && !(e.target.closest && e.target.closest('button') && c === 'Space')) e.preventDefault(); if (e.repeat) return; In.keys[c] = 1; keysToMove(); if (c === 'Space') { In.axe = 1; press(); } if (c === 'KeyE') press(); if (/^(Arrow|Key[AD])/.test(c)) F.want = null; if (c === 'KeyP' || c === 'Escape') pause(); if (c === 'KeyM') sound(); if ((c === 'Enter' || c === 'Space') && G.mode === 'title' && !(document.activeElement && document.activeElement.closest('button'))) begin(); });
addEventListener('keyup', e => { In.keys[e.code] = 0; keysToMove(); if (e.code === 'Space' || e.code === 'KeyE') { In.axe = 0; letGo(); } });
addEventListener('blur', () => { In.keys = {}; In.x = In.z = In.axe = In.creep = 0; In.to = null; letGo(); mouse.down = 0; stick.id = null; restStick(); });
addEventListener('pointerdown', e => {
  Snd.start(); if (e.target.closest('button') || (G.mode !== 'play' && G.mode !== 'fly')) return; const M_ = e.pointerType === 'mouse'; mouseMode(M_);
  if (M_) { if (e.button === 2) { In.axe = 1; press(); return; } if (G.mode === 'fly') { drop(); return; } Object.assign(mouse, { down: 1, t: performance.now(), x: e.clientX, y: e.clientY, hold: false }); return; }
  if (stick.id === null) Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, t: performance.now() }); else tap(e.clientX, e.clientY);
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { if (Math.hypot(e.movementX, e.movementY) > 2) mouseMode(true); if (G.mode === 'fly') { steerTo(e.clientX); return; } mouse.x = e.clientX; mouse.y = e.clientY; return; }
  if (e.pointerId !== stick.id) return; const dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy); if (!stick.on) { if (d < 9) return; stick.on = true; if (G.mode === 'play') { const s = $('stick'); s.style.left = stick.x + 'px'; s.style.top = stick.y + 'px'; s.style.opacity = 1; s.classList.add('live'); } }
  if (G.mode === 'fly') { if (stick.want === undefined || stick.s0 !== stick.t) { stick.s0 = stick.t; stick.want = F.lat; } F.want = clamp(stick.want + dx / Math.min(vw, 520) * 2.3 * TUNE.latMax, -TUNE.latMax, TUNE.latMax); return; }
  const m = 52, q = Math.min(d, m) / (d || 1); $('stick').firstElementChild.style.transform = `translate(${dx * q}px,${dy * q}px)`; const f = clamp(d / 50, .3, 1); In.x = dx / (d || 1) * f; In.z = dy / (d || 1) * f; if (d > 90) { stick.x += dx * (1 - 90 / d); stick.y += dy * (1 - 90 / d); }
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => {
  Snd.start(); if (e.pointerType === 'mouse') { In.axe = 0; letGo(); if (mouse.down && !mouse.hold && t === 'pointerup') tap(e.clientX, e.clientY); mouse.down = 0; mouse.hold = false; In.to = null; return; }
  if (e.pointerId === stick.id) { const quick = !stick.on && performance.now() - stick.t < 420; stick.id = null; In.x = In.z = 0; restStick(); keysToMove(); if (quick && t === 'pointerup') tap(e.clientX, e.clientY); }
});
function follow() { // holding the mouse: he walks toward the pointer until it is let go
  if (!mouse.down || G.mode !== 'play') { In.to = null; return; } if (!mouse.hold && performance.now() - mouse.t > 170 && !(K.act && K.act.k === 'chop')) mouse.hold = true; if (mouse.hold) In.to = groundAt(mouse.x, mouse.y);
}
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); document.addEventListener('dblclick', e => e.preventDefault());
{ const b = $('bAct'); b.addEventListener('pointerdown', e => { e.preventDefault(); Snd.start(); b.classList.add('down'); In.axe = 1; press(); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => { b.classList.remove('down'); In.axe = 0; letGo(); }); }
function sound() { Snd.mute(Snd.on); $('wav').style.opacity = Snd.on ? 1 : .15; $('pSnd').setAttribute('aria-checked', Snd.on); } $('bSnd').onclick = $('pSnd').onclick = sound;
let pausedFrom = 'play';
function pause() {
  if (['play', 'fly', 'launch', 'moon'].includes(G.mode)) { pausedFrom = G.mode; G.mode = 'pause'; $('pause').hidden = false; document.body.classList.add('paused'); sure(false); $('saved').textContent = pausedFrom === 'play' ? (G.t > 20 ? 'Your place in the forest is kept.' : '') : pausedFrom === 'moon' ? '' : 'The sleigh will be waiting when you come back.'; $('resume').focus({ preventScroll: true }); if (Snd.ctx) Snd.ctx.suspend(); }
  else if (G.mode === 'pause') { G.mode = pausedFrom; $('pause').hidden = true; document.body.classList.remove('paused'); if (Snd.ctx) Snd.ctx.resume(); $('view').focus({ preventScroll: true }); }
}
$('bPause').onclick = pause; $('resume').onclick = pause; document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode !== 'pause') pause(); });
/* Out of the game: to the studio's front page on the website, back to the title page anywhere else. His place is kept. */
function leave() {
  save(); stat('exit', 'left from the ' + (G.mode === 'end' ? 'last page' : 'pause menu')); if (window.FP_HOME) { location.href = window.FP_HOME; return; }
  $('pause').hidden = $('end').hidden = true; document.body.classList.remove('paused'); $('hud').classList.remove('on'); const s = load(); saved = null; reset(); saved = s; G.mode = 'title'; $('title').hidden = false; startLabel(); if (Snd.ctx) Snd.ctx.resume(); $('start').focus({ preventScroll: true });
}
$('exit').onclick = leave; $('eExit').onclick = leave;
const startLabel = () => { $('start').lastElementChild.textContent = saved ? 'Back to the forest' : 'Take up the axe'; };
/* starting over throws his work away, so it asks once more */
function sure(v) { const b = $('restart'); b.dataset.sure = v ? 1 : ''; b.textContent = v ? 'Tap again to lose this game and start over' : 'Start over'; }
function setGentle(v) { G.gentle = v; document.querySelectorAll('[data-gentle]').forEach(b => b.setAttribute('aria-checked', v)); try { localStorage.setItem('fliegenpilz-gentle', v ? 1 : 0); } catch (e) { } } document.querySelectorAll('[data-gentle]').forEach(b => b.onclick = () => setGentle(!G.gentle));
function howTo() { const h = $('how'); h.innerHTML = TOUCH() ? '<b>Drag</b> anywhere to walk, or <b>tap</b> a tree, a present or a mushroom and he goes to it. Near reindeer, <b>hold Creep</b> and let go when they look up.' : '<b>Hold</b> the mouse and he walks to it, or <b>click</b> a tree, a present or a mushroom. Near reindeer, let go when they look up. WASD, Shift and Space work too.'; }

/* --- starting, saving, ending --- */
const KEY = 'fliegenpilz-v3'; let saved = null;
const snap = () => G.mode === 'title' || G.mode === 'boot' ? saved : ['play', 'pause'].includes(G.mode) && scene === forest.scene && !Lq.on ? { t: Math.round(G.t), wood: G.wood, deer: G.deer, mush: G.mush, toys: G.toys } : ['fly', 'launch'].includes(G.mode === 'pause' ? pausedFrom : G.mode) ? { t: Math.round(G.airT || 60), wood: WOOD_ALL, deer: TUNE.deerNeeded, mush: TUNE.mushNeed, toys: G.toys } : null;   // from the air he comes back to a sleigh that is ready to go
function save() { try { const s = snap(); if (s && s.t > 20) localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
function clearSave() { saved = null; try { localStorage.removeItem(KEY); } catch (e) { } }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.wood + s.deer + s.mush > 0) return s; } catch (e) { } return null; }
function reset() {
  for (const t of forest.trees) { t.st = undefined; t.hp = TUNE.chops; t.shake = 0; setTree(t, t.m); } forest.stumps.count = 0; logs.length = 0; for (const s of shrooms) { s.st = 'off'; s.mesh.visible = false; } finds.length = 0; for (const m of forest.toys) { m.visible = m.userData.halo.visible = false; m.userData.used = 0; } if (!saved) strew(); sayQ.length = 0; for (const k in hintSeen) delete hintSeen[k]; hideHint();
  $('say').classList.remove('on'); scene = forest.scene; for (const o of [Ropes.mesh, sleigh.root, man.root]) scene.add(o); DEER.to(scene); Bits.to(scene); herdHome(); F.gifts.forEach(g => g.m.removeFromParent()); F.gifts = []; Stamps.fresh = true; Stamps.q.length = 0;
  Object.assign(G, { t: 0, wood: 0, pile: 0, deer: 0, mush: 0, trip: 0, tripT: 0, winter: 0, boost: 0, snap: 1, trauma: 0, mushT: 5, sled: false, parked: false, toys: 0, herd: null, sneak: false, whis: 0, wheeT: 0, combo: 0, ready: 0, said: {}, laughT: 12, sayT: 0, team: [] }); Object.assign(K, { x: .9, z: 4.6, vx: 0, vz: 0, rot: 0, act: null, carry: 0, creep: 0, sa: 0, trail: [], lead: [], foot: 0, behind: false, ride: 0, str: 0, on: false }); In.go = In.to = null; F.want = null; for (const k in Snd.notes) Snd.notes[k] = 0; sled.visible = false; man.root.rotation.set(0, 0, 0); man.jolly = man.laugh = 0; man.t = -1; Lq.t = 0; Mn.sh = 0;
  sleigh.root.position.set(STOCKS.x, groundH(STOCKS.x, STOCKS.z) + .5, STOCKS.z); sleigh.root.rotation.set(0, Math.PI, 0); sleigh.sack.scale.setScalar(.001); sleigh.pieces.forEach(p => { p.userData.t = 0; p.visible = false; }); U.uFly.value = 0; U.uLF.value = forest.lf; U.uLFr.value.set(-45, -45, 90, 90); U.uHazeR.value.set(17, 46); U.uPulse.value.w = 0; Sky.u.uMoon.value.set(-.4, .35, -.85).normalize(); Sky.u.uMoonS.value = .0014; document.body.classList.remove('flying'); hud.dirty = 1; Post.fin.uniforms.uK.value = 0;
}
function begin() {
  if (G.mode !== 'title') return; Snd.start(); reset(); $('title').hidden = true; hero.visible = false; const s = saved; saved = null; if (s) { G.t = s.t; G.wood = Math.min(WOOD_ALL, s.wood); G.mush = s.mush; G.tripT = G.trip = trip01(); if (G.wood >= TUNE.sledLogs) { G.sled = true; sled.visible = true; K.sx = K.x; K.sz = K.z + 1.4; } G.pile = G.wood - (G.sled ? TUNE.sledLogs : 0); G.parked = G.sled && G.wood >= WOOD_ALL; G.toys = Math.min(TUNE.giftAll, s.toys || 0); { let n = G.toys; for (const m of forest.toys) if (n > 0 && !m.userData.used) { m.userData.used = 1; n--; } strew(Math.max(TUNE.giftNeed - G.toys + 1, 0)); } for (let i = 0; i < Math.min(s.deer, 8); i++) { const d = DEER.list[i]; d.st = 'rail'; d.slot = nextSlot(); d.x = RAIL.x - 1.25; d.z = RAIL.z - 3.9 + d.slot * 1.1; d.rot = Math.PI / 2; G.deer++; } G.winter = winterOf(); for (const [n, k] of [['The Bells', G.deer > 0], ['donewood', G.wood >= WOOD_ALL], ['donedeer', G.deer >= 8], ['donegift', G.toys >= TUNE.giftNeed], ['The Tree', G.trip >= .3 && G.winter * .62 + G.trip * .5 > .3]]) if (k) G.said[n] = 1; checkSleigh(); }
  G.mode = 'play'; stat(s ? 'resume' : 'start', s ? 'back to the forest' : 'start'); $('hud').classList.add('on'); $('view').focus({ preventScroll: true }); if (!s) hint(TOUCH() ? 'Tap a tree and he will go and fell it.' : 'Click a tree and he will go and fell it.', 'first', 7);
}
function finish() { G.mode = 'end'; clearSave(); stat('finish', 'reached the end'); const m = Math.floor(G.airT / 60), s = Math.floor(G.airT % 60), c = village.lit; let best = 0; try { best = +localStorage.getItem('fliegenpilz-best') || 0; if (c > best) localStorage.setItem('fliegenpilz-best', c); } catch (e) { } $('eA').textContent = `${m}:${String(s).padStart(2, '0')}`; $('eM').textContent = G.mush; $('eC').textContent = `${c} of ${CHIMNEYS}`; $('eT').textContent = `${G.toys} of ${TUNE.giftAll}`; laughNow('last', 2); $('eTitle').textContent = 'Merry Christmas'; $('eText').textContent = c >= CHIMNEYS ? 'Not one dark chimney left. They will be telling this one for a while.' : c > best && best ? 'More chimneys than ever before. Nobody down there will quite believe it.' : 'In the morning nobody could say who had been. They hung up stockings, just in case.'; $('end').hidden = false; Snd.play('bigbell'); }
$('start').onclick = begin; $('again').onclick = () => { $('end').hidden = true; clearSave(); G.mode = 'title'; begin(); }; $('restart').onclick = () => { if (!$('restart').dataset.sure) { sure(true); return; } $('pause').hidden = true; document.body.classList.remove('paused'); if (Snd.ctx) Snd.ctx.resume(); clearSave(); $('end').hidden = true; G.mode = 'title'; begin(); };

/* --- the loop --- */
let lastT = 0, slow = 0, frames = 0; G.run = true;
function frame(now) { if (G.run) requestAnimationFrame(frame); const real = Math.min((now - lastT) / 1000, .1); lastT = now; if (G.mode === 'pause') return; if (document.visibilityState === 'visible') { frames++; if (frames > 40 && real > .027) slow++; else slow = Math.max(0, slow - .6); if (slow > 30 && quality > .5) { quality *= .85; slow = 0; frames = 0; resize(); } if (frames % 600 === 0) save(); } follow(); step(real); draw(real); }
function draw(real) {
  if (PHONE) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = scene === forest.scene && (G.snap || frames % 2 === 0); }
  const forestOn = scene === forest.scene; if (forestOn) { hero.visible = G.mode === 'title' || G.mode === 'boot'; drawLogs(); if (markM) { const u = markM.userData; u.t = Math.max(0, u.t - real * 2.2); markM.visible = u.t > 0; markM.material.opacity = u.t; markM.scale.setScalar(1.6 - u.t * .6); } } else renderer.shadowMap.needsUpdate = false; moveCamera(real); DEER.sync(); Ropes.begin();
  if (G.mode === 'play') { K.lead.forEach((d, i) => { const a = i ? V(0, .15, .5).applyMatrix4(K.lead[i - 1].n.body.matrixWorld) : man.n.handR.getWorldPosition(V()); Ropes.add(a, V(0, .2, .6).applyMatrix4(d.n.body.matrixWorld), .22); }); if (K.act && K.act.k === 'rope' && K.act.u > 0) { const a = man.n.handR.getWorldPosition(V()), d = K.act.d; Ropes.add(a, a.clone().lerp(V(d.x, d.y + 1.5, d.z), K.act.u), -.25 * (1 - K.act.u), .032); } } else if (G.mode !== 'title' && G.team && G.team.length && !(G.mode === 'launch' && Lq.t < 1.5)) reins(); Ropes.end(); Bits.draw();
  if (forestOn) { const f = G.mode === 'title' ? _v.set(1, 0, 5) : _v.set(Math.round(cam.t.x), 0, Math.round(cam.t.z) - 1); if (G.mode === 'launch') f.set(STOCKS.x, 0, Math.round(sleigh.root.position.z) - 4); sun.target.position.copy(f); const w = G.winter; if (G.mode === 'title') sun.position.set(f.x - 26, 21, f.z + 13); else sun.position.set(f.x - 24, mix(23, 33, w), f.z - mix(13, 9, w)); U.uSunD.value.copy(sun.position).sub(f).normalize(); U.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity * .3); shafts.material.uniforms.uC.value.set(cam.t.x, 0, cam.t.z); shafts.material.uniforms.uK.value = G.mode === 'title' ? .1 : mix(.085, .10, w); manL.position.set(K.x + .4, K.y + 2.2, K.z + 1.2); const c = G.mode === 'launch' ? sleigh.root.position : G.mode === 'title' ? _v.set(0, 6, 4) : _v.set(cam.t.x, 8, cam.t.z); flakes.material.uniforms.uC.value.copy(c); leaves.material.uniforms.uC.value.set(c.x, 6, c.z); aurora.position.set(cam.t.x, 0, cam.t.z - 3); mist.material.uniforms.uFlat.value = G.mode === 'title' ? 0 : 1; Stamps.flush(); }
  else { const o = sleigh.root.position; flakesF.material.uniforms.uC.value.copy(o); vLamp.position.copy(sleigh.root.localToWorld(V(0, 2.2, .6))); const h = pal3(U.uTime.value * .02 + .55); U.uHaze.value.setRGB(.05 + h[0] * .13, .06 + h[1] * .09, .16 + h[2] * .2); U.uRim.value.setRGB(.35, .45, .8); Post.fin.uniforms.uExp.value = 1.12; Post.fin.uniforms.uTint.value.set(1, 1, 1.03); }
  // the kaleidoscope: only at the rim in the forest, closed right over at take-off, open but restless in flight
  const g = U.uGent.value, kw = G.mode === 'play' ? sstep(.72, 1, G.trip) * .3 : G.mode === 'launch' ? Math.max(.3, sstep(5.6, 7.9, Lq.t) * 1.0) : G.mode === 'fly' ? Math.max((1 - sstep(0, 2.6, F.t)), 0.40 + Math.min(1, F.boost) * .2 + .12 * Math.sin(U.uTime.value * .23)) : G.mode === 'title' ? 0 : .3; const ku = Post.fin.uniforms.uK; ku.value = G.mode === 'launch' || (G.mode === 'fly' && F.t < 2.6) ? kw * mix(.5, 1, g) : damp(ku.value, kw * (g < .5 ? 0 : g), 2, real); Post.fin.uniforms.uFade.value = G.mode === 'launch' ? sstep(7.2, 8, Lq.t) * .92 : G.mode === 'fly' ? .92 * (1 - sstep(0, 1.1, F.t)) : 0;
  if (hud.live !== 0) drawHud(real); Post.render(scene, camera, Math.max(real, .001));
}
const pal3 = t => [0, .33, .67].map(q => .5 + .5 * Math.cos(TAU * (t + q)));
async function boot() {
  Snd.preload();
  if (!PHONE) document.body.classList.add('mouse');
  for (const id of ['resume', 'again']) $(id).prepend($('start').querySelector('svg').cloneNode(true));
  const tell = (t, f) => { $('loadmsg').textContent = t; $('load').firstElementChild.style.width = f * 100 + '%'; return new Promise(r => { let d = 0; const go = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); }); };
  try {
    if (!window.THREE) throw new Error('The 3D library did not load. Check the connection and open the page again.');
    await tell('Walking into the forest', .05); renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance', stencil: false }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.outputColorSpace = T.LinearSRGBColorSpace; camera = new T.PerspectiveCamera(26, 1, 1, 420);
    await makeTextures(); await tell('Raking up leaves', .15); await loadPics(f => { $('load').firstElementChild.style.width = (.15 + f * .15) * 100 + '%'; }); makeMaterials(); await VR.breath(); Stamps.init(PHONE ? 1536 : 2048); await VR.breath(); Post.init(); await tell('Planting spruce and birch', .3); buildForest(); await tell('Raising a village', .55); buildVillage(); await VR.breath(); Sky.make();
    await tell('Whistling for reindeer', .75); initShrooms(); await VR.breath(); initToys(); await VR.breath(); initDeer(); await VR.breath(); man = new Woodsman(); await VR.breath(); sled = makeSled(); await VR.breath(); sleigh = new Sleigh(); logsM = inst(logGeo(), M.woodIn, 150, { count: 0 }); Bits.init(); Ropes.init(); forest.scene.add(sled, logsM); setStage(); await VR.breath(); reset(); await VR.breath(); resize(); addEventListener('resize', resize);
    let g = null; try { g = localStorage.getItem('fliegenpilz-gentle'); } catch (e) { } setGentle(g === null ? CALM : g === '1'); saved = load(); const hot = self.claude && self.claude.hot; if (hot) { try { hot.snapshot && hot.snapshot(snap); if (hot.ready) hot.ready(d => { if (d && d.t && G.mode === 'title') { saved = d; $('start').lastElementChild.textContent = 'Back to the forest'; } }); } catch (e) { } }
    await tell('Lighting the fire', .9); if (!window.FPTEST) { G.team = DEER.list.slice(0, 8); F.s = 20; G.mode = 'fly'; scene = village.scene; DEER.to(scene); scene.add(sleigh.root); draw(.001); reset(); G.mode = 'title'; hintSeen.fly = undefined; delete hintSeen.fly; step(.02); draw(.02); renderer.shadowMap.needsUpdate = true; }
    G.mode = 'title'; $('title').classList.remove('boot'); $('loading').hidden = true; $('start').hidden = false; $('how').hidden = false; document.querySelector('#title [data-gentle]').hidden = false; startLabel(); howTo(); G.ok = true; if (!window.FPTEST) requestAnimationFrame(t => { lastT = t; frame(t); });
  } catch (e) { $('loadmsg').textContent = /WebGL/i.test(e.message) ? 'This browser could not start 3D graphics. Try another browser, or turn on hardware acceleration.' : e.message; $('load').hidden = true; console.error(e); }
}


/* ================= the VR adapter ================= */
/* ---------- Fliegenpilz in the chest ----------
   Runs inside the game's own function, after its sources, so every name of the game is in reach. */
VR.look.fp = { glsl: `
uniform vec3 uTint_; uniform float uExp_, uFade_, uTripV_, uFlyV_;
vec3 vrGrade(vec3 c){ c *= uTint_ * uExp_; float m = max(c.r, max(c.g, c.b)); c *= mix(1., 1.15 / max(m, .001), smoothstep(1., 3.2, m) * .82); c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); float l = dot(c, vec3(.299, .587, .114)); c = max(mix(vec3(l), c, mix(1.06, mix(1.08, .98, uFlyV_), uTripV_)), 0.); c = mix(c, c * vec3(1.05, 1.01, .93), smoothstep(.4, .95, l) * .5); c = pow(max(c, 0.), vec3(1. / 2.2)); return mix(c, vec3(.045, .055, .13), uFade_); }`,
  uniforms: { uTint_: null, uExp_: null, uFade_: null, uTripV_: U.uTrip, uFlyV_: U.uFly } };
/* the last pass of the flat game never runs here: only its numbers are used, by the grade above */
Post.size = (w, h) => { Post.w = w; Post.h = h; }; Post.render = () => { };

/* --- materials: which ones may be cut open in front of him --- */
{ const paint0 = painted; painted = (m, o = {}) => { if (o.see) m.userData.vr = Object.assign(m.userData.vr || {}, { see: true }); return paint0(m, o); }; }

/* --- static geometry in cells, so only what the chest shows is drawn --- */
const VkCell = 12, vkTiles = [];
function vkSplit(me, parent) {
  const g = me.geometry, I = g.index, P = g.attributes.position; if (!I || I.count < 1800) return false; g.computeBoundingBox(); const b = g.boundingBox, sx = b.max.x - b.min.x, sz = b.max.z - b.min.z; if (Math.max(sx, sz) < 24) return false;
  const cells = new Map(); for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), c = I.getX(i + 1), d = I.getX(i + 2), x = (P.getX(a) + P.getX(c) + P.getX(d)) / 3, z = (P.getZ(a) + P.getZ(c) + P.getZ(d)) / 3, k = Math.floor(x / VkCell) + ',' + Math.floor(z / VkCell); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(a, c, d); }
  if (cells.size < 2) return false;
  for (const l of cells.values()) { /* own small buffers per cell: the headset only reads what it draws */
    const map = new Map(), idx = new Uint32Array(l.length); let n = 0; for (let i = 0; i < l.length; i++) { let q = map.get(l[i]); if (q === undefined) map.set(l[i], q = n++); idx[i] = q; }
    const G2 = new T.BufferGeometry(); for (const nme in g.attributes) { const A = g.attributes[nme], s = A.itemSize, src = A.array, out = new src.constructor(n * s); for (const [o, q] of map) for (let e = 0; e < s; e++) out[q * s + e] = src[o * s + e]; G2.setAttribute(nme, new T.BufferAttribute(out, s, A.normalized)); }
    G2.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(idx) : idx, 1)); G2.computeBoundingBox(); G2.computeBoundingSphere();
    const m = new T.Mesh(G2, me.material); m.castShadow = me.castShadow; m.receiveShadow = me.receiveShadow; m.name = me.name; m.renderOrder = me.renderOrder; m.matrixAutoUpdate = false; m.position.copy(me.position); m.quaternion.copy(me.quaternion); m.scale.copy(me.scale); m.updateMatrix(); parent.add(m); vkTiles.push({ m, b: G2.boundingBox.clone().applyMatrix4(m.matrix), scene: parent });
  }
  return true;
}
{ const build0 = Batch.prototype.build; Batch.prototype.build = function (parent, o = {}) { const out = build0.call(this, parent, o); if (parent.isScene) for (const k in out) if (vkSplit(out[k], parent)) { parent.remove(out[k]); out[k].geometry.dispose(); } return out; }; }

/* Instances: the game keeps its own list; the chest draws a second one that holds only those inside the window */
const vkInst = [];
function vkMirror(src) {
  const n = src.instanceMatrix.count, vil = src.parent === village.scene; if (src.userData.vk || n < (vil ? 4 : 12) || !src.parent.isScene) return; const g = new T.BufferGeometry(), own = [];
  for (const k in src.geometry.attributes) { const A = src.geometry.attributes[k]; if (!A.isInstancedBufferAttribute) { g.setAttribute(k, A); continue; } const B = new T.InstancedBufferAttribute(new Float32Array(A.count * A.itemSize), A.itemSize); B.setUsage(T.DynamicDrawUsage); g.setAttribute(k, B); own.push([k, A, B]); }
  g.index = src.geometry.index; for (const gr of src.geometry.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  const m = new T.InstancedMesh(g, src.material, n); m.frustumCulled = false; m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.renderOrder = src.renderOrder; m.name = src.name; m.instanceMatrix.setUsage(T.DynamicDrawUsage); if (src.instanceColor) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  src.geometry.computeBoundingSphere(); src.userData.vk = m; src.layers.set(9); m.count = 0; src.parent.add(m); vkInst.push({ src, m, own, r: src.geometry.boundingSphere.radius + src.geometry.boundingSphere.center.length(), ver: -1, key: '' });
}
const vkUp = (A, n) => { A.clearUpdateRanges(); A.addUpdateRange(0, n * A.itemSize); A.needsUpdate = true; };
const vkWood = { x: 0, z: 0, yaw: 0 };
function vkCull(o, scene) { /* the window in world units, turned with it. The margin lets shadows fall in from outside */
  if (vkLite(o, scene)) return;   /* fp/light.js: inside the forest, on a headset's own chip */
  /* in first person all of the forest up to where the haze closes stays, and the lists are made anew only every three steps. A headset alone leaves out what lies behind him */
  const near = VR.persp === 'first' && scene === forest.scene, S = o.s, hx = near ? 52 : WIN.x * S * VR.wide, hz = near ? 52 : WIN.z * S * VR.wide, c = Math.cos(o.yaw), s = Math.sin(o.yaw), M = scene === forest.scene ? 5 : 7, back = near && VR.tier.id !== 'high' ? Math.round(VR.me.yaw / .2618) : null, bx = back === null ? 0 : -Math.sin(back * .2618), bz = back === null ? 0 : -Math.cos(back * .2618);
  if (near) { vkWood.x = Math.round(K.x / 3) * 3; vkWood.z = Math.round(K.z / 3) * 3; vkWood.yaw = 0; o = vkWood; }
  for (const t of vkTiles) if (t.scene === scene) { const b = t.b, cx = (b.min.x + b.max.x) / 2 - o.x, cz = (b.min.z + b.max.z) / 2 - o.z, ex = (b.max.x - b.min.x) / 2, ez = (b.max.z - b.min.z) / 2, lx = cx * c - cz * s, lz = cx * s + cz * c, rx = ex * Math.abs(c) + ez * Math.abs(s), rz = ex * Math.abs(s) + ez * Math.abs(c); t.m.visible = Math.abs(lx) < hx + rx + (t.m.castShadow ? M : 0) && Math.abs(lz) < hz + rz + (t.m.castShadow ? M : 0); }
  const key = [o.x, o.z, o.yaw * 20, S * VR.wide].map(v => Math.round(v * 2)).join() + (near ? 'f' + back : '');
  for (const t of vkInst) { const a = t.src; if (a.parent && a.parent !== t.m.parent) a.parent.add(t.m); let p = a.parent, on = a.visible; while (p && on && p !== scene) { on = p.visible; p = p.parent; } t.m.visible = on && p === scene; if (!t.m.visible) continue; let ver = a.instanceMatrix.version + (a.instanceColor ? a.instanceColor.version * 1e7 : 0) + a.count * 1e9; for (const q of t.own) ver += q[1].version * 1e4; if (t.key === key && t.ver === ver) continue; t.key = key; t.ver = ver;
    const A = a.instanceMatrix.array, B = t.m.instanceMatrix.array, C = a.instanceColor && a.instanceColor.array, D = C && t.m.instanceColor.array; let n = 0;
    for (let i = 0; i < a.count; i++) { const j = i * 16, k = Math.max(Math.abs(A[j]) + Math.abs(A[j + 1]) + Math.abs(A[j + 2]), Math.abs(A[j + 4]) + Math.abs(A[j + 5]) + Math.abs(A[j + 6])), r = t.r * k + (a.castShadow ? M : 0); if (k < 1e-4) continue; const x = A[j + 12] - o.x, z = A[j + 14] - o.z; if (Math.abs(x * c - z * s) > hx + r || Math.abs(x * s + z * c) > hz + r) continue; if (back !== null && x * bx + z * bz < .3 * Math.sqrt(x * x + z * z) - 8 - r) continue; const e = n * 16; for (let f = 0; f < 16; f++) B[e + f] = A[j + f]; if (C) { D[n * 3] = C[i * 3]; D[n * 3 + 1] = C[i * 3 + 1]; D[n * 3 + 2] = C[i * 3 + 2]; } for (const [, P, Q] of t.own) { const q = P.itemSize; for (let f = 0; f < q; f++) Q.array[n * q + f] = P.array[i * q + f]; } n++; }
    t.m.count = n; if (!n) continue; vkUp(t.m.instanceMatrix, n); if (C) vkUp(t.m.instanceColor, n); for (const q of t.own) vkUp(q[2], n); }
}

/* Single things (presents, mushrooms, robins, the sled) that stand outside the window are not drawn at all */
const vkSph = new T.Sphere(), vkBox = new T.Box3();
function vkOutside(o, scene) {
  const S = o.s, hx = WIN.x * S * VR.wide, hz = WIN.z * S * VR.wide, c = Math.cos(o.yaw), s = Math.sin(o.yaw);
  for (const m of scene.children) { const d = m.userData; if (d.vkR === undefined) { d.vkR = -1; if (m === VR.rig || m.isLight || m.isInstancedMesh || m.isPoints || (!m.isMesh && !m.isGroup) || (m.isMesh && m.material.isShaderMaterial && !m.frustumCulled && m.position.lengthSq() < 1e-4)) continue; if (m.isGroup) { const p = m.position.clone(); let any = 0; m.traverse(q => { if (q.isMesh) any = 1; if (q.isInstancedMesh) any = -99; }); if (any < 1) { if (!any) d.vkR = undefined; continue; } vkBox.setFromObject(m); if (vkBox.isEmpty()) continue; vkBox.getBoundingSphere(vkSph); d.vkR = vkSph.radius + vkSph.center.distanceTo(p) + .6; } else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const q = m.geometry.boundingSphere; d.vkR = (q.radius + q.center.length()) * m.scale.x + .3; } }
    if (d.vkR < 0) continue; const x = m.position.x - o.x, z = m.position.z - o.z, r = d.vkR, out = Math.abs(x * c - z * s) > hx + r || Math.abs(x * s + z * c) > hz + r; if (out === d.vkOff) continue; d.vkOff = out; m.traverse(q => { if (!q.isMesh) return; if (q.userData.vkL === undefined) q.userData.vkL = q.layers.mask; if (q.userData.vkL !== 1 << 9) q.layers.mask = out ? 1 << 9 : q.userData.vkL; }); }
}

/* --- figures: dozens of small parts become one body per material. The game still moves the parts; each part is a bone --- */
const vkZero = new T.Matrix4().makeScale(0, 0, 0);
function vkFuse(root) {
  const parts = [], by = new Map(); root.updateMatrixWorld(true); root.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || Array.isArray(m.material) || m.userData.vkf || m.userData.vkKeep) return; m.userData.vkf = 1; const i = parts.push(m) - 1; let l = by.get(m.material); if (!l) by.set(m.material, l = []); l.push(i); }); if (parts.length < 3) return null;
  const shade = [], sk = new T.Skeleton(parts, parts.map(() => new T.Matrix4())); sk.update = function () { const B = this.boneMatrices; for (let i = 0; i < parts.length; i++) { let p = parts[i], on = true; while (p && p !== root.parent) { if (!p.visible) { on = false; break; } p = p.parent; } (on ? parts[i].matrixWorld : vkZero).toArray(B, i * 16); } if (this.boneTexture !== null) this.boneTexture.needsUpdate = true; };
  for (const [mat, list] of by) {
    const names = new Set(); let nv = 0, ni = 0; for (const i of list) { const g = parts[i].geometry; for (const k in g.attributes) if (!/^skin/.test(k)) names.add(k); nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const G2 = new T.BufferGeometry(), out = {}; for (const k of names) { const f = parts[list.find(i => parts[i].geometry.attributes[k])].geometry.attributes[k].itemSize; out[k] = [new Float32Array(nv * f).fill(k === 'color' ? 1 : 0), f]; } const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), idx = new Uint32Array(ni); let v = 0, q = 0, cast = false, rec = false;
    for (const i of list) { const m = parts[i], g = m.geometry, n = g.attributes.position.count, flip = m.matrixWorld.determinant() < 0; cast = cast || m.castShadow; rec = rec || m.receiveShadow; for (const k of names) { const A = g.attributes[k], [o, f] = out[k]; if (A) for (let e = 0; e < n; e++) for (let c = 0; c < f; c++) o[(v + e) * f + c] = c < A.itemSize ? A.getComponent(e, c) : 1; } for (let e = 0; e < n; e++) { si[(v + e) * 4] = i; sw[(v + e) * 4] = 1; } const I = g.index, c = I ? I.count : n; for (let e = 0; e < c; e += 3) { const a = I ? I.getX(e) : e, b = I ? I.getX(e + 1) : e + 1, d = I ? I.getX(e + 2) : e + 2; idx[q++] = v + a; idx[q++] = v + (flip ? d : b); idx[q++] = v + (flip ? b : d); } v += n; m.layers.set(9); if (m.castShadow) shade.push(i); }
    for (const k of names) G2.setAttribute(k, new T.BufferAttribute(out[k][0], out[k][1])); G2.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); G2.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); G2.setIndex(new T.BufferAttribute(nv < 65536 ? new Uint16Array(idx) : idx, 1));
    const me = new T.SkinnedMesh(G2, mat); me.frustumCulled = false; me.castShadow = false; me.receiveShadow = rec; me.name = 'fused'; me.renderOrder = parts[list[0]].renderOrder; me.bind(sk, new T.Matrix4()); root.add(me);
  }
  if (shade.length) { let nv = 0, ni = 0; for (const i of shade) { const g = parts[i].geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const P = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), idx = new Uint32Array(ni); let v = 0, q = 0;
    for (const i of shade) { const g = parts[i].geometry, A = g.attributes.position, n = A.count, I = g.index, c = I ? I.count : n; for (let e = 0; e < n; e++) { P[(v + e) * 3] = A.getX(e); P[(v + e) * 3 + 1] = A.getY(e); P[(v + e) * 3 + 2] = A.getZ(e); si[(v + e) * 4] = i; sw[(v + e) * 4] = 1; } for (let e = 0; e < c; e++) idx[q++] = v + (I ? I.getX(e) : e); v += n; }
    const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.BufferAttribute(P, 3)); G2.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); G2.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); G2.setIndex(new T.BufferAttribute(nv < 65536 ? new Uint16Array(idx) : idx, 1)); const me = new T.SkinnedMesh(G2, new T.MeshBasicMaterial({ side: T.DoubleSide })); me.frustumCulled = false; me.castShadow = true; me.name = 'shade'; me.layers.set(10); me.bind(sk, new T.Matrix4()); root.add(me); }
  return sk;
}

/* --- the sky: the lid is a window into it. The direction is taken from each eye, so the stars are as far away as stars are.
   Below it lies what the flat game's haze hid: a line of firs beyond the clearing, and mountains round the village. --- */
let vkSky = null; const vkHaze = { value: new T.Color() }, vkSunV = { value: V(-.5, .16, -.8).normalize() };
const VK_SKY = `
varying vec3 vS; uniform vec3 uHazeS, uSunV; uniform float uHazeK, uVil, uSink;
vec3 vkAu(vec3 n){ float h = max(n.y, 0.); vec3 c = mix(vec3(.86, .40, .115), vec3(.60, .27, .12), smoothstep(0., .14, h)); c = mix(c, vec3(.30, .20, .19), smoothstep(.08, .34, h)); c = mix(c, vec3(.075, .095, .16), smoothstep(.26, .72, h));
  float s = max(dot(n, uSunV), 0.); return c + vec3(1., .46, .12) * pow(s, 7.) * .42 + vec3(1.5, .85, .36) * pow(s, 90.) * .75 + vec3(2.2, 1.6, .9) * smoothstep(.9990, .9994, s); }
/* one row of firs, drooping bough over bough. How much of the sky they cover at bearing a, height e */
float vkFirs(float a, float e, float f, float k, float am){ float x = a * f + k, c = smoothstep(.0011, -.0011, e - am * (.16 + .10 * textureLod(uNoise, vec2(a * 1.7 + k, .4), 0.).g)), d = .0011 * f;
  for (int i = 0; i < 2; i++) { float s = float(i) * .5, id = floor(x + s), q = fract(x + s) - .5; vec2 r = textureLod(uNoise, vec2(id * .1373 + k, .31 + k + s), 0.).rg; r = clamp((r - .5) * 1.9 + .5, 0., 1.); float H = am * (.34 + .86 * r.x), y = e / H, t = y * (6. + 5. * r.y); if (y > 1.) continue; float w = pow(1. - y, .82) * (.27 + .10 * r.y) * mix(1., .52, fract(t)) * smoothstep(-.02, .10, y + .08) + .006; c = max(c, smoothstep(d, -d, abs(q + (r.y - .5) * .34) - w)); }
  return c; }
float vkTri(float x){ return 1. - abs(fract(x) * 2. - 1.); }
float vkRidge(float a){ float n = textureLod(uNoise, vec2(a * .13, .21), 0.).g; return .035 + .150 * vkTri(a * .83 + .31 + n * .5) * (.55 + .7 * n) + .070 * vkTri(a * 1.91 + .67) + .034 * vkTri(a * 4.3 + .13 + n) + .013 * vkTri(a * 10.7) + .006 * vkTri(a * 27.); }
vec3 vkLand(vec3 c, vec3 n, float day, float trip){
  if (uSink > .6) return c; float a = atan(n.x, -n.z), e = n.y + uSink; vec3 hz = uHazeS;
  if (uVil > .5) { for (int i = 0; i < 2; i++) { float fi = float(i), o = fi * 2.3 + 3.1, f = 1. + .4 * fi, k = 1.08 - .44 * fi, h = vkRidge(a * f + o) * k; if (e > h + .002) continue; float h2 = vkRidge(a * f + o + .011) * k, up = clamp(e / h, 0., 1.), g = textureLod(uNoise, vec2(a * 4.6 * f + fi + e * 1.3 * sign(h2 - h), e * 1.15), 0.).g, g2 = textureLod(uNoise, vec2(a * 11.3, e * 6.), 0.).b; float lit = smoothstep(-.30, .42, clamp((h2 - h) * 34., -.6, .6) + (g - .5) * 1.25 + (g2 - .5) * .45); vec3 sn = mix(vec3(.040, .068, .19), vec3(.36, .46, .76), lit) * mix(.35, 1., up * up); sn = mix(sn, sn * (.55 + 1.3 * pal(a * .35 + e * 1.2 - uTime * .02)), .5 * trip); c = mix(c, mix(hz, sn, smoothstep(.0, .75, up) * (.80 + .16 * fi)), smoothstep(.0012, -.0012, e - h)); } }
  vec3 dk = mix(vec3(.006, .012, .034), vec3(.085, .04, .016), day);
  float ft = smoothstep(.075, -.01, e) * .55;
  c = mix(c, mix(hz, dk, .36), vkFirs(a, e, 46., .0, .086)); c = mix(c, mix(hz, dk, .62), vkFirs(a, e, 29., 3.7, .108)); c = mix(c, mix(hz, dk, .86) * (1. + .5 * trip * pal(a * 2. + uTime * .03)), vkFirs(a, e + .012, 17., 7.3, .140)); c = mix(c, hz, ft);
  return c; }
`;
function vkMakeSky() {
  forest.scene.traverse(m => { if (m.material === Sky.mat) m.visible = false; }); village.scene.traverse(m => { if (m.material === Sky.mat) m.visible = false; });
  const rep = (t, a, b) => { if (!t.includes(a)) throw new Error('sky: ' + a.slice(0, 40)); return t.replace(a, b); }; let f = Sky.mat.fragmentShader;
  f = rep(f, 'vec3 au = mix(vec3(1.05, .62, .26), vec3(.42, .5, .52), smoothstep(0., .5, h))', 'vec3 au = vkAu(n)'); f = rep(f, 'c += mix(vec3(.3, .2, .1), vec3(.06, .09, .17), night)', 'c += mix(vec3(.26, .12, .045), vec3(.06, .09, .17), night)');
  f = rep(f, 'void main(){', VK_SKY + 'void main(){'); f = rep(f, 'gl_FragColor = vec4(c, 1.);', 'c = vkLand(c, n, 1. - smoothstep(.3, .85, uSnow), uTrip * uGent * smoothstep(.4, .9, uTrip)); c = mix(c, uHazeS, (1. - smoothstep(-.06, .13, vS.y)) * uHazeK); gl_FragColor = vec4(c, 1.);');
  vkSky = new T.ShaderMaterial({ uniforms: Object.assign({}, Sky.u, { uHazeS: vkHaze, uHazeK: { value: 1 }, uUp: { value: .46 }, uSunV: vkSunV, uVil: { value: 0 }, uSink: { value: 0 } }), vertexShader: 'uniform float uUp; attribute vec3 aOpen; varying vec3 d, vS; void main(){ vS = aOpen; vec4 w = modelMatrix * vec4(position, 1.); d = w.xyz - cameraPosition; d.y += uUp * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: f }); vkSky.userData.vr = { cut: false }; vkSky.name = 'sky';
}

/* --- the village by moonlight: houses and firs throw long shadows on the snow, and stand in a little darkness of their own --- */
const vkMoonD = V(-.52, .74, -.42).normalize(), vkLx = V(), vkLy = V(), vkLp = V();
function vkVillage() {
  vkGarden();
  const m = moonL, q = VR.tier.shadow; m.castShadow = true; m.shadow.mapSize.set(q, q); const c = m.shadow.camera; c.left = c.bottom = -40; c.right = c.top = 40; c.near = 10; c.far = 190; m.shadow.bias = -.0012; m.shadow.normalBias = .09; m.shadow.radius = 2.4; vkLx.set(vkMoonD.z, 0, -vkMoonD.x).normalize(); vkLy.crossVectors(vkMoonD, vkLx).normalize();
  const cast = new Set([M.vwall, M.vroof, M.fir, M.bark, M.vdress, M.vwallL, M.garl]); village.scene.traverse(o => { if (!o.isMesh) return; const mm = o.material; if (mm.isShaderMaterial) return; o.receiveShadow = true; if (cast.has(mm)) o.castShadow = true; if (mm.type === 'MeshLambertMaterial' && o.geometry.type === 'PlaneGeometry') village.ground = o; });
  for (const o of village.scene.children.filter(o => o.isMesh && !o.isInstancedMesh && o !== village.ground && !o.material.isShaderMaterial)) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.max.x - b.min.x > 60) continue; if (!village.foot) { const s = course.L * .14, p = course.at(s), x = p.x - p.rx * 12.4, z = p.z - p.rz * 12.4; village.foot = V(x, vilH(x, z), z); } const f = village.foot; vkOne(o, f); }
  village.great.traverse(o => { if (o.isMesh && !o.isInstancedMesh) vkOne(o, null); });
  /* the ground's own picture has a free channel: draw the dark under every wall and tree there */
  const g = village.ground, mat = g.material, f0 = mat.onBeforeCompile, k0 = mat.__key || (() => ''); let tex = null; const probe = { uniforms: {}, vertexShader: '#include <common>', fragmentShader: '#include <common>' }; f0(probe); tex = probe.uniforms.uVM.value; const cv = tex.image, x = cv.getContext('2d'), w = cv.width, X = v => (v + 190) / 380 * w, one = w / 380; x.globalCompositeOperation = 'lighter';
  const blob = (px, pz, r, a) => { const q = x.createRadialGradient(X(px), X(pz), 0, X(px), X(pz), r * one); q.addColorStop(0, `rgba(0,0,255,${a})`); q.addColorStop(.55, `rgba(0,0,255,${a * .6})`); q.addColorStop(1, 'rgba(0,0,255,0)'); x.fillStyle = q; x.fillRect(X(px - r), X(pz - r), r * 2 * one, r * 2 * one); };
  for (const h of village.houses) { x.save(); x.translate(X(h.x), X(h.z)); x.rotate(-h.ry); x.filter = `blur(${(1.1 * one).toFixed(1)}px)`; x.fillStyle = 'rgba(0,0,255,.8)'; x.fillRect(-2.9 * one, -3.4 * one, 5.8 * one, 6.8 * one); x.restore(); } x.filter = 'none';
  const mt = new T.Matrix4(); village.scene.traverse(o => { if (o.isInstancedMesh && o.material === M.fir) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); const e = mt.elements, s = Math.hypot(e[0], e[1], e[2]); blob(e[12], e[14], 2.3 * s, .7); } }); village.garden.forEach((L, k) => L.forEach(([px, pz, s]) => blob(px, pz, (k > 1 ? 1.5 : 1.15) * s, .75)));
  /* a trodden path from every door to the lane, in the lane's own channel */
  x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(165,0,0,1)'; x.lineCap = 'round'; for (const h of village.houses) { const p = course.at(h.s), c = Math.cos(h.ry), q = Math.sin(h.ry), dx = h.x + q * 3.6, dz = h.z + c * 3.6, mx = (dx + p.x) / 2 + c * 1.6, mz = (dz + p.z) / 2 - q * 1.6; x.lineWidth = .8 * one; x.beginPath(); x.moveTo(X(dx), X(dz)); x.quadraticCurveTo(X(mx), X(mz), X(p.x), X(p.z)); x.stroke(); }
  x.globalCompositeOperation = 'source-over'; tex.needsUpdate = true;
  mat.onBeforeCompile = function (s, r) { f0.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb = s_;', 'diffuseColor.rgb = s_ * mix(vec3(1.), vec3(.30, .36, .52), m_.b);').replace('ht_ * 0.42)', 'ht_ * 0.20)').replace('ht_ * 0.12)', 'ht_ * 0.20)'); if (!s.fragmentShader.includes('ht_ * 0.20)')) console.warn('VR: village ground not found'); }; mat.customProgramCacheKey = () => 'vkground' + k0.call(mat);
}
/* --- the last ride: over a sea of cloud, across the moon --- */
let vkSea = null;
function vkClouds() {
  const g = new T.PlaneGeometry(1.31, 1.01, 120, 92); g.rotateX(-Math.PI / 2);
  const m = new T.ShaderMaterial({ uniforms: smallU({ uOff: { value: new T.Vector2() }, uRise: { value: 0 }, uHz: vkHaze }), vertexShader: `uniform float uTime, uRise; uniform vec2 uOff; uniform sampler2D uNoise; varying vec3 vR, vNr; varying float vH;
    float nz(vec2 p){ return texture2D(uNoise, p).g; } float bil(vec2 p){ float q = min(abs(nz(p) * 2. - 1.) * 1.35, 1.); return q * (2. - q); }
    float hg(vec2 p){ vec2 q = p + uOff; float b = smoothstep(.30, .64, nz(q * .62 + uTime * .0012)); float h = .070 * b + (.40 + .8 * b) * (.075 * bil(q * .95 + uTime * .0016) + .034 * bil(q * 2.1 - uTime * .0022) + .012 * bil(q * 4.7)); return -.040 + h * smoothstep(.50, .30, p.y) * mix(1., .55, smoothstep(-.2, -.5, p.y)); }
    void main(){ vec3 p = position; float h = hg(p.xz), e = .019; vNr = normalize(vec3(h - hg(p.xz + vec2(e, 0.)), e, h - hg(p.xz + vec2(0., e)))); vH = h; p.y = mix(-.30, h, uRise); vR = p; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uTime, uTrip; uniform vec2 uOff; uniform vec3 uHz; uniform sampler2D uNoise; varying vec3 vR, vNr; varying float vH; vec3 pal(float t){ return .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); }
    void main(){ vec2 q = vR.xz + uOff; float d1 = texture2D(uNoise, q * 2.3 - uTime * .002).g, d2 = texture2D(uNoise, q * 6.1 + uTime * .003).b; vec3 n = normalize(vNr + vec3((d1 - .5) * .7, 0., (d2 - .5) * .7)); float l = dot(n, normalize(vec3(-vR.x * .9, .42, -1.))), up = smoothstep(-.02, .17, vH), wd = exp(-vR.x * vR.x * 7.);
      vec3 c = mix(vec3(.026, .038, .115), vec3(.150, .200, .44), smoothstep(-.6, .85, l) * (.45 + .55 * up)); c += vec3(.62, .60, .52) * pow(clamp(l * 1.05, 0., 1.), 2.4) * up * (.22 + .78 * wd); c += vec3(.95, .82, .5) * pow(clamp(l * 1.1, 0., 1.), 9.) * wd * .5;
      c = mix(c, c * (.55 + 1.2 * pal(q.x * .35 + q.y * .2 + vH * 1.5 + uTime * .02)), .38 * uTrip);
      /* the lit village glimmers through where the cloud is thin */
      float th = smoothstep(.030, -.025, vH), v1 = texture2D(uNoise, q * .55 + .3).g, v2 = texture2D(uNoise, q * 2.7).b; c += vec3(1., .44, .12) * th * smoothstep(.46, .74, v1) * (.12 + .5 * smoothstep(.5, .85, v2)) * (.85 + .15 * sin(uTime * 1.7 + v1 * 40.));
      c = mix(c, uHz * 1.25, smoothstep(-.18, -.50, vR.z) * .85); gl_FragColor = vec4(c, 1.); }` });
  vkSea = new T.Mesh(g, m); vkSea.frustumCulled = false; vkSea.visible = false; vkSea.matrixAutoUpdate = false; village.scene.add(vkSea);
}
function vkRide(o) { /* what changes round him from the climb on */
  const on = G.mode === 'moon' || (G.mode === 'end' && scene === village.scene), t = on ? (Mn.sh ? 9 : Mn.t) : 0, k = sstep(.4, 4.2, t), dive = G.mode === 'fly' && !VR.im ? sstep(2.6, 6.5, F.alt) : 0; vkSky.uniforms.uSink.value = k * .62; vkSea.visible = (on || dive > 0) && !VR.im; if (vkSeaW) vkSeaW.visible = on && !!VR.im; moonL.intensity = mix(1.15, Mn.sh ? 1.5 : 1.15, k); vHemi.intensity = mix(.85, Mn.sh ? .26 : .5, k); if (dive) { /* he comes down through the cloud */ const u = vkSea.material.uniforms, c = Math.cos(o.yaw), n = Math.sin(o.yaw); u.uRise.value = dive; u.uOff.value.set((o.x * c - o.z * n) / o.s, (o.x * n + o.z * c) / o.s); vkSea.matrix.copy(VR.toWorld); vkSea.matrixWorldNeedsUpdate = true; } if (!on) return;
  vkSea.material.uniforms.uRise.value = sstep(.2, 3.6, t); if (VR.im) vkSeaAt(o); const u = vkSea.material.uniforms.uOff.value, s = o.s; if (Mn.sh) { u.x += .012 * .033; u.y -= .02 * .033; } else if (!VR.im) u.set(o.x / s * Math.cos(o.yaw) - o.z / s * Math.sin(o.yaw), o.x / s * Math.sin(o.yaw) + o.z / s * Math.cos(o.yaw)); vkSea.matrix.copy(VR.toWorld); vkSea.matrixWorldNeedsUpdate = true;
  if (Mn.sh) Sky.u.uMoonS.value = VR.persp === 'first' ? .10 : .046;
}
function vkOne(o, foot) { /* the same mesh as a crowd of one, so that it has a foot to grow from */
  const g = o.geometry; if (foot) g.translate(-foot.x, -foot.y, -foot.z); const m = new T.InstancedMesh(g, o.material, 1); m.setMatrixAt(0, foot ? new T.Matrix4().makeTranslation(foot.x, foot.y, foot.z) : new T.Matrix4()); m.frustumCulled = false; m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.name = o.name; m.visible = o.visible; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); o.parent.add(m); o.removeFromParent(); return m; }
function vkMoonAt(o) { if ((G.mode === 'moon' || G.mode === 'end') && Mn.sh) vkMoonD.set(Mn.dir.x * .8, .5, Mn.dir.z * .8).normalize(); else vkMoonD.set(-.52, .74, -.42).normalize(); vkLx.set(vkMoonD.z, 0, -vkMoonD.x).normalize(); vkLy.crossVectors(vkMoonD, vkLx).normalize(); const m = moonL, tx = 80 / VR.tier.shadow; vkLp.set(o.x, 0, o.z); const a = vkLp.dot(vkLx), b = vkLp.dot(vkLy); vkLp.addScaledVector(vkLx, Math.round(a / tx) * tx - a).addScaledVector(vkLy, Math.round(b / tx) * tx - b); m.target.position.copy(vkLp); m.position.copy(vkLp).addScaledVector(vkMoonD, 95); m.target.updateMatrixWorld(); m.updateMatrixWorld(); }
/* small things that make a white field a winter field: bushes under snow, stones, haycocks, logs. Low, so that no chimney is hidden */
function vkGarden() {
  const tri = (g, col, flat) => { const n = g.attributes.position.count, c = new Float32Array(n * 3), k = new T.Color(col); for (let i = 0; i < n; i++) { const w = flat ? 1 : .8 + .4 * vnoise(i * .7, n); c[i * 3] = k.r * w; c[i * 3 + 1] = k.g * w; c[i * 3 + 2] = k.b * w; } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
  const lump = (r, h, seed, seg = 7) => { const g = new T.SphereGeometry(1, seg, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + .36 * vnoise(p.getX(i) * 2.1 + seed, p.getZ(i) * 2.1 + p.getY(i) * 1.7); p.setXYZ(i, p.getX(i) * r * k, Math.max(-.1, p.getY(i)) * h * k, p.getZ(i) * r * k); } g.computeVertexNormals(); return g; };
  const join = L => { const b = new Batch(); for (const [g, m, c, k] of L) b.add(k || 'vwall', g, m, c); return b; };
  const kinds = [
    join([[lump(.62, .62, 1), mat4(0, .1, 0), 0x2c4a2c], [lump(.42, .5, 2), mat4(.5, .05, .2), 0x35552f], [lump(.56, .26, 3), mat4(0, .52, 0), 0xeef4ff, 'vroof'], [lump(.36, .2, 4), mat4(.5, .4, .2), 0xeef4ff, 'vroof']]),
    join([[lump(.55, .5, 5), mat4(0, 0, 0), 0x6d6a70], [lump(.34, .3, 6), mat4(.6, 0, -.2), 0x7b7780], [lump(.47, .2, 7), mat4(0, .4, 0), 0xf2f7ff, 'vroof']]),
    join([[new T.ConeGeometry(.75, 1.25, 9), mat4(0, .6, 0), 0xb58a45], [new T.ConeGeometry(.52, .62, 9), mat4(0, 1.05, 0), 0xf2f7ff, 'vroof'], [new T.CylinderGeometry(.03, .03, .5, 4), mat4(0, 1.45, 0), 0x4a3526]]),
    join([...[0, 1, 2].map(i => [new T.CylinderGeometry(.17, .17, 1.5, 7), mat4(0, .17, -.36 + i * .36, 0, 0, Math.PI / 2), 0x5d4330]), ...[0, 1].map(i => [new T.CylinderGeometry(.17, .17, 1.5, 7), mat4(0, .47, -.18 + i * .36, 0, 0, Math.PI / 2), 0x67492f]), [rbox(1.5, .16, .8, .07), mat4(0, .68, 0), 0xf2f7ff, 'vroof']])];
  const want = [150, 90, 26, 26], P = [[], [], [], []], L = course.L; let guard = 0; const free = (x, z, r) => village.houses.every(h => Math.hypot(h.x - x, h.z - z) > r);
  kinds.forEach((_, k) => { while (P[k].length < want[k] && guard++ < 9000) { const s = MR(L), p = course.at(s), o = (Math.random() < .5 ? -1 : 1) * MR(3.4, k > 1 ? 24 : 30), x = p.x + p.rx * o, z = p.z + p.rz * o; if (!free(x, z, k > 1 ? 6.2 : 4.9)) continue; const n = k < 2 ? 1 + (Math.random() * 3 | 0) : 1; for (let i = 0; i < n; i++) P[k].push([x + (i ? MR(-1.6, 1.6) : 0), z + (i ? MR(-1.6, 1.6) : 0), MR(.75, 1.35), MR(TAU)]); } });
  kinds.forEach((b, k) => { for (const mt in b.b) { const m = inst(b.geo(mt), M[mt], P[k].length); P[k].forEach(([x, z, s, a], i) => m.setMatrixAt(i, mat4(x, vilH(x, z) - .06, z, 0, a, 0, s))); village.scene.add(m); } }); village.garden = P;
}
/* soft halos round lanterns, stars and lit houses: the light the flat game's last pass spread */
let vkHalo = null;
function vkHalos() {
  const L = []; village.scene.traverse(o => { if (o.isInstancedMesh && o.material === M.glow) { const mt = new T.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); const e = mt.elements; L.push([e[12], e[13] + 2.6, e[14], 2.1, 1, .55, .2, 1]); } } }); village.houses.forEach((h, i) => { L.push([h.x, h.y + 1.7, h.z, 6.5, 1, .56, .2, -1 - i]); });
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); const a = new Float32Array(L.length * 4), b = new Float32Array(L.length * 4); L.forEach((l, i) => { a.set(l.slice(0, 4), i * 4); b.set([l[4], l[5], l[6], l[7] > 0 ? .55 : 0], i * 4); }); g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); const aC = new T.InstancedBufferAttribute(b, 4); aC.setUsage(T.DynamicDrawUsage); g.setAttribute('aC', aC); g.instanceCount = L.length;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: smallU(), vertexShader: SMALL_GLSL + 'attribute vec4 aP, aC; varying vec2 vU; varying vec4 vC; void main(){ vU = position.xy * 2.; vC = aC; vec3 w_ = aP.xyz; vC.w *= vrPop(w_); vec4 c = viewMatrix * vec4(w_, 1.); c.xy += position.xy * aP.w * 2.; c.z += aP.w * .35; gl_Position = projectionMatrix * c; if (aC.w < .004) gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: 'varying vec2 vU; varying vec4 vC; void main(){ float d = clamp(1. - length(vU), 0., 1.); gl_FragColor = vec4(vC.rgb * vC.w * (d * d * d * .085 + pow(d, 9.) * .30), 1.); }' })); m.frustumCulled = false; m.renderOrder = 6; village.scene.add(m); const n0 = L.length - village.houses.length;
  { let F0 = null; forest.scene.traverse(o => { if (!F0 && o.geometry && o.geometry.attributes.aP && o.geometry.attributes.aS && o.geometry.attributes.aS.itemSize === 3 && o.geometry.isInstancedBufferGeometry && /vS\.y > \.5/.test(o.material.fragmentShader || '')) F0 = o; }); if (F0) { const c = new T.Mesh(F0.geometry, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: smallU(), vertexShader: SMALL_GLSL + 'attribute vec4 aP; attribute vec3 aS; varying vec2 vU; varying float vS; void main(){ vU = position.xy * 2.; vS = aS.x; float on = smoothstep(aS.z, aS.z + .06, uXmas) * step(aS.y, .5) * step(-.5, aS.z); vec3 w_ = aP.xyz + vec3(0., aP.w * .35, 0.); on *= vrPop(w_); vec4 c = viewMatrix * vec4(w_, 1.); c.xy += position.xy * aP.w * 3.4; c.z += .2; gl_Position = on < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * c; }', fragmentShader: SMALL_GLSL + 'varying vec2 vU; varying float vS; void main(){ float d = clamp(1. - length(vU), 0., 1.); vec3 c = mix(vec3(1., .47, .13), pal(vS * 3. + uTime * .13), uTrip * uTrip * uGent * .35); gl_FragColor = vec4(c * (d * d * d * d * .030 + pow(d, 14.) * .12) * (.9 + .1 * sin(uTime * 7. + vS * 60.)), 1.); }' })); c.frustumCulled = false; c.renderOrder = 6; F0.parent.add(c); } }
  vkHalo = () => { let ch = 0; village.houses.forEach((h, i) => { const v = h.lit ? Math.min(1, h.t) * .62 : 0; if (b[(n0 + i) * 4 + 3] !== v) { b[(n0 + i) * 4 + 3] = v; ch = 1; } }); if (ch) aC.needsUpdate = true; };
}

/* --- pointing at things: the same list of things the flat game offers a click, measured from the pointer's ray --- */
const vkO = V(), vkD = V(), vkP = V(), vkN = V();
function vkNear(ray, x, y0, y1, z) { /* how far the ray passes from an upright thing, in units */
  let b = 1e9; for (let i = 0; i <= 3; i++) { vkP.set(x, mix(y0, y1, i / 3), z).sub(ray.o); const t = vkP.dot(ray.d); if (t < 0) continue; vkN.copy(ray.d).multiplyScalar(t); b = Math.min(b, vkP.distanceTo(vkN)); } return b;
}
function vkPickThing(ray) {
  let b = null, bs = 1; const see = (k, o, X, Z, y0, y1, r, w = 1) => { const s = vkNear(ray, X, y0, y1, Z) / r * w; if (s < bs) { bs = s; b = { k, o, x: X, z: Z }; } };
  if (G.ready) see('climb', 0, STOCKS.x, STOCKS.z, .4, 2, 2.4, .5); for (const s of shrooms) if (s.st === 'up') { const h = lift(s.x, s.z); see('mush', s, s.x, s.z, h, h + 1, 1.15, .7); } for (const q of finds) if (q.st === 'lie') see('find', q, q.x, q.z, q.m.position.y, q.m.position.y + .4, 1.1, .7); if (wanted()) for (const d of DEER.list) if (d.st === 'graze' && !d.gone) see('deer', d, d.x, d.z, d.y + .3, d.y + 1.6, 1.4, .8); if (!G.parked) for (const t of forest.trees) if (!t.st) see('tree', t, t.x, t.z, t.y, t.y + 4.2 * t.s, 1.2); return b;
}
let vkOver = false;
function vkGround(ray) { const o = ray.o, d = ray.d; if (d.y > -.02) return null; let h = K.y; for (let i = 0; i < 3; i++) { const t = (h - o.y) / d.y; h = groundH(o.x + d.x * t, o.z + d.z * t); } const t = (h - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t]; }
function vkTap(ray, spot) { /* tap() of the flat game with a ray in place of a screen point */
  if (G.mode === 'fly') { drop(); return; } if (G.mode !== 'play') return; if (K.act && K.act.k === 'chop') { beat(); const q = vkPickThing(ray); if (!q || (q.k === 'tree' && q.o === K.act.tree)) return; }
  const q = vkPickThing(ray); if (q) { send(q); mark(q.x, q.z, 0xffd766); return; } const g = spot ? [spot.x, spot.z] : vkGround(ray); if (g) { const l = Math.hypot(...g), e = EDGE - .5; if (l > e) { g[0] *= e / l; g[1] *= e / l; } send({ k: 'spot', x: g[0], z: g[1] }); mark(g[0], g[1], 0xfff3dc); }
}
/* hints name the hands he has now, not a finger or a mouse */
{ const hint0 = hint, W = { first: 'Point at a tree and pull the trigger. He will go and fell it.', creep: 'Hold a grip to creep while their heads are down. Let go when they look up.', edge: 'Close enough. Hold a grip to creep, and let go when they look up.', beat: 'Pull again just as the axe lands: one clean stroke does the work of two.', fly: 'The stick steers. Pull the trigger when the ring turns gold.' },
  D = { first: 'Click a tree and he will go and fell it.', creep: 'Hold Shift to creep while their heads are down. Let go when they look up.', edge: 'Close enough. Hold Shift to creep, and let go when they look up.', beat: 'Press again just as the axe lands: one clean stroke does the work of two.', fly: 'A and D steer. Press Space when the ring turns gold.' }; hint = (t, key, dur) => hint0((VR.xr ? W : D)[key] || t, key, dur); }
/* the wand and the thumb feel what he does */
{ const play0 = Snd.play.bind(Snd), feel = { chop: [.6, 38], crack: [.9, 90], crash: [1, 190], log: [.35, 30], hammer: [.55, 45], pop: [.25, 30], find: [.4, 50], stage: [.8, 260], pick: [.3, 25], munch: [.35, 60], rope: [.5, 60], got: [.5, 70], riser: [.45, 500], drop: [.35, 30], chime: [.8, 60], miss: [.2, 80], bigbell: [.7, 260], bells: [.18, 50], swing: [.15, 20] }; Snd.play = (n, o) => { const f = feel[n]; if (f && VR.mode === 'play') VR.buzz(f[0], f[1]); return play0(n, o); }; }

/* --- the adapter --- */
const vkLast = { x: 0, y: 0, z: 0 }; let vkReady = 0, vkYaw = null, vkZoom = 0, vkStage = 0; const vkNo = { n: 0, of: 0 }, vkFwd = V(); const vkTxt = id => { const e = $(id), f = e.firstChild; return f ? f.textContent : ''; };
const vkCount = { wood: { n: 0, of: 8, plus: 0, done: false }, deer: { n: 0, of: 8, plus: 0, done: false }, gift: { n: 0, of: 12, plus: 0, done: false }, mush: { n: 0, of: 12, plus: 0, done: false } };
/* what the player's own eyes and hands need. Filled by the files in fp/, used by 13_view.js */
const vkFirst = { early: [] };
/* ---------- The sleigh's way through the air, without corners ----------
   The flat game keeps the course as 1500 points and takes its direction from the nearest one, so the direction jumps by about a
   degree every fourth frame. Its camera follows softly and hides that. Someone who sits on the bench gets every jump in his eyes.
   So here the same curve is worked out where it is needed: same place, same length, no corners. */
{
  const P0 = { x: 0, y: 0, z: 0 }, P1 = { x: 0, y: 0, z: 0 }, half = 5.5 / course.N * TAU;
  const spot = (a, o) => { const r = 125 + 14 * Math.sin(6 * a + .4); o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = 10.6 + Math.sin(3 * a) + .6 * Math.sin(5 * a + 1); return o; };
  course.at = function (s, o) {
    const L = this.L, n = this.N, P = this.P; s = (s % L + L) % L; let i = Math.min(n - 1, s / L * n | 0); while (i > 0 && P[i].s > s) i--; while (i < n - 1 && P[i + 1].s < s) i++;
    /* how far along the curve: the length of the way between two points changes from one to the next, so it is evened out over three of them */
    const d0 = P[i + 1].s - P[i].s, t = (s - P[i].s) / (d0 || 1), dm = i ? P[i].s - P[i - 1].s : d0, dp = i < n - 1 ? P[i + 2].s - P[i + 1].s : d0, v0 = 2 * d0 / (dm + d0), v1 = 2 * d0 / (d0 + dp), t2 = t * t, t3 = t2 * t;
    const u = v0 * (t3 - 2 * t2 + t) + (3 * t2 - 2 * t3) + v1 * (t3 - t2), a = (i + u) / n * TAU;
    o = o || {}; spot(a, o); spot(a + half, P1); spot(a - half, P0); const q = Math.hypot(P1.x - P0.x, P1.z - P0.z) || 1; o.tx = (P1.x - P0.x) / q; o.tz = (P1.z - P0.z) / q; o.rx = -o.tz; o.rz = o.tx; return o;
  };
  /* the hills of air: same place, same height, but he is lifted and set down without a push */
  hump = s => { const u = ((s / segL()) % 1 + 1) % 1, q = (u > .5 ? u - .74 : u + .26) / .29; if (q <= 0 || q >= 1) return 0; const x = q < .5 ? q * 2 : 2 - q * 2; return 9 * x * x * x * (x * (x * 6 - 15) + 10); };
}
/* The way has an edge on both sides. The flat game stops the sleigh dead there, and whoever sits in it feels the wall. Here the reins give way before it */
const vkSoftEdge = x => x * F.lat > 0 ? x * Math.min(1, Math.max(0, (TUNE.latMax - Math.abs(F.lat)) / 3.2)) : x;

/* ---------- The forest through the woodsman's own eyes: his body, two arms in knitted mittens, the axe, and what they do ----------
   No rule of the game changes here. Sticks, trigger, a squeeze and a real swing all end in In, press(), axe() and beat(). */
{
  const EYE = 1.62, HIT = TUNE.chopTime * .56, STUCK = .14, UP = new T.Vector3(0, 1, 0);
  const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), m1 = new T.Matrix4(), q1 = new T.Quaternion(), ONE = V(1, 1, 1);
  /* what this view remembers from frame to frame */
  const S = { on: 0, x: 0, y: 0, z: 0, kx: 0, kz: 0, ox: 0, oz: 0, low: 0, body: 0, duck: 0, act: null, real: 0, next: 0, again: 0, hand: 0, hit: 0, away: 0, stuck: 0, whoosh: 0, cool: 0, sk: null, full: null, fused: [], back: null, dx: 0, dz: 0, from: V() };
  const fp = V(), fq = new T.Quaternion(), dp = V(), dq = new T.Quaternion(), lap = new T.Object3D(); lap.matrixAutoUpdate = false;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), lookRot = () => Math.atan2(VR.me.flat.x, VR.me.flat.z);
  const trunk = t => (t.kind[0] === 'b' ? .15 : .185) * t.s;

  /* --- shapes --- */
  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  /* a soft body swept along a curve that lies across the z axis. [x, y, z, half width along z, half thickness] */
  function sweep(s, n = 22, seg = 18, tv = 17) {
    const A = new T.CatmullRomCurve3(s.map(c => V(c[0], c[1], c[2]))), B = new T.CatmullRomCurve3(s.map(c => V(c[3], c[4], 0))), p = [], uv = [], ix = [], P = [], Q = []; let L = 0;
    for (let i = 0; i <= n; i++) { P.push(A.getPoint(i / n)); Q.push(B.getPoint(i / n)); }
    for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l; if (i) L += P[i].distanceTo(P[i - 1]);
      for (let k = 0; k <= seg; k++) { const q = k / seg * TAU, c = Math.cos(q), d = Math.sin(q), w = Math.sign(c) * Math.pow(Math.abs(c), .8) * Q[i].x, h = Math.sign(d) * Math.pow(Math.abs(d), .8) * Q[i].y; p.push(P[i].x + nx * h, P[i].y + ny * h, P[i].z + w); uv.push(k / seg * 3, L * tv); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    for (const [i, f] of [[0, 1], [n, 0]]) { const c = p.length / 3; p.push(P[i].x, P[i].y, P[i].z); uv.push(1.5, i ? L * tv : 0); for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k; f ? ix.push(c, a, a + 1) : ix.push(c, a + 1, a); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (seg + 1), b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } return white(g);
  }
  const merge = L => { /* a few shapes with place, normal, uv and colour as one */
    const p = [], n = [], u = [], c = [], ix = []; for (const g of L) { const b = p.length / 3, P = g.attributes; for (let i = 0; i < P.position.count; i++) { p.push(P.position.getX(i), P.position.getY(i), P.position.getZ(i)); n.push(P.normal.getX(i), P.normal.getY(i), P.normal.getZ(i)); u.push(P.uv.getX(i), P.uv.getY(i)); if (P.color) c.push(P.color.getX(i), P.color.getY(i), P.color.getZ(i)); else c.push(1, 1, 1); } for (let i = 0; i < g.index.count; i++) ix.push(b + g.index.getX(i)); }
    const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G2.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G2.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); G2.setAttribute('color', new T.Float32BufferAttribute(c, 3)); G2.setIndex(ix); return G2;
  };
  /* wool: red is the height of a stitch, green says where the pattern's second colour goes */
  const wool = () => canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#1c0000'; g.fillRect(0, 0, w, w); const n = 8, c = w / n; g.lineCap = 'round';
    for (let y = -1; y <= n; y++) for (let x = 0; x < n; x++) { const row = (y + n) % n, two = row === 2 ? x % 2 === 0 : row === 3 ? 1 : row === 4 ? x % 2 === 1 : row === 6 ? x % 4 === 1 : 0; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.strokeStyle = `rgb(${[120, 190, 250][k]},${two ? 255 : 0},0)`; g.lineWidth = c * [.46, .32, .15][k]; g.beginPath(); g.moveTo((x + .5) * c + s * c * .06, (y + 1.02) * c); g.lineTo((x + .5) * c + s * c * .30, (y + .18) * c); g.stroke(); } }
  }, { data: true });
  const knit = { uMa: { value: new T.Color(0x5b5a55) }, uMb: { value: new T.Color(0xd9cdb4) } }, KA = new T.Color(0x55575a), KB = new T.Color(0x14452a), KC = new T.Color(0xd2c4a6), KD = new T.Color(0xf4f1ea);
  let knitM = null, arms = null, beard = null, axeG = null, woods = null;

  /* the fist of a mitten round a rod along z. k: 1 right, -1 left. The arm comes from above and behind, the thumb lies on the rod's far end */
  const fist = k => { const w = s => s.map(c => [c[0] * k, c[1], c[2], c[3], c[4]]); return merge([
    sweep(w([[.006, .098, .040, .036, .030], [.024, .072, .030, .044, .031], [.043, .036, .012, .050, .026], [.049, -.004, .003, .052, .023], [.036, -.041, -.001, .051, .022], [.002, -.056, -.002, .050, .021], [-.034, -.043, -.002, .049, .020], [-.047, -.010, -.002, .046, .018], [-.041, .016, -.001, .036, .013]]), 30),
    sweep(w([[.022, .072, .004, .022, .024], [.012, .056, -.030, .022, .022], [-.014, .043, -.046, .022, .019], [-.040, .024, -.047, .021, .018], [-.053, -.004, -.044, .018, .016], [-.054, -.020, -.043, .010, .009]]), 16, 14)]); };
  function make() {
    const keep = seed; knitM = painted(new T.MeshLambertMaterial({ map: wool(), vertexColors: true }), { uniforms: knit, fHead: 'uniform vec3 uMa, uMb;', fColor: '{ vec4 k_ = texture2D(map, vMapUv); diffuseColor.rgb = mix(uMa, uMb, smoothstep(.3, .7, k_.g)) * mix(.30, 1.12, k_.r); }', fNormal: '{ vec2 e_ = vec2(.012, 0.); float h0_ = texture2D(map, vMapUv).r; vec3 dx_ = dFdx(vWP), dy_ = dFdy(vWP); float hx_ = dFdx(h0_), hy_ = dFdy(h0_); vec3 n0_ = normalize(vWN) * (gl_FrontFacing ? 1. : -1.); vec3 r1_ = cross(dy_, n0_), r2_ = cross(n0_, dx_); float dt_ = dot(dx_, r1_); vec3 gr_ = sign(dt_) * (hx_ * r1_ + hy_ * r2_); vec3 nw_ = normalize(abs(dt_) * n0_ - gr_ * .0035); normal = normalize(mat3(viewMatrix) * nw_); }', rim: .8, hue: .06, tint: .02, wave: .08, fGlow: 'outgoingLight += diffuseColor.rgb * .05;' });
    const wrinkle = (g, amp) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = 1 + (Math.sin(y * 74 + Math.sin(a * 2 + y * 20) * 1.6) * .6 + Math.sin(y * 41 + a * 3) * .4) * amp; p.setXYZ(i, x * r, y, z * r); } g.computeVertexNormals(); return g; };
    const coat = L => { const b = new Batch(); for (const [g, m] of L) b.add('coat', g, m, 0xffffff, { exact: 1 }); return b.geo('coat'); }, ribs = () => { const g = lathe([[.044, -.045], [.053, -.035], [.056, -.01], [.055, .03], [.05, .06]], 40), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = 1 + Math.sin(Math.atan2(z, x) * 20) * .045; p.setXYZ(i, x * r, p.getY(i), z * r); u.setXY(i, u.getX(i) * 4, .97 + u.getY(i) * .01); } g.computeVertexNormals(); return white(g); };
    const put = (g, m) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.castShadow = false; o.receiveShadow = true; o.userData.vkR = -1; return o; };
    arms = [-1, 1].map(k => { const lo = [[.064, .012], [.076, .016], [.079, .03], [.078, .055], [.071, .062], [.073, .1], [.079, .15], [.085, .2], [.09, .245], [.086, .285], [.06, .315]];
      const A = { k, hand: put(fist(k), knitM), rib: put(ribs(), knitM), fore: put(coat([[wrinkle(lathe(lo, 26), .035)]]), M.coat), up: put(coat([[wrinkle(lathe([[.05, -.03], [.086, 0], [.092, .06], [.098, .14], [.108, .22], [.116, .29], [.09, .35]], 26), .03)]]), M.coat), fur: put(white(furRoll(ringPts(.071, .034, 12), .040, true, 34, 9)), M.furW) }; A.all = [A.hand, A.rib, A.fore, A.up, A.fur]; A.sh = V(); A.el = V(); A.wr = V(); return A; });
    /* the axe: a bent ash shaft with a wound grip, a dark head and a bright edge. Along -z from the fist, the blade down */
    { const b = new Batch(), turn = m1.clone().makeRotationFromEuler(new T.Euler(-Math.PI / 2, Math.PI, 0)); b.top = turn;
      b.add('woodIn', tube([V(0, -.17, .022), V(0, -.13, .004), V(0, -.02, 0), V(0, .2, .014), V(0, .42, .002), V(0, .64, .008)], t => t < .06 ? .025 : mix(.0195, .0175, t) + .004 * sstep(.16, .05, t), 30, 12), null, 0xc08a52);
      for (let i = 0; i < 9; i++) b.add('leather', new T.TorusGeometry(.0215, .0052, 6, 16), mat4(0, -.075 + i * .0185, 0, Math.PI / 2 + .12, 0, 0), 0xffffff);
      const head = loft([[0, 0, -.075, .021, .034], [0, 0, -.070, .028, .040], [0, 0, -.03, .031, .042], [0, 0, .01, .031, .044], [0, -.001, .05, .021, .048], [0, -.003, .09, .0145, .062], [0, -.008, .125, .010, .083], [0, -.013, .15, .0066, .099], [0, -.016, .168, .0036, .110], [0, -.017, .177, .0008, .114]], 22);
      b.add('metal', head, mat4(0, .58, .008), 0xffffff, { exact: 1, tint: (x, y, z) => { const e = sstep(.118, .150, z), k = .22 + vnoise(y * 60 + 9, z * 26 + 4) * .13, s = mix(k, .92 + vnoise(y * 220, z * 14) * .16, e); return [s * mix(.92, 1, e), s * mix(.96, 1, e), s * 1.04]; } }); b.add('metal', cyl(.004, .004, .05, 6), mat4(0, .627, .004, .3, 0, 0), 0x9aa2a8);
      axeG = new T.Group(); axeG.userData.vkR = -1; axeG.matrixAutoUpdate = false; for (const k in b.b) { const o = put(b.geo(k), M[k]); o.matrixAutoUpdate = true; axeG.add(o); } b.b = {}; }
    { const g = loft([[0, .085, -.15, .06, .010], [0, .078, -.11, .115, .030], [0, .055, -.05, .150, .062], [0, .010, .012, .164, .090], [0, -.05, .05, .167, .105], [0, -.14, .085, .152, .11], [0, -.25, .11, .122, .092], [0, -.36, .112, .078, .058], [0, -.45, .095, .02, .018]], 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 + (Math.sin(x * 62 + Math.sin(y * 21) * 1.6) * .06 + Math.sin(x * 131 + y * 17) * .03) * sstep(.05, -.08, y); p.setXYZ(i, x * q, y + Math.sin(x * 90) * .012 * sstep(-.2, -.45, y), .05 + (z - .05) * (q * 1.02)); } g.computeVertexNormals(); beard = put(white(g), M.hair); }
    /* more firs behind the last ones: from inside, the world must not end with the flat game's ring of trees */
    woods = forest.sets.giant.map(src => { const n = VR.tier.id === 'low' ? 60 : 110, m = new T.InstancedMesh(src.geometry, src.material, n); for (let i = 0; i < n; i++) { const a = i / n * TAU + (rnd(i) - .5) * .05, r = [47, 51.5, 56][i % 3] + (rnd(i + 200) - .5) * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r; m.setMatrixAt(i, mat4(x, groundH(x, z) - .1, z, 0, rnd(i + 400) * TAU, 0, .85 + rnd(i + 600) * .5)); } m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.userData.vkR = -1; m.name = 'far firs'; return m; });
    for (const k of ['sprA', 'sprB', 'birchA', 'birchB', 'keep', 'giant']) bole(k); seed = keep;
  }

  /* --- trunks: the flat game's have seven or eight sides, which shows from an arm's length. The ones close to him get a round, knotty shell --- */
  const boles = [];
  function bole(k) {
    const birch_ = k[0] === 'b', src = forest.sets[k].find(m => m.material === (birch_ ? M.birch : M.bark)); if (!src) return; const P = src.geometry.attributes.position, ring = []; 
    if (birch_) for (let i = 0; i <= 10; i++) { let x = 0, y = 0, z = 0; for (let j = 0; j < 7; j++) { x += P.getX(i * 8 + j) / 7; y += P.getY(i * 8 + j) / 7; z += P.getZ(i * 8 + j) / 7; } ring.push([x, y, z, Math.hypot(P.getX(i * 8) - x, P.getY(i * 8) - y, P.getZ(i * 8) - z)]); }
    else { const q = o => { let x = 0, z = 0; for (let j = 0; j < 8; j++) { x += P.getX(o + j) / 8; z += P.getZ(o + j) / 8; } return [x, P.getY(o), z, Math.hypot(P.getX(o) - x, P.getZ(o) - z)]; }; ring.push(q(9), q(0)); }
    const top = Math.min(3.4, ring[ring.length - 1][1] * .7), n = 34, seg = 28, p = [], uv = [], c = [], ix = [], sc = birch_ ? .42 : .5, r0 = ring[0][3], off = k.charCodeAt(k.length - 1) * 1.7;
    for (let i = 0; i <= n; i++) { const y = -.06 + (top + .06) * i / n; let j = 0; while (j < ring.length - 2 && ring[j + 1][1] < y) j++; const A = ring[j], B = ring[j + 1], f = clamp((y - A[1]) / (B[1] - A[1])), x = mix(A[0], B[0], f), z = mix(A[2], B[2], f), r = mix(A[3], B[3], f) * mix(1.075, .97, sstep(top - .35, top, y));
      for (let s = 0; s <= seg; s++) { const a = s / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), foot = Math.pow(clamp(1 - y / .42), 2), lump = (vnoise(ca * 1.6 + off, sa * 1.6 + y * 1.4) - .5) * .10 + (vnoise(ca * 5 + off, sa * 5 + y * 3) - .5) * (birch_ ? .035 : .10), R_ = r * (1 + lump * sstep(top, top - .4, y) + foot * (.34 + .30 * Math.sin(a * 5 + off))); p.push(x + ca * R_, y, z + sa * R_); uv.push((1 - Math.abs(2 * s / seg - 1)) * Math.PI * r0 * sc * 1.05 + .13, y * sc + .3); const d = birch_ ? sstep(.5, .02, y + lump * 2) : 0; c.push(birch_ ? mix(1, .22, d) : .23, birch_ ? mix(1, .15, d) : .12, birch_ ? mix(1, .11, d) : .055); } }
    for (let i = 0; i < n; i++) for (let s = 0; s < seg; s++) { const a = i * (seg + 1) + s, b = a + seg + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (seg + 1), b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
    const m = new T.InstancedMesh(g, src.material, 8); m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.userData.vkR = -1; m.name = 'trunk'; boles.push({ m, src, on: [] });
  }
  let boleT = 0;
  function trunks() { /* which ones: looked up four times a second. Where they stand: every frame, for they shake and fall */
    if (--boleT < 0) { boleT = 18; for (const b of boles) { const A = b.src.instanceMatrix.array; b.on.length = 0; for (let i = 0; i < b.src.count && b.on.length < 8; i++) { const x = A[i * 16 + 12] - K.x, z = A[i * 16 + 14] - K.z; if (x * x + z * z < 42) b.on.push(i); } } }
    for (const b of boles) { const A = b.src.instanceMatrix.array, B = b.m.instanceMatrix.array; for (let j = 0; j < b.on.length; j++) for (let k = 0, i = b.on[j] * 16; k < 16; k++) B[j * 16 + k] = A[i + k]; b.m.count = b.on.length; b.m.visible = b.on.length > 0; b.m.instanceMatrix.needsUpdate = true; }
  }

  /* needles and leaves right before his eyes dissolve, so that he can stand under a spruce and see its trunk */
  U.uNearF = { value: 0 }; { const p0 = painted; painted = function (m, o = {}) { return p0(m, o.leafy ? { ...o, fHead: (o.fHead || '') + ' uniform float uNearF;', fColor: (o.fColor || '') + ' if (uNearF > .5) { vec3 n_e = vWP - cameraPosition; cov_ *= max(smoothstep(1.10, 1.95, length(n_e)), smoothstep(-.80, -1.20, n_e.y)); if (cov_ < .02) discard; }' } : o); }; }

  /* --- his body: without the head and the arms, which are the player's own. The shadow keeps them --- */
  function body(on) {
    if (!S.sk) { S.fused = man.root.children.filter(m => m.name === 'fused'); if (!S.fused.length) return; const f = S.full = S.fused[0].skeleton, n = man.n, no = f.bones.map(p => { for (let q = p; q && q !== man.root; q = q.parent) if (q === n.head || q === n.armL || q === n.armR || q === n.scarf || q === n.collar) return 1; return 0; }), k = S.sk = new T.Skeleton(f.bones, f.bones.map(() => new T.Matrix4()));
      k.update = function () { const B = this.boneMatrices, b = this.bones; for (let i = 0; i < b.length; i++) { let p = b[i], on = !no[i]; while (on && p && p !== man.root.parent) { on = p.visible; p = p.parent; } (on ? b[i].matrixWorld : vkZero).toArray(B, i * 16); } if (this.boneTexture !== null) this.boneTexture.needsUpdate = true; }; }
    for (const m of S.fused) m.skeleton = on ? S.sk : S.full;
  }
  function enter() {
    if (!arms) make(); S.on = 0; S.act = null; S.real = S.next = S.again = S.away = S.stuck = 0; S.body = K.rot; U.uNearF.value = 1; body(1); for (const A of arms) forest.scene.add(...A.all); forest.scene.add(axeG, beard, ...woods, ...boles.map(b => b.m)); boleT = 0; if (man.n.back !== lap) { S.back = man.n.back; man.n.back = lap; } In.go = In.to = null;
  }
  function leave() { S.on = 0; U.uNearF.value = 0; body(0); if (arms) { for (const A of arms) A.all.forEach(m => m.removeFromParent()); axeG.removeFromParent(); beard.removeFromParent(); woods.forEach(m => m.removeFromParent()); boles.forEach(b => b.m.removeFromParent()); } if (S.back) { man.n.back = S.back; S.back = null; } In.x = In.z = In.axe = 0; In.creep = false; }

  /* --- where his eyes are. A step goes with the stick at once; a pull to a tree or a push from a stone comes softly --- */
  function pose(o, dt) {
    const jump = !S.on || Math.hypot(K.x - S.kx, K.z - S.kz) > 3; if (jump) { S.ox = S.oz = 0; S.y = K.y; S.low = 0; S.on = 1; o.cut = 1; S.body = lookRot(); }
    else { const ex = K.x - S.kx - K.vx * dt, ez = K.z - S.kz - K.vz * dt; if (Math.hypot(ex, ez) > .0015) { S.ox -= ex; S.oz -= ez; } const f = Math.exp(-dt * 6.5); S.ox *= f; S.oz *= f; const l = Math.hypot(S.ox, S.oz); if (l > .9) { S.ox *= .9 / l; S.oz *= .9 / l; } }
    S.kx = K.x; S.kz = K.z; S.y += (K.y - S.y) * (1 - Math.exp(-dt * 10)); S.low += ((K.creep > .3 && !S.duck ? .26 : 0) - S.low) * (1 - Math.exp(-dt * 4));
    const px = o.x, pz = o.z; o.x = K.x + S.ox; o.z = K.z + S.oz; o.y = S.y + EYE - S.low + clamp(K.ride || 0) * .14; o.yaw = 0; o.s = 1; o.turn = 1; o.move = Math.hypot(K.vx, K.vz); o.dim = o.hurt = 0;
    /* the body turns after the head, with some play, and stands under it wherever he leans or ducks */
    const r = lookRot(), d = wrap(r - S.body), free = o.move > .4 ? .12 : .62; if (jump) S.body = r; else if (Math.abs(d) > free) S.body = wrap(S.body + (d - Math.sign(d) * free) * (1 - Math.exp(-dt * 8)));
    const e = VR.me.eye, mx = jump ? 0 : o.x - px, mz = jump ? 0 : o.z - pz, ex = Math.hypot(e.x + mx - o.x, e.z + mz - o.z) < 1.4 ? e.x + mx : o.x, ez = Math.hypot(e.x + mx - o.x, e.z + mz - o.z) < 1.4 ? e.z + mz : o.z, n = man.n, bx = Math.sin(S.body), bz = Math.cos(S.body);
    n.torso.rotation.set(Math.min(n.torso.rotation.x, .10), n.torso.rotation.y * .3, n.torso.rotation.z * .4); man.root.position.set(ex - bx * .115, man.root.position.y - S.low + Math.min(0, VR.me.tilt), ez - bz * .115); man.root.rotation.y = S.body; man.root.updateMatrixWorld(true);
  }

  /* --- the hands --- */
  const look3 = (q, u, b) => { /* a rod along u with the blade toward b */ a5.copy(b).addScaledVector(u, -b.dot(u)).normalize().negate(); a6.copy(u).negate(); a4.crossVectors(a5, a6); m1.makeBasis(a4, a5, a6); return q.setFromRotationMatrix(m1); };
  const bone = (m, from, to, len) => { /* a part along +y between two points */ a5.copy(to).sub(from); const l = a5.length() || 1; a5.divideScalar(l); a6.set(-Math.cos(S.body), 0, Math.sin(S.body)); if (Math.abs(a6.dot(a5)) > .96) a6.set(Math.sin(S.body), 0, Math.cos(S.body)); a4.crossVectors(a6, a5).normalize(); a6.crossVectors(a5, a4); const k = l / len; m.matrix.makeBasis(a6, a5, a4); const E = m.matrix.elements; E[4] *= k; E[5] *= k; E[6] *= k; E[12] = from.x; E[13] = from.y; E[14] = from.z; m.matrixWorldNeedsUpdate = true; };
  const place = (m, p, q) => { m.matrix.compose(p, q, ONE); m.matrixWorldNeedsUpdate = true; };
  /* the trigger's blow, for a hand that only pulls: back over the shoulder, then into the trunk in time with the game */
  function blow(A, dt) {
    const t = A.t, tr = A.tree, e = VR.me.eye; let w; if (tr) a1.set(tr.x - e.x, 0, tr.z - e.z).normalize(); else a1.copy(VR.me.flat); a2.set(-a1.z, 0, a1.x);
    const u = a3, b = fp, raise = sstep(0, HIT * .45, t), hit = Math.pow(clamp((t - HIT * .42) / (HIT * .58)), 2.2);
    u.copy(UP).multiplyScalar(.72).addScaledVector(a2, .55).addScaledVector(a1, -.30).normalize(); b.copy(a1).multiplyScalar(.7).addScaledVector(a2, -.6); look3(fq, u, b);
    u.copy(a1).multiplyScalar(.87).addScaledVector(a2, -.40).addScaledVector(UP, -.05).normalize(); b.copy(a2).negate().addScaledVector(UP, -.28); look3(q1, u, b); a5.copy(b).addScaledVector(u, -b.dot(u)).normalize(); /* the edge's way */
    const R = tr ? trunk(tr) : .1; if (tr) b.set(tr.x, S.y + 1.08, tr.z).addScaledVector(a1, -R * .62).addScaledVector(a2, R * .5); else b.copy(e).addScaledVector(a1, .95).addScaledVector(UP, -.55); b.addScaledVector(a5, -.175).addScaledVector(u, -.58);
    a6.copy(e).addScaledVector(a2, .40).addScaledVector(UP, -.14).addScaledVector(a1, .20); fp.lerpVectors(a6, fp, hit); fq.slerp(q1, hit); w = raise; if (t > HIT + STUCK) w = 1 - sstep(HIT + STUCK, TUNE.chopTime, t); if (t < HIT * .45) S.away = Math.max(S.away * .8, w); else S.away = w;
  }
  function hands(H, dt) {
    const A = K.act, me = VR.me, e = me.eye, bx = Math.sin(S.body), bz = Math.cos(S.body), rx = -bz, rz = bx, R = H[1];
    if (A !== S.act) { S.act = A; S.hit = 0; S.real = A && A.k === 'chop' ? S.next : 0; S.next = 0; if (A) S.again = 0; if (A && (A.k === 'eat' || A.k === 'find')) S.from.copy(A.k === 'eat' ? A.s.mesh.position : A.f.m.position); }
    const chop = A && A.k === 'chop';
    if (R.on) {
      if (chop && !S.real) { blow(A, dt); if (A.hit && !S.hit) S.hit = 1; }
      else if (S.stuck > 0) { S.stuck -= dt; S.away = 1; if (chop && !A.hit) S.stuck = Math.max(S.stuck, .05); if (chop && A.hit && !S.hit) { S.hit = 1; S.stuck = Math.max(S.stuck, STUCK); } }
      else { S.away = Math.max(0, S.away - dt * 7.5);
        if (chop) { const tr = A.tree; a1.set(0, -.15, -.585).applyQuaternion(R.q).add(R.p); a2.set(0, 0, -.585).applyQuaternion(R.q).add(R.p); const near = tr && Math.min(Math.hypot(a1.x - tr.x, a1.z - tr.z), Math.hypot(a2.x - tr.x, a2.z - tr.z)) < trunk(tr) + .03 && a2.y > tr.y + .1 && a2.y < tr.y + 2.7;
          if (near && !S.hit && !A.hit) { /* the edge has reached the wood: that is the second press of the flat game */ fp.copy(R.p); fq.copy(R.q); S.stuck = STUCK; S.away = 1; VR.buzz(.8, 36); beat(); }
          else if (A.hit && !S.hit) { S.hit = 1; fp.copy(R.p); fq.copy(R.q); S.stuck = near ? STUCK : .07; S.away = 1; } } }
    } else S.away = 0;
    const t = G.trip; knit.uMa.value.copy(KA).lerp(KB, sstep(.35, .75, t)); knit.uMb.value.copy(KC).lerp(KD, sstep(.35, .75, t));
    for (let i = 0; i < 2; i++) {
      const a = arms[i], h = H[i], on = h.on; for (const m of a.all) m.visible = on; if (i) axeG.visible = on; if (!on) continue; dp.copy(h.p); dq.copy(h.q); if (i && S.away > .001) { const k = S.away * S.away * (3 - 2 * S.away); dp.lerp(fp, k); dq.slerp(fq, k); }
      place(a.hand, dp, dq); if (i) place(axeG, dp, dq); a.wr.set(a.k * .010, .082, .034).applyQuaternion(dq).add(dp);
      /* shoulder and wrist are known; the elbow hangs down and a little out */
      a.sh.set(e.x + rx * .205 * a.k - bx * .07, e.y - .27, e.z + rz * .205 * a.k - bz * .07); a1.copy(a.wr).sub(a.sh); let d = a1.length(), L1 = .30, L2 = .285; a1.divideScalar(d || 1); if (d > L1 + L2 - .01) { const k = d / (L1 + L2 - .01); L1 *= k; L2 *= k; } const x = (L1 * L1 - L2 * L2 + d * d) / (2 * Math.max(d, .06)), hh = Math.sqrt(Math.max(.0004, L1 * L1 - x * x)); a2.set(rx * .42 * a.k - bx * .28, -1, rz * .42 * a.k - bz * .28); a2.addScaledVector(a1, -a2.dot(a1)).normalize(); a.el.copy(a.sh).addScaledVector(a1, x).addScaledVector(a2, hh);
      bone(a.fore, a.wr, a.el, .285); a.rib.matrix.copy(a.fore.matrix); a.rib.matrixWorldNeedsUpdate = true; a.fur.matrix.copy(a.fore.matrix); a.fur.matrixWorldNeedsUpdate = true; a.fur.visible = U.uFur.value > .02; bone(a.up, a.el, a.sh, .30);
    }
    trunks();
    /* the end of his own beard, when he looks down */
    { const b = man.n.beard.scale; a1.set(e.x + bx * .056, e.y - .225, e.z + bz * .056); q1.setFromAxisAngle(UP, S.body); beard.matrix.compose(a1, q1, a3.set(b.x * .58, b.y * .86, b.z * .62)); beard.matrixWorldNeedsUpdate = true; }
    /* logs lie across the left forearm, level, their ends to left and right */
    { const a = arms[0], k = .64; if (a.hand.visible) a1.copy(a.wr).lerp(a.el, .52); else a1.set(e.x - rx * .3 + bx * .2, e.y - .55, e.z - rz * .3 + bz * .2); a1.y += .150; a1.x += K.vx * dt; a1.z += K.vz * dt; const M_ = lap.matrixWorld; M_.makeBasis(a2.set(bx * k, 0, bz * k), a3.set(rx * k, 0, rz * k), a4.set(0, -k, 0)); M_.setPosition(a1.x - rx * .06, a1.y, a1.z - rz * .06); }
    /* what he holds: a mushroom goes to his mouth, a present is looked at before it goes into the sack */
    if (A && (A.k === 'eat' || A.k === 'find')) { const m = A.k === 'eat' ? A.s.mesh : A.f.m, a = arms[S.hand].hand.visible ? S.hand : 0, h = H[a], T_ = A.t; a1.set(0, .02, -.03).applyQuaternion(h.q).add(h.p); if (!h.on) a1.copy(e).addScaledVector(me.flat, .45).addScaledVector(UP, -.4); a1.y -= A.k === 'eat' ? .05 : -.02;
      if (A.k === 'eat') { a2.copy(e).addScaledVector(me.flat, .34); a2.y -= .13 + .62 * m.scale.y; a1.lerp(a2, sstep(.36, .62, T_)); } m.position.lerpVectors(S.from, a1, sstep(.02, .26, T_)); m.rotation.set(A.k === 'eat' ? -.15 : -.1, S.body, 0); }
  }

  /* --- what the player does --- */
  /* near enough to close a hand on it. The game's own lines for picking up, started by the hand */
  function take(h) {
    if (G.mode !== 'play' || K.act) return 0; let b = null, bd = .62, k = '';
    for (const s of shrooms) if (s.st === 'up' && s.t > .35 && Math.hypot(s.x - K.x, s.z - K.z) < 2.5) { const m = s.mesh, d = Math.min(a1.copy(m.position).distanceTo(h.p), a1.setY(m.position.y + .7 * m.scale.y).distanceTo(h.p), a1.setY(m.position.y + 1.1 * m.scale.y).distanceTo(h.p)); if (d < bd) { bd = d; b = s; k = 'eat'; } }
    for (const f of finds) if (f.st === 'lie' && Math.hypot(f.x - K.x, f.z - K.z) < 2.5) { const d = a1.copy(f.m.position).setY(f.m.position.y + .25).distanceTo(h.p); if (d < bd) { bd = d; b = f; k = 'find'; } }
    if (!b) return 0; S.hand = h.i; K.rot0 = Math.atan2(b.x - K.x, b.z - K.z); In.go = null; VR.buzz(.5, 40);
    if (k === 'eat') { K.act = { k: 'eat', t: 0, s: b, face: K.rot0 }; b.st = 'held'; Snd.play('pick'); if (!G.mush) laughNow('smell', 2); } else { b.st = 'up'; b.t = 0; b.m.userData.halo.visible = false; K.act = { k: 'find', t: G.toys ? .12 : 0, quick: G.toys > 0, f: b, face: K.rot0 }; } return 1;
  }
  function input(i, H, dt) {
    const m = Math.hypot(i.mx, i.mz), A = K.act, rot = lookRot(); In.go = In.to = null; In.x = i.mx; In.z = i.mz; S.duck = VR.me.tilt < -.25 * EYE ? 1 : 0; In.creep = (!!i.act2Held || !!S.duck) && m > .05;
    /* he faces what he looks at. With the sled the runners swing round only after a real turn */
    if (m < .05 && !A) { const d = wrap(rot - K.rot), free = hasSled() ? .8 : 0; if (Math.abs(d) > free) K.rot = wrap(K.rot + (d - Math.sign(d) * free) * (hasSled() ? 1 - Math.exp(-dt * 4) : 1)); }
    for (const h of H) if (h.on && h.grip && take(h)) break;
    if (i.act) { S.hand = 0; if (K.act) { In.axe = 1; press(); } else { K.rot = rot; if (target()) press(); else if (context() !== 'creep' || nearestTree(1.75)) { In.axe = 1; axe(); } } }
    /* a real blow: the axe's head comes fast toward a trunk within reach. Drawing back for it does not count */
    const h = H[1]; S.cool -= dt; if (h.on && S.cool <= 0) { a3.copy(h.tv).applyAxisAngle(UP, VR.turn); const sp = a3.length(); if (sp > 2.4 && a3.y < 1.6) {
      const q = K.act, chop = q && q.k === 'chop', keep = K.rot; if (!q) K.rot = rot; const tr = chop ? q.tree : q || target() ? null : nearestTree(1.75); let go = 0; if (tr) { a1.set(0, 0, -.55).applyQuaternion(h.q).add(h.p); a2.set(tr.x - a1.x, 0, tr.z - a1.z); const l = a2.length() || 1; go = (a3.x * a2.x + a3.z * a2.z) / l > .3 * sp || (l < .8 && a3.y < -.6 * sp); }
      if (go) { S.cool = .3; if (!q) { S.next = 1; axe(); if (!K.act) S.next = 0; } else if (q.t > HIT + .13) S.again = S.next = 1; else if (S.hit) beat(); } else if (!q) { K.rot = keep; if (i.swing && i.swing.h === 1 && S.whoosh < G.t) { S.whoosh = G.t + .5; Snd.play('swing'); } } } }
    if (!i.actHeld) In.axe = S.again && K.act ? 1 : 0;
  }

  /* signs keep their direction but come within reading distance: they are drawn over everything, so near is right for both eyes */
  const nearer = (p, d) => { const e = VR.me.eye; a1.set(p.x - e.x, p.y - e.y, p.z - e.z); const l = a1.length(); if (l > d) { a1.multiplyScalar(d / l); p.x = e.x + a1.x; p.y = e.y + a1.y; p.z = e.z + a1.z; } };
  /* signs where a man standing there would look for them */
  vkFirst.marks = r => {
    const e = VR.me.eye, bx = Math.sin(S.body), bz = Math.cos(S.body), t = r.tag;
    if (t) { if (r.cx === 'creep' && t.x === K.x && t.z === K.z) { t.x = e.x + bx * 2.3; t.z = e.z + bz * 2.3; t.y = e.y - .55; } else if (t.text === 'Chop') { const l = Math.hypot(e.x - t.x, e.z - t.z) || 1, q = .42; t.x += (e.x - t.x) / l * q; t.z += (e.z - t.z) / l * q; t.y = S.y + 1.78; } else if (Math.hypot(t.x - e.x, t.z - e.z) > .1) t.y = Math.min(t.y, S.y + 1.95); }
    if (r.ring) r.ring.y = S.y + 1.18;
    if (t) nearer(t, 1.05); if (r.eye) { r.eye.y -= .5; nearer(r.eye, .95); } if (r.ring) nearer(r.ring, .72);
    return r;
  };
  /* the game's advice, for someone who has the axe in his own hand */
  { const hint1 = hint, P = { first: 'Go up to a tree and swing the axe at it. Or pull the trigger.', creep: 'Duck, or hold a grip, and walk while their heads are down. Stand still when they look up.', edge: 'Close enough. Duck, or hold a grip, and stand still when they look up.', beat: 'Pull again just as the axe lands, or swing so that the edge bites: one clean stroke does the work of two.' }; hint = (t, key, dur) => VR.persp === 'first' && P[key] ? hint1(P[key], key + '1', dur) : hint1(t, key, dur); }
  /* ropes run from the left mitten, and turn their flat side to his own eyes */
  { const add0 = Ropes.add; Ropes.add = function (a, b, sag, w) { if (!VR.im) return add0.call(this, a, b, sag, w); if (S.on && arms && vw_play() && a.distanceToSquared(man.n.handR.getWorldPosition(a5)) < 1e-6 && arms[0].hand.visible) a.setFromMatrixPosition(arms[0].hand.matrixWorld); const c = camera.position, x = c.x, y = c.y, z = c.z; c.copy(VR.me.eye); add0.call(this, a, b, sag, w); c.set(x, y, z); }; }
  function vw_play() { return VR.persp === 'first' && G.mode === 'play'; }

  vkFirst.by = vkFirst.by || {}; vkFirst.by.play = { enter, leave, pose, hands, input };
  /* made and drawn once while the title still says packing, so that the first step into the wood does not stall */
  vkFirst.early = vkFirst.early || []; vkFirst.early.push(w => { if (w !== 'wood') return []; if (!arms) make(); boles.forEach(b => { b.m.count = 1; }); return [...arms.flatMap(a => a.all), axeG, beard, ...woods, ...boles.map(b => b.m)]; });
}

/* ---------- The sleigh ride: from its bench, as a giant over the valley, and in the chest ----------
   The flat game flies the sleigh along a rail in the air, and its rules stay as they are: steer left and right, let a present go
   while the aim, eight metres ahead, lies over a chimney. This file gives that a body, hands, and air to fly through.
   In first person nothing in his view rolls or pitches. The sleigh leans round him, by eight degrees at the most. */
vkFirst.by = vkFirst.by || {};
const vkRiding = () => VR.persp === 'first', VK_LEAN = .14, vkUpY = V(0, 1, 0), vkZ1 = V(0, 0, 1), vkLim = (x, a) => clamp(x, -a, a), vkSoft = (v, a, b) => Math.sign(v) * clamp((Math.abs(v) - a) / (b - a)), vkEase = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const vkTierN = (h, m, l) => VR.tier.id === 'high' ? h : VR.tier.id === 'mid' ? m : l, vkHill = () => vkRiding() ? .42 : VR.im ? .7 : .45 * vkEase(7, 0, F.alt);

/* --- the game's own path, tamed for someone who sits in it: lower hills of air, no barrel roll --- */
const vkBow = (x, a) => a * Math.tanh(x / a), vkSl0 = {}, vkSl1 = {}, vkSlope = s => (course.at(s + .8, vkSl1).y - course.at(s - .8, vkSl0).y + (hump(s + .8) - hump(s - .8)) * vkHill()) / 1.6;   /* leans to a limit and never knocks against it */
{ const at0 = sleighAt; sleighAt = (d, o) => { const q = at0(d, o); q.y -= hump(F.s + d) * (1 - vkHill()) + (VR.im ? 0 : 1.4); if (vkRiding()) { q.roll = vkBow(F.roll, VK_LEAN); q.pitch = vkBow(-Math.atan(vkSlope(F.s + d) + (F.vy || 0) * .03) * .8, VK_LEAN); q.rot += F.v * .028 - vkLim(F.v * .012, .09); q.y -= F.alt * .6; } return q; }; }
{ const h0 = hopY; hopY = t => vkRiding() && t < 2.34 ? h0(t) * .45 : h0(t); }
{ const l0 = stepLaunch; stepLaunch = dt => { l0(dt); if (vkRiding() && G.mode === 'launch') sleigh.root.rotation.x = vkLim(sleigh.root.rotation.x, VK_LEAN); }; }

/* --- the ending: a round in front of the moon. The flat game turns the team about at the edge of the screen, where nobody sees it.
       Here it flies an oval that never leaves the chest, every reindeer on the same line --- */
const vkOval = { a: 12.2, b: 7.4, L: 0, T: new Float32Array(161) };
{ let L = 0, x = 0, z = -vkOval.b; for (let i = 1; i <= 160; i++) { const th = i / 160 * TAU, X = Math.sin(th) * vkOval.a, Z = -Math.cos(th) * vkOval.b; L += Math.hypot(X - x, Z - z); x = X; z = Z; vkOval.T[i] = L; } vkOval.L = L; }
const vkH = V(), vkR = V(), vkSpot = { x: 0, y: 0, z: 0, rot: 0, pitch: 0, roll: 0 };
function vkRound(s) { /* s metres along the oval. 0 is its nearest point, flying to the right */
  const O = vkOval, l = ((s % O.L) + O.L) % O.L; let a = 0, b = 160; while (b - a > 1) { const m = a + b >> 1; if (O.T[m] > l) b = m; else a = m; } const th = (a + (l - O.T[a]) / (O.T[b] - O.T[a])) / 160 * TAU;
  const X = Math.sin(th) * O.a, D = 31 - Math.cos(th) * O.b, dx = Math.cos(th) * O.a, dd = Math.sin(th) * O.b, w = 1 / Math.hypot(dx, dd), q = vkSpot;
  q.x = Mn.c.x + vkH.x * D + vkR.x * X; q.z = Mn.c.z + vkH.z * D + vkR.z * X; q.y = Mn.c.y + 6 + Math.sin(th * 2 + .4) * 1.3; q.rot = Math.atan2(vkR.x * dx + vkH.x * dd, vkR.z * dx + vkH.z * dd); q.pitch = -Math.cos(th * 2 + .4) * 2.6 * w; q.roll = -.16; return q;
}
const vkOn = d => vkRound(vkOn.s + d); vkOn.s = 0;
{ const m0 = stepMoon; stepMoon = dt => {
  if (!Mn.sh) { m0(dt); if (!Mn.sh) { if (vkRiding()) sleigh.root.rotation.x = vkLim(sleigh.root.rotation.x, VK_LEAN); return; } }
  Mn.t += dt; const t = Mn.t, u = Sky.u, f = Mn.dir; vkH.set(f.x, 0, f.z).normalize(); vkR.set(-vkH.z, 0, vkH.x); { const big = vkRiding(); u.uMoon.value.set(vkH.x, big ? .33 : .2, vkH.z).normalize(); } vkOn.s = -vkOval.L * .27 + t * 6.6; const o = vkOn(0); sleigh.root.position.set(o.x, o.y, o.z); sleigh.root.rotation.set(o.pitch, o.rot, o.roll, 'YXZ'); placeTeam(dt, vkOn, 1, 9);
  if (t > 3.6 && G.mode === 'moon') finish(); sit(dt, 1); if (Math.random() < dt * 30) { const q = sleigh.root.localToWorld(_v.set(MR(-.6, .6), MR(.2, 1), -1.7)); Bits.one(4, q.x, q.y, q.z, MR(-.4, .4), MR(-1, 0), MR(-.4, .4), MR(.1, .2), 2.2, glowPal(2.4)); } F.laughT -= dt; if (F.laughT < 0) { F.laughT = MR(4, 8); laughNow(); man.jolly = 1.2; } stepGifts(dt); stepVillage(dt); }; }

/* ---------- the air ---------- */
const vkAir = { go: 0, k: 0, o: V(), r: V(1, 0, 0), f: V(0, 0, 1), jingle: 1 }, vkC0 = {}, vkM4 = new T.Matrix4();
const vkQuad = (n, make) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [k, size, f] of make) { const a = new Float32Array(n * size); for (let i = 0; i < n; i++) a.set(f(i), i * size); g.setAttribute(k, new T.InstancedBufferAttribute(a, size)); } g.instanceCount = n; return g; };
const vkFree = (g, m, order) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.userData.vkR = -1; o.userData.halo = 1; return o; };
let vkStreaks = null, vkBanks = null, vkPerch = null, vkGlit = null, vkSeaW = null, vkBeams = null; const vkHoops = [], vkNext = [null, null, null], vkFar = [0, 0, 0];

/* flakes and small stars that stand still in the air and are drawn long by his speed */
function vkMakeStreaks() {
  const n = vkTierN(260, 130, 70), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: smallU({ uO: { value: vkAir.o }, uR: { value: vkAir.r }, uF: { value: vkAir.f }, uGo: { value: 0 }, uK: { value: 0 } }),
    vertexShader: SMALL_GLSL + `attribute vec4 aS; uniform vec3 uO, uR, uF; uniform float uGo, uK; varying vec2 vU; varying vec3 vC; varying float vA;
      void main(){ vU = position.xy; float z = mod(aS.z * 72. - uGo * (1.12 + aS.w * .4), 72.) - 24., len = mix(.4, 1.9, aS.w * aS.w) * uK; vec2 q = (aS.xy - vec2(.5, .42)) * vec2(46., 24.); q *= max(1., 3.1 / max(length(q), .05));
        vec3 P = uO + uR * q.x + vec3(0., q.y, 0.) + uF * (z + (position.y - .5) * len), e = P - cameraPosition; float d = length(e); vec3 s = normalize(cross(uF, e)); P += s * position.x * (.007 + .0014 * d);
        vC = mix(vec3(.72, .84, 1.), pal(aS.x * 2. + aS.y + uTime * .05) * 1.15, .62 * uTrip * step(.35, aS.w)); vA = uK * smoothstep(48., 26., z) * smoothstep(-24., -12., z) * smoothstep(1.6, 5., d) * mix(.45, 1.05, aS.w); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`,
    fragmentShader: 'varying vec2 vU; varying vec3 vC; varying float vA; void main(){ float a = 1. - abs(vU.x); a *= a * smoothstep(0., .5, vU.y) * smoothstep(1., .82, vU.y); gl_FragColor = vec4(vC * a * vA, 1.); }' });
  vkStreaks = vkFree(vkQuad(n, [['aS', 4, () => [R(), R(), R(), R()]]]), m, 12); village.scene.add(vkStreaks);
}

/* cloud: soft puffs with moonlight on their tops. Every hill of air the rail climbs is a bank of them now, and more lie along the valley */
const vkPuffMat = near => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smallU({ uFade: { value: 0 }, uAt: { value: V() }, uNr: { value: near }, uHill: { value: 1 } }),
  vertexShader: SMALL_GLSL + `attribute vec4 aP; attribute vec4 aQ; uniform float uNr, uHill; uniform vec3 uAt; varying vec2 vU; varying float vA, vS, vG;
    void main(){ vU = vec2(position.x, position.y * 2. - 1.); vS = aQ.y; vec3 c = aP.xyz + uAt; c.y -= aQ.w * (1. - uHill); c.x += sin(uTime * .05 + aQ.y * 40.) * .5; vec3 w_ = c; float in_ = vrPop(w_); vec3 e = c - cameraPosition; float d = length(e); vec3 f = e / d, r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f); vec3 P = c + (r * vU.x * 1.5 + u * vU.y * .82) * aP.w; vG = P.y - aQ.x; vA = aQ.z * in_ * smoothstep(uNr * .25, uNr, d - aP.w * .35) * smoothstep(150., 90., d); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); if (vA < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
  fragmentShader: SMALL_GLSL + `uniform sampler2D uNoise; uniform float uFade; varying vec2 vU; varying float vA, vS, vG;
    void main(){ vec2 q = vU * .16 + vS * vec2(7.1, 3.7); float n = texture2D(uNoise, q + uTime * .0014).g * .62 + texture2D(uNoise, q * 2.7 - uTime * .002).b * .38, r = length(vU * vec2(1., 1.12)); float a = smoothstep(1.02, .34, r + (n - .46) * 1.25); a *= a * smoothstep(1., .82, r) * smoothstep(.1, 3.2, vG);
      float top = smoothstep(-.75, .8, vU.y + (n - .5) * 1.9); vec3 c = mix(vec3(.17, .21, .46), vec3(.62, .70, 1.06), top * top); c += vec3(.50, .54, .66) * smoothstep(.55, 1., top) * smoothstep(.42, .72, n) * .6; vec3 p = pal(vS * 3. + vU.y * .16 + uTime * .02); c = mix(c, c * (.55 + 1.25 * p), .55 * uTrip); gl_FragColor = vec4(c, a * vA * uFade); }` });
function vkMakeBanks() {
  const L = [], per = vkTierN(12, 7, 4), side = vkTierN(6, 3, 2); for (let k = 0; k < SEG; k++) { const s0 = (k + .885) * segL(); for (let i = 0; i < per; i++) { const s = s0 + mix(-12, 12, (i + R(.1, .9)) / per), c = course.at(s), l = R(-8, 8), r = R(3.2, 5.6), x = c.x + c.rx * l, z = c.z + c.rz * l, h = hump(s); L.push([x, c.y + h - r * .72 - R(1.6, 3) - Math.abs(l) * .16, z, r, vilH(x, z), R(), .74, h]); }
    for (let i = 0; i < side; i++) { const s = (k + R()) * segL(), c = course.at(s), l = R(19, 46) * (i % 2 ? -1 : 1), r = R(6, 11), x = c.x + c.rx * l, z = c.z + c.rz * l, g = vilH(x, z); L.push([x, g + r * .45 + R(1, 9), z, r, g, R(), .5, 0]); } }
  L.sort((a, b) => (b[7] > 0) - (a[7] > 0)); const hill = L.filter(l => l[7] > 0).length;
  vkBanks = vkFree(vkQuad(L.length, [['aP', 4, i => L[i].slice(0, 4)], ['aQ', 4, i => L[i].slice(4, 8)]]), vkPuffMat(10), 9); vkBanks.visible = false; vkBanks.userData.all = L.length; vkBanks.userData.hill = hill; village.scene.add(vkBanks);
  /* and one small cloud to stand on, from which the end is seen */
  const Q = [[0, -.55, 0, .95], [.9, -.62, -.3, .8], [-.85, -.6, -.42, .85], [.3, -.66, -1.05, .9], [-.5, -.7, -1.3, .8], [.6, -.6, .75, .8], [-.6, -.62, .7, .8], [1.5, -.8, -.9, .8], [-1.5, -.8, -.8, .8]]; vkPerch = vkFree(vkQuad(Q.length, [['aP', 4, i => Q[i]], ['aQ', 4, () => [-99, R(), .9, 0]]]), vkPuffMat(.7), 10); vkPerch.material.uniforms.uFade.value = 1; vkPerch.visible = false; village.scene.add(vkPerch);
}

/* two bands of glitter that the runners leave in the air */
const VK_TR = 56, vkTr = { P: new Float32Array(VK_TR * 6), last: V(1e9, 0, 0), a: V(), b: V() };
function vkMakeGlitter() {
  const g = new T.BufferGeometry(), n = VK_TR * 4, E = new Float32Array(n * 3), ix = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aT', new T.BufferAttribute(new Float32Array(n * 3), 3)); for (let r = 0; r < 2; r++) for (let i = 0; i < VK_TR; i++) for (let e = 0; e < 2; e++) { const v = (r * VK_TR + i) * 2 + e; E[v * 3] = e * 2 - 1; E[v * 3 + 1] = i / (VK_TR - 1); E[v * 3 + 2] = r; if (i < VK_TR - 1 && e === 0) ix.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } g.setAttribute('aE', new T.BufferAttribute(E, 3)); g.setIndex(ix);
  vkGlit = vkFree(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: smallU({ uK: { value: 0 }, uGo: { value: 0 } }),
    vertexShader: SMALL_GLSL + 'attribute vec3 aT, aE; varying vec3 vE; void main(){ vE = aE; vec3 P = position, e = P - cameraPosition; P.y -= aE.y * aE.y * 1.5; P += normalize(cross(aT + vec3(0., 0., 1e-4), e)) * aE.x * mix(.05, .55, sqrt(aE.y)); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }',
    fragmentShader: SMALL_GLSL + 'uniform sampler2D uNoise; uniform float uK, uGo; varying vec3 vE; void main(){ float x = abs(vE.x), a = vE.y, s = a * 22. - uGo; vec3 p = pal(a * .7 + vE.z * .33 - uTime * .08); float core = exp(-x * x * 5.) * exp(-a * 5.) * .34; float g = texture2D(uNoise, vec2(s * .11, vE.x * .13 + vE.z * .5)).r, tw = .5 + .5 * sin(uTime * 5. + g * 90.); float gl = smoothstep(.62, .80, g) * (1. - x * x) * exp(-a * 1.3) * (.35 + .65 * tw); gl_FragColor = vec4((mix(vec3(1., .74, .36), p, .5 * uTrip) * core * .55 + (vec3(.6) + p) * gl * 1.15) * uK * smoothstep(1., .8, a), 1.); }' }), 11); vkGlit.visible = false; village.scene.add(vkGlit);
}
function vkDrawGlitter() {
  const Q = vkTr, P = Q.P, a = Q.a.set(-.56, .06, -1.5), b = Q.b.set(.56, .06, -1.5); sleigh.root.updateMatrixWorld(); a.applyMatrix4(sleigh.root.matrixWorld); b.applyMatrix4(sleigh.root.matrixWorld); const far = a.distanceTo(Q.last); if (far > 6) { for (let i = 0; i < VK_TR; i++) { a.toArray(P, i * 6); b.toArray(P, i * 6 + 3); } Q.last.copy(a); } else if (far > .4) { P.copyWithin(6, 0, (VK_TR - 1) * 6); Q.last.copy(a); } a.toArray(P, 0); b.toArray(P, 3);
  const A = vkGlit.geometry.attributes, X = A.position.array, D = A.aT.array; for (let r = 0; r < 2; r++) for (let i = 0; i < VK_TR; i++) { const s = i * 6 + r * 3, q = Math.min(i + 1, VK_TR - 1) * 6 + r * 3, w = Math.max(i - 1, 0) * 6 + r * 3, v = (r * VK_TR + i) * 6; for (let c = 0; c < 3; c++) { X[v + c] = X[v + 3 + c] = P[s + c]; D[v + c] = D[v + 3 + c] = P[w + c] - P[q + c]; } } A.position.needsUpdate = A.aT.needsUpdate = true;
}

/* hoops of light, first person only: the rule made visible. Eight metres before a chimney is where the aim lies over it, and the hoop
   is just as wide as the rule is kind. Through the hoop, let go, and the present is in */
function vkMakeHoops() {
  const W = TUNE.hitAcross.toFixed(2); for (let i = 0; i < 3; i++) { const h = vkFree(new T.PlaneGeometry(9, 9), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: smallU({ uA: { value: 0 }, uHot: { value: 0 } }), vertexShader: 'varying vec2 vP; varying float vN; void main(){ vP = position.xy; vec4 e = modelViewMatrix * vec4(position, 1.); vN = smoothstep(.6, 3.6, length(e.xyz)); gl_Position = projectionMatrix * e; }',
    fragmentShader: SMALL_GLSL + `uniform float uA, uHot; varying vec2 vP; varying float vN; void main(){ float r = length(vP), a = atan(vP.y, vP.x), e = abs(r - ${W}), w = fwidth(r) * 1.1 + mix(.06, .024, uHot), l = smoothstep(w * 1.8, w * .5, e), d = mix(smoothstep(-.25, .25, sin(a * 14. + uTime * 1.1)) * .75 + .25, 1., uHot), g = exp(-e * 2.8) * .11, in_ = smoothstep(${W}, 0., r); vec3 c = mix(vec3(.46, .74, 1.20), vec3(1.30, .66, .08), uHot); float st = pow(max(0., cos(a * 7. - uTime * .6)), 60.) * exp(-e * 5.) * .8; float A = (l * d * .92 + st * .5 + g * (.8 + uHot) + in_ * uHot * .05) * uA * vN * smoothstep(4.5, 4.1, r); gl_FragColor = vec4(c, clamp(A, 0., 1.)); }` }), 20); h.visible = false; vkHoops.push(h); village.scene.add(h); }
}
function vkPlaceHoops() {
  const on = vkRiding() && G.mode === 'fly' && !F.done, N = vkNext, D = vkFar; N[0] = N[1] = N[2] = null; D[0] = D[1] = D[2] = 1e9; if (on) for (const h of village.all) { if (h.lit || h.aimed) continue; const x = alongTo(h, F.s + 8); if (x < -TUNE.hitAlong || x > 85) continue; for (let i = 0; i < 3; i++) if (x < D[i]) { for (let j = 2; j > i; j--) { D[j] = D[j - 1]; N[j] = N[j - 1]; } D[i] = x; N[i] = h; break; } }
  const hot = on ? chimneyIn(aimAt()) : null; for (let i = 0; i < 3; i++) { const h = N[i], m = vkHoops[i], u = m.material.uniforms; m.visible = !!h; if (!h) continue; const s = h.s - 8, p = course.at(s, vkC0); m.position.set(p.x + p.rx * h.lat, p.y + hump(s) * vkHill() + Math.sin(s * .1) * .5 + 1.5, p.z + p.rz * h.lat); m.rotation.y = Math.atan2(p.tx, p.tz); u.uHot.value = h === hot ? 1 : 0; u.uA.value = [1, .6, .36][i] * vkEase(85, 55, D[i]) * (F.alt > 4 ? 0 : 1); }
}

/* ---------- what is made once, before the scenes are sorted and frozen ---------- */
function vkFlyLoad() {
  /* no figure ever folds away at the chest's walls: a reindeer is drawn in parts, and every part went down on its own */
  for (const m of [M.deer, M.antler]) m.userData.vr = Object.assign({}, m.userData.vr, { grow: false }); { const t = VR.twin(M.gold); t.userData = { vr: { grow: false } }; DEER.mesh.tack.material = t; }
  /* moonlight along their backs */
  { const m = M.deer, f0 = m.onBeforeCompile, k0 = m.__key || (() => ''); m.onBeforeCompile = function (s, r) { f0.call(this, s, r); const a = s.fragmentShader; s.fragmentShader = a.replace('float l_ = dot(outgoingLight', 'outgoingLight += vec3(.50, .64, 1.15) * pow(1. - abs(dot(n_, vd_)), 2.1) * clamp(n_.y * .7 + .5, 0., 1.) * uFly * .85;\n  float l_ = dot(outgoingLight'); if (a === s.fragmentShader) console.warn('VR: no moonlight on the reindeer'); }; m.__key = m.customProgramCacheKey = () => 'vkdeer' + k0.call(m); }
  village.scene.traverse(o => { const m = o.material; if (m && m.uniforms && m.uniforms.uFar && m.vertexShader.includes('smoothstep(1.5, 5., z)')) { m.vertexShader = 'uniform float uNr, uBm;\n' + m.vertexShader.replace('smoothstep(1.5, 5., z)', 'smoothstep(uNr * .3, uNr, z) * uBm'); m.uniforms.uNr = { value: 5 }; m.uniforms.uBm = { value: 1 }; vkBeams = o; } }); if (!vkBeams) console.warn('VR: no beams over the chimneys found');
  vkMakeStreaks(); vkMakeBanks(); vkMakeGlitter(); vkMakeHoops();
  vkSeaMake(); vkSeat.arms = [vkArm(-1), vkArm(1)]; vkSeat.ropes = [vkMakeRope(), vkMakeRope()];
  /* one of each thing he will hold stands hidden in both worlds, so that their shaders are ready before he needs them */
  for (const sc of [forest.scene, village.scene]) { const k = new T.Group(); k.visible = false; k.add(vkArm(1), present(0), vkMakeRope()); k.traverse(o => { o.userData.vkR = -1; }); sc.add(k); }
}
/* the sea of cloud, for eyes that stand over it and not before a window: far wider, and thin at its edges */
function vkSeaMake() { const a = vkSea.material, m = new T.ShaderMaterial({ transparent: true, uniforms: a.uniforms, vertexShader: a.vertexShader, fragmentShader: a.fragmentShader.replace('gl_FragColor = vec4(c, 1.);', 'gl_FragColor = vec4(c, smoothstep(.65, .42, abs(vR.x)) * smoothstep(.50, .34, abs(vR.z)));') }); vkSeaW = vkFree(vkSea.geometry, m, -5); vkSeaW.matrixAutoUpdate = false; vkSeaW.visible = false; village.scene.add(vkSeaW); }
function vkSeaAt(o) {
  const k = 170, s = sleigh.root.position, yaw = Mn.sh ? Math.atan2(-Mn.dir.x, -Mn.dir.z) : o.yaw, c = Math.cos(yaw), n = Math.sin(yaw), x = (Mn.sh ? Mn.c.x : s.x) - n * 48, z = (Mn.sh ? Mn.c.z : s.z) - c * 48; vkM4.makeRotationY(yaw); vkM4.scale(_v.set(k, k * .42, k)); vkM4.setPosition(x, Mn.sh ? Mn.c.y - 13 : s.y - 17, z); vkSeaW.matrix.copy(vkM4); vkSeaW.matrixWorldNeedsUpdate = true; if (!Mn.sh) vkSea.material.uniforms.uOff.value.set((x * c - z * n) / k, (x * n + z * c) / k);
}

/* once a frame in every view, after the game's step */
{ const d0 = draw; draw = dt => { d0(dt); if (!vkStreaks) return; const on = scene === village.scene && (G.mode === 'fly' || G.mode === 'moon' || G.mode === 'end'); vkStreaks.visible = vkBanks.visible = vkGlit.visible = on; if (on) vkFlyDraw(dt); }; }
function vkFlyDraw(dt) {
  const A = vkAir, own = vkRiding(), fly = G.mode === 'fly', sh = !fly && Mn.sh, v = fly ? speed() : sh ? 6.6 : speed() * 1.25, p = sleigh.root.position, rot = sleigh.root.rotation.y; A.go = (A.go + v * dt) % 7200; A.k = damp(A.k, sh ? .35 : clamp(v / 14 + .1, 0, 1.15), 2, dt); if (fly) { const c = course.at(F.s, vkC0); A.f.set(c.tx, 0, c.tz).normalize(); } else A.f.set(Math.sin(rot), 0, Math.cos(rot)); A.r.set(-A.f.z, 0, A.f.x); A.o.copy(p); if (fly) A.o.addScaledVector(A.r, -F.lat * .8);
  vkStreaks.visible = !sh && !(G.gentle && own); vkStreaks.material.uniforms.uGo.value = A.go; vkStreaks.material.uniforms.uK.value = A.k; vkBanks.visible = !sh; vkBanks.geometry.instanceCount = VR.im ? vkBanks.userData.all : vkBanks.userData.hill; { const u = vkBanks.material.uniforms; u.uFade.value = damp(u.uFade.value, VR.im ? .9 : .6, 4, dt); u.uHill.value = vkHill(); }
  { const u = vkGlit.material.uniforms; u.uK.value = damp(u.uK.value, 1, 1.5, dt); u.uGo.value = A.go * .5; } vkDrawGlitter();
  A.jingle -= dt; if (A.jingle < 0 && Snd.ctx && VR.mode === 'play') { A.jingle = MR(1.1, 1.9); const w = own ? .15 : .08; Snd.any('bell', { v: w }); Snd.any('bell', { v: w * .6, delay: MR(.10, .17) }); }
  if (vkBeams) { vkBeams.material.uniforms.uNr.value = own ? 17 : VR.im ? 13 : 5; vkBeams.material.uniforms.uBm.value = own ? .5 : VR.im ? .7 : 1; vkBeams.material.depthTest = own; } if (own && fly) village.aim.visible = false; vkPlaceHoops();
}

/* ---------- on the bench ---------- */
/* mitten, white cuff, red sleeve. The mitten holds what he holds; the sleeve runs from it to where an elbow must be */
function vkArm(s) {
  if (!M.vkmitt) { M.vkmitt = painted(new T.MeshLambertMaterial({ vertexColors: true, color: 0x2c7a42, map: TX.cloth, bumpMap: TX.cloth, bumpScale: 1.4 }), { rim: .5, hue: .08, tint: .02, fGlow: 'outgoingLight += diffuseColor.rgb * .16;' }); M.vkmitt.userData.vr = { cut: false, grow: false }; }
  const g = new T.Group(), hand = new Batch(), fore = new Batch(), up = new Batch(), c = 0xffffff, lay = (z, y = 0) => mat4(0, y, z, Math.PI / 2, 0, 0);
  hand.add('vkmitt', ball(.048, 16), mat4(0, -.006, .012, 0, 0, 0, .94, 1.06, 1.22), c); hand.add('vkmitt', ball(.036, 14), mat4(0, -.024, -.032, 0, 0, 0, 1.1, .92, .9), c); hand.add('vkmitt', loft([[-s * .034, -.012, .02, .019, .019], [-s * .046, .012, .004, .021, .021], [-s * .038, .036, -.010, .019, .019], [-s * .026, .050, -.018, .008, .008]], 10), null, c);
  fore.add('furW', furRoll(ringPts(.056, 0, 10), .034, true, 22, 7), lay(.03), 0xffffff); fore.add('coat', cyl(.054, .070, .27, 18), lay(.16), 0xffffff); fore.add('coat', ball(.071, 16), mat4(0, 0, .295), 0xffffff); up.add('coat', cyl(.070, .092, .30, 18), lay(.15), 0xffffff);
  g.fore = new T.Group(); g.up = new T.Group(); g.add(g.fore, g.up); for (const o of [hand.build(g, { cast: false }), fore.build(g.fore, { cast: false }), up.build(g.up, { cast: false })]) for (const k in o) { o[k].frustumCulled = false; o[k].receiveShadow = false; } g.fore.position.set(0, -.008, .052); return g;
}
const vkPA = V(), vkPB = V(), vkPC = V(), vkQ1 = V(), vkQ2 = V(), vkTg = V(), vkSd = V(), vkUp2 = V(), vkInvQ = new T.Quaternion();
function vkBend(a, h, side, c, s, e) { /* right of him is (-c, 0, s), ahead (s, 0, c) */
  vkInvQ.copy(h.q).invert(); vkPA.set(e.x - c * side * .27 + s * .02, e.y - .60, e.z + s * side * .27 + c * .02).sub(h.p).applyQuaternion(vkInvQ).sub(a.fore.position).normalize(); a.fore.quaternion.setFromUnitVectors(vkZ1, vkPA); a.up.position.copy(a.fore.position).addScaledVector(vkPA, .295); vkPB.set(e.x - c * side * .19 - s * .07, e.y - .24, e.z + s * side * .19 - c * .07).sub(h.p).applyQuaternion(vkInvQ).sub(a.up.position).normalize(); a.up.quaternion.setFromUnitVectors(vkZ1, vkPB);
}
/* a rein: hand, guide on the sleigh's nose, harness. It hangs, and pulls straight when he does */
const VK_RN = 22, VK_RS = 6; function vkMakeRope() {
  const g = new T.BufferGeometry(), n = VK_RN * VK_RS, ix = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3).fill(.577), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); for (let i = 0; i < VK_RN - 1; i++) for (let j = 0; j < VK_RS; j++) { const a = i * VK_RS + j, b = i * VK_RS + (j + 1) % VK_RS; ix.push(a, a + VK_RS, b, b, a + VK_RS, b + VK_RS); } g.setIndex(ix);
  if (!M.vkrein) { M.vkrein = painted(new T.MeshLambertMaterial({ vertexColors: true, color: 0x9c2c1a, side: T.DoubleSide }), { rim: .7, hue: .1, tint: .02, fGlow: 'outgoingLight += diffuseColor.rgb * .22;' }); M.vkrein.userData.vr = { cut: false, grow: false }; } const m = new T.Mesh(g, M.vkrein); m.frustumCulled = false; m.userData.vkR = -1; return m;
}
function vkRope(m, a, b, c, s1, s2) {
  const P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array, k = 10; for (let i = 0; i < VK_RN; i++) { const one = i < k, t = one ? i / k : (i - k) / (VK_RN - 1 - k), sg = (one ? s1 : s2) * 4 * t * (1 - t); vkQ2.copy(one ? a : b).lerp(one ? b : c, t); vkQ2.y -= sg; if (i === 0) vkTg.copy(b).sub(a); else vkTg.copy(vkQ2).sub(vkQ1); vkTg.normalize(); vkSd.crossVectors(vkTg, vkUpY).normalize(); vkUp2.crossVectors(vkSd, vkTg);
    for (let j = 0; j < VK_RS; j++) { const q = j / VK_RS * TAU, x = Math.cos(q), y = Math.sin(q), o = (i * VK_RS + j) * 3, nx = vkSd.x * x + vkUp2.x * y, ny = vkSd.y * x + vkUp2.y * y, nz = vkSd.z * x + vkUp2.z * y; N[o] = nx; N[o + 1] = ny; N[o + 2] = nz; P[o] = vkQ2.x + nx * .0105; P[o + 1] = vkQ2.y + ny * .0105; P[o + 2] = vkQ2.z + nz * .0105; } vkQ1.copy(vkQ2); }
  m.geometry.attributes.position.needsUpdate = m.geometry.attributes.normal.needsUpdate = true;
}
/* the two reins in his hands are drawn in vkHands, with this frame's hands; the rest as ever */
{ const r0 = reins; reins = () => { if (!vkRiding() || G.mode === 'end' || (G.mode === 'moon' && Mn.sh)) return r0(); G.team.forEach((d, i) => { const s = i % 2 ? -1 : 1, m = d.n.body.matrixWorld; if (i > 1) Ropes.add(V(-s * .1, .22, .5).applyMatrix4(G.team[i - 2].n.body.matrixWorld), V(-s * .1, .22, .55).applyMatrix4(m), .03, .016); else Ropes.add(V(s * .3, .5, 2).applyMatrix4(sleigh.root.matrixWorld), V(s * .2, -.02, -.4).applyMatrix4(m), .04, .022); }); }; }

const vkSeat = { yaw: null, frame: -9, steer: 0, step: 0, hot: null, sh: 0, quick: 0, cx: 0, at: V(), arms: null, ropes: null }, vkHand = [0, 1].map(() => ({ on: false, rest: 0, grow: 0, m: null })), vkFall = [];
const vkHideMan = off => man.root.traverse(m => { if (m.isMesh && m.name !== 'shade' && m.layers.mask & 1) m.visible = !off; });
function vkShowArms(on) { const Z = vkSeat; if (Z.arms) for (const a of Z.arms) a.visible = on; if (Z.ropes) for (const r of Z.ropes) r.visible = on; if (!on) for (const h of vkHand) { h.on = false; if (h.m) h.m.visible = false; } }
const vkSitDown = () => { const Z = vkSeat; if (VR.frameN - Z.frame > 3) { Z.yaw = null; Z.cx = 0; } Z.steer = 0; vkHideMan(true); vkShowArms(true); }, vkStandUp = () => { vkHideMan(false); vkShowArms(false); if (vkPerch) vkPerch.visible = false; };
function vkBench(o, dt, head) { /* his eyes over the bench. They turn with the course, slowly, and never lean */
  const Z = vkSeat, s = sleigh.root, r = s.rotation.y; if (Z.yaw === null) { Z.yaw = head; o.cut = 1; } { let d = head - Z.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .6) { Z.yaw = head; o.cut = 1; } else Z.yaw += d * (1 - Math.exp(-2.4 * dt)); } Z.frame = VR.frameN; o.x = s.position.x - Math.sin(r) * .4; o.y = s.position.y + 2.12; o.z = s.position.z - Math.cos(r) * .4; o.yaw = Z.yaw + Math.PI - VR.turn; o.s = 1; o.turn = 0; o.move = 0; o.dim = 0; Z.at.set(o.x, o.y, o.z);
}
vkFirst.by.launch = { enter() { vkSitDown(); vkSeat.yaw = null; if (VR.xr && VR.on) VR.on('stick', 1); /* wherever he stands in his room, now he sits on the bench and looks ahead */ }, leave: vkStandUp, hands: (H, dt) => vkHands(H, dt), input() { In.x = In.z = 0; In.axe = 0; },
  pose(o, dt) { vkBench(o, dt, Math.PI); if (Lq.t < .8) o.dim = 1 - vkEase(.1, .8, Lq.t); if (Lq.t > 7.4) o.dim = vkEase(7.4, 7.9, Lq.t); } };
vkFirst.by.fly = { enter() { vkSitDown(); if (F.t < .5) vkSeat.yaw = null; hint('Pull the reins to steer. Hold the trigger for a present, and let go inside a gold hoop.', 'ride', 10); }, leave: vkStandUp, hands: (H, dt) => vkHands(H, dt),
  pose(o, dt) { const c = course.at(F.s + 5, vkC0); vkBench(o, dt, Math.atan2(c.tx, c.tz)); if (F.t < .9) o.dim = 1 - vkEase(.1, .9, F.t); village.aim.visible = false; for (const g of F.gifts) if (g.own && !g.end) g.m.scale.setScalar(mix(.46, 1.25, clamp(g.t / g.T * 1.3))); },
  input(i, H) { const s = clamp((i.sx || 0) + vkSeat.steer, -1, 1); In.x = vkSoftEdge(Math.abs(s) < .05 ? 0 : s); In.z = 0; F.want = null; if ((i.act && !H[0].trig && !H[1].trig) || (i.act2 && !H[0].grip && !H[1].grip)) vkSeat.quick = 1; } };
vkFirst.by.moon = vkFirst.by.end = { enter() { vkSeat.sh = 0; if (!Mn.sh) vkSitDown(); }, leave: vkStandUp, input() { In.x = In.z = 0; },
  pose(o, dt) { const Z = vkSeat; if (!Mn.sh) { vkBench(o, dt, Mn.rot); if (Mn.t > 4.6) o.dim = vkEase(4.6, 5.15, Mn.t); Z.sh = 0; return; }
    /* from a cloud of his own he sees himself fly past */
    if (Z.sh !== 1) { Z.sh = 1; vkStandUp(); VR.turn = 0; o.cut = 1; } o.x = Mn.c.x + vkH.x * 11.5; o.z = Mn.c.z + vkH.z * 11.5; o.y = Mn.c.y + 3.1 + Math.sin(U.uTime.value * .5) * .04; o.yaw = Math.atan2(-vkH.x, -vkH.z); o.s = 1; o.turn = 1; o.move = 0; o.dim = G.mode === 'moon' && Mn.t < 1 ? 1 - vkEase(.1, 1, Mn.t) : 0; vkPerch.visible = true; vkPerch.material.uniforms.uAt.value.set(o.x, o.y - 1.62, o.z); },
  hands(H, dt) { if (!Mn.sh) vkHands(H, dt); else if (vkSeat.arms) { const y = VR.me.yaw + Math.PI; for (let k = 0; k < 2; k++) { vkSeat.arms[k].visible = H[k].on; vkBend(vkSeat.arms[k], H[k], k ? 1 : -1, Math.cos(y), Math.sin(y), VR.me.eye); } } } };

/* a present waits in the hand while the trigger is held, and goes where the game's own rule sends it when he lets go */
function vkTake(k, H) { const h = vkHand[k], p = present(Math.random() * 5 | 0); if (!h.m) { h.m = p; p.castShadow = false; p.userData.vkR = -1; } else h.m.geometry = p.geometry; if (h.m.parent !== H[k].grp) H[k].grp.add(h.m); h.m.position.set(0, .015, -.135); h.m.rotation.set(.35, .5, .1); h.m.visible = true; h.on = true; h.grow = 0; Snd.play('pick'); }
function vkThrow(k, H) {
  const h = vkHand[k]; h.on = false; h.rest = .28; h.m.updateWorldMatrix(true, false); vkPA.setFromMatrixPosition(h.m.matrixWorld); h.m.visible = false; const n = F.gifts.length; press();
  if (F.gifts.length > n) { const g = F.gifts[F.gifts.length - 1]; g.m.geometry = h.m.geometry; g.p.copy(vkPA); g.m.position.copy(vkPA); g.m.scale.setScalar(.46); g.own = 1; if (g.h) VR.buzz(.75, 60, true); return; }
  /* over a hill of air there is nothing to hit: it tumbles away into the cloud */
  let f = vkFall.find(q => !q.m.visible); if (!f) { if (vkFall.length > 3) return; f = { m: present(0), v: V(), t: 0 }; f.m.castShadow = false; f.m.userData.vkR = -1; vkFall.push(f); } f.m.geometry = h.m.geometry; f.m.visible = true; f.m.scale.setScalar(.46); f.m.position.copy(vkPA); f.v.copy(H[k].v).multiplyScalar(1.1).addScaledVector(vkAir.f, speed() * .9); f.t = 0; scene.add(f.m);
}
function vkHands(H, dt) {
  const Z = vkSeat, fly = G.mode === 'fly' && !F.done, c = Math.cos(Z.yaw), s = Math.sin(Z.yaw), e = VR.me.eye, at = Z.at;
  for (let k = 0; k < 2; k++) { if (Z.arms[k].parent !== H[k].grp) H[k].grp.add(Z.arms[k]); Z.arms[k].visible = H[k].on; if (H[k].on) vkBend(Z.arms[k], H[k], k ? 1 : -1, c, s, e); if (Z.ropes[k].parent !== scene) scene.add(Z.ropes[k]); }
  if (Z.quick) { Z.quick = 0; const k = H[1].on ? 1 : 0; if (fly && H[k].on && !vkHand[k].on) { vkTake(k, H); H[k].grp.updateWorldMatrix(true, false); vkThrow(k, H); } }
  for (let k = 0; k < 2; k++) { const h = vkHand[k], q = H[k]; h.rest = Math.max(0, h.rest - dt); if (fly && q.on && !h.on && (q.trig || q.grip)) vkTake(k, H); if (h.on) { h.grow = Math.min(1, h.grow + dt * 7); h.m.scale.setScalar(.46 * (1 + .25 * Math.sin(h.grow * Math.PI)) * h.grow + .001); if (!fly || !q.on) { h.on = false; h.m.visible = false; } else if (!q.trigNow && !q.gripNow) vkThrow(k, H); } }
  for (const f of vkFall) if (f.m.visible) { f.t += dt; f.v.y -= 9.8 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += dt * 4; f.m.rotation.y += dt * 3; if (f.t > 1.8) f.m.visible = false; }
  /* steering: both hands to a side, or one drawn back. Measured from where he sits, so that leaning or looking about steers nothing */
  Z.cx = damp(Z.cx, clamp((e.x - at.x) * -c + (e.z - at.z) * s, -.6, .6), .8, dt); const L = H[0], Q = H[1], l = L.on && !vkHand[0].on && vkHand[0].rest <= 0, r = Q.on && !vkHand[1].on && vkHand[1].rest <= 0, xl = (L.p.x - at.x) * -c + (L.p.z - at.z) * s - Z.cx, xr = (Q.p.x - at.x) * -c + (Q.p.z - at.z) * s - Z.cx, back = (Q.p.x - L.p.x) * s + (Q.p.z - L.p.z) * c;
  const raw = l && r ? vkSoft((xl + xr) * .5, .06, .26) - vkSoft(back, .06, .26) : l ? vkSoft(xl + .22, .08, .30) : r ? vkSoft(xr - .22, .08, .30) : 0; Z.steer = damp(Z.steer, fly ? clamp(raw, -1, 1) : 0, 9, dt); const st = Math.round(Math.abs(Z.steer) * 3); if (st > Z.step) VR.buzz(.14 + .1 * st, 16, true); Z.step = st;
  const hot = fly && vkNext[0] ? chimneyIn(aimAt()) : null; if (hot && hot !== Z.hot) VR.buzz(.45, 34, true); Z.hot = hot;
  /* the reins, with this frame's hands */
  const m = sleigh.root.matrixWorld; for (let k = 0; k < 2; k++) { const p = Z.ropes[k], q = k ? 1 : -1, d = G.team && G.team[k]; p.visible = !!d && H[k].on; if (!p.visible) continue; const pull = clamp(q * Z.steer); vkPA.copy(H[k].p); vkPB.set(-q * .34, 1.70, 1.5).applyMatrix4(m); vkPC.set(q * .1, .22, .55).applyMatrix4(d.n.body.matrixWorld); const near = clamp(1 - vkPA.distanceTo(vkPB) / 1.75); vkRope(p, vkPA, vkPB, vkPC, mix(.05 + near * .5 + (vkHand[k].on ? .1 : 0), .01, pull), mix(.15 + .03 * Math.sin(U.uTime.value * 6 + k), .03, pull)); }
}
/* as a giant: the sleigh flies an arm's length before his chest, close enough to look into, with the valley under it.
   His eyes are 2.05 m behind the point that is set here, and 1.5 m above it */
const vkOff = { x: 0, z: 0 };
{ const g0 = vkFirst.god; vkFirst.god = (o, dt) => { g0 && g0(o, dt); const p = sleigh.root.position; if (G.mode !== 'play') o.near = .4; if (G.mode === 'fly') { const c = course.at(F.s + 12.5, vkC0); o.s = 10.5; o.x = c.x + c.rx * F.lat * .3; o.z = c.z + c.rz * F.lat * .3; o.y = F.alt - .4; vkOff.x = o.x - p.x; vkOff.z = o.z - p.z; } else if (G.mode === 'moon' || G.mode === 'end') { if (Mn.sh) { const f = Math.hypot(Mn.dir.x, Mn.dir.z) || 1; o.s = 8; o.x = Mn.c.x + Mn.dir.x / f * 36; o.z = Mn.c.z + Mn.dir.z / f * 36; o.y = Mn.c.y - 4.6; } else { const k = vkEase(0, 2.6, Mn.t); o.s = 10.5; o.x = p.x + mix(vkOff.x, Math.sin(Mn.rot) * 12.5, k); o.z = p.z + mix(vkOff.z, Math.cos(Mn.rot) * 12.5, k); o.y = mix(Math.max(-.4, p.y - 11), p.y - 11, k); } } }; }

/* ---------- The night under the sleigh ----------
   What the flat game shows from far above, seen from a bench a few metres over the roofs: snow with drifts, ruts and prints, lamps and
   windows that lie on it, thick roofs, woods up to the mountains. The rules, the course and all forty chimneys stay where they are.
   Everything is made once, before the lists of instances are mirrored. land.load() is called by load() in 20_fp.js. */
{
  const LA = vkFirst.land = {}, rich = () => VR.tier.id === 'high', WARM = 'vec3(1., .50, .16)', col3 = c => new T.Color(c);
  const Lu = { uVA: { value: null }, uVB: { value: null }, uSN: { value: null }, uTexel: { value: 1 / 2048 } };

  /* --- one tile of snow: the slope of drifts and wind ripples in red and green, their height in blue --- */
  function snowTile() {
    const S = 512, src = TX.noise.image.getContext('2d').getImageData(0, 0, 256, 256).data, H = new Float32Array(S * S), M_ = 1.0;
    const nz = (x, y, c) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, x0 = X & 255, x1 = (X + 1) & 255, y0 = (Y & 255) << 8, y1 = ((Y + 1) & 255) << 8, p = src[(y0 + x0) * 4 + c], q = src[(y0 + x1) * 4 + c], r = src[(y1 + x0) * 4 + c], s = src[(y1 + x1) * 4 + c]; return (p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b) / 255; };
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
      const l = nz(x * .5, y * .5, 1), w = nz(x * .5 + 77, y * .5 + 31, 1), ph = TAU * (6 * x / S + 4 * y / S) + w * 7.5, rp = Math.sin(ph), k = Math.max(0, Math.min(1, (nz(x * .5 + 140, y * .5 + 90, 1) - .36) * 4.2));
      H[i] = .62 * l + .085 * k * (1 - Math.pow(Math.abs(rp), .75)) + .05 * nz(x, y, 2) + .018 * nz(x * 2, y * 2, 2);
    }
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), d = g.createImageData(S, S), p = d.data, k = S / 16 / 2 / .9 * 127 * M_;
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const a = H[y * S + ((x + 1) & 511)] - H[y * S + ((x - 1) & 511)], b = H[((y + 1) & 511) * S + x] - H[((y - 1) & 511) * S + x]; p[i * 4] = 128 + a * k; p[i * 4 + 1] = 128 + b * k; p[i * 4 + 2] = H[i] * 330; p[i * 4 + 3] = 255; }
    g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; t.anisotropy = rich() ? 8 : 2; return t;
  }

  /* --- shared by everything white: the light of the northern lights on a slope, and crystals that catch the moon --- */
  const GL_SNOW = `uniform sampler2D uVA, uVB, uSN; uniform float uTexel;
    vec3 vkLaur(vec3 n, vec2 p){ float q = texture2D(uNoise, p * .0031 + uTime * .0016).g, q2 = texture2D(uNoise, p.yx * .0047 - uTime * .0011 + .4).g; vec3 a = mix(vec3(.08, .92, .58), vec3(.16, .52, 1.), smoothstep(.36, .64, q2)), b = mix(vec3(.80, .22, .95), vec3(.30, .34, 1.), smoothstep(.40, .68, q)); float x = max(dot(n, vec3(.807, .452, .379)), 0.), y = max(dot(n, vec3(-.364, .416, .833)), 0.); return (a * x * x * smoothstep(.34, .60, q) + b * y * y * smoothstep(.60, .38, q)) * uTrip * uGent; }
    float vkLspk(vec2 p, vec3 v){ vec2 s = p * 6.5; float f = fwidth(s.x) + fwidth(s.y); if (f > 1.5) return 0.; vec3 r = texture2D(uNoise, (floor(s) + .5) / 256.).rgb; float d = length(fract(s) - .25 - .5 * vec2(r.g, fract(r.r * 7.))), t = abs(sin(r.r * 63. + dot(v, vec3(31., 57., 43.)) * .55 + uTime * .6)); t *= t; t *= t; t *= t; return smoothstep(.17, .02, d) * step(.45, r.r) * t * smoothstep(1.5, .3, f); }
    vec3 vkLwarm(vec2 p){ vec3 b = texture2D(uVB, (p + 190.) / 380.).rgb; float on = texture2D(uLF, (p - uLFr.xy) / uLFr.zw).r * uLFOn; return ${WARM} * (b.r * (1.45 + .08 * sin(uTime * 5. + p.x)) + b.g * mix(.55, 2.1, smoothstep(.10, .42, on))); }`;

  LA.ground = mat => {
    const rx = rich();
    return painted(new T.MeshLambertMaterial(), { rim: 0, tint: 0, hue: .03, sat: .1, wave: .6, uniforms: Lu, fHead: GL_SNOW + ' vec2 gL_ = vec2(0.); vec4 sL_ = vec4(0.);',
      fColor: `{ vec2 p_ = vWP.xz, u_ = (p_ + 190.) / 380.; vec3 A_ = texture2D(uVA, u_).rgb, B_ = texture2D(uVB, u_).rgb; vec2 ex_ = vec2(uTexel, 0.), ez_ = vec2(0., uTexel);
        vec2 ga_ = vec2(texture2D(uVA, u_ + ex_).r - texture2D(uVA, u_ - ex_).r, texture2D(uVA, u_ + ez_).r - texture2D(uVA, u_ - ez_).r), gb_ = vec2(texture2D(uVB, u_ + ex_).b - texture2D(uVB, u_ - ex_).b, texture2D(uVB, u_ + ez_).b - texture2D(uVB, u_ - ez_).b);
        vec3 a_ = texture2D(uSN, p_ / 23.).rgb, b_ = texture2D(uSN, vec2(p_.y, -p_.x) / 7.3).rgb, c_ = texture2D(uSN, p_ / 97. + .2).rgb;
        vec2 g_ = (c_.rg - .5) * 2.6 + (a_.rg - .5) * 1.9 + vec2(.5 - b_.g, b_.r - .5) * .9; float h_ = c_.b * .42 + a_.b * .36 + b_.b * .22;
        float la_ = smoothstep(.26, .60, A_.r + (b_.b - .5) * .30), ic_ = smoothstep(.40, .60, A_.g + (a_.b - .5) * .20); ic_ *= 1. - .85 * smoothstep(.56, .68, a_.b * .6 + c_.b * .4);
        g_ *= 1. - .70 * la_; g_ += ga_ * -2.2 + gb_ * -2.6;
        vec3 s_ = mix(vec3(.34, .43, .68), vec3(.78, .86, .99), smoothstep(.30, .66, h_)); s_ = mix(s_, vec3(.33, .38, .53), la_ * .60); s_ *= 1. - .34 * B_.b; s_ *= mix(vec3(1.), vec3(.26, .31, .50), A_.b);
        diffuseColor.rgb = mix(s_, vec3(.03, .055, .10), ic_); gL_ = g_ * (1. - ic_); sL_ = vec4(h_, la_, ic_, b_.b); }`,
      fNormal: 'normal = normalize(normal - mat3(viewMatrix) * vec3(gL_.x, 0., gL_.y));',
      fGlow: `{ vec3 N_ = normalize(vWN - vec3(gL_.x, 0., gL_.y)), al_ = diffuseColor.rgb; outgoingLight += al_ * vkLaur(N_, vWP.xz) * .42; outgoingLight += al_ * vkLwarm(vWP.xz) * (.45 + 1.1 * sL_.x);
        outgoingLight += vec3(.85, .95, 1.2) * vkLspk(vWP.xz, vd_) * (1. - sL_.y) * (1. - sL_.z) * 1.6;
        if (sL_.z > .01) { vec3 r_ = reflect(-vd_, normalize(vec3((sL_.w - .5) * .05, 1., (sL_.x - .5) * .05))); float el_ = max(r_.y, .02), az_ = atan(r_.x, r_.z), t1_ = texture2D(uNoise, vec2(az_ * 1.3 + uTime * .004, el_ * .06)).g, t2_ = texture2D(uNoise, vec2(az_ * .35 - uTime * .002, .3)).b;
          vec3 k_ = mix(vec3(.09, .15, .32), vec3(.015, .025, .08), smoothstep(0., .7, el_)) + mix(vec3(.05, .80, .48), vec3(.62, .16, .85), smoothstep(.40, .62, t2_)) * smoothstep(.42, .72, t1_) * smoothstep(.03, .22, el_) * smoothstep(1., .45, el_) * (.35 + .65 * uTrip); float cr_ = smoothstep(.016, .0, abs(texture2D(uNoise, vWP.xz * .037).g - .5)) + .6 * smoothstep(.014, .0, abs(texture2D(uNoise, vWP.zx * .061 + .3).b - .5)); k_ += vec3(.20, .28, .42) * cr_ * .8 + vec3(.05, .08, .13) * sL_.x;
          outgoingLight = mix(outgoingLight, k_ + vkLwarm(vWP.xz) * .35, sL_.z); } }` });
  };

  /* --- the two maps of the valley: what is trodden, frozen or in the dark, and where warm light lies --- */
  const HALF = 190; let cA = null, cB = null, one = 1; const X = v => (v + HALF) * one;
  function maps(old) {
    const S = rich() ? 2048 : 1024, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }; one = S / (2 * HALF); Lu.uTexel.value = 1 / S;
    cA = mk(); cB = mk(); const a = cA.getContext('2d'), b = cB.getContext('2d'); a.imageSmoothingQuality = 'high'; a.drawImage(old, 0, 0, S, S); b.fillStyle = '#000'; b.fillRect(0, 0, S, S); b.globalCompositeOperation = 'lighter'; a.globalCompositeOperation = 'lighter';
    const L = course.L;
    /* lamps: a pool of light round each foot */
    const lamps = LA.lamps = []; village.scene.traverse(o => { if (o.isInstancedMesh && o.material === M.glow) { const m = new T.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); lamps.push([m.elements[12], m.elements[14]]); } } });
    for (const [x, z] of lamps) { const r = 6.4 * one, q = b.createRadialGradient(X(x), X(z), 0, X(x), X(z), r); q.addColorStop(0, 'rgba(255,0,0,.95)'); q.addColorStop(.10, 'rgba(255,0,0,.72)'); q.addColorStop(.34, 'rgba(255,0,0,.27)'); q.addColorStop(1, 'rgba(255,0,0,0)'); b.fillStyle = q; b.fillRect(X(x) - r, X(z) - r, r * 2, r * 2); }
    /* windows: each throws its own shape, with the cross of its frame, a few steps out over the snow */
    for (const h of village.houses) {
      const o = LA.styles[h.k]; b.save(); b.translate(X(h.x), X(h.z)); b.rotate(-h.ry); b.scale(one, one); b.filter = `blur(${(.13 * one).toFixed(2)}px)`;
      const beam = (x, z, a, w = 1) => { b.save(); b.translate(x, z); b.rotate(-a); const q = b.createLinearGradient(0, .3, 0, 5.2); q.addColorStop(0, 'rgba(0,255,0,.92)'); q.addColorStop(.35, 'rgba(0,255,0,.55)'); q.addColorStop(1, 'rgba(0,255,0,0)'); b.fillStyle = q; for (const s of [-1, 1]) { b.beginPath(); b.moveTo(s * .05, .3); b.lineTo(s * .40 * w, .3); b.lineTo(s * 1.25 * w, 5.2); b.lineTo(s * .14, 5.2); b.fill(); } b.restore(); };
      for (const s of [-1, 1]) { for (const e of [-1, 1]) beam(e * o.w * .31, s * o.d / 2, s > 0 ? 0 : Math.PI); for (const e of [-1, 1]) beam(s * o.w / 2, e * o.d * .26, s * Math.PI / 2); } b.restore();
    } b.filter = 'none';
    /* ruts of many sleighs along the lane, and prints from door to door */
    b.strokeStyle = 'rgba(0,0,255,.62)'; b.lineCap = 'round'; for (const [off, ph, w] of [[-.55, 0, .16], [.55, 0, .16], [-1.5, 1.7, .13], [-.5, 1.7, .13], [.7, 3.1, .12], [1.7, 3.1, .12]]) { b.lineWidth = Math.max(1, w * one); b.beginPath(); for (let i = 0; i <= 900; i++) { const p = course.at(i / 900 * L), q = Math.sin(i / 3 * .35) * 3 + off + Math.sin(i * .031 + ph) * .7; b[i ? 'lineTo' : 'moveTo'](X(p.x + p.rx * q), X(p.z + p.rz * q)); } b.stroke(); }
    b.fillStyle = 'rgba(0,0,255,.85)'; const step_ = (x, z, a, s) => { b.beginPath(); b.ellipse(X(x + Math.cos(a) * s * .17), X(z - Math.sin(a) * s * .17), .10 * one + .35, .19 * one + .3, -a, 0, TAU); b.fill(); }, walk = P => { let s = 1; for (let i = 1; i < P.length; i++) { const A = P[i - 1], B = P[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[0] - A[0], B[1] - A[1]); for (let d = 0; d < l; d += .62) { step_(A[0] + (B[0] - A[0]) * d / l, A[1] + (B[1] - A[1]) * d / l, a, s = -s); } } };
    const bow = (x0, z0, x1, z1, k) => { const P = [], dx = x1 - x0, dz = z1 - z0; for (let i = 0; i <= 10; i++) { const t = i / 10, w = Math.sin(t * Math.PI) * k + Math.sin(t * 9) * .25; P.push([x0 + dx * t - dz * .1 * w, z0 + dz * t + dx * .1 * w]); } return P; };
    for (const h of village.houses) { const o = LA.styles[h.k], c = Math.cos(h.ry), q = Math.sin(h.ry), D = o.d / 2 + .9, dx = h.x + q * D, dz = h.z + c * D, p = course.at(h.s + R(-6, 6)); walk(bow(dx, dz, p.x, p.z, R(-1, 1))); const n = village.houses[(h.i + 1) % village.houses.length]; if (Math.hypot(n.x - h.x, n.z - h.z) < 26) { const e = n.ry, E = LA.styles[n.k].d / 2 + .9; walk(bow(dx, dz, n.x + Math.sin(e) * E, n.z + Math.cos(e) * E, R(-1.4, 1.4))); } walk(bow(h.x + c * o.w, h.z - q * o.w, h.x + c * (o.w + R(5, 11)) + q * R(-6, 6), h.z - q * (o.w + R(5, 11)) + c * R(-6, 6), R(-1, 1))); }
    LA.draw = (f) => f(a, b, X, one);
    const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.flipY = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = rich() ? 8 : 2; return t; }; Lu.uVA.value = tex(cA); Lu.uVB.value = tex(cB);
  }

  /* --- walls, roofs, windows and trees in their own colours, by moonlight and lamplight --- */
  const vc = (o = {}) => ({ vertexColors: true, ...o }), low_ = 'exp(-max(vWP.y - .4, 0.) * .42)';
  function paints() {
    const P = LA.mat = {}, lam = (o, p) => painted(new T.MeshLambertMaterial(vc(o)), { uniforms: Lu, hue: .03, tint: .01, sat: .08, ...p, fHead: GL_SNOW + (p.fHead || '') });
    const warm = k => `outgoingLight += diffuseColor.rgb * vkLwarm(vWP.xz + vWN.xz * .9) * ${low_} * ${k};`;
    P.wall = lam({}, { snow: .95, rim: .10, fColor: '{ float n_ = texture2D(uNoise, vec2(vWP.x + vWP.z, vWP.y) * .55).g, m_ = texture2D(uNoise, vec2(vWP.x - vWP.z, vWP.y * .5) * 2.1).b; diffuseColor.rgb *= (.74 + .52 * n_) * (.86 + .28 * m_) * 1.35; }', fGlow: warm('1.9') });
    P.snow = lam({}, { rim: .16, fHead: ' vec2 gL_ = vec2(0.);', fColor: '{ vec3 a_ = texture2D(uSN, vWP.xz / 5.1 + vWP.y * .07).rgb, b_ = texture2D(uSN, vWP.zx / 15.7).rgb; gL_ = (a_.rg - .5) * .9 + (b_.gr - .5) * .8; diffuseColor.rgb = mix(vec3(.40, .49, .72), vec3(.80, .88, 1.), smoothstep(.25, .66, a_.b * .55 + b_.b * .45)) * mix(.75, 1., diffuseColor.b); }', fNormal: 'normal = normalize(normal - mat3(viewMatrix) * vec3(gL_.x, 0., gL_.y));',
      fGlow: `{ vec3 N_ = normalize(vWN - vec3(gL_.x, 0., gL_.y)); outgoingLight += diffuseColor.rgb * vkLaur(N_, vWP.xz) * .40; outgoingLight += vec3(.85, .95, 1.2) * vkLspk(vWP.xz + vWP.y, vd_) * 1.5; ${warm('1.2')} }` });
    /* a window: panes with a curtain, a candle somewhere behind. Asleep, some houses keep one small light */
    P.pane = lam({}, { vHead: 'attribute float aLit; varying float vLit; varying vec3 vPw;', vBody: '{ vPw = vec3(uv, 0.); float id_ = 0.;\n#ifdef USE_INSTANCING\nid_ = fract(sin(dot(floor(instanceMatrix[3].xz * 3.), vec2(12.9898, 78.233)) + floor(position.x * 1.7) * 3.1 + floor(position.z * 1.7) * 5.3 + floor(position.y) * 7.7) * 4375.5);\n#endif\nvLit = max(aLit, step(.52, id_) * (.16 + .30 * fract(id_ * 7.))); vPw.z = id_; }', fHead: ' varying float vLit; varying vec3 vPw;', rim: 0, sat: 0,
      fGlow: 'float cu_ = smoothstep(.34, .46, abs(vPw.x - .5) + .10 * sin(vPw.y * 9.)), fl_ = .90 + .10 * sin(uTime * (4. + 3. * vPw.z) + vPw.z * 40.); vec2 cd_ = (vPw.xy - vec2(.5, .26)) * vec2(1., 1.25); float gw_ = exp(-dot(cd_, cd_) * 7.); vec3 in_ = mix(vec3(1.5, .62, .14), vec3(3.1, 1.9, .72), gw_) * mix(1., .52, cu_) * fl_; outgoingLight = mix(vec3(.018, .030, .075) + vec3(.05, .09, .16) * pow(1. - abs(dot(n_, vd_)), 2.), in_, clamp(vLit, 0., 1.));' });
    const LN = 'normal = normalize(normalize(vNormal) + (tbn[0] * mapN.x + tbn[1] * mapN.y) * 1.);';
    P.fir = painted(new T.MeshLambertMaterial(vc({ map: TX.fir, normalMap: TX.fir_n, side: T.DoubleSide })), { leafy: 1, fNormal: LN, snow: .96, sway: 1, rim: .10, hue: .03, tint: .01, sat: .05, uniforms: Lu, fHead: GL_SNOW, fColor: 'diffuseColor.rgb *= vec3(.80, 1.02, .98);', fGlow: `outgoingLight += diffuseColor.rgb * (vkLaur(n_, vWP.xz) * .35 + vkLwarm(vWP.xz) * ${low_} * 1.4);` });
    P.bark = lam({ map: TX.bark, bumpMap: TX.bark, bumpScale: 2.5 }, { snow: .8, sway: .3, rim: .1 });
    P.glow = painted(new T.MeshLambertMaterial(vc()), { rim: 0, fGlow: 'outgoingLight = diffuseColor.rgb * (.94 + .06 * sin(uTime * 6. + vWP.x * 2.));', hue: 0, tint: 0, sat: 0, wave: 0 });
  }
  function swap() {
    const P = LA.mat, to = new Map([[M.vwall, P.wall], [M.vroof, P.snow], [M.pane, P.pane], [M.fir, P.fir], [M.bark, P.bark], [M.glow, P.glow]]);
    village.scene.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && to.has(o.material)) o.material = to.get(o.material); });
  }

  LA.styles = [{ w: 4.6, d: 5.6, h: 2.7, r: 3.5 }, { w: 5, d: 5, h: 2.5, r: 3.9 }, { w: 4.3, d: 6.2, h: 3.1, r: 3.2 }, { w: 4.8, d: 5.2, h: 2.8, r: 3.6 }];
  LA.load = () => {
    const t0 = performance.now(), keep = seed, g = village.ground, probe = { uniforms: {}, vertexShader: '#include <common>', fragmentShader: '#include <common>' }; g.material.onBeforeCompile(probe); Lu.uSN.value = snowTile(); const t1 = performance.now(); maps(probe.uniforms.uVM.value.image); const t2 = performance.now(); paints(); g.material = LA.ground(); swap();
    LA.took = [t1 - t0, t2 - t1, performance.now() - t2].map(Math.round); seed = keep;
  };
}

/* ---------- The forest from inside, for a headset on its own (tiers mid and low) ----------
   The game's own lists of trees, stones and bushes are sorted anew every few steps and every fifteen degrees the head turns: near
   the eyes the full shape, farther off a light one, nothing behind him. All far firs share one shape and one draw, whatever their
   kind. Shadows come from the light shapes, and only from what stands near. */
const VkLite = { on: false, list: null, far: null, key: '', scene: null };
/* a crown far off: every second bough, flat and wider; the dark mass inside stays */
function vkFarFir(g) {
  const P = g.attributes.position, c = VR.recast(g), at = i => V(P.getX(i), P.getY(i), P.getZ(i)); let j = 0;
  for (const p of VR.pieces(g)) { const n = p.length;
    if (n === 9 || n === 12) { if (j++ % 2) continue; const [a, m, d] = [p[0], p[1], p[2]], [b, , e] = [p[n - 3], p[n - 2], p[n - 1]], w = (i, k, s) => at(i).sub(at(k)).multiplyScalar(s).add(at(k)), q = at(b).add(at(e)).multiplyScalar(.5), bw = at(b).sub(q).multiplyScalar(1.55).add(q), ew = at(e).sub(q).multiplyScalar(1.55).add(q), k = [c.add(a, w(a, m, 1.55)), c.add(b, bw), c.add(e, ew), c.add(d, w(d, m, 1.55))]; c.tri(k[0], k[1], k[3]); c.tri(k[1], k[2], k[3]); }
    else if (n === 4) { const k = p.map(i => c.add(i)); c.tri(k[0], k[2], k[1]); c.tri(k[2], k[3], k[1]); }
    else { const h = n / 2, step = 1, k = p.map(i => c.add(i)); for (let i = 0; i + 1 < h; i += step) { c.tri(k[i], k[h + i], k[i + 1]); c.tri(k[h + i], k[h + i + 1], k[i + 1]); } } }
  return c.done();
}
/* a stem or a branch far off: three sides, few joints */
function vkFarWood(g, rings) {
  const c = VR.recast(g); for (const p of VR.pieces(g)) { const spec = rings[p.length]; if (!spec) continue; const [per, take, side] = spec, K_ = take.map(r => side.map(s => c.add(p[r * per + s]))); for (let r = 0; r + 1 < K_.length; r++) for (let s = 0; s + 1 < side.length; s++) { c.tri(K_[r][s], K_[r + 1][s], K_[r][s + 1]); c.tri(K_[r + 1][s], K_[r + 1][s + 1], K_[r][s + 1]); } } return c.done();
}
function vkFarTwigs(g) { const P = g.attributes.position, c = VR.recast(g); VR.pieces(g).forEach((p, j) => { if (j % 2) return; const m = V(); p.forEach(i => m.add(V(P.getX(i), P.getY(i), P.getZ(i)))); m.multiplyScalar(1 / p.length); const k = p.map(i => c.add(i, V(P.getX(i), P.getY(i), P.getZ(i)).sub(m).multiplyScalar(1.45).add(m))); c.tri(k[0], k[2], k[1]); c.tri(k[2], k[3], k[1]); }); return c.done(); }
function vkLiteMake() {
  const sc = forest.scene, F = forest.sets, max = 420, L = VkLite, crowd = (name, geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.name = name; m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.userData.vkR = -1; m.userData.lite = 1; sc.add(m); return m; };
  const of = (k, mat) => F[k].find(m => m.material === mat), firG = vkFarFir(of('sprA', M.fir).geometry), twigG = vkFarTwigs(of('birchA', M.twig).geometry), birchG = vkFarWood(of('birchA', M.birch).geometry, { 88: [8, [0, 3, 10], [0, 2, 5, 7]], 25: [5, [0, 4], [0, 1, 3, 4]] }), stemG = vkFarWood(of('sprA', M.bark).geometry, { 18: [9, [0, 1], [0, 3, 6, 8]] });
  L.far = { fir: crowd('far firs, light', firG, M.fir, max), stem: crowd('far stems', stemG, M.bark, max), birch: crowd('far birches', birchG, M.birch, 120), twig: crowd('far twigs', twigG, M.twig, 120) };
  L.shade = { fir: crowd('fir shade', firG, M.fir, 60), twig: crowd('twig shade', twigG, M.twig, 60), birch: crowd('birch shade', birchG, M.birch, 60) }; for (const k in L.shade) { const m = L.shade[k]; m.castShadow = true; m.layers.set(10); }
  /* what is not a tree. near: full shape up to here. cell: grid for the light shape. end: not drawn beyond. shade: throws a shadow up to here */
  const spec = t => { const g = t.src.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3, m = t.src.material, r = t.r; if (m === M.fir) return { near: 9, geo: 'fir', end: 40, shade: 0 }; if (m === M.plant) return { end: n > 6 ? 21 : 16, shade: n > 6 ? 9 : 0 }; if (m === M.holly) return { end: 24, shade: 10 }; if (m === M.berry) return { near: 7, cell: .13, end: 18 }; if (m === M.stone) return { near: 8, cell: .62, end: 44, shade: 12 }; if (m === M.drift) return { near: 7, cell: .5, end: 44 }; if (m === M.agaricS) return { near: 5, cell: .17, end: 26, shade: 7 }; if (m === M.bauble) return { near: 7, cell: r * .75, end: 40 }; if (m === M.antler) return { near: 9, cell: .10, end: 60, shade: 16 }; if (m === M.deer) return { near: 11, cell: .11, end: 60, shade: 16 }; if (n > 300) return { near: 9, cell: r * .28, end: 50, shade: 14 }; return { end: 60, shade: 14 }; };
  const kind = new Map(); for (const k in F) for (const m of F[k]) kind.set(m, k); const H = { sprA: 5.8, sprB: 4.6, keep: 4, giant: 10.5, birchA: 6.2, birchB: 5.2 };
  L.list = vkInst.filter(t => t.src.parent === sc || t.m.parent === sc).map(t => { const k = kind.get(t.src), o = { t, k, h: k ? H[k] : 0 }; if (k) { const m = t.src.material; o.part = m === M.fir ? 'fir' : m === M.bark ? 'stem' : m === M.birch ? 'birch' : 'twig'; o.f = k[0] === 'b' ? H[k] / H.birchA : H[k] / H.sprA; o.near = 13; } else { Object.assign(o, spec(t)); if (o.geo === 'fir') { o.part = 'fir'; o.f = 1.5 / H.sprA; } } o.cast = t.m.castShadow; return o; });
  for (const o of L.list) if (!o.part && o.cell) { const g = VR.fewer(o.t.src.geometry, o.cell), a = (g.index.count) / 3, s = o.t.src, b = (s.geometry.index ? s.geometry.index.count : s.geometry.attributes.position.count) / 3; if (a > b * .62 || a < 4) { o.near = o.cell = 0; continue; } o.own = []; for (const [q, P] of o.t.own) { const B = new T.InstancedBufferAttribute(new Float32Array(P.count * P.itemSize), P.itemSize); B.setUsage(T.DynamicDrawUsage); g.setAttribute(q, B); o.own.push([q, P, B]); } const m = o.low = crowd(s.name + ' light', g, s.material, s.instanceMatrix.count); m.renderOrder = s.renderOrder; if (s.instanceColor) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(s.instanceMatrix.count * 3), 3); }
}
/* single things (presents, robins, reindeer): the small ones far off and all of them behind him are not drawn. In a headset's own budget that is a third of all draws */
{ const out0 = vkOutside, put = (m, d) => { d.vkWas = d.vkOff; m.traverse(q => { if (!q.isMesh) return; if (q.userData.vkL === undefined) q.userData.vkL = q.layers.mask; if (q.userData.vkL !== 1 << 9) q.layers.mask = d.vkHid || d.vkOff ? 1 << 9 : q.userData.vkL; }); };
  vkOutside = function (o, scene) { out0(o, scene); const L = VkLite, sc = forest.scene; if (!L.on) { if (L.hid) { L.hid = false; for (const m of sc.children) if (m.userData.vkHid) { m.userData.vkHid = false; put(m, m.userData); } } return; } L.hid = true; const e = VR.me.eye, fx = -Math.sin(VR.me.yaw), fz = -Math.cos(VR.me.yaw);
    for (const m of sc.children) { const d = m.userData; if (!(d.vkR > 0)) continue; const x = m.position.x - e.x, z = m.position.z - e.z, l = Math.hypot(x, z), r = d.vkR, hid = l > 13 + 15 * r || (l > 6 + r && x * fx + z * fz < .22 * l - r - 1); if (hid !== !!d.vkHid || d.vkOff !== d.vkWas) { d.vkHid = hid; put(m, d); } } }; }
/* the flat page's list is walked once; every thing in it goes to the near list, to the far one, or nowhere */
function vkLite(o, scene) {
  const L = VkLite, want = VR.light() && VR.im && scene === forest.scene; if (!want) { if (L.on) { L.on = false; L.key = ''; for (const k in L.far) L.far[k].visible = false; for (const k in L.shade) L.shade[k].visible = false; for (const q of L.list) { if (q.low) q.low.visible = false; q.t.key = ''; q.t.m.castShadow = q.cast; } } return false; }
  if (!L.list) vkLiteMake(); if (!L.on) { L.on = true; L.key = ''; for (const q of L.list) q.t.m.castShadow = false; }
  const e = VR.me.eye, back = Math.round(VR.me.yaw / .2618), bx = -Math.sin(back * .2618), bz = -Math.cos(back * .2618), ex = Math.round(e.x / 2.5) * 2.5, ez = Math.round(e.z / 2.5) * 2.5, ey = Math.max(0, e.y - 2.4), key = [ex, ez, Math.round(ey), back].join(), hx = K.x, hz = K.z; let ver = 0; for (const q of L.list) { const a = q.t.src; q.ver = a.instanceMatrix.version + (a.instanceColor ? a.instanceColor.version * 1e7 : 0) + a.count * 1e9 + (a.visible ? 0 : .5); for (const w of q.t.own) q.ver += w[1].version * 1e4; if (q.part) ver += q.ver; }
  const moved = key !== L.key, trees = moved || ver !== L.ver; L.key = key; L.ver = ver; const N = L.N || (L.N = { fir: 0, stem: 0, birch: 0, twig: 0 }), S = L.S || (L.S = { fir: 0, twig: 0, birch: 0 }); if (trees) { for (const k in N) N[k] = 0; for (const k in S) S[k] = 0; }
  const copy = (B, n, A, j, f) => { const q = n * 16; for (let i = 0; i < 12; i++) B[q + i] = A[j + i] * f; B[q + 3] = B[q + 7] = B[q + 11] = 0; B[q + 12] = A[j + 12]; B[q + 13] = A[j + 13]; B[q + 14] = A[j + 14]; B[q + 15] = 1; };
  for (const q of L.list) {
    const t = q.t, a = t.src; if (q.part ? !trees : !moved && q.was === q.ver) continue; q.was = q.ver; let p = a.parent, on = a.visible; while (p && on && p !== scene) { on = p.visible; p = p.parent; } on = on && p === scene; let n = 0, m = 0, sh = 0; const A = a.instanceMatrix.array, B = t.m.instanceMatrix.array, C = a.instanceColor && a.instanceColor.array, D = C && t.m.instanceColor.array, low = q.low, B2 = low && low.instanceMatrix.array, D2 = low && C && low.instanceColor.array, end = q.end || 99, near = q.near ? q.near * q.near : 1e9;
    if (on) for (let i = 0; i < a.count; i++) {
      const j = i * 16, k = Math.max(Math.abs(A[j]) + Math.abs(A[j + 1]) + Math.abs(A[j + 2]), Math.abs(A[j + 4]) + Math.abs(A[j + 5]) + Math.abs(A[j + 6])); if (k < 1e-4) continue; const x = A[j + 12] - ex, z = A[j + 14] - ez, d2 = x * x + z * z + ey * ey, r = t.r * k, d = Math.sqrt(d2), behind = x * bx + z * bz < .24 * d - 5 - r;
      if (q.part && q.part !== 'stem') { const X = A[j + 12] - hx, Z = A[j + 14] - hz, W = L.shade[q.part]; if (X * X + Z * Z < 210 && S[q.part] < 60) copy(W.instanceMatrix.array, S[q.part]++, A, j, q.f); }
      if (behind || d > end + r) continue;
      if (d2 < near) { const w = n * 16; for (let f = 0; f < 16; f++) B[w + f] = A[j + f]; if (C) { D[n * 3] = C[i * 3]; D[n * 3 + 1] = C[i * 3 + 1]; D[n * 3 + 2] = C[i * 3 + 2]; } for (const [, P, Q] of t.own) { const s = P.itemSize; for (let f = 0; f < s; f++) Q.array[n * s + f] = P.array[i * s + f]; } n++; }
      else if (q.part) { const F_ = L.far[q.part]; if (N[q.part] < F_.instanceMatrix.count) copy(F_.instanceMatrix.array, N[q.part]++, A, j, q.f); }
      else if (low) { const w = m * 16; for (let f = 0; f < 16; f++) B2[w + f] = A[j + f]; if (C) { D2[m * 3] = C[i * 3]; D2[m * 3 + 1] = C[i * 3 + 1]; D2[m * 3 + 2] = C[i * 3 + 2]; } for (const [, P, Q] of q.own) { const s = P.itemSize; for (let f = 0; f < s; f++) Q.array[m * s + f] = P.array[i * s + f]; } m++; }
      if (!q.part && q.shade && !sh) { const X = A[j + 12] - hx, Z = A[j + 14] - hz; if (X * X + Z * Z < q.shade * q.shade) sh = 1; }
    }
    t.key = ''; t.m.count = n; t.m.visible = n > 0; t.m.castShadow = !!(sh && q.cast && !q.part); if (n) { vkUp(t.m.instanceMatrix, n); if (C) vkUp(t.m.instanceColor, n); for (const w of t.own) vkUp(w[2], n); }
    if (low) { low.count = m; low.visible = m > 0; if (m) { vkUp(low.instanceMatrix, m); if (C) vkUp(low.instanceColor, m); for (const w of q.own) vkUp(w[2], m); } }
  }
  if (trees) {
    /* the ring of firs that first person sets behind the last trees joins the far ones */
    if (!L.ring) for (const m of scene.children) if (m.name === 'far firs') { if (m.material === M.fir) { L.ring = new Float32Array(m.instanceMatrix.array); } } for (const m of scene.children) if (m.name === 'far firs' && !m.userData.lite) m.visible = false;
    if (L.ring) { const A = L.ring, F_ = L.far.fir, f = 10.5 / 5.8; for (let j = 0; j < A.length; j += 16) { const x = A[j + 12] - ex, z = A[j + 14] - ez; if (x * bx + z * bz < .24 * Math.hypot(x, z) - 8 || N.fir >= F_.instanceMatrix.count) continue; copy(F_.instanceMatrix.array, N.fir++, A, j, f); } }
    for (const k in L.far) { const m = L.far[k]; m.count = N[k]; m.visible = N[k] > 0; if (N[k]) vkUp(m.instanceMatrix, N[k]); } for (const k in L.shade) { const m = L.shade[k]; m.count = S[k]; m.visible = S[k] > 0; if (S[k]) vkUp(m.instanceMatrix, S[k]); }
  }
  return true;
}

/* ---------- The sky over the valley, and the air he flies through ----------
   Beside the chest the sky is a picture in the lid. For someone who is out there it has depth: the curtains of the aurora hang in the
   world as cloth of light, at different distances, the stars are single points, the banks of cloud are made of many soft balls that
   the moon lights from its side. Nothing in here flashes, and nothing bright comes near his face. */
const vkAN = (h, m, l) => VR.tier.id === 'high' ? h : VR.tier.id === 'mid' ? m : l, vkAFlat = m => { m.userData.vr = { cut: false, grade: false, grow: false }; return m; };
const vkAFd = { value: 0 }, vkAK = { value: 0 }, vkAMoonTex = { value: null }, vkASets = {};
/* display colours, for things that are not graded with the rest: they add light, and light must not be curved twice */
const VK_A_HEAD = SMALL_GLSL + 'uniform sampler2D uNoise; uniform float uFd;\n';
const vkAU = o => smallU({ uFd: vkAFd, ...o });

/* --- the moon: seas, craters and rays, painted once --- */
function vkAMoon() {
  const keep = seed, N = vkAN(1024, 512, 512), q = R; seed = 77.7; const t = canvasTex(N, N, (g, w) => {
    const c = w / 2, spot = (x, y, r, col, a) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${col},${a})`); s.addColorStop(.62, `rgba(${col},${a * .72})`); s.addColorStop(1, `rgba(${col},0)`); g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    g.fillStyle = 'rgb(232,222,196)'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) spot(q(0, w), q(0, w), q(.02, .12) * w, i % 2 ? '255,246,222' : '196,184,160', .16);
    for (const [x, y, r] of [[-.34, -.38, .30], [-.08, -.44, .20], [.16, -.30, .22], [.34, -.12, .20], [.42, .10, .15], [-.52, -.02, .30], [-.44, .26, .24], [-.18, .10, .20], [-.10, .38, .16], [.60, -.30, .10]]) for (let i = 0; i < 9; i++) spot(c + (x + q(-.09, .09)) * c, c + (y + q(-.09, .09)) * c, r * c * q(.55, 1), '104,102,112', .22);
    /* rays of the young craters, then craters: a lit rim on one side, shade on the other */
    for (const [x, y, n, L] of [[-.10, .68, 26, .95], [-.38, -.08, 16, .42], [.46, -.44, 12, .34]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + q(-.1, .1), l = L * c * q(.4, 1), X = c + x * c, Y = c + y * c, s = g.createLinearGradient(X, Y, X + Math.cos(a) * l, Y + Math.sin(a) * l); s.addColorStop(0, 'rgba(255,250,232,.42)'); s.addColorStop(1, 'rgba(255,250,232,0)'); g.strokeStyle = s; g.lineWidth = w * q(.002, .010); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); }
    const crater = (x, y, r) => { spot(x, y, r * 1.05, '150,142,126', .5); g.lineWidth = Math.max(.8, r * .24); g.strokeStyle = 'rgba(255,252,238,.75)'; g.beginPath(); g.arc(x, y, r, 2.4, 5.2); g.stroke(); g.strokeStyle = 'rgba(92,86,82,.62)'; g.beginPath(); g.arc(x, y, r * .92, 5.6, 8.4); g.stroke(); if (r > w * .010) spot(x - r * .1, y - r * .1, r * .22, '244,236,214', .7); };
    for (let i = 0; i < N * .62; i++) { const a = q(0, TAU), d = Math.sqrt(q(0, 1)) * c, r = w * (.0022 + .017 * Math.pow(q(0, 1), 5)); crater(c + Math.cos(a) * d, c + Math.sin(a) * d * (i % 3 ? 1 : .8) + (i % 3 ? 0 : c * .18), r); } crater(c - .10 * c, c + .68 * c, w * .024); crater(c - .38 * c, c - .08 * c, w * .020); crater(c + .46 * c, c - .44 * c, w * .014);
  }, { clamp: true }); seed = keep; vkAMoonTex.value = t; VR.squeeze && VR.squeeze(t); return t;
}

/* --- the background: four pictures looked up at the most, for it fills half of what he sees --- */
const VK_A_SKY = `vec2 uv = n.xz / (h + .28); float n1 = texture2D(uNoise, uv * vec2(.10, .15) + uTime * .0012).g, n2 = texture2D(uNoise, uv * vec2(.17, .52) + n1 * .06 - uTime * .0009).b; float cl = n1 * .6 + n2 * .4;
        c += vec3(.26, .12, .045) * (1. - night) * smoothstep(.45, .75, cl) * smoothstep(-.02, .1, n.y);
        float kA = smoothstep(.3, 1., uTrip) * night, md = 1. - dot(n, uMoon); vec3 mx = normalize(cross(vec3(0., 1., 0.), uMoon)), my = cross(uMoon, mx); vec2 mp = vec2(dot(n, mx), dot(n, my)) / sqrt(2. * uMoonS); float lod = log2(max(length(fwidth(mp)) * 360., 1.));
        if (night > .002) {
          c = mix(c, mix(vec3(.030, .060, .165), vec3(.0035, .0065, .026), smoothstep(-.02, .62, n.y)), night);
          float gl = exp(-md * 9.) * .45 + exp(-max(md - uMoonS, 0.) / (uMoonS * .55 + .0016)) , b = dot(n, uMw), al = dot(n, uMa), low = smoothstep(.02, .30, n.y);
          /* the Milky Way, with its lanes of dust */
          vec4 w = texture2D(uNoise, vec2(al * .46 + .17, b * .82 + .31)); float bd = exp(-b * b * 11.), co = exp(-b * b * 60.), du = smoothstep(.42, .66, w.g * .62 + w.b * .44) * exp(-b * b * 34.);
          c += mix(vec3(.30, .38, .66), vec3(.80, .62, .52), co * .8) * (bd * (.20 + .95 * w.b * w.b) + co * .35) * (1. - .82 * du) * .24 * low * night * (1. - min(gl, .85));
          /* high thin cloud: the moon shines through it, the aurora tints it from below */
          float ci = smoothstep(.50, .80, n1 * .45 + n2 * .55) * smoothstep(-.01, .16, n.y) * smoothstep(1., .55, n.y); vec3 cc = vec3(.022, .034, .080) + vec3(.62, .66, .82) * (pow(max(1. - md, 0.), 26.) * .55 + pow(max(1. - md, 0.), 5.) * .045) + vec3(.010, .034, .034) * kA * (.4 + n1); c = mix(c, cc, ci * .50 * night);
          c += vec3(.46, .52, .72) * gl * .30 * night * step(uMoonS, md) + vec3(.30, .34, .46) * smoothstep(.012, 0., abs(sqrt(md) - sqrt(.0761 + uMoonS))) * .035 * night;
        }
        if (uInk > .01) { /* the picture in the lid: stars and two sheets of light, painted */
          float st = texture2D(uNoise, uv * 1.7).r; c += step(.9955, st) * night * smoothstep(.03, .25, h) * (1.1 + .3 * sin(uTime * 2. + st * 900.)) * vec3(.9, .95, 1.1) * uInk;
          for (int i = 0; i < 2; i++) { float k = float(i), a = atan(n.x, n.z) + k * 2.1, wv = .11 * sin(a * 2.3 + uTime * .05 + k) + .05 * sin(a * 6.1 - uTime * .08), e0 = .13 + .10 * k + wv, x = a * (2.2 + k) + 1.1 * sin(a * 5. + uTime * .06 + k * 2.) * .3, v = (n.y - e0) / (.62 - .1 * k); vec4 q = texture2D(uNoise, vec2(x * .34 + k * .37, uTime * .006 + k * .3)); float ra = smoothstep(.26, .80, q.b), br = smoothstep(.34, .62, q.g);
            float I = smoothstep(0., .03 + .05 * ra, v) * exp(-max(v, 0.) * mix(6., 2.1, ra)) * smoothstep(1.2, .5, v) * (.2 + 1.2 * ra) * br; vec3 cu = mix(mix(vec3(.06, .82, .34), vec3(.07, .46, .78), smoothstep(.03, .28, v)), vec3(.46, .13, .86), smoothstep(.18, .62, v)); c += mix(cu, cu * .35 + pal(x * .16 + v * .5 + uTime * .02), .42 * uTrip * uGent) * I * kA * .85 * uInk; }
        }
        if (md < uMoonS * 1.01) { float rr = dot(mp, mp); vec3 mc = textureLod(uMoonT, mp * .492 + .5, lod).rgb; mc = mc * mc * (1.16 - .42 * rr) * vec3(1.02, 1., .95); c = mix(c, mc, smoothstep(uMoonS, uMoonS * .985, md) * night); }
        c *= 1. + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .05;
        `;
const vkAInk = { value: 1 }, vkAMw = V(.42, .62, .66).normalize(), vkAMa = V(.8, -.55, .02).normalize();
{ const mk0 = vkMakeSky; vkMakeSky = () => {
  mk0(); vkAMoon(); let f = vkSky.fragmentShader; const a = f.indexOf('vec2 uv = n.xz / (h + .28);'), b = f.indexOf('c = vkLand(c, n'); if (a < 0 || b < 0) { console.warn('VR: the sky was not found'); return; }
  f = f.slice(0, a) + VK_A_SKY + f.slice(b); f = f.replace('if (uSink > .6) return c;', 'if (uSink > .6 || n.y + uSink > .39) return c;').replace('varying vec3 d;', 'varying vec3 d; uniform vec3 uMw, uMa; uniform sampler2D uMoonT; uniform float uInk;'); vkSky.fragmentShader = f; Object.assign(vkSky.uniforms, { uMw: { value: vkAMw }, uMa: { value: vkAMa }, uMoonT: vkAMoonTex, uInk: vkAInk });
}; }

/* what the painted mountains hide, for things that hang behind them */
const VK_A_RIDGE = `float vkTri(float x){ return 1. - abs(fract(x) * 2. - 1.); }
float vkRidge(float a){ float n = textureLod(uNoise, vec2(a * .13, .21), 0.).g; return .035 + .150 * vkTri(a * .83 + .31 + n * .5) * (.55 + .7 * n) + .070 * vkTri(a * 1.91 + .67) + .034 * vkTri(a * 4.3 + .13 + n) + .013 * vkTri(a * 10.7); }
float vkOver(vec3 n){ float a = atan(n.x, -n.z), h = uVil > .5 ? max(vkRidge(a + 3.1) * 1.08, vkRidge(a * 1.4 + 5.4) * .64) : .15; return uSink > .6 ? 1. : smoothstep(h, h + .02, n.y + uSink); }
`;

/* --- the stars: one point each, thicker toward the Milky Way --- */
function vkAStars() {
  const n = vkAN(4200, 1500, 700), P = new Float32Array(n * 3), S = new Float32Array(n * 4), v = V(); let i = 0, guard = 0;
  while (i < n && guard++ < n * 40) { v.set(MR(-1, 1), MR(-1, 1), MR(-1, 1)); const l = v.length(); if (l > 1 || l < .1) continue; v.divideScalar(l); if (v.y < -.34) continue; const b = v.dot(vkAMw); if (Math.random() > .34 + .66 * Math.exp(-b * b * 13)) continue; v.toArray(P, i * 3); const m = Math.pow(Math.random(), 7); S.set([mix(1.7, 6.4, m) , mix(.22, 1, Math.pow(Math.random(), 2.2) * .55 + m * .6), Math.random(), Math.random()], i * 4); i++; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aS', new T.BufferAttribute(S, 4)); const px = { value: 1000 };
  const m = vkAFlat(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: vkAU({ uPx: px, uMoon: Sky.u.uMoon, uMoonS: Sky.u.uMoonS, uSnow: U.uSnow, uVil: vkSky.uniforms.uVil, uSink: vkSky.uniforms.uSink }), vertexShader: VK_A_HEAD + 'attribute vec4 aS; uniform vec3 uMoon; uniform float uPx, uMoonS, uSnow, uVil, uSink; varying vec4 vC;\n' + VK_A_RIDGE + `
    void main(){ vec3 n = position; float md = 1. - dot(n, uMoon), k = smoothstep(.6, 1., uSnow) * vkOver(n) * smoothstep(uMoonS * 1.02, uMoonS * 1.02 + .02, md) * (1. - .6 * exp(-md * 9.)) * smoothstep(-.02, .20, n.y + uSink) * (1. - uFd); vec3 c = aS.w < .22 ? vec3(1., .80, .60) : aS.w < .48 ? vec3(1., .95, .86) : vec3(.74, .85, 1.); c = mix(c, .35 + pal(aS.w * 3. + uTime * .01), .28 * uTrip * uGent);
      vC = vec4(c * aS.y * k * (.86 + .14 * sin(uTime * (.7 + aS.z * 1.7) + aS.z * 60.)), aS.x); gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + n * 1300., 1.); gl_PointSize = max(aS.x * uPx * .00062, 1.6); if (k < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: 'varying vec4 vC; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float d = dot(p, p), a = exp(-d * 4.6) - .01, f = vC.w > 4.2 ? .5 * exp(-abs(p.x) * 9.) * exp(-abs(p.y) * 2.6) + .5 * exp(-abs(p.y) * 9.) * exp(-abs(p.x) * 2.6) : 0.; gl_FragColor = vec4(vC.rgb * max(a + f * .7, 0.) * step(d, 1.), 1.); }' }));
  const mk = () => { const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = -26; o.userData.vkR = -1; o.visible = false; return o; }; const o = [mk(), mk()]; o[0].px = px; return o;
}

/* --- the aurora: long cloths of light in the world. s runs along the hem, v from the hem up. The folds bend over themselves --- */
function vkACloth(list) {
  const rows = vkAN(7, 5, 4), nv = list.reduce((a, l) => a + (l.n + 1) * (rows + 1), 0), A = new Float32Array(nv * 4), B = new Float32Array(nv * 4), C = new Float32Array(nv * 4), ix = []; let k = 0;
  for (const l of list) { let s = 0, px = 0, pz = 0; const base = k; for (let i = 0; i <= l.n; i++) { const t = i / l.n, a = mix(l.a0, l.a1, t), r = l.r * (1 + .07 * Math.sin(a * 3 + l.k)), x = (l.x || 0) + Math.cos(a) * r, z = (l.z || 0) + Math.sin(a) * r; if (i) s += Math.hypot(x - px, z - pz); px = x; pz = z; for (let j = 0; j <= rows; j++) { const v = Math.pow(j / rows, 1.7); A.set([x, z, Math.cos(a), Math.sin(a)], k * 4); B.set([s, v, l.y, l.h], k * 4); C.set([l.k, sstep(0, .10, t) * sstep(1, .90, t) * (l.i || 1), l.f || 1, 0], k * 4); if (i < l.n && j < rows) { const q = base + i * (rows + 1) + j; ix.push(q, q + 1, q + rows + 1, q + 1, q + rows + 2, q + rows + 1); } k++; } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('aA', new T.BufferAttribute(A, 4)); g.setAttribute('aB', new T.BufferAttribute(B, 4)); g.setAttribute('aC', new T.BufferAttribute(C, 4)); g.setIndex(ix); return g;
}
let vkAClothM = null; function vkAClothMat() {
  return vkAClothM || (vkAClothM = vkAFlat(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: vkAU({ uK: vkAK }),
    vertexShader: VK_A_HEAD + `attribute vec4 aA, aB, aC; varying vec4 vS; varying vec2 vE;
      vec2 way(float s){ s *= aC.z; float q = s * .050 + uTime * .046 + aC.x * 9., w = s * .0165 - uTime * .019 + aC.x * 5., p = s * .17 - uTime * .085 + 1.9 * sin(q); return vec2(15. * sin(w) + 7.5 * sin(q) + 2.4 * sin(p), 6.5 * cos(q) + 2.2 * cos(p)) / aC.z; }
      void main(){ vec2 a = way(aB.x), b = way(aB.x + 1.), N = aA.zw, G = vec2(-N.y, N.x), xz = aA.xy + N * a.x + G * a.y, t = normalize(G * (1. + b.y - a.y) + N * (b.x - a.x)); float r = textureLod(uNoise, vec2(aB.x * .0041 + aC.x, .37), 0.).g; vec3 P = vec3(xz.x, aB.z + 7. * sin(aB.x * .021 + aC.x * 3. + uTime * .03) / aC.z + aB.y * aB.w * (.55 + .9 * r), xz.y); P.xz += vec2(.20, -.13) * aB.y * aB.w;
        vec3 e = P - cameraPosition; float d = length(e); e /= d; vE.x = min(1. / (.30 + abs(dot(vec3(-t.y, 0., t.x), e))), 2.7) * aC.y; vE.y = smoothstep(10., 34., d) * smoothstep(.06, .20, e.y); vS = vec4(aB.x * aC.z, aB.y, aC.x, r); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); if (vE.x < .002) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: VK_A_HEAD + `uniform float uK; varying vec4 vS; varying vec2 vE;
      void main(){ float s = vS.x, v = vS.y, br = texture2D(uNoise, vec2(s * .0036 + vS.z * .31, uTime * .0042 + vS.z)).g; vec4 q = texture2D(uNoise, vec2(s * .036 + uTime * .0014, uTime * .0075 + vS.z * .7)); float ra = smoothstep(.22, .74, q.b * .72 + q.g * .28);
        float I = smoothstep(0., .022 + .06 * ra, v) * exp(-v * mix(6.8, 2.0, ra * ra)) * smoothstep(1., .55, v) * (.16 + 1.1 * ra) * (.10 + smoothstep(.30, .58, br)) * vE.x * vE.y;
        vec3 c = mix(vec3(.07, .92, .40), vec3(.06, .60, .82), smoothstep(.03, .26, v)); c = mix(c, vec3(.42, .16, .96), smoothstep(.16, .55, v)); c = mix(c, vec3(.92, .22, .62), smoothstep(.45, .95, v) * .65); c += vec3(.50, .85, .60) * exp(-v * 34.) * ra * .55; c = mix(c, c * .45 + pal(s * .0042 + v * .45 + uTime * .013 + vS.z) * .78, .46 * uTrip * uGent);
        gl_FragColor = vec4(c * (1. - exp(-I * 1.9)) * uK * (1. - uFd) * .92, 1.); }` })));
}
function vkACurtains() {
  const n = (h, m, l) => vkAN(h, m, l), hi = vkAN(1, 0, 0), far = [{ r: 285, a0: -.4, a1: 1.7, y: 84, h: 150, k: .13, n: n(230, 120, 80) }, { r: 330, a0: 1.5, a1: 3.5, y: 96, h: 170, k: .47, n: n(230, 120, 80) }, { r: 265, a0: 3.3, a1: 5.1, y: 78, h: 140, k: .71, n: n(220, 0, 0) }, { r: 310, a0: 4.7, a1: 6.3, y: 90, h: 160, k: .29, n: n(210, 0, 0) }];
  const mid = hi ? [{ r: 84, a0: .2, a1: 2.6, y: 52, h: 62, k: .58, f: 1.5, n: 230, i: .8 }, { r: 172, a0: 2.4, a1: 4.3, y: 50, h: 70, k: .36, f: 1.35, n: 260, i: .85 }, { r: 92, a0: 3.9, a1: 6.0, y: 56, h: 66, k: .91, f: 1.5, n: 220, i: .8 }, { r: 176, a0: 5.6, a1: 7.0, y: 47, h: 66, k: .05, f: 1.35, n: 210, i: .85 }] : [];
  const wood = [{ r: 205, a0: -2.9, a1: -.9, y: 58, h: 118, k: .22, n: n(230, 120, 80) }, { r: 240, a0: -1.2, a1: .7, y: 66, h: 130, k: .64, n: n(220, 110, 70) }, { r: 190, a0: .6, a1: 2.9, y: 56, h: 110, k: .83, n: n(220, 0, 0) }, ...(hi ? [{ r: 96, a0: -2.6, a1: -.4, y: 40, h: 54, k: .41, f: 1.5, n: 220, i: .75 }] : [])];
  const mk = L => { const o = new T.Mesh(vkACloth(L.filter(l => l.n)), vkAClothMat()); o.frustumCulled = false; o.renderOrder = 2; o.userData.vkR = -1; o.visible = false; return o; }; return [mk(wood), mk([...far, ...mid])];
}

/* --- cloud: every bank is a heap of soft balls. Each pixel is lit as a ball is, from the moon's side; thin edges let the light through --- */
const vkAL = { value: V(0, 1, 0) };
vkPuffMat; const vkAPuff = near => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: vkAU({ uFade: { value: 0 }, uAt: { value: V() }, uNr: { value: near }, uHill: { value: 1 }, uL: vkAL }),
  vertexShader: VK_A_HEAD + `attribute vec4 aP; attribute vec4 aQ; uniform float uNr, uHill; uniform vec3 uAt, uL; varying vec2 vU; varying vec4 vA; varying vec3 vL; varying float vG;
    void main(){ vU = vec2(position.x, position.y * 2. - 1.) * 1.08; vec3 c = aP.xyz + uAt; c.y -= aQ.w * (1. - uHill); c.x += sin(uTime * .05 + aQ.y * 40.) * .4; vec3 w_ = c; float in_ = vrPop(w_); vec3 e = c - cameraPosition; float d = length(e); vec3 f = e / d, r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f); vec3 P = c + (r * vU.x * 1.22 + u * vU.y * .90) * aP.w; vG = P.y - aQ.x; vL = vec3(dot(uL, r), dot(uL, u), -dot(uL, f));
      vA = vec4(aQ.z * in_ * smoothstep(uNr * .16, uNr, d - aP.w * .25) * smoothstep(190., 120., d), aQ.y, aP.w, smoothstep(uNr * 2., uNr * .4, d)); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); if (vA.x < .008) gl_Position = vec4(2., 2., 2., 1.); }`,
  fragmentShader: VK_A_HEAD + `uniform float uFade; varying vec2 vU; varying vec4 vA; varying vec3 vL; varying float vG;
    void main(){ float r2 = dot(vU, vU); if (r2 > 1.15) discard; vec2 q = vU * .115 * sqrt(vA.z * .28) + vA.y * vec2(7.1, 3.7); vec2 n = texture2D(uNoise, q + uTime * .0011).gb, m = texture2D(uNoise, q * 2.9 - uTime * .0016).gb; float e = (n.x - .5) * 1.35 + (m.y - .5) * .85, d = smoothstep(.98, .30, sqrt(r2) + e * .82); d *= smoothstep(0., 2.6, vG) * smoothstep(1.12, .86, r2);
      vec3 N = normalize(vec3(vU * 1.15 + (vec2(n.y, m.x) - .5) * 2.2, sqrt(max(1. - r2, 0.)) * .75 + .18)); float l = clamp(dot(N, vL) * .68 + .34, 0., 1.), back = pow(max(-vL.z, 0.), 3.) * (1. - d) * 1.5; l *= .72 + .5 * m.y;
      vec3 c = mix(vec3(.030, .042, .125), vec3(.30, .36, .60), smoothstep(.12, .95, l)) + vec3(.40, .46, .64) * (back * .55 + pow(l, 6.) * .45); c += vec3(.02, .16, .12) * max(N.y, 0.) * uTrip * .55 + vec3(.34, .15, .04) * max(-N.y - .1, 0.) * smoothstep(9., 2., vG) * .5; c = mix(c, c * (.62 + 1.0 * pal(vA.y * 3. + vU.y * .16 + uTime * .02)), .30 * uTrip * uGent);
      c *= mix(1., .62, vA.w); gl_FragColor = vec4(c, clamp(d * vA.x, 0., mix(.94, .50, vA.w)) * uFade); }` });
/* they cover each other, so the farthest goes first: the order is looked after a few times a second */
function vkASorted(L, near) {
  const g = vkQuad(L.length, [['aP', 4, i => L[i].slice(0, 4)], ['aQ', 4, i => L[i].slice(4, 8)]]), m = vkFree(g, vkAPuff(near), 9), P0 = Float32Array.from(g.attributes.aP.array), Q0 = Float32Array.from(g.attributes.aQ.array), n = L.length, id = Array.from({ length: n }, (_, i) => i), D = new Float32Array(n), far = (a, b) => D[b] - D[a]; let t = 0;
  m.order = (e, count) => { if (t-- > 0) return; t = 7; for (let i = 0; i < n; i++) D[i] = i < count ? Math.hypot(P0[i * 4] - e.x, P0[i * 4 + 1] - e.y, P0[i * 4 + 2] - e.z) : -1; id.sort(far); const P = g.attributes.aP, Q = g.attributes.aQ; for (let j = 0; j < n; j++) { const i = id[j] * 4, k = j * 4; for (let c = 0; c < 4; c++) { P.array[k + c] = P0[i + c]; Q.array[k + c] = Q0[i + c]; } } P.needsUpdate = Q.needsUpdate = true; g.instanceCount = count; }; return m;
}
vkMakeBanks = () => {
  const L = [], hi = VR.tier.id === 'high', per = vkAN(24, 7, 4), side = vkAN(5, 3, 2), ball = hi ? 6 : 1; for (let k = 0; k < SEG; k++) { const s0 = (k + .885) * segL();
    for (let i = 0; i < per; i++) { const s = s0 + mix(-15, 15, (i + R(.05, .95)) / per), c = course.at(s), l = R(-1, 1), w = l * (hi ? 11 : 8), r = hi ? R(2.3, 4.4) : R(3.2, 5.6), x = c.x + c.rx * w, z = c.z + c.rz * w, h = hump(s); L.push([x, c.y + h - r * .55 - (hi ? R(-.6, 4.6) * (1 - .35 * Math.abs(l)) : R(1.6, 3)) - Math.abs(w) * .13, z, r, vilH(x, z), R(), hi ? .82 : .74, h]); }
    for (let i = 0; i < side; i++) { const s = (k + R()) * segL(), c = course.at(s), l = R(20, 52) * (i % 2 ? -1 : 1), x = c.x + c.rx * l, z = c.z + c.rz * l, g = vilH(x, z), y = g + R(4, 15), a = R(TAU); for (let j = 0; j < ball; j++) { const r = hi ? R(3.4, 6.6) * (j ? .85 : 1.15) : R(6, 11), u = (j - (ball - 1) / 2) * 4.2; L.push([x + Math.cos(a) * u + R(-1, 1), hi ? y + R(-1.2, 1.6) - Math.abs(u) * .14 : g + r * .45 + R(1, 9), z + Math.sin(a) * u + R(-1, 1), r, g, R(), hi ? .66 : .5, 0]); } }
    /* thin wisps all along the way: what makes the air pass him by */
    if (hi) for (let i = 0; i < 9; i++) { const s = (k + (i + R()) / 9) * segL(), c = course.at(s), l = R(3.4, 9) * (i % 2 ? -1 : 1), r = R(1.3, 2.6); L.push([c.x + c.rx * l, c.y + R(-2.6, 2.4), c.z + c.rz * l, r, -99, R(), .20, .01]); } }
  L.sort((a, b) => (b[7] > 0) - (a[7] > 0)); const hill = L.filter(l => l[7] > 0).length; vkBanks = vkASorted(L, 6.5); vkBanks.visible = false; vkBanks.userData.all = L.length; vkBanks.userData.hill = hill; village.scene.add(vkBanks);
  const Q = [[0, -.55, 0, .95], [.9, -.62, -.3, .8], [-.85, -.6, -.42, .85], [.3, -.66, -1.05, .9], [-.5, -.7, -1.3, .8], [.6, -.6, .75, .8], [-.6, -.62, .7, .8], [1.5, -.8, -.9, .8], [-1.5, -.8, -.8, .8], [2.3, -.95, -.3, 1], [-2.4, -.95, -.2, 1], [.9, -.95, -2.1, 1.05], [-1.2, -1, -2.2, 1.05], [0, -.9, 1.9, 1]]; vkPerch = vkFree(vkQuad(Q.length, [['aP', 4, i => Q[i]], ['aQ', 4, () => [-99, R(), .9, 0]]]), vkAPuff(.7), 10); vkPerch.material.uniforms.uFade.value = 1; vkPerch.visible = false; village.scene.add(vkPerch);
};

/* --- snow in the air at three depths: far flakes, flakes that draw a line, and a few faint threads close by. With uSw it winds round his way --- */
const vkASnow = []; vkMakeStreaks = () => {
  const n = vkAN(1300, 130, 70), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: vkAU({ uO: { value: vkAir.o }, uR: { value: vkAir.r }, uF: { value: vkAir.f }, uGo: { value: 0 }, uK: { value: 0 }, uSw: { value: 0 } }),
    vertexShader: VK_A_HEAD + `attribute vec4 aS; uniform vec3 uO, uR, uF; uniform float uGo, uK, uSw; varying vec2 vU; varying vec4 vC;
      void main(){ vU = position.xy; float near = step(.93, aS.w), mid = step(.62, aS.w) * (1. - near), far = 1. - near - mid, z = mod(aS.z * 84. - uGo * (1.06 + fract(aS.w * 17.) * .3), 84.) - 26.; vec2 q = (aS.xy - vec2(.5, .44)) * (far * vec2(74., 46.) + mid * vec2(30., 20.) + near * vec2(11., 8.)); float l = max(length(q), .05); q *= max(1., (far * 9. + mid * 4. + near * 2.3) / l);
        q += vec2(sin(uTime * .9 + aS.x * 40.), cos(uTime * .7 + aS.y * 40.)) * .3; float an = uSw * (uTime * .55 + z * .045), c = cos(an), s = sin(an); q = mat2(c, s, -s, c) * mix(q, normalize(q) * (2.6 + 5.5 * fract(aS.x * 7.)), min(uSw, 1.) * mid * .8);
        float len = (far * .13 + mid * mix(.14, .42, fract(aS.w * 31.)) + near * 1.05) * max(uK, .12); vec3 P = uO + uR * q.x + vec3(0., q.y, 0.) + uF * (z + (position.y - .5) * len), e = P - cameraPosition; float d = length(e); vec3 sd = normalize(cross(uF, e)); P += sd * position.x * (far * .030 + mid * .014 + near * .005 + .0007 * d);
        vec3 col = mix(vec3(.70, .82, 1.), pal(aS.x * 2. + aS.y + uTime * .05) * 1.1, .5 * uTrip * step(.55, fract(aS.x * 13.))); vC = vec4(col, (far * .62 + mid * .62 + near * .20) * min(uK, 1.) * smoothstep(58., 34., z) * smoothstep(-26., -14., z) * smoothstep(1.5, 3.4, d)); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); if (vC.w < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: 'varying vec2 vU; varying vec4 vC; void main(){ float x = 1. - vU.x * vU.x; gl_FragColor = vec4(vC.rgb * vC.w * x * x * smoothstep(0., .4, vU.y) * smoothstep(1., .75, vU.y) * .62, 1.); }' });
  const g = vkQuad(n, [['aS', 4, () => [R(), R(), R(), R()]]]); vkStreaks = vkFree(g, m, 12); village.scene.add(vkStreaks);
  const f = m.clone(); f.uniforms = vkAU({ uO: { value: V() }, uR: { value: V(1, 0, 0) }, uF: { value: V(0, 0, -1) }, uGo: { value: 0 }, uK: { value: 0 }, uSw: { value: 0 } }); const w = vkFree(g, f, 12); w.visible = false; forest.scene.add(w); vkASnow.push(w);
};

/* --- hoops: three strands of light that wind round each other, with sparks between them. They turn to gold when a present let go now will hit --- */
vkMakeHoops = () => {
  const W = TUNE.hitAcross, ns = vkAN(150, 90, 60), sp = vkAN(54, 24, 12), P = [], E = [], ix = [], v = () => P.length / 3, add = (x, y, z, a, b, c, d) => { P.push(x, y, z); E.push(a, b, c, d); };
  for (let j = 0; j < 3; j++) { const b = v(); for (let i = 0; i <= ns; i++) for (const s of [-1, 1]) add(i / ns, s, j / 3, 0, 0, 0, 0); for (let i = 0; i < ns; i++) { const q = b + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  { const b = v(); for (let i = 0; i <= 72; i++) for (const s of [-1, 1]) add(i / 72, s, 0, 1, 0, 0, 0); for (let i = 0; i < 72; i++) { const q = b + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  for (let i = 0; i < sp; i++) { const b = v(), r = [R(), R(), R()]; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(x, y, 0, 2, ...r); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new T.Float32BufferAttribute(E, 4)); g.setIndex(ix);
  for (let i = 0; i < 3; i++) { const m = vkAFlat(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: vkAU({ uA: { value: 0 }, uHot: { value: 0 }, uSeed: { value: i * 2.1 } }),
    vertexShader: VK_A_HEAD + `attribute vec4 aE; uniform float uA, uHot, uSeed; varying vec2 vU; varying vec4 vC; const float W = ${W.toFixed(2)};
      vec3 at(float a, float ph){ float f = a * 7. + ph * 6.2832 + uTime * (.9 + .9 * uHot), k = .13 + .05 * sin(a * 3. + uTime * .7 + uSeed) + .05 * uHot; float r = W + cos(f) * k; return vec3(cos(a) * r, sin(a) * r, sin(f) * k); }
      void main(){ vec3 cold = vec3(.30, .62, 1.), gold = vec3(1., .60, .12); if (aE.x < .5) { float a = position.x * 6.28319; vec3 p = at(a, position.z), t = at(a + .02, position.z) - p; vec4 e = modelViewMatrix * vec4(p, 1.); vec3 te = normalize((modelViewMatrix * vec4(t, 0.)).xyz), s = normalize(cross(te, -normalize(e.xyz))); float d = length(e.xyz), w = max(.034 + .016 * uHot, d * .0016); e.xyz += s * position.y * w; vU = vec2(position.y, 0.);
          float run = .5 + .5 * sin(a * 5. - uTime * 2.2 + position.z * 6.28 + uSeed); vC = vec4(mix(mix(cold, vec3(.62, .40, 1.), run), mix(gold, vec3(1., .86, .45), run), uHot), uA * (.34 + .66 * run + .3 * uHot) * smoothstep(1.4, 5., d)); gl_Position = projectionMatrix * e; }
        else if (aE.x < 1.5) { float a = position.x * 6.28319, r = W + position.y * .62; vec4 e = modelViewMatrix * vec4(cos(a) * r, sin(a) * r, 0., 1.); vU = vec2(position.y, 1.); vC = vec4(mix(cold, gold, uHot), uA * mix(.12, .24, uHot) * smoothstep(1.4, 6., length(e.xyz))); gl_Position = projectionMatrix * e; }
        else { float k = fract(aE.w + uTime * mix(.16, .42, aE.z) * (1. + .5 * uHot)), a = (aE.y + uTime * (.03 + .03 * aE.z)) * 6.28319, r = W + (aE.z - .45) * mix(.5, 1.5, uHot) * k + .1; vec4 e = modelViewMatrix * vec4(cos(a) * r, sin(a) * r, (aE.w - .5) * .9 * k, 1.); float d = length(e.xyz); e.xy += position.xy * max(.030 * (1. - k) + .012, d * .0013); vU = position.xy; vC = vec4(mix(vec3(.62, .82, 1.), vec3(1., .80, .38), uHot), uA * sin(k * 3.1416) * (.55 + .45 * uHot) * smoothstep(1.4, 4., d)); gl_Position = projectionMatrix * e; vC.a += 2.; } }`,
    fragmentShader: VK_A_HEAD + 'varying vec2 vU; varying vec4 vC; void main(){ float a = vC.a, k; if (a > 1.95) { a -= 2.; float d = dot(vU, vU); k = max(1. - d, 0.); k *= k; } else if (vU.y > .5) { float x = 1. - abs(vU.x); k = x * x * x; } else k = pow(max(1. - vU.x * vU.x, 0.), 1.5); gl_FragColor = vec4(vC.rgb * a * k * (1. - uFd), 1.); }' }));
    const h = vkFree(g, m, 20); h.visible = false; vkHoops.push(h); village.scene.add(h); }
};
{ const p0 = vkPlaceHoops; vkPlaceHoops = () => { p0(); for (const h of vkHoops) { const u = h.material.uniforms, w = u.uHot.value; h.hot = h.visible ? damp(h.hot || 0, w, 14, .0139) : 0; u.uHot.value = h.hot; } }; }

/* --- the dark chimneys call: a breath of warm light over each, and sparks that climb out of it --- */
const VK_A_BEAM = [SMALL_GLSL + 'attribute vec4 aP; uniform float uFar, uNr, uBm; varying vec2 vU; varying vec2 vA; void main(){ vec3 w_ = aP.xyz; float pk_ = vrPop(w_); vec3 f = w_ - cameraPosition; float z = length(f); vec3 r = normalize(cross(f, vec3(0., 1., 0.))); vU = vec2((uv.x - .5) * 4.4, uv.y * 13. - 1.8); vA = vec2(pk_ * aP.w * smoothstep(uFar, uFar * .55, z) * smoothstep(uNr * .3, uNr, z) * uBm, fract(aP.x * .37 + aP.z * .71)); gl_Position = projectionMatrix * viewMatrix * vec4(w_ + r * vU.x + vec3(0., vU.y, 0.), 1.); if (vA.x < .01) gl_Position = vec4(2., 2., 2., 1.); }',
  SMALL_GLSL + `uniform sampler2D uNoise; varying vec2 vU; varying vec2 vA; void main(){ float y = max(vU.y, 0.), x = vU.x + sin(y * .9 - uTime * .8 + vA.y * 9.) * .05 * y, w = .30 + .085 * y, q = x / w; float n = texture2D(uNoise, vec2(x * .10 + vA.y, y * .05 - uTime * .035)).g, m = texture2D(uNoise, vec2(x * .23 - vA.y, y * .09 - uTime * .075)).b; float col = exp(-q * q * 1.5) * exp(-y * .30) * smoothstep(-.1, .5, vU.y) * (.30 + 1.1 * n * m * 1.9) * smoothstep(11.2, 7., y);
    vec2 e = vU * vec2(1., 1.7); float d = length(e), mouth = exp(-d * d * 2.2) * .85 + exp(-d * 1.15) * .16, p = fract(uTime * .22 + vA.y), ring = exp(-pow((d - .5 - 1.5 * p) * 5., 2.)) * (1. - p) * p * 2.2;
    float sp = 0.; for (int i = 0; i < 2; i++) { float k = float(i), v = y * (.62 + .2 * k) - uTime * (.75 + .35 * k) + vA.y * 7., c = floor(v), h = fract(sin(c * 12.99 + k * 7.1 + vA.y * 50.) * 4375.5), h2 = fract(h * 57.3); vec2 g = vec2(x - (h - .5) * (.5 + .16 * y), (fract(v) - .3 - .4 * h2) / (.62 + .2 * k)); sp += exp(-dot(g, g) * mix(260., 520., h2)) * step(.35, h2); } sp *= smoothstep(9., 5., y) * smoothstep(.1, .8, y);
    vec3 c = vec3(1.25, .56, .12) * (col * .95 + mouth) + vec3(1.2, .78, .34) * ring * .35 + vec3(1.5, 1.05, .5) * sp * 1.1; gl_FragColor = vec4(c * vA.x, 1.); }`];

/* --- a present is down: a fountain of light out of the chimney, a slow ring over the roof, and the house glows --- */
const vkAFt = { P: Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, -1)), i: 0, m: null }; { const w0 = wakeHouse; wakeHouse = h => { const r = w0(h); vkAFt.P[vkAFt.i = (vkAFt.i + 1) % 4].set(h.top.x, h.top.y + .1, h.top.z, 0); return r; }; }
function vkAFountain() {
  const n = vkAN(130, 36, 18), L = []; for (let s = 0; s < 4; s++) { for (let i = 0; i < n; i++) L.push([s, 0, R(), R(), R()]); L.push([s, 1, 0, 0, 0], [s, 2, 0, 0, 0], [s, 3, 0, 0, 0]); }
  const g = vkQuad(L.length, [['aK', 2, i => L[i].slice(0, 2)], ['aR', 3, i => L[i].slice(2)]]); vkAFt.m = vkFree(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: vkAU({ uF: { value: vkAFt.P } }),
    vertexShader: VK_A_HEAD + `attribute vec2 aK; attribute vec3 aR; uniform vec4 uF[4]; varying vec2 vU; varying vec4 vC; varying float vK;
      void main(){ vec4 F = uF[int(aK.x + .5)]; float t = F.w; vec2 q = vec2(position.x, position.y * 2. - 1.); vU = q; vK = aK.y; vec3 c = F.xyz, col = vec3(1.2, .66, .16); float a = 0.; if (t < 0.) { gl_Position = vec4(2., 2., 2., 1.); vC = vec4(0.); return; }
        vec3 P; if (aK.y < .5) { float b = aR.x * .55, l = max(t - b, 0.), life = mix(1.1, 2.4, aR.z), th = aR.y * 6.2832 * 3., u = mix(5.2, 9.6, aR.z), sd = mix(.5, 2.5, fract(aR.y * 7.)); vec3 v = vec3(cos(th) * sd, u, sin(th) * sd); float dr = 1.15, k = (1. - exp(-l * dr)) / dr; P = c + v * k + vec3(0., -4.6 * l * l * .5, 0.); vec3 ve = v * exp(-l * dr) + vec3(0., -4.6 * l, 0.), e = P - cameraPosition; float d = length(e), sp = length(ve); vec3 dir = ve / max(sp, .01), s = normalize(cross(dir, e)); float w = max(.050 * mix(1., .4, l / life), d * .0011); P += s * q.x * w + dir * q.y * (w + sp * .022); a = step(b, t) * smoothstep(life, life * .45, l) * (.75 + .25 * sin(uTime * 9. + aR.y * 90.)); col = mix(vec3(1.3, .80, .28), .25 + pal(aR.y * 2. + uTime * .1) * 1.2, (.25 + .4 * l / life) * uTrip); }
        else if (aK.y < 1.5) { /* the ring */ float r = 1. + 7. * (1. - exp(-t * 1.3)); P = c + vec3(q.x * r, .3, q.y * r); a = .5 * smoothstep(0., .3, t) * exp(-t * 1.6); }
        else if (aK.y < 2.5) { /* the glow over the roof */ vec3 f = normalize(c - cameraPosition), r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f); float R_ = 4.6; P = c + vec3(0., .4, 0.) + (r * q.x + u * q.y) * R_ - f * 1.2; a = .62 * smoothstep(0., .35, t) * exp(-t * .85); }
        else { /* the column */ vec3 f = c - cameraPosition, r = normalize(cross(f, vec3(0., 1., 0.))); float H = 11. * (1. - exp(-t * 2.6)); P = c + r * q.x * .85 + vec3(0., (q.y * .5 + .5) * H, 0.); a = .8 * smoothstep(0., .25, t) * exp(-t * 1.35); }
        float in_ = 1.; { vec3 w_ = c; in_ = vrPop(w_); } a *= smoothstep(1.6, 5., distance(P, cameraPosition)); vC = vec4(col, a * in_); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); if (a < .004) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: VK_A_HEAD + 'varying vec2 vU; varying vec4 vC; varying float vK; void main(){ float r = length(vU), k; if (vK < .5) { k = max(1. - r, 0.); k = k * k * 1.6; } else if (vK < 1.5) k = exp(-pow((r - .86) * 13., 2.)) + .12 * smoothstep(.9, .3, r) * step(r, .9); else if (vK < 2.5) { k = max(1. - r, 0.); k = k * k * .5 + pow(k, 7.) * .5; } else { float x = 1. - abs(vU.x), y = vU.y * .5 + .5; k = x * x * x * pow(1. - y, 1.3) * smoothstep(0., .06, y); } gl_FragColor = vec4(vC.rgb * vC.a * k, 1.); }' }), 21); village.scene.add(vkAFt.m);
}

/* --- ice glitter in the wake: every grain hangs where the runners left it, sinks a little and goes out --- */
const vkAWk = { m: null, P: new Float32Array(VK_TR * 6), part: { value: 0 } };
function vkAWake() {
  const n = vkAN(420, 90, 40), len = VK_TR * .4 - 1; vkAWk.m = vkFree(vkQuad(n, [['aS', 4, () => [R(), R(), R(), R()]]]), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: vkAU({ uP: { value: vkAWk.P }, uPart: vkAWk.part, uGo: { value: 0 }, uK: { value: 0 } }),
    vertexShader: VK_A_HEAD + `attribute vec4 aS; uniform vec3 uP[${VK_TR * 2}]; uniform float uPart, uGo, uK; varying vec2 vU; varying vec4 vC; void main(){ vU = vec2(position.x, position.y * 2. - 1.); float L = ${len.toFixed(1)}, g = mod(uGo - aS.x * L, L), id = max((g - uPart) / .4 + 1., 0.), k = g / L; int i = int(min(id, ${VK_TR - 2}.)); float f = fract(id), sd = step(.5, aS.y); int o = sd > .5 ? 1 : 0; vec3 P = mix(uP[i * 2 + o], uP[i * 2 + 2 + o], f), h = fract(aS.yzw * vec3(17., 31., 13.)) - .5; P += h * vec3(.9, .7, .9) * (.25 + 1.7 * k); P.y -= k * k * 2.2;
      vec3 e = P - cameraPosition; float d = length(e), tw = pow(.5 + .5 * sin(uTime * (3. + 4. * aS.z) + aS.w * 60.), 5.); vec3 r = normalize(cross(e, vec3(0., 1., 0.))), u = normalize(cross(r, e)); P += (r * vU.x + u * vU.y) * max(mix(.018, .050, aS.w * aS.w) * (1. - .5 * k), d * .0012); vC = vec4(mix(vec3(.80, .92, 1.1), .3 + pal(aS.z * 2. + uTime * .06), .55 * uTrip), uK * (.22 + 1.3 * tw) * smoothstep(1., .6, k) * smoothstep(0., .04, k) * smoothstep(1.2, 3., d)); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`,
    fragmentShader: 'varying vec2 vU; varying vec4 vC; void main(){ float d = dot(vU, vU), k = max(1. - d, 0.), x = exp(-abs(vU.x) * 12.) * (1. - abs(vU.y)) + exp(-abs(vU.y) * 12.) * (1. - abs(vU.x)); gl_FragColor = vec4(vC.rgb * vC.a * (k * k * k + max(x, 0.) * .5), 1.); }' }), 12); vkAWk.m.visible = false; village.scene.add(vkAWk.m);
}
{ const d0 = vkDrawGlitter; vkDrawGlitter = () => { d0(); vkAWk.P.set(vkTr.P); vkAWk.part.value = Math.min(.4, vkTr.a.distanceTo(vkTr.last)); vkAWk.m.material.uniformsNeedUpdate = true; }; }

/* ---------- the end: a sea of cloud to the horizon, under the great moon ----------
   A wheel of rings round his place, fine near him and coarse far away. The moon stands before him, so the crests burn along their
   edges and the troughs lie in blue shade; where the cloud is thin the lit village and the aurora glimmer through. */
let vkASea = null, vkATow = null; const vkASeaU = { uRise: { value: 0 }, uC: { value: V() }, uL: vkAL, uMoon: null, uHz: vkHaze, uK: vkAK, uVa: { value: 1 } };
function vkASeaMake() {
  const hi = VR.tier.id === 'high', nr = vkAN(110, 56, 40), na = vkAN(220, 110, 80), P = new Float32Array((nr + 1) * (na + 1) * 3), ix = []; for (let i = 0, k = 0; i <= nr; i++) { const q = i / nr, r = i ? 1.6 + 3.2 * i * .22 + 1500 * Math.pow(q, 3.4) : 0; for (let j = 0; j <= na; j++, k += 3) { const a = (j + (i % 2) * .5) / na * TAU; P[k] = Math.cos(a) * r; P[k + 1] = 0; P[k + 2] = Math.sin(a) * r; if (i < nr && j < na) { const b = i * (na + 1) + j; ix.push(b, b + 1, b + na + 1, b + 1, b + na + 2, b + na + 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(ix); vkASeaU.uMoon = Sky.u.uMoon;
  const NZ = `float nz(vec2 p){ return textureLod(uNoise, p, 0.).g; } float bil(vec2 p){ float q = min(abs(nz(p) * 2. - 1.) * 1.4, 1.); return 1. - (1. - q) * (1. - q); }
    float hg(vec2 p){ float far = smoothstep(500., 60., length(p - uC.xz)), b = smoothstep(.26, .68, nz(p * .00105 + uTime * .0006)); float h = 13. * b + (.35 + .85 * b) * (11. * bil(p * .0037 + uTime * .0007) + 5.2 * bil(p * .0096 - uTime * .0011) * (.4 + .6 * far)) + 1.7 * far * bil(p * .027 + uTime * .0018); return h - 15.; }`;
  vkASea = vkFree(g, new T.ShaderMaterial({ transparent: true, uniforms: vkAU(vkASeaU),
    vertexShader: VK_A_HEAD + `uniform float uRise; uniform vec3 uC; varying vec3 vP, vNr; varying float vH; ${NZ}
      void main(){ vec2 p = position.xz + uC.xz; float r = length(position.xz), e = max(1.1, r * .022), h = hg(p); vNr = vec3(h - hg(p + vec2(e, 0.)), e, h - hg(p + vec2(0., e))); vH = h; vP = vec3(p.x, uC.y + mix(-46., h, uRise), p.y); vP.y -= r * r * .0000055; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: VK_A_HEAD + `uniform vec3 uC, uL, uMoon, uHz; uniform float uK, uRise; varying vec3 vP, vNr; varying float vH;
      void main(){ vec3 e = vP - cameraPosition; float d = length(e); e /= d; float nf = smoothstep(260., 20., d); vec2 a = texture2D(uNoise, vP.xz * .031 + uTime * .0012).gb, b = texture2D(uNoise, vP.xz * .131 - uTime * .0022).gb; vec3 n = normalize(normalize(vNr) + vec3(a.x - .5, 0., a.y - .5) * .75 + vec3(b.x - .5, 0., b.y - .5) * .55 * nf);
        vec3 mh = normalize(vec3(uMoon.x, .34, uMoon.z)); float l = clamp(dot(n, mh) * .75 + .28, 0., 1.), up = smoothstep(-13., 13., vH + (a.x - .5) * 7.), az = max(dot(normalize(vec3(e.x, 0., e.z)), normalize(vec3(uMoon.x, 0., uMoon.z))), 0.), wd = pow(az, 5.), rim = pow(1. - clamp(dot(n, -e), 0., 1.), 3.);
        vec3 c = mix(vec3(.013, .020, .070), vec3(.135, .180, .40), l * (.30 + .70 * up)); c += vec3(.55, .56, .60) * pow(l, 3.) * up * (.10 + .75 * wd) + vec3(.95, .86, .66) * rim * up * (.05 + .75 * wd) * smoothstep(.25, .8, l + .25);
        /* light on the crests toward the moon, broken up like a path on water */
        c += vec3(1., .88, .62) * pow(az, 60.) * pow(clamp(dot(n, normalize(mh - e)), 0., 1.), 14.) * up * .9;
        c += (vec3(.02, .26, .17) * (.5 + .5 * sin(vP.x * .02 + vP.z * .013 + uTime * .06)) + vec3(.13, .05, .27) * (.5 - .5 * sin(vP.x * .017 - vP.z * .021 + uTime * .05))) * n.y * (.25 + .5 * up) * uK * .62;
        /* and below, where it is thin, the lights of the valley */
        float th = smoothstep(-4., -15., vH + (b.y - .5) * 5.), v1 = texture2D(uNoise, vP.xz * .0052 + .3).g; c += vec3(1., .46, .13) * th * smoothstep(.40, .66, v1) * (.10 + .75 * smoothstep(.52, .80, b.x)) * .9;
        c = mix(c, uHz * 1.1 + vec3(.05, .06, .11) * (1. + 2.2 * wd), smoothstep(260., 1300., d) * .92); gl_FragColor = vec4(c, smoothstep(1500., 1050., d)); }` }), -5); vkASea.visible = false; village.scene.add(vkASea);
  /* towers of cloud on the horizon, and three veils that drift before the moon */
  if (!hi) return; const L = [], keep = seed; seed = 4242; for (let k = 0; k < 11; k++) { const a = k / 11 * TAU + R(-.2, .2), D = R(170, 330), w = R(.8, 1.5); if (Math.abs(Math.cos(a)) > .93) continue; for (let i = 0; i < 9; i++) { const u = R(-1, 1), y = Math.pow(R(), 1.3); L.push([Math.sin(a) * D + Math.cos(a) * u * 34 * w * (1 - y * .7), -9 + y * 46 * w, -Math.cos(a) * D + Math.sin(a) * u * 34 * w * (1 - y * .7), mix(19, 9, y) * w, -99, R(), .92, 0]); } }
  for (let i = 0; i < 26; i++) { const a = R(TAU), D = R(26, 90); L.push([Math.sin(a) * D, R(-9.5, -5), -Math.cos(a) * D, R(4, 8), -99, R(), .5, 0]); } seed = keep; vkATow = vkASorted(L, 3); vkATow.material.uniforms.uFade.value = 0; vkATow.visible = false; village.scene.add(vkATow);
}
function vkASeaStep(dt) {
  const on = !!VR.im && scene === village.scene && (G.mode === 'moon' || G.mode === 'end'), sh = on && Mn.sh, U_ = vkASeaU; if (vkSeaW && on) vkSeaW.visible = false; vkASea.visible = on; if (vkATow) vkATow.visible = on; if (!on) return; const e = VR.me.eye, s = sleigh.root.position; U_.uRise.value = Mn.sh ? 1 : sstep(.2, 3.6, Mn.t);
  U_.uC.value.set(e.x, Mn.sh ? Mn.c.y - 6.2 : s.y - 13, e.z); vkASea.position.set(0, 0, 0); if (vkATow) { const u = vkATow.material.uniforms; u.uFade.value = damp(u.uFade.value, sh ? 1 : 0, 1.5, dt); u.uAt.value.set(e.x, U_.uC.value.y, e.z); vkA1.copy(e).sub(u.uAt.value); vkATow.order(vkA1, vkATow.geometry.attributes.aP.count); }
}
const vkA1 = V();

/* ---------- the take-off: snow thrown up by the runners, and then the woods from above, tree by tree, to the edge of the night ---------- */
let vkATop = null, vkAFlo = null, vkAPl = null; const vkAPlu = { uZ: { value: 0 }, uV: { value: 0 }, uOn: { value: 0 } };
function vkATakeoff() {
  const n = vkAN(26, 12, 8); vkAPl = vkFree(vkQuad(n, [['aP', 4, i => [i, R(), R(), R()]]]), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: vkAU({ ...vkAPlu, uX: { value: V(STOCKS.x, groundH(STOCKS.x, STOCKS.z), STOCKS.z) } }),
    vertexShader: VK_A_HEAD + 'attribute vec4 aP; uniform float uZ, uV, uOn; uniform vec3 uX; varying vec2 vU; varying vec2 vA; void main(){ vU = vec2(position.x, position.y * 2. - 1.); float z = uX.z - .6 - aP.x * 1.35, k = (z - uZ - .8) / (6. + uV * .55), sd = aP.y < .5 ? -1. : 1.; vec3 c = vec3(uX.x + sd * (.7 + 1.5 * k * aP.z), uX.y + .15 + k * (1.5 - .75 * k) * (.7 + aP.w), z + (aP.z - .5)); float r = .35 + 1.7 * k; vec3 w_ = c; float in_ = vrPop(w_); vec3 f = normalize(c - cameraPosition), s = normalize(cross(f, vec3(0., 1., 0.))), u = cross(s, f); vA = vec2(uOn * in_ * smoothstep(0., .08, k) * smoothstep(1.2, .3, k) * smoothstep(1.2, 4., distance(c, cameraPosition)), aP.y * 7. + aP.z); gl_Position = projectionMatrix * viewMatrix * vec4(c + (s * vU.x + u * vU.y) * r, 1.); if (vA.x < .01) gl_Position = vec4(2., 2., 2., 1.); }',
    fragmentShader: VK_A_HEAD + 'varying vec2 vU; varying vec2 vA; void main(){ vec2 n = texture2D(uNoise, vU * .12 + vA.y * vec2(3.1, 1.7)).gb, m = texture2D(uNoise, vU * .5 + vA.y).gb; float r = length(vU), d = smoothstep(1., .1, r + (n.x - .5) * 1.3 + (m.y - .5) * .8); vec3 c = mix(vec3(.12, .17, .38), vec3(.62, .70, .95), clamp(vU.y * .5 + .5 + (m.x - .5), 0., 1.)); c = mix(c, c * (.6 + .9 * pal(vA.y + uTime * .03)), .3 * uTrip); gl_FragColor = vec4(c, d * vA.x * .55 * smoothstep(1., .7, r)); }' }), 9); vkAPl.visible = false; forest.scene.add(vkAPl);
  /* firs from above: three skirts and a cap of snow each */
  const fir = new T.BufferGeometry(), P = [], C = [], ix = [], ring = (y, r, s, c, k) => { const b = P.length / 3; for (let i = 0; i < s; i++) { const a = (i + k) / s * TAU, q = r * (i % 2 ? .78 : 1); P.push(Math.cos(a) * q, y - (i % 2 ? 0 : .10 * r), Math.sin(a) * q); C.push(c); } return b; }; for (let t = 0; t < 4; t++) { const y0 = .06 + t * .23, r = .30 * (1 - t * .22), a = ring(y0, r, 10, .22, t * .5), b = ring(y0 + .10, r * .55, 10, 1, t * .5), top = P.length / 3; P.push(0, y0 + .36, 0); C.push(.75); for (let i = 0; i < 10; i++) { const j = (i + 1) % 10; ix.push(a + i, b + i, a + j, a + j, b + i, b + j, b + i, top, b + j); } }
  fir.setAttribute('position', new T.Float32BufferAttribute(P, 3)); fir.setAttribute('aK', new T.Float32BufferAttribute(C, 1)); fir.setIndex(ix); fir.computeVertexNormals(); const keep = seed; seed = 991; const N = vkAN(1700, 420, 0), S = []; let guard = 0; while (S.length < N && guard++ < N * 8) { const z = -58 - Math.pow(R(), 1.35) * 460, x = STOCKS.x + R(-1, 1) * (52 - z * .62), y = fbm(x * .011 + 3, z * .011 + 8, 3); if (R() > .25 + 1.15 * y) continue; S.push([x, z, R(6.5, 13) * (.7 + .6 * y), R()]); }
  const lit = vkAFlat(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: vkAU({ uHz: vkHaze, uL: vkAL, uK: vkAK }), vertexShader: VK_A_HEAD + 'attribute vec4 aS; attribute float aK; uniform vec3 uL; varying vec4 vC; varying vec3 vP; void main(){ float a = aS.w * 40., c = cos(a), s = sin(a), y = 0.; vec3 p = position * aS.z, n = normal; p.xz = mat2(c, s, -s, c) * p.xz; n.xz = mat2(c, s, -s, c) * n.xz; vP = vec3(aS.x, -2. + 5. * (textureLod(uNoise, aS.xy * .0028, 0.).g - .5), aS.y) + p; float l = clamp(dot(normalize(n), uL) * .5 + .5, 0., 1.); vC = vec4(aK, l, aS.w, position.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: VK_A_HEAD + 'uniform vec3 uHz; uniform float uK; varying vec4 vC; varying vec3 vP; void main(){ float d = distance(vP, cameraPosition), sn = smoothstep(.35, .75, vC.x + (texture2D(uNoise, vP.xz * .35 + vP.y * .2).b - .5) * .7); vec3 c = mix(vec3(.030, .070, .105), vec3(.40, .52, .82), sn) * (.35 + .95 * vC.y) * (.55 + .45 * vC.w); c += (vec3(.03, .30, .20) + .18 * pal(vC.z + vP.z * .006 + uTime * .02)) * sn * uK * .38; vec3 hz = pow(max(uHz * 1.1, 0.), vec3(.4545)); c = mix(c, hz, smoothstep(120., 470., d) * .9); gl_FragColor = vec4(c * (1. - uFd), 1.); }' }));
  if (N) { const g = new T.InstancedBufferGeometry(); g.index = fir.index; for (const k of ['position', 'normal', 'aK']) g.setAttribute(k, fir.attributes[k]); const a = new Float32Array(S.length * 4); S.forEach((s, i) => a.set(s, i * 4)); g.setAttribute('aS', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = S.length; vkATop = vkFree(g, lit, 0); vkATop.visible = false; forest.scene.add(vkATop); } seed = keep;
  const q = new T.PlaneGeometry(900, 640, 60, 44); q.rotateX(-Math.PI / 2); q.translate(STOCKS.x, 0, -372); vkAFlo = vkFree(q, vkAFlat(new T.ShaderMaterial({ transparent: true, uniforms: vkAU({ uHz: vkHaze, uK: vkAK }), vertexShader: VK_A_HEAD + 'varying vec3 vP; void main(){ vP = position; vP.y = -2.3 + 5. * (textureLod(uNoise, vP.xz * .0028, 0.).g - .5); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: VK_A_HEAD + 'uniform vec3 uHz; uniform float uK; varying vec3 vP; void main(){ float d = distance(vP, cameraPosition), a = texture2D(uNoise, vP.xz * .019).g, b = texture2D(uNoise, vP.xz * .11).b; vec3 c = mix(vec3(.13, .19, .40), vec3(.34, .44, .74), clamp(a * .7 + b * .5, 0., 1.)); c += (vec3(.02, .24, .17) + .14 * pal(a * 1.5 + vP.z * .006 + uTime * .02)) * uK * .45; vec3 hz = pow(max(uHz * 1.1, 0.), vec3(.4545)); c = mix(c, hz, smoothstep(120., 470., d) * .92); gl_FragColor = vec4(c * (1. - uFd), smoothstep(-52., -72., vP.z)); }' })), -4); vkAFlo.visible = false; if (N) forest.scene.add(vkAFlo);
}
function vkATakeStep(dt) {
  const f = G.mode === 'launch' && scene === forest.scene; vkAPl.visible = f; const far = f && !!VR.im && Lq.t > 1.7; if (vkATop) { vkATop.visible = far; vkAFlo.visible = far; } if (!f) return; vkAPlu.uZ.value = Lq.z; vkAPlu.uV.value = Lq.v || 0; vkAPlu.uOn.value = sstep(1.9, 2.4, Lq.t) * sstep(7.5, 6, Lq.t);
}

/* ---------- all of it is made with the rest of the flight, and looked after once a frame ---------- */
{ const l0 = vkFlyLoad; vkFlyLoad = () => {
  l0(); const S = vkAStars(), C = vkACurtains(); vkASets.stars = S; vkASets.cloth = C; [forest.scene, village.scene].forEach((sc, i) => { S[i].userData.halo = 1; sc.add(S[i], C[i]); }); vkAFountain(); vkAWake(); vkASeaMake(); vkATakeoff();
  if (vkBeams) { const m = vkBeams.material; vkBeams.material = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: Object.assign({}, m.uniforms, { uFar: { value: 95 } }), vertexShader: VK_A_BEAM[0], fragmentShader: VK_A_BEAM[1] }); }
}; }
{ const d0 = draw; draw = dt => {
  d0(dt); if (!vkASets.stars) return; const vil = scene === village.scene, i = vil ? 1 : 0, night = sstep(.6, 1, U.uSnow.value), on = !!VR.im && night > .01, e = VR.im ? VR.me.eye : camera.position; vkAInk.value = VR.im ? 0 : 1; vkAFd.value = Post.fin.uniforms.uFade.value; vkAK.value = sstep(.3, 1, U.uTrip.value) * night;
  for (let k = 0; k < 2; k++) { vkASets.stars[k].visible = on && k === i; vkASets.cloth[k].visible = on && k === i && vkAK.value > .01; } vkASets.stars[0].px.value = VR.eyeH || 1700;
  for (const p of vkAFt.P) if (p.w >= 0) { p.w += dt; if (p.w > 5) p.w = -1; } vkAFt.m.visible = vil && vkAFt.P.some(p => p.w >= 0);
  const L = vkAL.value; if (Mn.sh && (G.mode === 'moon' || G.mode === 'end')) L.set(Mn.dir.x * .8, .5, Mn.dir.z * .8).normalize(); else L.copy(Sky.u.uMoon.value).addScaledVector(vkUpY, .35).normalize();
  if (vkBanks && vkBanks.visible) vkBanks.order(e, VR.im ? vkBanks.userData.all : vkBanks.userData.hill); vkAWk.m.visible = vkGlit.visible; { const u = vkAWk.m.material.uniforms; u.uGo.value = vkAir.go; u.uK.value = vkGlit.material.uniforms.uK.value; }
  vkASeaStep(dt); vkATakeStep(dt);
  /* the take-off: flakes that wind round his way, faster as he runs */
  { const w = vkASnow[0], f = G.mode === 'launch' && scene === forest.scene; w.visible = f && (VR.im || VR.tier.id === 'high'); if (f) { const u = w.material.uniforms, v = Lq.v || 0; u.uGo.value += v * dt; u.uO.value.copy(sleigh.root.position); u.uK.value = damp(u.uK.value, clamp(v / 9 + .15), 2, dt); u.uSw.value = sstep(.6, 3, Lq.t) * 1.0; } }
}; }

/* ---------- The sleigh, its team and all that is within reach of the bench, for a PC's graphics chip ----------
   The sleigh's pieces keep their names and their turn in being built, only what they are made of is new. Nothing here is a light:
   the two lanterns, the sky in the polish and the moon on the gold are terms in these materials. */
const vkS2 = { on: VR.tier.id === 'high', M: {}, lamps: [V(.80, 1.47, 1.50), V(-.80, 1.47, 1.50)], load: null, tick: null };
if (vkS2.on) {
  const S = vkS2, SM = S.M, LU = S.u = { uLa: { value: new T.Vector4(0, -999, 0, 0) }, uLb: { value: new T.Vector4(0, -999, 0, 0) }, uS2M: { value: V(-.52, .74, -.42).normalize() } };

  /* --- what polish, brass and leather show of the night --- */
  const GL = S.gl = `uniform vec4 uLa, uLb; uniform vec3 uS2M;
vec3 s2N(vec3 n){ return normalize((vec4(n, 0.) * viewMatrix).xyz); }
vec3 s2Bump(vec3 nw, float h, float k){ vec3 dx = dFdx(vWP), dy = dFdy(vWP), r1 = cross(dy, nw), r2 = cross(nw, dx); float dt = dot(dx, r1); vec3 g = sign(dt) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(dt) * nw - g * k); }
vec3 s2Lamp(vec3 p, vec3 n){ vec3 a = uLa.xyz - p, b = uLb.xyz - p; float da = dot(a, a), db = dot(b, b); return vec3(1., .57, .23) * (uLa.w * (max(dot(n, a) / sqrt(da), 0.) * .86 + .10) / (.34 + da) + uLb.w * (max(dot(n, b) / sqrt(db), 0.) * .86 + .10) / (.34 + db)) * 1.7; }
vec3 s2Glint(vec3 p, vec3 r, float k){ vec3 a = uLa.xyz - p, b = uLb.xyz - p; float da = dot(a, a), db = dot(b, b); return vec3(1., .66, .32) * (uLa.w * pow(max(dot(r, a) / sqrt(da), 0.), k) / (.3 + da * .35) + uLb.w * pow(max(dot(r, b) / sqrt(db), 0.), k) / (.3 + db * .35)); }
vec3 s2Env(vec3 r, float ro){ float y = r.y, a = atan(r.x, r.z + 1e-4) * .15915; float n = textureLod(uNoise, vec2(a + uTime * .004, y * .25 + .1), 1. + ro * 5.).g, n2 = textureLod(uNoise, vec2(a * 4., .37 + uTime * .006), 1. + ro * 4.).g;
  vec3 c = mix(uHaze * 1.05, uHaze * .14, smoothstep(-.02, .60, y)); float b = smoothstep(.04 - ro * .3, .34, y) * smoothstep(1.2, .3, y) * uTrip * uTrip; c += pal(a * 2. + n * 1.3 + uTime * .03) * b * (.03 + 2.1 * smoothstep(.46, .74, n2 + (n - .5) * .5));
  vec3 g = mix(uHaze * .55, vec3(.10, .14, .28) + pal(n + a * 1.2 + uTime * .02) * .10 * uTrip, uSnow); c = mix(c, g, smoothstep(.03 + ro * .35, -.05 - ro * .35, y));
  float m = max(dot(r, uS2M), 0.), q = sqrt(ro); c += mix(uSunC * .8, vec3(.86, .92, 1.1), uFly) * pow(m, mix(700., 9., q)) * mix(5., .32, q); return c; }
`;
  const LP = { vHead: 'varying vec3 vLP; varying vec2 vLU;', vBody: 'vLP = position; vLU = uv;', fHead: 'varying vec3 vLP; varying vec2 vLU;' };
  const mk = S.mk = (base, o = {}) => { const m = painted(base, { rim: .3, hue: .05, tint: .01, wave: .1, ...o, vHead: LP.vHead + (o.vHead || ''), vBody: LP.vBody + (o.vBody || ''), fHead: GL + LP.fHead + (o.fHead || ''), uniforms: { ...LU, ...(o.uniforms || {}) } }); m.userData.vr = { grow: false, ...(o.vr || {}) }; return m; };
  const phong = (o = {}) => new T.MeshPhongMaterial({ vertexColors: true, specular: 0x000000, shininess: 1, ...o }), lamb = (o = {}) => new T.MeshLambertMaterial({ vertexColors: true, ...o });
  const SHINE = (ro, f0, k, amb) => `{ vec3 N_ = s2N(normal), R_ = reflect(-vd_, N_); float F_ = ${f0} + (1. - ${f0}) * pow(1. - max(dot(N_, vd_), 0.), 5.); outgoingLight += diffuseColor.rgb * (s2Lamp(vWP, N_) * 1.15 + uFly * ${amb}) + s2Env(R_, ${ro}) * F_ * ${k} + s2Glint(vWP, R_, ${ro === '.05' ? '240.' : '26.'}) * ${ro === '.05' ? '.75' : '.16'}; }`;
  S.shine = SHINE;
  function materials() {
    /* lacquer over wood: grain under the colour, fine scratches in the gloss */
    SM.lac = mk(phong(), { fColor: '{ float g_ = texture2D(uNoise, vLP.zx * vec2(.35, 5.) + vLP.y * 3.).g; float s_ = texture2D(uNoise, vLP.zy * vec2(3., .31)).r; diffuseColor.rgb *= (.24 + .34 * g_) * (.92 + .14 * s_); }',
      fNormal: 'normal = normalize(mat3(viewMatrix) * s2Bump(s2N(normal), texture2D(uNoise, vLP.zx * vec2(1.1, 9.) + vLP.y * 7.).b, .0011));', fGlow: SHINE('.05', '.07', '1.5', '.05') }); SM.lac.color = M.sleigh.color;
    /* gilding: a metal has no colour of its own, only what it mirrors */
    SM.gold = mk(phong(), { fNormal: 'normal = normalize(mat3(viewMatrix) * s2Bump(s2N(normal), texture2D(uNoise, vLP.xy * 3.1 + vLP.zz * vec2(2.3, 1.7)).g + .4 * texture2D(uNoise, vLP.xz * 9.).b, .0016));', rim: .1,
      fGlow: '{ vec3 N_ = s2N(normal), R_ = reflect(-vd_, N_); float F_ = pow(1. - max(dot(N_, vd_), 0.), 5.), w_ = texture2D(uNoise, vLP.zy * 1.7 + vLP.x).g; vec3 g_ = diffuseColor.rgb * mix(.72, 1.12, w_); outgoingLight = outgoingLight * .09 + (s2Env(R_, .20) * 1.55 + s2Lamp(vWP, N_) * .30 + s2Glint(vWP, R_, 46.) * 1.5 + .006) * mix(g_, vec3(1., .96, .88), F_ * .55); }' });
    /* buttoned leather */
    SM.quilt = mk(phong(), { fColor: '{ float n_ = texture2D(uNoise, vLU * 1.3).g; diffuseColor.rgb *= .70 + .5 * n_; }', fNormal: 'normal = normalize(mat3(viewMatrix) * s2Bump(s2N(normal), texture2D(uNoise, vLU * 5.3).b * .8 + texture2D(uNoise, vLU * 13.).r * .35, .0021));', fGlow: SHINE('.30', '.04', '1.1', '.06') });
    SM.wood = mk(phong({ map: TX.wood, bumpMap: TX.wood, bumpScale: 1.6 }), { fGlow: SHINE('.24', '.04', '.9', '.05') });
    /* crusted snow */
    SM.snow = mk(lamb(), { rim: .55, fColor: '{ float n_ = texture2D(uNoise, vLP.xz * 3.1 + vLP.y * 2.).g, g_ = texture2D(uNoise, vLP.xz * 9. + vLP.y * 5.).r; diffuseColor.rgb *= mix(vec3(.62, .72, .95), vec3(1.), n_); diffuseColor.rgb += step(.955, g_) * (.5 + .5 * sin(uTime * 3. + g_ * 700.)) * .9; }', fNormal: 'normal = normalize(mat3(viewMatrix) * s2Bump(s2N(normal), texture2D(uNoise, vLP.xz * 2.7 + vLP.y * 2.).b + .5 * texture2D(uNoise, vLP.xz * 7.).g, .010));', fGlow: '{ vec3 N_ = s2N(normal); outgoingLight += diffuseColor.rgb * (s2Lamp(vWP, N_) * .9 + vec3(.05, .07, .14) * uFly); }' });
    /* holly: leaves with a wax on them, berries */
    SM.leaf = mk(phong({ side: T.DoubleSide }), { fGlow: SHINE('.16', '.06', '1.2', '.07') });
    /* fur, drawn as shells one over the other. aS: how far out, the roots are dark */
    const shell = (k, extra = {}) => mk(lamb(), { rim: .45, vHead: 'attribute float aS; varying float vSh;', vBody: 'vSh = aS;', fHead: 'varying float vSh;', fColor: `{ vec2 q_ = vLU * vec2(${k}, ${k}); float h_ = texture2D(uNoise, q_).r * .80 + texture2D(uNoise, q_ * .37 + .3).b * .42; cov_ *= vSh < .01 ? 1. : clamp((h_ - vSh * .98) * 5.5, 0., 1.); if (cov_ < .03) discard; diffuseColor.rgb *= mix(.42, 1.12, vSh * vSh * .6 + vSh * .4); }`, fGlow: '{ vec3 N_ = s2N(normal); outgoingLight += diffuseColor.rgb * (s2Lamp(vWP, N_) * (.55 + .6 * vSh) + vec3(.10, .115, .17) * uFly) + vec3(.50, .62, 1.05) * pow(1. - abs(dot(N_, vd_)), 2.4) * clamp(N_.y * .6 + .5, 0., 1.) * uFly * .28 * vSh; }', ...extra });
    SM.fur = shell(1.55); SM.fur.alphaToCoverage = true;
    /* wool of his sleeves and coat */
    SM.wool = mk(lamb({ normalMap: TX.cloth_n }), { rim: .12, fColor: 'diffuseColor.rgb *= mix(.24, .82, texture2D(normalMap, vNormalMapUv).b);', fNormal: '{ vec3 q_ = texture2D(normalMap, vNormalMapUv).xyz; normal = normalize(normalize(vNormal) * faceDirection + (tbn[0] * (q_.x * 2. - 1.) + tbn[1] * (q_.y * 2. - 1.)) * 1.2); }', fGlow: '{ vec3 N_ = s2N(normal); float f_ = pow(1. - abs(dot(N_, vd_)), 3.); outgoingLight += diffuseColor.rgb * (s2Lamp(vWP, N_) * 1.1 + .06 * uFly) + diffuseColor.rgb * f_ * 1.1; }' }); SM.wool.color = M.coat.color;
    /* glove leather: grain, creases across the joints, two seams along each finger */
    SM.glove = mk(phong({ side: T.DoubleSide }), { vHead: 'attribute vec3 aP2, aN2; uniform float uOpen;', vBody: 'transformed = mix(transformed, aP2, uOpen);', uniforms: { uOpen: { value: 0 } }, fColor: '{ float n_ = texture2D(uNoise, vLU * vec2(.9, 7.)).g; diffuseColor.rgb *= .66 + .6 * n_; float s_ = min(abs(vLU.x - .25), abs(vLU.x - .75)); float d_ = smoothstep(.2, .6, sin(vLU.y * 1500.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .52, .30), smoothstep(.026, .012, abs(s_ - .030)) * d_ * .75); diffuseColor.rgb *= 1. - .5 * smoothstep(.014, .0, s_); }',
      fNormal: '{ float s_ = min(abs(vLU.x - .25), abs(vLU.x - .75)); normal = normalize(mat3(viewMatrix) * s2Bump(s2N(normal), texture2D(uNoise, vLU * vec2(1.7, 16.)).b * .55 + texture2D(uNoise, vLU * vec2(.35, 26.)).g * .8 - smoothstep(.03, .0, s_) * 1.4, .0013)); }', fGlow: SHINE('.34', '.05', '1.3', '.09') });
    /* straps: the reins and all harness */
    SM.strap = mk(phong({ side: T.DoubleSide }), { fColor: '{ float n_ = texture2D(uNoise, vLU * vec2(.4, 2.6)).g; diffuseColor.rgb *= .62 + .7 * n_; float e_ = abs(fract(vLU.x) - .5); float d_ = smoothstep(.1, .5, sin(vLU.y * 520.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.85, .72, .42), smoothstep(.045, .02, abs(e_ - .36)) * d_ * .8); }', fNormal: 'normal = normalize(mat3(viewMatrix) * s2Bump(s2N(normal), texture2D(uNoise, vLU * vec2(1., 9.)).b, .0012));', fGlow: SHINE('.28', '.05', '1.2', '.09') });
    /* wrapping paper: a pattern for each present, printed by the numbers in uv */
    SM.paper = null;
  }

  /* --- building: like the game's Batch, with room for fur and for a second shape to bend into --- */
  const kit = S.kit = () => ({ b: {}, add(k, g, m, c = 0xffffff, o = {}) {
    const b = this.b[k] || (this.b[k] = { position: [], normal: [], uv: [], color: [], aS: [], aP2: [], aN2: [], i: [] }), A = g.attributes, n = A.position.count, base = b.position.length / 3, M4 = m || _m.identity(), NM = _nm.getNormalMatrix(M4); let q = 1; if (Array.isArray(c)) { q = c[1]; c = c[0]; } _c.set(c); const r = _c.r * q, gg = _c.g * q, l = _c.b * q;
    for (let i = 0; i < n; i++) { const x = A.position.getX(i), y = A.position.getY(i), z = A.position.getZ(i); _v.set(x, y, z).applyMatrix4(M4); b.position.push(_v.x, _v.y, _v.z); _n.fromBufferAttribute(A.normal, i).applyMatrix3(NM).normalize(); b.normal.push(_n.x, _n.y, _n.z); b.uv.push(A.uv ? A.uv.getX(i) * (o.su || 1) : 0, A.uv ? A.uv.getY(i) * (o.sv || 1) : 0); if (o.tint) { const t = o.tint(x, y, z, i); b.color.push(t[0], t[1], t[2]); } else b.color.push(r, gg, l); b.aS.push(A.aS ? A.aS.getX(i) : 0); if (A.aP2) { _v.fromBufferAttribute(A.aP2, i).applyMatrix4(M4); b.aP2.push(_v.x, _v.y, _v.z); _n.fromBufferAttribute(A.aN2, i).applyMatrix3(NM).normalize(); b.aN2.push(_n.x, _n.y, _n.z); } }
    if (g.index) for (let i = 0, I = g.index; i < I.count; i++) b.i.push(base + I.getX(i)); else for (let i = 0; i < n; i++) b.i.push(base + i); g.dispose(); return this; },
  geo(k) { const b = this.b[k], g = new T.BufferGeometry(); for (const a of ['position', 'normal', 'color']) g.setAttribute(a, new T.Float32BufferAttribute(b[a], 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2)); if (k === 'fur') g.setAttribute('aS', new T.Float32BufferAttribute(b.aS, 1)); if (b.aP2.length) { g.setAttribute('aP2', new T.Float32BufferAttribute(b.aP2, 3)); g.setAttribute('aN2', new T.Float32BufferAttribute(b.aN2, 3)); } g.setIndex(b.i); return g; },
  to(parent, o = {}) { const out = {}; for (const k in this.b) { const me = new T.Mesh(this.geo(k), SM[k] || M[k]); me.name = k; me.castShadow = !!o.cast && k !== 'glow' && k !== 'fur'; me.receiveShadow = k !== 'glow'; me.frustumCulled = false; parent.add(me); out[k] = me; } this.b = {}; return out; } });
  const sheet = (nu, nv, f, su = 1, sv = 1, flip) => { const N = (nu + 1) * (nv + 1), p = new Float32Array(N * 3), uv = new Float32Array(N * 2), ix = []; let k = 0; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) { p.set(f(i / nu, j / nv), k * 3); uv[k * 2] = i / nu * su; uv[k * 2 + 1] = j / nv * sv; } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; flip ? ix.push(a, b, a + 1, a + 1, b, b + 1) : ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const line = pts => { const c = new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2] || 0)), false, 'catmullrom', .5); return t => c.getPoint(clamp(t)); };
  /* fur along a line: shells round it, longer to the outside, hanging a little */
  const fur = S.fur = (pts, rad, o = {}) => { const seg = o.seg || 40, rs = o.rs || 9, sh = o.sh || 14, c = new T.CatmullRomCurve3(pts, !!o.closed), base = new T.TubeGeometry(c, seg, 1, rs, !!o.closed), p = base.attributes.position, n = base.attributes.normal, P = [], N = [], A = [], Q = [], ix = [], q = V(), len = c.getLength(), L = o.len || rad * .8; for (let s = 0; s < sh; s++) { const f = s / (sh - 1), b0 = P.length / 3; for (let i = 0; i <= seg; i++) { c.getPointAt(o.closed ? (i / seg) % 1 : i / seg, q); const ii = o.closed ? i % seg : i, end = o.closed ? 1 : Math.sqrt(clamp(Math.min(i, seg - i) / 1.6 + .02)); for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j, r = (rad * (.78 + hash2(ii * 7 + 3, (j % rs) * 13 + 5) * .3) + f * L) * end, a = [p.getX(k) - q.x, p.getY(k) - q.y, p.getZ(k) - q.z]; P.push(q.x + a[0] * r + (o.dx || 0) * f * f * L, q.y + a[1] * r * (o.sq || 1) - f * f * L * (o.drop === undefined ? .45 : o.drop), q.z + a[2] * r + (o.dz || 0) * f * f * L); N.push(n.getX(k), n.getY(k), n.getZ(k)); A.push(f); Q.push(i / seg * len, j / rs * rad * 6.28); } } for (let i = 0, I = base.index; i < I.count; i++) ix.push(b0 + I.getX(i)); } base.dispose(); const g = new T.BufferGeometry(), set = (k, a, z) => g.setAttribute(k, new T.Float32BufferAttribute(a, z)); set('position', P, 3); set('normal', N, 3); set('aS', A, 1); set('uv', Q, 2); g.setIndex(ix); return g; };
  /* snow that has frozen onto an edge: a lumpy ridge with gaps in it */
  const crust = (pts, w, h, seg = 34, gap = .3, sd = 1) => { const c = line(pts), up = o => o; return sheet(seg, 6, (u, v) => { const p = c(u), a = v * Math.PI, n = clamp((vnoise(u * seg * .42 + sd * 17, sd * 3.1) - gap) * 2.6), e = Math.sqrt(clamp(Math.min(u, 1 - u) * 14)), k = n * e * (.75 + .5 * vnoise(u * seg * 1.3 + sd, v * 3)); const t = c(Math.min(1, u + .01)).sub(c(Math.max(0, u - .01))).normalize(), s = V(t.z, 0, -t.x); if (s.lengthSq() < .01) s.set(1, 0, 0); s.normalize(); const q = Math.cos(a) * w * (k > .02 ? .35 + .65 * k : 0), y = Math.sin(a) * h * k - .004; return up([p.x + s.x * q, p.y + y, p.z + s.z * q]); }, 1, 1); };
  /* a line that rolls itself up */
  const spiral = (cx, cy, r, a0, turns, dir = 1, n = 26, to = .16) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + dir * t * turns * TAU, q = r * mix(1, to, Math.pow(t, .8)); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });
  Object.assign(S, { sheet, line, crust, spiral });

  /* ---------- the sleigh ---------- */
  const TOPZ = line([[-1.62, 1.60], [-1.36, 1.49], [-1.08, 1.27], [-.78, 1.11], [-.3, .99], [.3, .97], [.72, 1.04], [1.08, 1.18], [1.40, 1.42]]);
  const side = (s, u, v, d = 0) => { const t = TOPZ(u), e = 2 * u - 1, z = mix(mix(-1.18, 1.10, u), t.x, v) + e * Math.abs(e * e) * .10 * Math.sin(v * Math.PI), y = mix(.47, t.y, v); return [s * (.600 + .115 * Math.sin(v * 2.2) + .025 * v + d), y, z]; };
  const onSide = (s, z, y, d) => { let u = clamp((z + 1.3) / 2.5), v = .5; for (let i = 0; i < 4; i++) { const t = TOPZ(u); v = clamp((y - .47) / (t.y - .47)); u = clamp((z - mix(-1.18, -1.62, v)) / (mix(1.10, 1.40, v) - mix(-1.18, -1.62, v))); } return side(s, u, v, d); };
  const DASH = line([[.50, .96], [.57, 1.07], [.72, 1.17], [.92, 1.24], [1.12, 1.31], [1.30, 1.41], [1.43, 1.53]]), bow = x => .09 * (1 - Math.min(1, x * x / .36));
  const dash = (u, v, d = 0) => { const p = DASH(v), a = DASH(Math.min(1, v + .02)), b = DASH(Math.max(0, v - .02)), l = Math.hypot(a.x - b.x, a.y - b.y) || 1, ny = (a.y - b.y) / l, nz = -(a.x - b.x) / l, x = (2 * u - 1) * (.605 - .03 * v * v); return [x, p.x + ny * d, p.y + nz * d + bow(x)]; };
  const BACK = line([[.50, -1.14], [.80, -1.28], [1.10, -1.37], [1.40, -1.45], [1.62, -1.58]]);
  const back = (u, v, d = 0) => { const p = BACK(v), x = (2 * u - 1) * (.60 + .06 * v), e = 1 - (2 * u - 1) * (2 * u - 1); return [x, p.x + e * .13 * v * v, p.y - d - e * .10]; };
  const tuft = (a, b) => Math.pow(Math.abs(Math.sin(Math.PI * a) * Math.sin(Math.PI * b)), .42), GOLD = 0xf2b544, GOLD2 = 0xd8963a, GREEN = 0x0f4a2c;
  const strip = (K, f, r, n = 40, c = GOLD, k = 'gold') => K.add(k, tube(Array.from({ length: 15 }, (_, i) => V(...f(i / 14))), r, n, 8), null, c);
  const pearls = (K, f, n, r, c = GOLD, q = 6) => { for (let i = 0; i < n; i++) K.add('gold', new T.SphereGeometry(r, q, q > 7 ? 7 : 5), mat4(...f((i + .5) / n)), c); };
  /* carved work: a stem that swells and rolls up, laid on whatever face F describes */
  const carve = (K, P, F, r, n = 34, c = GOLD) => { const at = P.map(p => V(...F(p[0], p[1]))); K.add('gold', tube(at, t => r * (.30 + .70 * Math.pow(Math.sin(Math.PI * clamp(t * .86 + .10)), .7)), n, 8), null, c); const e = at[at.length - 1]; K.add('gold', new T.SphereGeometry(r * 1.5, 8, 7), mat4(e.x, e.y, e.z), c); };
  const leaf = (K, F, x, y, a, l, w, c = GOLD, k = 'gold', lift = .012) => { const n = 7, m = 4, ca = Math.cos(a), sa = Math.sin(a); K.add(k, sheet(n, m * 2, (u, v) => { const e = v * 2 - 1, q = w * Math.pow(Math.sin(Math.PI * Math.min(.985, u * .94 + .05)), .8) * (1 + .22 * Math.cos(u * 19)), X = u * l, Y = e * q + .22 * l * u * u; const p = F(x + X * ca - Y * sa, y + X * sa + Y * ca), h = lift * (1 - e * e) * Math.sin(Math.PI * clamp(u + .12)) + lift * .4 * Math.sin(u * 3); const o = F(x + X * ca - Y * sa, y + X * sa + Y * ca, 1); return [p[0] + (o[0] - p[0]) * h, p[1] + (o[1] - p[1]) * h, p[2] + (o[2] - p[2]) * h]; }, 1, 1), null, c); };
  const star = (K, k, F, x, y, r0, r1, h, n = 5, c = GOLD) => { const g = new T.BufferGeometry(), P = [], O = F(x, y, h); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + Math.PI / 2, b = (i + 1) / (n * 2) * TAU + Math.PI / 2, ra = i % 2 ? r1 : r0, rb = i % 2 ? r0 : r1; P.push(...O, ...F(x + Math.cos(a) * ra, y + Math.sin(a) * ra), ...F(x + Math.cos(b) * rb, y + Math.sin(b) * rb)); } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); K.add(k, g, null, c); K.b[k] && 0; };

  function sides(K, s) {
    K.add('lac', sheet(56, 20, (u, v) => side(s, u, v, .022), 1, 1, s > 0), null, 0xffffff);
    K.add('quilt', sheet(84, 30, (u, v) => { const p = side(s, u, v, 0), m = clamp(Math.min(u, 1 - u) * 16) * clamp(Math.min(v, 1 - v) * 9), h = tuft((p[2] + p[1]) * 4.4, (p[2] - p[1]) * 4.4); p[0] -= s * (.012 + .040 * h * m); return p; }, 5.2, 1.7, s < 0), null, GREEN);
    for (let a = -9; a < 14; a++) for (let b = -14; b < 9; b++) { const z = (a + b) / 8.8, y = (a - b) / 8.8; if (y < .58 || z < -1.25 || z > 1.18) continue; const t = TOPZ(clamp((z + 1.62) / 3.02)); if (y > t.y - .07) continue; const p = onSide(s, z, y, -.018); K.add('gold', new T.SphereGeometry(.014, 7, 5), mat4(p[0], p[1], p[2]), GOLD2); }
    const F = (z, y, d = 0) => onSide(s, z, y, .026 + d);
    strip(K, t => side(s, t, .985, .020), .019, 60); strip(K, t => side(s, t, .02, .024), .017, 44); strip(K, t => side(s, .004, t, .02), .016, 18); strip(K, t => side(s, .996, t, .02), .016, 18); strip(K, t => side(s, mix(.045, .955, t), .13, .025), .0055, 40, GOLD2); strip(K, t => side(s, mix(.05, .95, t), .87, .025), .0055, 50, GOLD2);
    pearls(K, t => side(s, mix(.02, .98, t), .065, .026), 46, .0085, GOLD); pearls(K, t => side(s, mix(.02, .98, t), .93, .026), 52, .0085, GOLD);
    for (const [cx, dir] of [[.42, 1], [-.52, -1]]) { const sp = spiral(cx, .735, .135, dir > 0 ? Math.PI : 0, 1.35, dir > 0 ? -1 : 1); carve(K, [[cx - dir * .43, .80], [cx - dir * .34, .66], [cx - dir * .22, .64], ...sp], F, .019, 60); carve(K, [...spiral(cx + dir * .30, .80, .075, dir > 0 ? Math.PI * .9 : Math.PI * .1, 1.2, dir).reverse(), [cx + dir * .17, .66], [cx + dir * .06, .585]].reverse(), F, .013, 40); leaf(K, F, cx + dir * .12, .66, dir > 0 ? -.5 : Math.PI + .5, .20, .035); leaf(K, F, cx - dir * .20, .66, dir > 0 ? 2.2 : .9, .15, .03); leaf(K, F, cx - dir * .30, .64, dir > 0 ? 3.3 : -.15, .14, .028); }
    { const q = Array.from({ length: 25 }, (_, i) => { const a = i / 24 * TAU; return [-.05 + Math.cos(a) * .088, .735 + Math.sin(a) * .105]; }); const at = q.map(p => V(...F(p[0], p[1]))); K.add('gold', tube(at, .012, 40, 7), null, GOLD); star(K, 'gold', F, -.05, .735, .072, .030, .024, 8, 0xffd070); }
    K.add('fur', fur(Array.from({ length: 13 }, (_, i) => { const p = side(s, mix(.015, .93, i / 12), 1, -.018); return V(p[0], p[1] + .020, p[2]); }), .036, { seg: 74, len: .036, sh: 13, sq: .8 }), null, 0xf1efe8);
  }
  function runner(K, s) {
    const c = [[-1.62, .17], [-1.50, .10], [-.8, .075], [0, .07], [.9, .075], [1.35, .10], [1.66, .20], [1.86, .38], ...spiral(1.72, .62, .235, -.95, 1.28, 1, 20, .22)].map(p => V(s * .56, p[1], p[0]));
    K.add('lac', tube(c, t => .040 * (t > .72 ? mix(1, .42, sstep(.72, 1, t)) : 1), 96, 10), null, 0xffffff); K.add('gold', tube(c.slice(0, 13).map((p, i) => V(p.x, p.y - (i < 7 ? .036 : .02), p.z + (i < 7 ? 0 : .032))), .015, 50, 7), null, 0xcfd6e2);
    K.add('gold', new T.SphereGeometry(.034, 12, 9), mat4(s * .56, .62, 1.72), GOLD); K.add('snow', crust([[s * .56, .108, -1.5], [s * .56, .108, -.4], [s * .56, .108, .6], [s * .56, .135, 1.34], [s * .56, .25, 1.70]], .046, .05, 60, .2, s + 3), null, 0xffffff);
  }
  function struts(K) {
    for (const s of [-1, 1]) for (const z of [-1, 0, 1]) { K.add('lac', tube([V(s * .56, .10, z), V(s * .50, .24, z + .02), V(s * .53, .38, z), V(s * .58, .47, z)], t => .030 - .008 * Math.sin(t * Math.PI), 16, 9), null, 0xffffff); const F = (a, b) => [s * .565, b, z + a]; for (const d of [-1, 1]) carve(K, [[0, .16], ...spiral(d * .13, .33, .07, d > 0 ? -2.2 : -.94, 1.05, -d, 18)], F, .011, 30); K.add('gold', new T.TorusGeometry(.034, .010, 6, 14), mat4(s * .515, .29, z, Math.PI / 2, 0, 0), GOLD); }
    for (const z of [-1, 0, 1]) K.add('lac', cyl(.026, .026, 1.1, 10), mat4(0, .33, z, 0, 0, Math.PI / 2), 0xffffff);
  }
  function floor(K) { for (let i = 0; i < 7; i++) { const x = -.51 + i * .17; K.add('wood', rbox(.163, .045, 2.26, .012), mat4(x, .485, -.05), [0xa8794c, .82 + .3 * hash2(i, 5)], { su: 1.4, sv: 5.5 }); for (const z of [-1.05, -.1, .95]) for (const e of [-1, 1]) K.add('gold', new T.SphereGeometry(.008, 6, 4), mat4(x + e * .05, .509, z), 0x9aa0a8); } K.add('snow', crust([[-.5, .505, .92], [-.2, .505, .96], [.1, .505, .93], [.5, .505, .95]], .05, .035, 40, .42, 7), null, 0xffffff); }
  function rear(K) {
    K.add('lac', sheet(30, 22, (u, v) => back(u, v, .03), 1, 1, true), null, 0xffffff); K.add('quilt', sheet(44, 34, (u, v) => { const p = back(u, v, -.01), m = clamp(Math.min(u, 1 - u) * 10) * clamp(Math.min(v, 1 - v) * 9); p[2] += .036 * tuft((p[0] + p[1]) * 4.4, (p[0] - p[1]) * 4.4) * m; return p; }, 2.4, 2, false), null, GREEN);
    const F = (x, y, d = 0) => { const v = clamp((y - .5) / 1.18), u = clamp(x / (.60 + .06 * v) * .5 + .5); return back(u, v, .034 + d); };
    strip(K, t => back(t, 1, .02), .022, 40); strip(K, t => back(t, .02, .03), .017, 24); for (const e of [.012, .988]) strip(K, t => back(e, t, .03), .017, 26); pearls(K, t => back(mix(.06, .94, t), .07, .036), 26, .009); for (const e of [.055, .945]) pearls(K, t => back(e, mix(.1, .92, t), .036), 22, .009);
    star(K, 'gold', F, 0, 1.13, .225, .085, .055, 8, 0xffcf68); { const at = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * TAU; return V(...F(Math.cos(a) * .262, 1.13 + Math.sin(a) * .262)); }); K.add('gold', tube(at, .013, 60, 7), null, GOLD); }
    for (const s of [-1, 1]) { carve(K, [[s * .30, 1.36], [s * .40, 1.30], ...spiral(s * .43, 1.17, .085, s > 0 ? 1.4 : 1.74, 1.3, -s)], F, .017, 50); carve(K, [[s * .28, .86], [s * .37, .84], ...spiral(s * .43, .74, .085, s > 0 ? 1.4 : 1.74, 1.3, -s)], F, .017, 50); leaf(K, F, s * .31, .92, s > 0 ? -1.2 : -1.94, .20, .035); leaf(K, F, s * .06, .72, s > 0 ? -.3 : Math.PI + .3, .24, .036); }
    K.add('fur', fur(Array.from({ length: 11 }, (_, i) => { const p = back(mix(.01, .99, i / 10), 1, -.02); return V(p[0], p[1] + .025, p[2]); }), .045, { seg: 52, len: .042, sh: 14, sq: .85 }), null, 0xf1efe8); K.add('snow', crust([[-.62, 1.66, -1.60], [-.3, 1.76, -1.69], [0, 1.79, -1.72], [.3, 1.76, -1.69], [.62, 1.66, -1.60]], .035, .045, 40, .45, 11), null, 0xffffff);
  }
  function bench(K) {
    const seat = (u, v) => { const x = (2 * u - 1) * .585, t = v * 1.18, z = t < 1 ? mix(-.42, .17, t) : .17 + .035 * Math.sin((t - 1) / .18 * 1.57), y = t < 1 ? .955 : .955 - .20 * (t - 1) / .18; const m = clamp(Math.min(u, 1 - u) * 12) * clamp(Math.min(v, .86 - v) * 9); return [x, y + .050 * tuft((x + z) * 4.6, (x - z) * 4.6) * m + .02 * m, z + (t > .9 ? .02 * Math.sin(u * 40) * .2 : 0)]; };
    K.add('quilt', sheet(52, 34, seat, 2.4, 1.6, true), null, GREEN); K.add('lac', sheet(20, 6, (u, v) => [(2 * u - 1) * .585, mix(.77, .50, v), .165], 1, 1, true), null, 0xffffff); strip(K, t => [(2 * t - 1) * .58, .765, .185], .013, 10); strip(K, t => [(2 * t - 1) * .58, .53, .172], .008, 10, GOLD2); pearls(K, t => [(2 * t - 1) * .56, .735, .172], 24, .009);
    const F = (x, y, d = 0) => [x, y, .172 + d]; star(K, 'gold', F, 0, .635, .055, .024, .02, 8); for (const s of [-1, 1]) carve(K, [[s * .08, .63], [s * .18, .59], [s * .26, .60], ...spiral(s * .36, .645, .055, s > 0 ? -2.6 : -.54, 1.2, s, 18)], F, .011, 40);
    K.add('quilt', sheet(44, 24, (u, v) => { const x = (2 * u - 1) * .585, y = mix(.94, 1.50, v), z = -.43 - .10 * v, m = clamp(Math.min(u, 1 - u) * 12) * clamp(Math.min(v, 1 - v) * 9); return [x, y, z + .045 * tuft((x + y) * 4.6, (x - y) * 4.6) * m]; }, 2.4, 1.2, false), null, GREEN); K.add('lac', sheet(12, 8, (u, v) => [(2 * u - 1) * .59, mix(.94, 1.50, v), -.455 - .10 * v], 1, 1, true), null, 0xffffff); strip(K, t => [(2 * t - 1) * .59, 1.515, -.535], .024, 10);
    /* the dash: what he has before his knees the whole night */
    K.add('lac', sheet(40, 30, (u, v) => dash(u, v, -.02), 1, 1, false), null, 0xffffff); K.add('lac', sheet(40, 22, (u, v) => dash(u, mix(.34, 1, v), .016), 1, 1, true), null, 0xffffff);
    K.add('quilt', sheet(56, 18, (u, v) => { const V_ = mix(.02, .35, v), p = dash(u, V_, 0), q = dash(u, V_, 1), m = clamp(Math.min(u, 1 - u) * 14) * clamp(Math.min(v, 1 - v) * 7), h = .016 + .040 * tuft((p[0] + v * .42) * 4.6, (p[0] - v * .42) * 4.6) * m; return [p[0] + (q[0] - p[0]) * h, p[1] + (q[1] - p[1]) * h, p[2] + (q[2] - p[2]) * h]; }, 2.4, .9, true), null, GREEN);
    const D = (x, y, d = 0) => dash(clamp(x / 1.2 + .5), y, .020 + d); /* y runs 0 to 1 up the board */
    const L = .98, yk = v => v / L; strip(K, t => dash(t, .355, .018), .017, 34); strip(K, t => dash(t, .975, .02), .015, 34); for (const e of [.012, .988]) strip(K, t => dash(e, mix(.355, .975, t), .018), .015, 20);
    pearls(K, t => dash(mix(.03, .97, t), .405, .022), 44, .0085); pearls(K, t => dash(mix(.03, .97, t), .925, .022), 44, .0085); for (const e of [.045, .955]) pearls(K, t => dash(e, mix(.43, .90, t), .022), 14, .0085);
    const FD = (x, y, d = 0) => D(x, .665 + yk(y), d); { const at = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * TAU; return V(...FD(Math.cos(a) * .165, Math.sin(a) * .165, .006)); }); K.add('gold', tube(at, .015, 60, 8), null, GOLD); const a2 = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * TAU; return V(...FD(Math.cos(a) * .138, Math.sin(a) * .138, .004)); }); K.add('gold', tube(a2, .006, 60, 6), null, GOLD2); K.add('quilt', sheet(20, 8, (u, v) => FD(Math.cos(u * TAU) * .16 * v, Math.sin(u * TAU) * .16 * v, .004), 1, 1, false), null, 0x0b1a3c); }
    /* its shield: a fly agaric in enamel, with rays */
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r0 = .098, r1 = i % 2 ? .118 : .131; K.add('gold', tube([V(...FD(Math.cos(a) * r0, Math.sin(a) * r0, .006)), V(...FD(Math.cos(a) * r1, Math.sin(a) * r1, .006))], t => .0045 * (1 - t * .8), 3, 5), null, 0xffd070); }
    K.add('leaf', sheet(26, 10, (u, v) => { const a = u * Math.PI, r = .082 * v; return FD(Math.cos(a) * r, -.004 + Math.sin(a) * r * .92, .006 + .034 * Math.sqrt(Math.max(0, 1 - v * v)) * Math.min(1, Math.sin(a) * 3 + .25)); }, 1, 1, true), null, 0xb80a10); K.add('leaf', sheet(12, 6, (u, v) => { const e = 2 * u - 1; return FD(e * mix(.028, .018, Math.sin(v * 3)), mix(-.004, -.086, v), .006 + .018 * Math.sqrt(1 - e * e * .96)); }, 1, 1, false), null, 0xf0e4c8); for (const [x, y, r] of [[-.040, .030, .013], [.004, .052, .014], [.044, .026, .012], [-.010, .020, .010], [-.064, .008, .008], [.020, .010, .009], [.066, .006, .007]]) K.add('leaf', new T.SphereGeometry(r, 8, 6), mat4(...FD(x, y, .036 - Math.hypot(x, y) * .28)), 0xfff6e4);
    for (const s of [-1, 1]) { carve(K, [[s * .19, .06], [s * .25, .115], [s * .32, .125], ...spiral(s * .405, .055, .078, s > 0 ? 1.75 : 1.39, 1.4, -s)], FD, .017, 60); carve(K, [[s * .19, -.05], [s * .25, -.13], [s * .33, -.15], ...spiral(s * .43, -.105, .060, s > 0 ? -1.9 : -1.24, 1.35, s)], FD, .015, 56); leaf(K, FD, s * .30, .115, s > 0 ? .75 : Math.PI - .75, .13, .028); leaf(K, FD, s * .22, .02, s > 0 ? -.05 : Math.PI + .05, .15, .026); leaf(K, FD, s * .34, -.14, s > 0 ? -.45 : Math.PI + .45, .12, .024); leaf(K, FD, s * .47, .10, s > 0 ? 1.0 : Math.PI - 1.0, .11, .024); leaf(K, FD, s * .48, -.02, s > 0 ? -.4 : Math.PI + .4, .09, .022); }
  }
  const TOP = x => [x, 1.505, 1.555 + bow(x)];      /* the gilded roll on top of the dash */
  function crown(K) {
    K.add('gold', tube(Array.from({ length: 13 }, (_, i) => V(...TOP(mix(-.60, .60, i / 12)))), .050, 50, 14), null, GOLD); for (let i = 0; i < 9; i++) { const x = -.52 + i * .13, p = TOP(x); K.add('gold', new T.TorusGeometry(.0515, .0065, 6, 20), mat4(p[0], p[1], p[2], 0, Math.PI / 2, 0), GOLD2); }
    /* two great volutes at its ends */
    for (const s of [-1, 1]) { const q = [V(s * .56, 1.36, 1.50), V(s * .64, 1.50, 1.57), V(s * .665, 1.64, 1.60), ...spiral(s * .535, 1.72, .150, s > 0 ? -.2 : Math.PI + .2, 1.55, s, 30, .15).map(p => V(p[0], p[1], 1.60))]; K.add('gold', tube(q, t => .036 * mix(1, .40, t), 90, 10), null, GOLD); K.add('gold', new T.SphereGeometry(.030, 12, 9), mat4(s * .535, 1.72, 1.60), 0xffd070); for (let i = 0; i < 12; i++) { const a = (s > 0 ? -.2 : Math.PI + .2) + s * i / 12 * TAU * .92, r = .150 * mix(1, .16, Math.pow(i / 12 * .59, .8)); K.add('gold', new T.SphereGeometry(.0105, 7, 5), mat4(s * .535 + Math.cos(a) * r, 1.72 + Math.sin(a) * r, 1.562), 0xffd070); } const F = (x, y, d = 0) => [x, y, 1.575 - d]; leaf(K, F, s * .66, 1.56, s > 0 ? .75 : Math.PI - .75, .17, .040, GOLD, 'gold', .02); leaf(K, F, s * .645, 1.50, s > 0 ? -.1 : Math.PI + .1, .13, .032, GOLD, 'gold', .02);
      /* rings the reins run through */
      { const p = TOP(s * .30); K.add('gold', new T.TorusGeometry(.036, .0075, 8, 22), mat4(p[0], p[1] + .092, p[2], 0, 0, 0), 0xffd98a); K.add('gold', cyl(.020, .012, .03, 12), mat4(p[0], p[1] + .052, p[2]), GOLD); }
      /* the lantern hangs from an arm of wrought brass */
      const L = S.lamps[s > 0 ? 0 : 1]; K.add('gold', tube([V(s * .63, 1.45, 1.55), V(s * .72, 1.56, 1.56), V(L.x - s * .02, 1.70, L.z + .03), V(L.x, 1.72, L.z), V(L.x, 1.69, L.z)], .010, 24, 7), null, GOLD2); lamp(K, L.x, L.y, L.z); }
    star(K, 'gold', (x, y, d = 0) => [x, y, 1.64 - d], 0, 1.625, .060, .026, .024, 5, 0xffd070); star(K, 'gold', (x, y, d = 0) => [-x, y, 1.64 + d], 0, 1.625, .060, .026, .024, 5, 0xffd070);
    /* bells on a strap below the roll */
    K.add('strap', sheet(60, 3, (u, v) => { const p = dash(u, .945, .030), a = v * Math.PI - Math.PI / 2; return [p[0], p[1] + Math.sin(a) * .017 - .012 * Math.sin(u * Math.PI * 6) * Math.sin(u * Math.PI * 6), p[2] - Math.cos(a) * .004]; }, 1, 1.2, true), null, 0x5a1712); for (let i = 0; i < 15; i++) { const u = (i + .5) / 15, p = dash(u, .945, .046); bell(K, p[0], p[1] - .030 - .012 * Math.pow(Math.sin(u * Math.PI * 6), 2), p[2], .021); }
    /* holly along the roll, with small lights in it */
    let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 92; i++) { const x = mix(-.57, .57, (i + r()) / 92); if (Math.abs(Math.abs(x) - .30) < .045 || Math.abs(x) < .05) continue; const p = TOP(x), a = mix(-.9, 1.5, r()), n = [0, Math.sin(a), -Math.cos(a)]; hollyLeaf(K, p[0], p[1] + n[1] * .052, p[2] + n[2] * .052, a, r() * TAU, .052 + r() * .026, r()); if (i % 3 === 0) for (let b = 0; b < 2 + (i % 2); b++) K.add('leaf', new T.SphereGeometry(.0105, 8, 6), mat4(p[0] + (r() - .5) * .028, p[1] + n[1] * .066 + (r() - .5) * .022, p[2] + n[2] * .066 + (r() - .5) * .022), 0xc20c10); if (i % 7 === 2) K.add('glow', new T.SphereGeometry(.0085, 7, 6), mat4(p[0], p[1] + n[1] * .080, p[2] + n[2] * .080), [[0xffc060, 0xff5a3a, 0x7ad06a, 0xffd890, 0x6aa8ff][i % 5], 2.4]); }
    K.add('snow', crust([[-.56, 1.548, 1.60], [-.3, 1.550, 1.655], [0, 1.550, 1.675], [.3, 1.550, 1.655], [.56, 1.548, 1.60]], .034, .030, 60, .38, 5), null, 0xffffff);
  }
  function hollyLeaf(K, x, y, z, tilt, turn, l, k) { const m = mat4(x, y, z, 0, 0, 0).multiply(new T.Matrix4().makeRotationX(-Math.PI / 2 + tilt + Math.PI / 2 - .35)).multiply(new T.Matrix4().makeRotationZ(turn)); K.add('leaf', sheet(8, 4, (u, v) => { const e = v * 2 - 1, w = l * .30 * Math.pow(Math.sin(Math.PI * clamp(u * .96 + .02)), .7) * (.72 + .42 * Math.abs(Math.cos(u * Math.PI * 4))); return [u * l, e * w, .010 * (e * e) + .012 * Math.sin(u * 3) + .006 * Math.cos(u * 12) * e * e]; }), m, 0x1c5a2a, { tint: (px, py) => { const e = clamp(1 - Math.abs(py) / (l * .035)), g = .75 + k * .5; return [mix(.012, .10, e) * g, mix(.105, .20, e) * g, mix(.030, .06, e) * g]; } }); }
  function bell(K, x, y, z, r) { K.add('gold', new T.SphereGeometry(r, 14, 11), mat4(x, y, z), 0xffc95c); K.add('gold', new T.TorusGeometry(r * 1.01, r * .10, 5, 18), mat4(x, y, z, Math.PI / 2, 0, 0), GOLD2); K.add('strap', rbox(r * 1.3, r * .14, r * .14, .001), mat4(x, y - r * .62, z - r * .72, .7, 0, 0), 0x080504); }
  S.bell = bell;
  function lamp(K, x, y, z) { /* brass, eight panes, a flame that lives in the shader */
    const at = (g, dy = 0, c = GOLD, k = 'gold') => K.add(k, g, mat4(x, y + dy, z), c); at(lathe([[.001, -.165], [.022, -.160], [.030, -.145], [.082, -.128], [.088, -.112], [.080, -.100], [.001, -.100]], 20)); at(lathe([[.090, .098], [.094, .110], [.070, .140], [.044, .172], [.030, .184], [.034, .196], [.022, .210], [.001, .214]], 20)); K.add('gold', new T.TorusGeometry(.020, .005, 6, 14), mat4(x, y + .222, z), GOLD); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.add('gold', cyl(.0052, .0052, .20, 5), mat4(x + Math.cos(a) * .074, y, z + Math.sin(a) * .074), GOLD2); } K.add('gold', new T.TorusGeometry(.076, .0045, 5, 20), mat4(x, y + .02, z, Math.PI / 2, 0, 0), GOLD2); at(cyl(.018, .016, .055, 10), -.074, 0xf3e6c8, 'leaf');
    K.add('snow', crust([[x - .07, y + .150, z], [x, y + .196, z], [x + .07, y + .150, z]], .05, .035, 16, .1, x), null, 0xffffff); }
  /* flame and the light in the glass: a small body of light, brightest in its middle from wherever it is seen */
  function flames() { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: smallU({ uK: { value: 1 } }), vertexShader: SMALL_GLSL + `attribute vec4 aL; varying vec2 vU; varying float vK; uniform float uK; void main(){ vU = position.xy; vK = aL.w; vec4 w = modelMatrix * vec4(aL.xyz, 1.); vec3 e = normalize(cameraPosition - w.xyz), r = normalize(cross(vec3(0., 1., 0.), e)), u = cross(e, r); float s = aL.w > .5 ? .055 : .46; w.xyz += (r * position.x + u * position.y) * s; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: SMALL_GLSL + `varying vec2 vU; varying float vK; uniform float uK; uniform sampler2D uNoise; void main(){ float t = uTime * 2.3 + vK * 3.; if (vK > .5) { vec2 p = vU; p.x += (texture2D(uNoise, vec2(t * .11, p.y * .2 + vK)).g - .5) * .5 * (p.y + 1.); float w = .30 * sqrt(max(0., 1. - p.y * p.y)) * smoothstep(1.05, -.5, p.y); float a = smoothstep(w, w * .15, abs(p.x)) * step(abs(p.y), 1.); vec3 c = mix(vec3(3.4, 1.7, .42), vec3(4., 3.2, 1.9), smoothstep(.4, -.4, p.y) * a); gl_FragColor = vec4(c * a * uK, 1.); } else { float d = length(vU); float f = .85 + .3 * (texture2D(uNoise, vec2(t * .13, vK)).g - .5); gl_FragColor = vec4(vec3(1., .50, .16) * (exp(-d * d * 7.) * .34 + exp(-d * 9.) * .5) * smoothstep(1., .7, d) * f * uK, 1.); } }` });
    const g = vkQuad(4, [['aL', 4, i => { const l = S.lamps[i >> 1]; return [l.x, l.y - (i % 2 ? .012 : 0), l.z, i % 2 ? 1 + i : 0]; }]]); g.attributes.position.array.set([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]); const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 14; o.userData.vkKeep = 1; o.name = 'flames'; m.userData.vr = { grow: false }; return o; }
  function pole(K) { for (const s of [-1, 1]) { K.add('lac', tube([V(s * .42, .36, 1.12), V(s * .34, .50, 1.9), V(s * .10, .70, 2.55), V(0, .74, 2.85)], t => mix(.036, .024, t), 30, 10), null, 0xffffff); for (const t of [.25, .5]) K.add('gold', new T.TorusGeometry(.036, .007, 6, 16), mat4(s * mix(.42, .34, t * 1.4), mix(.36, .5, t * 1.4), mix(1.12, 1.9, t * 1.4), .1, 0, 0), GOLD); for (let i = 0; i < 9; i++) { const p = side(s, mix(.24, .86, i / 8), .80, .06); bell(K, p[0], p[1] - .02 - .03 * Math.pow(Math.sin(i * 1.1), 2), p[2], .026); } } K.add('gold', lathe([[.001, 0], [.030, .01], [.036, .04], [.022, .075], [.028, .10], [.001, .15]], 16), mat4(0, .74, 2.83, Math.PI / 2, 0, 0), GOLD); }

  function sleighNew() {
    const make = [K => runner(K, 1), K => runner(K, -1), struts, floor, K => sides(K, 1), K => sides(K, -1), rear, bench, crown, pole];
    sleigh.pieces.forEach((p, i) => { while (p.children.length) p.children[0].removeFromParent(); const K = kit(); make[i](K); const o = K.to(p); for (const k of ['lac', 'gold']) if (o[k]) o[k].castShadow = true; if (i === 8) p.add(S.flame = flames()); });
  }

  /* ---------- his hands: gloves with fingers. Closed round the reins, or open under a present ---------- */
  const wrap = (a, b, t) => a + (b - a) * t;
  function finger(P, Q, r, n = 20, m = 12) { /* one finger along two paths, the closed and the open one, with the same skin */
    const make = pts => { const c = new T.CatmullRomCurve3(pts.map(p => V(...p))), fr = c.computeFrenetFrames(n, false), pos = [], nor = []; for (let i = 0; i <= n; i++) { const t = i / n, o = c.getPointAt(t), tip = t > .86 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - .86) / .14, 2))) : 1, fold = 1 + .055 * (Math.exp(-Math.pow((t - .36) * 26, 2)) + Math.exp(-Math.pow((t - .66) * 26, 2))) - .05 * (Math.exp(-Math.pow((t - .33) * 30, 2)) + Math.exp(-Math.pow((t - .63) * 30, 2))), q = r * wrap(1.10, .86, t) * fold * Math.max(tip, .02); for (let j = 0; j <= m; j++) { const a = j / m * TAU, N = fr.normals[i], B = fr.binormals[i], x = Math.cos(a), y = Math.sin(a), d = V(N.x * x + B.x * y, N.y * x + B.y * y, N.z * x + B.z * y); pos.push(o.x + d.x * q, o.y + d.y * q, o.z + d.z * q); if (tip < .98) d.multiplyScalar(tip).addScaledVector(fr.tangents[i], Math.sqrt(1 - tip * tip)).normalize(); nor.push(d.x, d.y, d.z); } } return [pos, nor, c.getLength()]; };
    const [p, nn, l] = make(P), [p2, n2] = make(Q), uv = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { uv.push(j / m, i / n * l); if (i < n && j < m) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } } const g = new T.BufferGeometry(), set = (k, a, z) => g.setAttribute(k, new T.Float32BufferAttribute(a, z)); set('position', p, 3); set('normal', nn, 3); set('aP2', p2, 3); set('aN2', n2, 3); set('uv', uv, 2); g.setIndex(ix); return g; }
  function glove(K, k) { /* k: 1 right, -1 left. The rod runs along z, the thumb is at its far end, the back of the hand looks outward */
    const f = p => [p[0] * k, p[1], p[2]], c = 0x1f5c36, arc = (z, r, a0, a1, dz = 0) => Array.from({ length: 6 }, (_, i) => { const a = wrap(a0, a1, i / 5); return f([Math.cos(a) * r - .002, Math.sin(a) * r - .004, z + dz * i / 5]); });
    [[-.0345, .0128, .0275], [-.0110, .0136, .0285], [.0125, .0132, .0280], [.0345, .0114, .0262]].forEach(([z, r, R_], i) => { const open = [[.034, -.026, z], [.027, -.060, z * 1.18], [.006, -.092, z * 1.28], [-.026, -.112, z * 1.30], [-.058, -.116, z * 1.26], [-.082 + (i === 3 ? .014 : 0), -.110, z * 1.2]].map(f); K.add('glove', finger(arc(z, R_, -.52, -4.05), open, r), null, c); });
    K.add('glove', finger([[.020, .040, -.022], [.004, .038, -.046], [-.018, .026, -.056], [-.034, .006, -.054], [-.036, -.014, -.050], [-.030, -.028, -.046]].map(f), [[.020, .040, -.022], [.006, .056, -.042], [-.018, .064, -.050], [-.044, .060, -.050], [-.068, .052, -.046], [-.086, .042, -.042]].map(f), .0136, 18), null, c);
    /* palm and back of the hand */
    const pal_ = sheet(22, 16, (u, v) => { const a = u * TAU, y = wrap(.086, -.034, v), w = wrap(.030, .0475, sstep(0, .55, v)) * (1 - .10 * sstep(.8, 1, v)), t = wrap(.0245, .0185, v), x = wrap(.010, .0275, sstep(0, .8, v)); return f([x + Math.cos(a) * t * (1 + .05 * Math.sin(v * 21)), y, Math.sin(a) * w - .002]); }, 1, .12, k > 0); pal_.setAttribute('aP2', pal_.attributes.position.clone()); pal_.setAttribute('aN2', pal_.attributes.normal.clone()); K.add('glove', pal_, null, c);
    for (const i of [0, 1, 2]) { const z = [-.024, -.0005, .023][i], q = finger([[.046, .046, z], [.0475, .02, z], [.0470, -.008, z], [.040, -.024, z]].map(f), [[.046, .046, z], [.0475, .02, z], [.0470, -.008, z], [.040, -.024, z]].map(f), .0026, 8, 6); K.add('glove', q, null, 0x123a22); }
  }
  /* wool with folds in it, thicker toward the elbow */
  const sleeve = (P, folds, n = 34, m = 26) => sheet(m, n, (u, v) => { const a = u * TAU, i = v * (P.length - 1), q = Math.min(P.length - 2, i | 0), t = i - q, r = mix(P[q][0], P[q + 1][0], t), z = mix(P[q][1], P[q + 1][1], t), w = 1 + folds * (Math.sin(z * 58 + Math.sin(a * 2 + z * 14) * 1.7) * .60 + Math.sin(z * 33 + a * 3 + 1) * .45 + Math.sin(a * 5 + z * 40) * .25); return [Math.cos(a) * r * w, Math.sin(a) * r * w, z]; }, 1.1, 1.3, true);
  vkArm = s => { const g = new T.Group(), hand = kit(), fore = kit(), up = kit(); g.name = 'arm'; glove(hand, s); const lay = (z, y = 0) => mat4(0, y, z);
    fore.add('fur', fur(ringPts(.043, 0, 14).map(p => V(p.x, p.z, .040)), .013, { closed: true, seg: 34, rs: 9, sh: 16, len: .021, drop: .2 }), null, 0xf4f2ec); fore.add('wool', sleeve([[.036, .02], [.049, .05], [.054, .12], [.060, .19], [.066, .25], [.056, .305], [.030, .335], [.001, .345]], .040), null, 0xffffff); up.add('wool', sleeve([[.001, -.072], [.048, -.058], [.070, -.020], [.074, .05], [.080, .13], [.088, .22], [.098, .31], [.05, .36], [.001, .37]], .034), null, 0xffffff); fore.add('gold', new T.SphereGeometry(.0085, 10, 7), mat4(s * .060, .004, .085), 0xffd070); fore.add('gold', new T.SphereGeometry(.0085, 10, 7), mat4(s * .061, .004, .115), 0xffd070);
    g.fore = new T.Group(); g.up = new T.Group(); g.add(g.fore, g.up); const L = [hand.to(g), fore.to(g.fore), up.to(g.up)]; g.glove = L[0].glove; g.glove.material = SM.glove; g.open = 0; g.fore.position.set(s * .008, .078, .004); g.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); return g; };
  /* each hand opens and closes by itself, so each has its own number in the shared leather */
  const handMat = k => { const m = SM.glove.clone(); m.onBeforeCompile = SM.glove.onBeforeCompile; return m; };
  void handMat;
  { const b0 = vkBend; vkBend = (a, h, sd, c, s, e) => { b0(a, h, sd, c, s, e); }; }

  /* the reins: flat straps with a stitched edge. They hang, swing with the gallop, and pull straight when he pulls */
  const RN = 34, RS = 8, RX = [-1, -.96, 0, .96, 1, .96, 0, -.96], RY = [0, .8, 1, .8, 0, -.8, -1, -.8]; vkMakeRope = () => { const g = new T.BufferGeometry(), n = RN * (RS + 1), ix = [], uv = new Float32Array(n * 2), col = new Float32Array(n * 3); _c.set(0x7a2214); for (let i = 0; i < n; i++) _c.toArray(col, i * 3); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3).fill(.577), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(col, 3)); for (let i = 0; i < RN; i++) for (let j = 0; j <= RS; j++) { const o = (i * (RS + 1) + j) * 2; uv[o] = .5 + RX[j % RS] * .46; uv[o + 1] = i / RN * 3; if (i < RN - 1 && j < RS) { const a = i * (RS + 1) + j, b = a + RS + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } } g.setIndex(ix); const m = new T.Mesh(g, SM.strap); m.frustumCulled = false; m.userData.vkR = -1; return m; };
  const rA = V(), rB = V(), rT = V(), rS = V(), rU = V(), W = .0115, H = .0026;
  vkRope = (m, a, b, c, s1, s2) => { const P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array, k = 13, t0 = U.uTime.value; for (let i = 0; i < RN; i++) { const one = i < k, t = one ? i / k : (i - k) / (RN - 1 - k), sg = (one ? s1 : s2), w = 4 * t * (1 - t); rB.copy(one ? a : b).lerp(one ? b : c, t); rB.y -= sg * w; rB.y += Math.sin(t0 * 9.5 + i * .55) * w * sg * .10; if (i === 0) rT.copy(b).sub(a); else rT.copy(rB).sub(rA); rT.normalize(); rS.crossVectors(rT, vkUpY).normalize(); rU.crossVectors(rS, rT); const wob = Math.sin(t0 * 7.3 + i * .42) * w * sg * .16; rB.addScaledVector(rS, wob);
      const tw = one ? .5 * (1 - t) : .25 * Math.sin(t0 * 5 + i * .3) * w, ct = Math.cos(tw), st = Math.sin(tw); for (let j = 0; j <= RS; j++) { const x = RX[j % RS] * W, y = RY[j % RS] * H, o = (i * (RS + 1) + j) * 3, nx = RX[j % RS] * .35, ny = RY[j % RS] || .001, X = x * ct - y * st, Y = x * st + y * ct, A = nx * ct - ny * st, B = nx * st + ny * ct, l = Math.hypot(A, B) || 1; P[o] = rB.x + rS.x * X + rU.x * Y; P[o + 1] = rB.y + rS.y * X + rU.y * Y; P[o + 2] = rB.z + rS.z * X + rU.z * Y; N[o] = (rS.x * A + rU.x * B) / l; N[o + 1] = (rS.y * A + rU.y * B) / l; N[o + 2] = (rS.z * A + rU.z * B) / l; } rA.copy(rB); } m.geometry.attributes.position.needsUpdate = m.geometry.attributes.normal.needsUpdate = true; };

  /* ---------- once, at load ---------- */
  { const f0 = vkFlyLoad; vkFlyLoad = () => { materials(); sleighNew(); f0(); }; }
  /* and once a frame: where the lanterns are, how their flames burn */
  { const d0 = draw; draw = dt => { d0(dt); const m = sleigh.root.matrixWorld, on = sleigh.pieces[8].visible && (G.mode !== 'play' || G.ready) ? 1 : 0, t = U.uTime.value; sleigh.root.updateMatrixWorld(); for (let i = 0; i < 2; i++) { const u = i ? LU.uLb.value : LU.uLa.value; rA.copy(S.lamps[i]).applyMatrix4(m); u.set(rA.x, rA.y, rA.z, on * .30 * (1 + .10 * Math.sin(t * 9 + i * 2) + .08 * Math.sin(t * 17.3 + i) + .05 * Math.sin(t * 31))); } if (S.flame) S.flame.visible = !!on; LU.uS2M.value.copy(scene === forest.scene ? U.uSunD.value : vkMoonD); if (S.tick) S.tick(dt); }; }
}

/* ---------- The reindeer in their winter coat, for a PC's graphics chip ----------
   The game moves seven stiff parts for each of them. Here one skin goes over all of it: ribs, shoulder, withers, haunch and neck
   are soft bodies that flow into each other, worked out once at load. A skin follows seventeen bones that hang on the game's own
   joints, and hair stands on it in shells, more of them the nearer an animal is. The old parts still throw the shadows. */
if (vkS2.on) {
  const S = vkS2, SM = S.M, LU = S.u, MAXD = 14, NB = 17, sheet = S.sheet;
  /* where each bone turns, in the resting body: chest, loins, neck, head, four upper and four lower legs, four feet, tail */
  const PIV = [[0, 0, 0], [0, .05, -.18], [0, .13, .46], [0, .75, .83], [.14, -.10, .43], [-.14, -.10, .43], [.15, -.10, -.50], [-.15, -.10, -.50], [.14, -.54, .43], [-.14, -.54, .43], [.15, -.54, -.50], [-.15, -.54, -.50], [.14, -.885, .44], [-.14, -.885, .44], [.15, -.885, -.485], [-.15, -.885, -.485], [0, .155, -.745]];

  /* --- soft bodies --- */
  const cap = (px, py, pz, ax, ay, az, bx, by, bz, ra, rb) => { const ux = bx - ax, uy = by - ay, uz = bz - az, vx = px - ax, vy = py - ay, vz = pz - az; let t = (vx * ux + vy * uy + vz * uz) / (ux * ux + uy * uy + uz * uz); t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = vx - ux * t, dy = vy - uy * t, dz = vz - uz * t; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t); };
  const ell = (px, py, pz, cx, cy, cz, rx, ry, rz) => { const x = (px - cx) / rx, y = (py - cy) / ry, z = (pz - cz) / rz, k0 = Math.sqrt(x * x + y * y + z * z), X = x / rx, Y = y / ry, Z = z / rz, k1 = Math.sqrt(X * X + Y * Y + Z * Z); return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return (a < b ? a : b) - h * h * k * .25; };
  const dTrunk = (x, y, z) => { let d = ell(x, y, z, 0, .0, .14, .222, .285, .47); d = smin(d, ell(x, y, z, 0, -.040, -.18, .230, .245, .40), .12); d = smin(d, ell(x, y, z, 0, .030, -.49, .188, .212, .285), .12); d = smin(d, ell(x, y, z, 0, .185, .29, .095, .120, .27), .14); d = smin(d, cap(x, y, z, .100, .10, .33, .132, -.13, .46, .112, .092), .07); return smin(d, cap(x, y, z, .095, .03, -.46, .120, -.15, -.43, .165, .138), .08); };
  const dFore = (x, y, z) => smin(cap(x, y, z, .132, -.13, .46, .138, -.33, .405, .090, .064), cap(x, y, z, .138, -.33, .405, .14, -.56, .43, .062, .041), .05);
  const dHind = (x, y, z) => smin(cap(x, y, z, .120, -.15, -.43, .146, -.32, -.365, .134, .088), cap(x, y, z, .146, -.32, -.365, .15, -.555, -.525, .080, .040), .05);
  const dNeck = (x, y, z) => { const X = x * 1.22; return smin(smin(cap(X, y, z, 0, .02, .42, 0, .40, .67, .205, .138), cap(X, y, z, 0, .40, .67, 0, .75, .85, .138, .098), .08), cap(X, y, z, 0, -.08, .57, 0, .38, .82, .088, .058), .07); };
  const dBody = (x, y, z) => { x = Math.abs(x); let d = dTrunk(x, y, z); d = smin(d, dNeck(x, y, z), .11); if (y < .15) { d = smin(d, dFore(x, y, z), .06); d = smin(d, dHind(x, y, z), .06); } return d; };
  const dHead = (x, y, z) => { x = Math.abs(x); let d = ell(x, y, z, 0, .022, -.03, .084, .098, .138); d = smin(d, ell(x, y, z, 0, .046, .055, .066, .060, .115), .05); d = smin(d, cap(x * 1.10, y, z, 0, .005, .08, 0, -.045, .285, .067, .046), .05); d = smin(d, ell(x, y, z, 0, -.038, .318, .046, .039, .040), .04); d = smin(d, cap(x, y, z, 0, -.055, .02, 0, -.084, .235, .052, .025), .035); d = smin(d, ell(x, y, z, .052, -.018, .02, .042, .060, .085), .04); d = smin(d, cap(x, y, z, .046, .080, .02, .082, .066, .088, .020, .013), .025); d = smin(d, cap(x, y, z, .042, .08, -.035, .047, .135, -.045, .033, .026), .03);
    const e = .023 - Math.sqrt((x - .086) * (x - .086) + (y - .043) * (y - .043) + (z - .078) * (z - .078)); d = -smin(-d, -e, .012); const n = .0105 - Math.sqrt((x - .023) * (x - .023) + (y + .030) * (y + .030) * 1.6 + (z - .352) * (z - .352) * .45); return -smin(-d, -n, .012); };
  /* a skin round a soft body: one point in every cell the surface goes through */
  function nets(f, lo, hi, h) {
    const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, D = new Float32Array(nx * ny * nz); let q = 0; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[q++] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], ix = [], X = 1, Y = nx, Z = nx * ny, E = [[0, X], [Y, X + Y], [Z, X + Z], [Y + Z, X + Y + Z], [0, Y], [X, X + Y], [Z, Y + Z], [X + Z, X + Y + Z], [0, Z], [X, X + Z], [Y, Y + Z], [X + Y, X + Y + Z]], C = o => [o === X || o === X + Y || o === X + Z || o === X + Y + Z ? 1 : 0, o === Y || o === X + Y || o === Y + Z || o === X + Y + Z ? 1 : 0, o >= Z ? 1 : 0], EC = E.map(e => [C(e[0]), C(e[1])]);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const o = i + j * Y + k * Z; let n = 0, x = 0, y = 0, z = 0; const s = D[o] < 0; if ((D[o + X] < 0) === s && (D[o + Y] < 0) === s && (D[o + X + Y] < 0) === s && (D[o + Z] < 0) === s && (D[o + X + Z] < 0) === s && (D[o + Y + Z] < 0) === s && (D[o + X + Y + Z] < 0) === s) continue; for (let e = 0; e < 12; e++) { const a = D[o + E[e][0]], b = D[o + E[e][1]]; if ((a < 0) === (b < 0)) continue; const t = a / (a - b), A = EC[e][0], B = EC[e][1]; x += A[0] + (B[0] - A[0]) * t; y += A[1] + (B[1] - A[1]) * t; z += A[2] + (B[2] - A[2]) * t; n++; } id[o] = P.length / 3; P.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h); }
    const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = i + j * Y + k * Z, s = D[o] < 0; if (i < nx - 2 && (D[o + X] < 0) !== s) quad(id[o - Y - Z], id[o - Z], id[o], id[o - Y], s); if (j < ny - 2 && (D[o + Y] < 0) !== s) quad(id[o - X - Z], id[o - X], id[o], id[o - Z], s); if (k < nz - 2 && (D[o + Z] < 0) !== s) quad(id[o - X - Y], id[o - Y], id[o], id[o - X], s); }
    /* set exactly on the surface, with the surface's own direction */
    const n = P.length / 3, N = new Float32Array(n * 3), e = h * .35; for (let r = 0; r < 2; r++) for (let v = 0; v < n; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; N[v * 3] = gx / l; N[v * 3 + 1] = gy / l; N[v * 3 + 2] = gz / l; if (!r) { const d = clamp(f(x, y, z), -h, h) * .8; P[v * 3] -= gx / l * d; P[v * 3 + 1] -= gy / l * d; P[v * 3 + 2] -= gz / l * d; } } return { P: Float32Array.from(P), N, ix };
  }

  /* --- which bones hold a point, how long the hair is there, which way it lies, what colour it has --- */
  const skinAt = (x, y, z, out) => { const a = Math.abs(x), L = x < 0 ? 1 : 0, dT = dTrunk(a, y, z), dN = dNeck(a, y, z), dF = dFore(a, y, z), dH = dHind(a, y, z), w = [];
    const nk = sstep(-.05, .09, (y - .10) * .62 + (z - .50) * .78) * sstep(-.02, .05, dT - dN + .02), fr = sstep(-.02, -.30, y) * sstep(-.02, .04, dT - dF + .03) * (z > 0 ? 1 : 0), hi = sstep(.04, -.30, y) * sstep(-.03, .05, dT - dH + .04) * (z < 0 ? 1 : 0), rest = Math.max(0, 1 - nk - fr - hi), pe = sstep(-.04, -.42, z);
    w.push([0, rest * (1 - pe)], [1, rest * pe], [2, nk], [4 + L, fr], [6 + L, hi]); w.sort((p, q) => q[1] - p[1]); const s = w[0][1] + w[1][1] + w[2][1] || 1; for (let i = 0; i < 3; i++) { out[i] = w[i][0]; out[3 + i] = w[i][1] / s; } return out; };
  const cm = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], DARK = [.085, .058, .042], MID = [.170, .120, .086], GREY = [.255, .205, .165], PALE = [.56, .50, .43], WHITE = [.74, .71, .66];
  const coatAt = (x, y, z, nx, ny, nz) => { const n = vnoise(x * 13 + 4, z * 9 + y * 12), m = vnoise(x * 41 + z * 37, y * 43 + 7) - .5; let c = cm(MID, GREY, sstep(.12, -.10, y + (n - .5) * .12)); c = cm(c, DARK, sstep(.16, .30, y + (n - .5) * .10) * sstep(.62, .40, z) * .85); c = cm(c, PALE, sstep(-.10, -.26, y + (n - .5) * .08) * sstep(.17, .08, Math.abs(x)) * .9); const nk = sstep(.40, .62, z + y * .12 + (n - .5) * .10); c = cm(c, PALE, nk * .92); c = cm(c, WHITE, nk * sstep(.0, .22, z - .55 - y * .42) * .75); c = cm(c, MID, sstep(-.18, -.44, y) * .8); const rp = sstep(-.63, -.73, z + (n - .5) * .05) * sstep(-.22, -.10, y) * sstep(.17, .09, Math.abs(x) + (n - .5) * .04); c = cm(c, WHITE, rp); const k = 1 + m * .34; return [c[0] * k, c[1] * k, c[2] * k]; };
  const furAt = (x, y, z, ny, nz) => { const nk = sstep(.40, .62, z + y * .12), un = nk * sstep(.02, .24, z - .55 - y * .42); let l = .030 + .012 * sstep(.0, -.2, y); l = mix(l, .055, nk); l = mix(l, .125, un * sstep(.70, .52, y)); l = mix(l, .050, sstep(-.60, -.74, z)); l = mix(l, .012, sstep(-.20, -.46, y)); return [mix(0, 0, nk), mix(mix(-.45, -1, nk), -1, sstep(-.1, -.3, y)), mix(mix(-1, -.35, nk), -.15, sstep(-.1, -.3, y)), l]; };
  const headCoat = (x, y, z) => { const n = vnoise(x * 31 + 3, z * 24 + y * 27); let c = cm(DARK, MID, .55 + .5 * (n - .5)); c = cm(c, DARK, sstep(.045, .010, Math.abs(x)) * sstep(-.02, .04, y) * sstep(-.02, .06, z) * .7); c = cm(c, WHITE, sstep(.225, .285, z + (n - .5) * .03) * .85); c = cm(c, PALE, sstep(-.03, -.08, y) * .7); c = cm(c, PALE, sstep(-.03, -.12, z) * .55); const e = Math.hypot(Math.abs(x) - .082, y - .043, z - .078); return cm(c, [.03, .02, .016], sstep(.034, .022, e)); };

  /* --- one geometry from many pieces, every point with its bones --- */
  const parts = () => ({ position: [], normal: [], uv: [], color: [], aB: [], aW: [], aF: [], ix: [] });
  const push = (Q, P, N, UV, ix, f) => { const b = Q.position.length / 3, n = P.length / 3; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], c = N[i * 3 + 1], d = N[i * 3 + 2]; Q.position.push(x, y, z); Q.normal.push(a, c, d); Q.uv.push(UV ? UV[i * 2] : 0, UV ? UV[i * 2 + 1] : 0); const o = f(x, y, z, a, c, d, i); Q.color.push(...o.c); Q.aB.push(o.b[0], o.b[1], o.b[2]); Q.aW.push(o.b[3], o.b[4], o.b[5]); Q.aF.push(...(o.f || [0, 0, 0, 0])); } for (let i = 0; i < ix.length; i++) Q.ix.push(b + ix[i]); };
  const pushG = (Q, g, m, f) => { if (m) g.applyMatrix4(m); push(Q, g.attributes.position.array, g.attributes.normal.array, g.attributes.uv && g.attributes.uv.array, g.index ? g.index.array : Array.from({ length: g.attributes.position.count }, (_, i) => i), f); g.dispose(); };
  const one = (b, c, f) => () => ({ c, b: [b, 0, 0, 1, 0, 0], f }), meshes = [];
  const BT = new T.DataTexture(new Float32Array(NB * 3 * 4 * MAXD), NB * 3, MAXD, T.RGBAFormat, T.FloatType); BT.minFilter = BT.magFilter = T.NearestFilter; BT.generateMipmaps = false;
  const SKIN = `uniform highp sampler2D uBones; attribute vec4 aI, aF; attribute vec3 aB, aW; varying vec3 vB0, vBN; varying float vSh, vTone;
mat4 s2B(float b){ int x = int(b + .5) * 3, y = int(aI.x + .5); return transpose(mat4(texelFetch(uBones, ivec2(x, y), 0), texelFetch(uBones, ivec2(x + 1, y), 0), texelFetch(uBones, ivec2(x + 2, y), 0), vec4(0., 0., 0., 1.))); }`;
  const skinned = (base, o) => { const m = S.mk(base, { ...o, vHead: SKIN + (o.vHead || ''), vBody: `vB0 = position; vBN = normal; vSh = aI.y; vTone = aI.w; transformed += normal * aF.w * aI.y * .82 + aF.xyz * aF.w * aI.y * aI.y * .62; ${o.vBody || ''} transformed = (sk_ * vec4(transformed, 1.)).xyz;`, fHead: 'varying vec3 vB0, vBN; varying float vSh, vTone;' + (o.fHead || ''), uniforms: { uBones: { value: BT }, ...(o.uniforms || {}) } }), f0 = m.onBeforeCompile, k0 = m.__key || m.customProgramCacheKey;
    m.onBeforeCompile = function (s, r) { f0.call(this, s, r); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'mat4 sk_ = s2B(aB.x) * aW.x; if (aW.y > .001) sk_ += s2B(aB.y) * aW.y; if (aW.z > .001) sk_ += s2B(aB.z) * aW.z;\n#include <beginnormal_vertex>\nobjectNormal = normalize(mat3(sk_) * objectNormal);'); }; void k0; return m; };
  const add = (Q, mat, max, name) => { const g = new T.InstancedBufferGeometry(), set = (k, z) => g.setAttribute(k, new T.Float32BufferAttribute(Q[k], z)); set('position', 3); set('normal', 3); set('uv', 2); set('color', 3); set('aB', 3); set('aW', 3); set('aF', 4); g.setIndex(Q.ix); const I = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); I.setUsage(T.DynamicDrawUsage); g.setAttribute('aI', I); g.instanceCount = 0; const m = new T.Mesh(g, mat); m.frustumCulled = false; m.name = name; m.receiveShadow = true; m.userData.vkR = -1; m.userData.halo = 1; meshes.push(m); return m; };

  let coat, hair, wet, horn, lead, brass, trace, steam;
  function build() {
    /* hair as a pattern on the skin: the resting place of a point says which strand it is, so shells agree with each other */
    const HP = 'vec3 a_ = abs(normalize(vBN)); vec2 h2_ = a_.x > a_.y && a_.x > a_.z ? vB0.zy : a_.y > a_.z ? vB0.xz : vB0.xy;';
    SM.coat = skinned(new T.MeshLambertMaterial({ vertexColors: true }), { rim: .35, snow: .1, fColor: `{ ${HP} float n_ = texture2D(uNoise, h2_ * vec2(5., 2.2)).b, s_ = texture2D(uNoise, h2_ * vec2(9., 1.6)).r; diffuseColor.rgb *= (.62 + .5 * n_) * (.82 + .36 * s_) * vTone; }`, fNormal: `{ ${HP} normal = normalize(mat3(viewMatrix) * s2Bump(s2N(normal), texture2D(uNoise, h2_ * vec2(9., 1.6)).r + texture2D(uNoise, h2_ * 4.).b, .0022)); }`, fGlow: '{ vec3 N_ = s2N(normal); outgoingLight += diffuseColor.rgb * (s2Lamp(vWP, N_) * 1.2 + vec3(.10, .11, .15) * uFly) + vec3(.42, .54, .98) * pow(1. - abs(dot(N_, vd_)), 2.3) * clamp(N_.y * .7 + .5, 0., 1.) * uFly * .32; }' });
    SM.hair = skinned(new T.MeshLambertMaterial({ vertexColors: true }), { rim: .3, fColor: `{ ${HP} float h_ = texture2D(uNoise, h2_ * 1.55).r * .78 + texture2D(uNoise, h2_ * .62 + .3).b * .44; float a2_ = clamp((h_ - vSh * .98) * 5.5, 0., 1.); cov_ *= a2_; if (cov_ < .03) discard; float t_ = texture2D(uNoise, h2_ * 1.1 + .5).g; diffuseColor.rgb *= mix(.40, 1.28, vSh) * (.72 + .55 * t_) * vTone; }`, fGlow: '{ vec3 N_ = s2N(normal); outgoingLight += diffuseColor.rgb * (s2Lamp(vWP, N_) * (.6 + .7 * vSh) + vec3(.10, .11, .15) * uFly) + (vec3(.42, .54, .98) + pal(vB0.z * .5 + uTime * .06) * .35 * uTrip) * pow(1. - abs(dot(N_, vd_)), 2.2) * clamp(N_.y * .7 + .5, 0., 1.) * uFly * .42 * vSh; }' }); SM.hair.alphaToCoverage = true;
    SM.wet = skinned(new T.MeshPhongMaterial({ vertexColors: true, specular: 0, shininess: 1 }), { fNormal: 'normal = normalize(mat3(viewMatrix) * s2Bump(s2N(normal), texture2D(uNoise, vB0.xy * 11. + vB0.z * 7.).b, .0008));', fGlow: S.shine('.05', '.05', '1.2', '.03') });
    /* velvet: soft at its edges, the trip's colours burn toward the tips */
    SM.horn = skinned(new T.MeshLambertMaterial({ vertexColors: true }), { rim: .7, fColor: '{ float n_ = texture2D(uNoise, vLU * vec2(1., .4) + vB0.xy).g; diffuseColor.rgb *= .55 + .7 * n_; }', fNormal: 'normal = normalize(mat3(viewMatrix) * s2Bump(s2N(normal), texture2D(uNoise, vB0.xy * 7. + vB0.z * 5.).g, .0035));', fGlow: '{ vec3 N_ = s2N(normal); float f_ = pow(1. - abs(dot(N_, vd_)), 1.6), tr_ = smoothstep(.5, 1., uTrip) * (.5 + .5 * uGent); vec3 p_ = pal(uTime * .12 + vWP.y * .35 + vB0.x * .6 + vLU.y * .25); outgoingLight += diffuseColor.rgb * (s2Lamp(vWP, N_) * 1.1 + .06 * uFly) + (p_ * p_ * (.05 + .95 * f_) * mix(.35, 1.25, vLU.y * vLU.y)) * tr_ * .95; }' });
    SM.lead = skinned(new T.MeshPhongMaterial({ vertexColors: true, specular: 0, shininess: 1, side: T.DoubleSide }), { fColor: '{ float n_ = texture2D(uNoise, vLU * vec2(.4, 2.6)).g; diffuseColor.rgb *= .55 + .75 * n_; float e_ = abs(vLU.x - .5), d_ = smoothstep(.1, .5, sin(vLU.y * 520.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .66, .36), smoothstep(.05, .025, abs(e_ - .36)) * d_ * .8); }', fGlow: S.shine('.28', '.05', '1.2', '.07') });
    SM.brass = skinned(new T.MeshPhongMaterial({ vertexColors: true, specular: 0, shininess: 1 }), { rim: .1, fGlow: '{ vec3 N_ = s2N(normal), R_ = reflect(-vd_, N_); float F_ = pow(1. - max(dot(N_, vd_), 0.), 5.); outgoingLight = outgoingLight * .10 + (s2Env(R_, .16) * 1.6 + s2Lamp(vWP, N_) * .32 + s2Glint(vWP, R_, 60.) * 1.6 + .01) * mix(diffuseColor.rgb, vec3(1., .96, .88), F_ * .5); }' });

    const tmp = [0, 0, 0, 0, 0, 0], lo = [-.36, -.64, -.88], hi = [.36, .92, 1.06], onB = (x, y, z, a, b, c) => ({ c: coatAt(x, y, z, a, b, c), b: skinAt(x, y, z, tmp).slice(), f: furAt(x, y, z, b, c) }), H0 = PIV[3], onH = (x, y, z) => { const X = x, Y = y - H0[1], Z = z - H0[2]; return { c: headCoat(X, Y, Z), b: [3, 0, 0, 1, 0, 0], f: [0, -.2, -1, mix(.007, .026, sstep(.05, -.12, Z))] }; };
    const A = parts(), B = parts(), W = parts(), dH2 = (x, y, z) => dHead(x, y - H0[1], z - H0[2]), hl = [-.125, .60, .62], hh = [.125, .94, 1.225];
    { const q = nets(dBody, lo, hi, .028); push(A, q.P, q.N, null, q.ix, onB); const r = nets(dBody, lo, hi, .040); push(B, r.P, r.N, null, r.ix, onB); const s = nets(dH2, hl, hh, .0125); push(A, s.P, s.N, null, s.ix, onH); const t = nets(dH2, hl, hh, .021); push(B, t.P, t.N, null, t.ix, onH); }
    /* lower legs: knee or hock, tendon, fetlock; under it a cloven hoof with its two dew claws */
    for (let i = 0; i < 4; i++) { const s = i % 2 ? -1 : 1, f = i < 2, x = s * (f ? .14 : .15), z = f ? .43 : -.525, R_ = f ? [[-.50, 0, .040, .044], [-.545, .004, .042, .048], [-.59, .002, .036, .040], [-.66, 0, .029, .033], [-.76, .002, .027, .032], [-.835, .004, .031, .037], [-.875, .008, .036, .042], [-.905, .016, .034, .038], [-.925, .022, .034, .038]] : [[-.49, .012, .038, .050], [-.535, -.006, .039, .056], [-.575, -.002, .035, .046], [-.65, .012, .029, .035], [-.75, .024, .028, .033], [-.835, .034, .032, .038], [-.875, .040, .037, .043], [-.905, .050, .034, .038], [-.925, .056, .034, .038]];
      pushG(A, loft(R_.map(r => [x, r[0], z + r[1], r[2], r[3]]), 14), null, (X, Y) => { const n = vnoise(X * 60, Y * 50), h = sstep(-.860, -.885, Y), k = sstep(-.52, -.56, Y); let c = cm(cm(MID, DARK, sstep(-.55, -.70, Y) * .7), WHITE, sstep(-.80, -.86, Y + (n - .5) * .05)); const w = k * (1 - h); return { c, b: [8 + i, 12 + i, 4 + i, k > .99 ? 1 - h : w, h, 1 - k] }; });
      const zz = f ? .452 : -.468; for (const e of [-1, 1]) { pushG(W, loft([[x + e * .017, -.915, zz - .006, .018, .030], [x + e * .021, -.945, zz + .006, .021, .038], [x + e * .024, -.980, zz + .018, .022, .046], [x + e * .024, -1.004, zz + .026, .023, .050]], 12), null, (X, Y) => ({ c: cm([.030, .022, .018], [.075, .058, .046], sstep(-.95, -1.0, Y) * .6), b: [12 + i, 0, 0, 1, 0, 0] })); pushG(W, loft([[x + e * .022, -.888, zz - .040, .009, .011], [x + e * .028, -.915, zz - .055, .010, .012], [x + e * .030, -.938, zz - .058, .004, .005]], 7), null, one(12 + i, [.035, .026, .02])); } }
    /* ears, tail, eyes, nose */
    for (const s of [-1, 1]) { const E = [[.070, .078, -.060, .018, .020], [.098, .096, -.074, .034, .017], [.135, .112, -.088, .044, .013], [.175, .120, -.100, .040, .010], [.210, .122, -.110, .026, .007], [.238, .120, -.118, .006, .003]].map(p => [s * p[0], p[1] + H0[1], p[2] + H0[2], p[3], p[4]]), f = (X, Y, Z, a, b, c) => ({ c: cm(MID, PALE, clamp(c * .9) * .7), b: [3, 0, 0, 1, 0, 0], f: [s * .8, -.1, -.3, .014] }); pushG(A, loft(E, 14), null, f); pushG(B, loft(E, 9), null, f);
      pushG(W, ball(.0215, 16), mat4(s * .0800, .043 + H0[1], .078 + H0[2]), one(3, [.012, .007, .004])); pushG(W, new T.TorusGeometry(.0205, .0035, 6, 18), mat4(s * .0905, .044 + H0[1], .081 + H0[2], 0, s * 1.22, 0), one(3, [.022, .014, .010])); }
    pushG(W, loft([[0, -.020, .322, .030, .018], [0, -.028, .346, .030, .021], [0, -.038, .358, .021, .015], [0, -.044, .362, .006, .005]].map(p => [p[0], p[1] + H0[1], p[2] + H0[2], p[3], p[4]]), 14), null, one(3, [.020, .014, .012]));
    { const L = [[0, .175, -.725, .032, .024], [0, .140, -.775, .036, .026], [0, .080, -.808, .032, .024], [0, .015, -.820, .018, .015], [0, -.010, -.820, .003, .003]], f = (X, Y, Z, a, b, c) => ({ c: cm(WHITE, DARK, sstep(.0, .7, c) * .0 + sstep(.10, .17, Y) * .35), b: [16, 1, 0, sstep(-.735, -.775, Z), 1 - sstep(-.735, -.775, Z), 0], f: [0, -.9, -.2, .062] }); pushG(A, loft(L, 10), null, f); pushG(B, loft(L, 9), null, f); }
    coat = add(A, SM.coat, MAXD, 'deer coat'); hair = add(B, SM.hair, 200, 'deer hair'); wet = add(W, SM.wet, MAXD, 'deer wet');

    /* antlers: a beam that sweeps back and up, a shovel over the brow, blades at the top */
    { const Q = parts(); let k = 5; const r = () => (k = (k * 16807) % 2147483647) / 2147483647; for (const s of [-1, 1]) { const an = (P, r0, r1, sg = 10, fl = 0, u0 = 0, u1 = 1) => { const pts = P.map(p => V(p[0] * s + H0[0], p[1] + H0[1], p[2] + H0[2])), g = tube(pts, t => mix(r0, r1, Math.pow(t, .85)) * (t > .93 ? Math.sqrt(Math.max(.02, 1 - Math.pow((t - .93) / .07, 2))) : 1), sg, 8), c = new T.CatmullRomCurve3(pts), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i <= sg; i++) { const o = c.getPointAt(i / sg), e = 1 + fl * Math.pow(Math.sin(Math.PI * Math.min(1, i / sg * 1.05)), 1.4); for (let j = 0; j <= 8; j++) { const q = i * 9 + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * (1 + (e - 1) * .25), o.y + (p.getY(q) - o.y) * e, o.z + (p.getZ(q) - o.z) * e); uv.setXY(q, j / 8, mix(u0, u1, i / sg)); } } g.computeVertexNormals(); pushG(Q, g, null, (X, Y) => ({ c: cm([.30, .215, .145], [.52, .43, .32], sstep(.9, 1.7, Y)), b: [3, 0, 0, 1, 0, 0] })); };
        an([[.047, .115, -.045], [.085, .20, -.12], [.155, .33, -.235], [.25, .49, -.275], [.325, .65, -.235], [.355, .80, -.13], [.335, .93, .0], [.29, 1.02, .10]], .0275, .010, 34, 0, 0, .9);
        an([[.055, .135, -.05], [.052, .19, .05], [.045, .235, .16], [.032, .275, .25], [.018, .31, .30]], .019, .007, 16, s > 0 ? 1.5 : .5, 0, .8); an([[.046, .24, .15], [.075, .285, .20], [.085, .345, .225]], .011, .005, 7, 0, .4, .9); if (s > 0) an([[.040, .262, .20], [.028, .325, .235], [.020, .385, .235]], .010, .0045, 7, 0, .4, .9);
        an([[.13, .28, -.19], [.18, .36, -.09], [.215, .45, .02], [.225, .55, .09]], .018, .007, 14, .5, .15, .9); an([[.20, .405, -.03], [.255, .455, .035], [.285, .53, .06]], .0115, .005, 7, 0, .4, .95); an([[.222, .50, .05], [.205, .555, .13], [.20, .62, .165]], .010, .0045, 6, 0, .5, .95);
        an([[.30, .60, -.25], [.36, .665, -.335], [.385, .755, -.375]], .015, .006, 9, 0, .4, .95); an([[.352, .78, -.15], [.425, .86, -.15], [.462, .965, -.12]], .015, .0055, 10, .6, .5, 1); an([[.346, .87, -.06], [.405, .965, -.03], [.415, 1.07, .015]], .0135, .005, 9, .6, .6, 1); an([[.318, .97, .04], [.345, 1.065, .075], [.325, 1.155, .115]], .012, .0045, 8, .4, .7, 1); an([[.345, .85, -.08], [.33, .95, -.12], [.33, 1.05, -.135]], .012, .0045, 8, 0, .6, 1); void r; }
      horn = add(Q, SM.horn, MAXD, 'deer antlers'); }

    /* harness: bands that lie on the body, found by feeling outward from its middle */
    const Lq_ = parts(), Bq = parts(), feel = (c, d, f, max) => { let a = 0, b = max; for (let i = 0; i < 13; i++) { const m = (a + b) / 2; f(c[0] + d[0] * m, c[1] + d[1] * m, c[2] + d[2] * m) < 0 ? a = m : b = m; } return a; }, grad = (f, p) => { const e = .006, g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)], l = Math.hypot(...g) || 1; return g.map(v => v / l); };
    const ring = (f, c, U_, a0, a1, n, lift, max = .5) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n), d = [Math.cos(a), Math.sin(a) * U_[0], Math.sin(a) * U_[1]], t = feel(c, d, f, max), p = [c[0] + d[0] * t, c[1] + d[1] * t, c[2] + d[2] * t], g = grad(f, p); return { p: p.map((v, k) => v + g[k] * lift), g }; });
    const band = (R_, w, th, col, onto = 0) => { const n = R_.length, P = [], N = [], UV = [], ix = [], tv = V(), gv = V(), sv = V(), CX = [-1, -.9, 0, .9, 1, .9, 0, -.9], CY = [0, 1, 1.25, 1, 0, -1, -1, -1]; let L = 0; for (let i = 0; i < n; i++) { const a = R_[Math.max(0, i - 1)].p, b = R_[Math.min(n - 1, i + 1)].p, q = R_[i]; if (i) L += Math.hypot(q.p[0] - R_[i - 1].p[0], q.p[1] - R_[i - 1].p[1], q.p[2] - R_[i - 1].p[2]); tv.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); gv.set(...q.g); sv.crossVectors(tv, gv).normalize(); for (let j = 0; j <= 8; j++) { const x = CX[j % 8] * w, y = CY[j % 8] * th; P.push(q.p[0] + sv.x * x + gv.x * y, q.p[1] + sv.y * x + gv.y * y, q.p[2] + sv.z * x + gv.z * y); const nx = CX[j % 8] * (Math.abs(CX[j % 8]) > .95 ? 1 : .3), ny = CY[j % 8]; const l = Math.hypot(nx, ny) || 1; N.push((sv.x * nx + gv.x * ny) / l, (sv.y * nx + gv.y * ny) / l, (sv.z * nx + gv.z * ny) / l); UV.push(CX[j % 8] * .5 + .5, L); if (i < n - 1 && j < 8) { const e = i * 9 + j, f = e + 9; ix.push(e, f, e + 1, e + 1, f, f + 1); } } } push(Lq_, P, N, UV, ix, (x, y, z) => ({ c: col, b: onto ? [onto, 0, 0, 1, 0, 0] : skinAt(x, y, z, tmp).slice() })); };
    const RED = [.215, .020, .014], BLK = [.050, .030, .022], GRN = [.022, .115, .060], GO = [.93, .66, .24], put = (g, p, c = GO, onto = 0, m) => { const M4 = m || mat4(...p); pushG(Bq, g, M4, () => ({ c, b: onto ? [onto, 0, 0, 1, 0, 0] : skinAt(p[0], p[1], p[2], tmp).slice() })); }, up = [.90, -.43], trunk = (x, y, z) => { x = Math.abs(x); return smin(dTrunk(x, y, z), dNeck(x, y, z), .11); };
    const bellAt = (q, r, onto) => { const c = [q.p[0] + q.g[0] * r * .7, q.p[1] + q.g[1] * r * .7 - r * .5, q.p[2] + q.g[2] * r * .7]; put(new T.SphereGeometry(r, 12, 9), c, GO, onto); put(new T.TorusGeometry(r * 1.01, r * .11, 5, 14), c, [.62, .38, .12], onto, mat4(c[0], c[1], c[2], Math.PI / 2, 0, 0)); };
    { const c = [0, .07, .43], R1 = ring(trunk, c, up, 0, TAU, 44, .034), R2 = ring(trunk, c, up, 0, TAU, 44, .046); band(R1, .034, .012, RED); band(R2.map(q => ({ p: [q.p[0], q.p[1] + .012, q.p[2] + .024], g: q.g })), .008, .006, BLK); for (let i = 0; i < 13; i++) { const a = Math.PI * 1.5 + (i - 6) * .30, q = ring(trunk, c, up, a, a, 1, .052)[0]; bellAt(q, i === 6 ? .040 : .026, 0); }
      const G1 = ring(trunk, [0, .0, .10], [1, 0], 0, TAU, 40, .030); band(G1, .024, .006, BLK); const G2 = ring(trunk, [0, .0, .02], [1, .0], .18 * Math.PI, .82 * Math.PI, 20, .030); band(G2, .018, .005, BLK);
      /* saddle cloth with a gold hem */
      const n = 18, m = 10, P = [], N = [], UV = [], ix = [], hem = [[], [], [], []]; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = mix(.17, .83, i / n) * Math.PI, z = mix(-.10, .235, j / m), d = [Math.cos(a), Math.sin(a), 0], t = feel([0, 0, z], d, trunk, .5), p = [d[0] * t, d[1] * t, z], g = grad(trunk, p), q = p.map((v, k) => v + g[k] * .024); P.push(...q); N.push(...g); UV.push(.5, i * .02); if (i < n && j < m) { const e = j * (n + 1) + i, f = e + n + 1; ix.push(e, f, e + 1, e + 1, f, f + 1); } if (j === 0) hem[0].push(q); if (j === m) hem[1].push(q); if (i === 0) hem[2].push(q); if (i === n) hem[3].push(q); } push(Lq_, P, N, UV, ix, (x, y, z) => ({ c: GRN, b: skinAt(x, y, z, tmp).slice() })); for (const h of hem) { const g = tube(h.map(p => V(...p)), .0065, 24, 6); pushG(Bq, g, null, (x, y, z) => ({ c: GO, b: skinAt(x, y, z, tmp).slice() })); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const h = hem[s < 0 ? 3 : 2], p = h[Math.round(i / 8 * m)]; put(new T.SphereGeometry(.011, 8, 6), [p[0], p[1] - .016, p[2]], GO); }
      /* along the spine, round the haunches, down each side to the traces */
      band(Array.from({ length: 19 }, (_, i) => { const z = mix(.33, -.60, i / 18), t = feel([0, 0, z], [0, 1, 0], trunk, .6), p = [0, t, z], g = grad(trunk, p); return { p: p.map((v, k) => v + g[k] * .030), g }; }), .014, .004, BLK); band(ring(trunk, [0, -.02, -.42], [.0, 1], Math.PI * 1.0, Math.PI * 2, 26, .030, .6), .020, .005, BLK); for (const s of [-1, 1]) { band(Array.from({ length: 17 }, (_, i) => { const z = mix(.36, -.42, i / 16), t = feel([0, -.02, z], [s, 0, 0], trunk, .5), p = [s * t, -.02, z], g = grad(trunk, p); return { p: p.map((v, k) => v + g[k] * .030), g }; }), .016, .005, RED); band(ring(trunk, [0, 0, -.50], [1, 0], s > 0 ? .04 * Math.PI : .96 * Math.PI, Math.PI / 2, 10, .030), .011, .004, BLK); for (const z of [.36, .10, -.42]) { const t = feel([0, -.02, z], [s, 0, 0], trunk, .5); put(new T.TorusGeometry(.021, .0055, 7, 18), [s * (t + .042), -.02, z], GO, 0, mat4(s * (t + .042), -.02, z, 0, Math.PI / 2, 0)); put(new T.SphereGeometry(.012, 9, 7), [s * (t + .040), -.02, z], GO); } }
      for (const s of [-1, 1]) { const q = ring(trunk, [0, .0, .10], [1, 0], (.5 - s * .16) * Math.PI, (.5 - s * .16) * Math.PI, 1, .04)[0]; put(new T.TorusGeometry(.024, .0055, 7, 18), q.p, GO, 0, mat4(q.p[0], q.p[1] + .022, q.p[2], 0, .2 * s, 0)); } { const q = ring(trunk, c, up, Math.PI / 2, Math.PI / 2, 1, .05)[0]; put(new T.TorusGeometry(.030, .007, 8, 20), q.p, GO, 0, mat4(q.p[0], q.p[1] + .030, q.p[2])); put(new T.SphereGeometry(.016, 10, 8), q.p, GO); } }
    /* halter */
    { const f = (x, y, z) => dHead(x, y - H0[1], z - H0[2]), at = (z, y) => [0, y + H0[1], z + H0[2]]; band(ring(f, at(.165, -.02), [1, -.18], 0, TAU, 26, .008, .2), .011, .003, RED, 3); band(ring(f, at(-.045, .0), [1, -.30], 0, TAU, 30, .018, .25), .011, .003, RED, 3); for (const s of [-1, 1]) { band(Array.from({ length: 9 }, (_, i) => { const z = mix(-.05, .16, i / 8), y = -.018, t = feel(at(z, y), [s, 0, 0], f, .2), p = [s * t, y + H0[1], z + H0[2]], g = grad(f, p); return { p: p.map((v, k) => v + g[k] * mix(.018, .008, i / 8)), g }; }), .009, .003, RED, 3); const t = feel(at(.165, -.02), [s, 0, 0], f, .2); put(new T.TorusGeometry(.017, .0038, 6, 16), [s * (t + .014), H0[1] - .026, H0[2] + .165], GO, 3, mat4(s * (t + .014), H0[1] - .026, H0[2] + .165, 0, Math.PI / 2, 0)); } }
    lead = add(Lq_, SM.lead, MAXD, 'deer leather'); brass = add(Bq, SM.brass, MAXD, 'deer brass');
    straps(); breath();
    /* the old parts: shadows only */
    for (const k in DEER.mesh) { const m = DEER.mesh[k]; m.userData.vk = 1; m.layers.set(10); } sceneOf(scene);
  }

  /* --- loose straps between them: reins to the halters, reins from pair to pair, traces to the pole. The shader hangs them --- */
  const STR = 48, sA = new Float32Array(STR * 4), sB = new Float32Array(STR * 4); let sN = 0;
  function straps() {
    const n = 14, g = new T.InstancedBufferGeometry(), P = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j < 4; j++) { P.push(i / n, [-1, 1, 1, -1][j], [-1, -1, 1, 1][j]); if (i < n) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; ix.push(a, a + 4, b, b, a + 4, b + 4); } } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); for (const [k, a] of [['aA', sA], ['aC', sB]]) { const q = new T.InstancedBufferAttribute(a, 4); q.setUsage(T.DynamicDrawUsage); g.setAttribute(k, q); } g.instanceCount = 0;
    SM.trace = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: smallU({ ...LU, uHaze: U.uHaze, uSnow: U.uSnow, uFly: U.uFly, uSunC: U.uSunC }), vertexShader: SMALL_GLSL + `attribute vec4 aA, aC; varying vec3 vWP, vN; varying vec2 vU; vec3 at_(float t){ vec3 p = mix(aA.xyz, aC.xyz, t); float w = 4. * t * (1. - t); p.y -= aA.w * w * (1. + .22 * sin(uTime * 9. + t * 6. + aA.x * 3.)); return p; }
      void main(){ float t = position.x; vec3 p = at_(t), f = normalize(at_(min(t + .04, 1.)) - at_(max(t - .04, 0.))), s = normalize(cross(f, vec3(0., 1., 0.))), u = cross(s, f); p += s * sin(uTime * 7. + t * 5. + aC.z * 2.) * aA.w * .25 * 4. * t * (1. - t); float a = .9 * sin(t * 3.1 + aA.z); vec3 S = s * cos(a) + u * sin(a), Q = cross(S, f); vU = vec2(position.y * .5 + .5, t * distance(aA.xyz, aC.xyz)); p += S * position.y * aC.w + Q * position.z * .0032; vN = normalize(Q * position.z + S * position.y * .3); vWP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: SMALL_GLSL + `uniform vec3 uHaze, uSunC; uniform float uSnow, uFly; uniform sampler2D uNoise; varying vec3 vWP, vN; varying vec2 vU;\n` + S.gl.replace(/vec3 s2N[^\n]*\n/, '') + `void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vWP); if (dot(n, v) < 0.) n = -n; float g = texture2D(uNoise, vU * vec2(.4, 2.6)).g; vec3 c = vec3(.200, .024, .016) * (.55 + .8 * g); float e = abs(vU.x - .5); c = mix(c, vec3(.75, .60, .32), smoothstep(.06, .03, abs(e - .36)) * smoothstep(.1, .5, sin(vU.y * 520.)) * .7); vec3 R = reflect(-v, n); vec3 l = uHaze * (.9 + .6 * n.y) + max(dot(n, uS2M), 0.) * mix(uSunC * 1.4, vec3(.62, .72, 1.05), uFly) + s2Lamp(vWP, n) * 1.2; float F = .05 + .95 * pow(1. - max(dot(n, v), 0.), 5.); gl_FragColor = vec4(c * l + s2Env(R, .3) * F, 1.); }` });
    SM.trace.userData.vr = { grow: false }; trace = new T.Mesh(g, SM.trace); trace.frustumCulled = false; trace.name = 'traces'; trace.userData.vkR = -1; trace.userData.halo = 1; meshes.push(trace);
  }
  const pa = V(), pb = V(), strap = (a, b, sag, w) => { if (sN >= STR) return; const o = sN++ * 4; sA[o] = a.x; sA[o + 1] = a.y; sA[o + 2] = a.z; sA[o + 3] = sag; sB[o] = b.x; sB[o + 1] = b.y; sB[o + 2] = b.z; sB[o + 3] = w; };
  /* in front of the sleigh the harness is this, in every view; the flat game's ribbons stay for ropes in the woods */
  { const r1 = reins; reins = () => { if (!trace) return r1(); const T_ = G.team, own = VR.persp === 'first' && !(G.mode === 'end' || (G.mode === 'moon' && Mn.sh)); for (let i = 0; i < T_.length; i++) { const d = T_[i], s = i % 2 ? -1 : 1, m = d.n.body.matrixWorld, h = d.n.head.matrixWorld, prev = i > 1 ? T_[i - 2].n.body.matrixWorld : null;
    for (const e of [-1, 1]) { strap(pa.set(e * .085, .345, .10).applyMatrix4(m), pb.set(e * .070, -.026, .165).applyMatrix4(h), .035, .008); if (prev) strap(pa.set(e * .262, -.02, .37).applyMatrix4(prev), pb.set(e * .245, -.02, -.44).applyMatrix4(m), .03, .012); else strap(pa.set(s * .22 + e * .16, .62, 2.2).applyMatrix4(sleigh.root.matrixWorld), pb.set(e * .245, -.02, -.44).applyMatrix4(m), .03, .012); }
    if (prev) strap(pa.set(-s * .085, .345, .10).applyMatrix4(prev), pb.set(-s * .085, .345, .10).applyMatrix4(m), .05, .008); else if (!own) { const hd = s > 0 ? man.n.handL : man.n.handR; pa.setFromMatrixPosition(hd.matrixWorld); strap(pa, pb.set(-s * .085, .345, .10).applyMatrix4(m), .10, .010); } } }; }

  /* --- breath: steam from the nostrils that stays behind in the cold --- */
  const NP = 6, bA = new Float32Array(MAXD * NP * 4), bB = new Float32Array(MAXD * NP * 4);
  function breath() {
    const g = vkQuad(MAXD * NP, [['aA', 4, () => [0, 0, 0, 0]], ['aC', 4, () => [0, 0, 0, 0]]]); g.attributes.position.array.set([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]); g.setAttribute('aA', new T.InstancedBufferAttribute(bA, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('aC', new T.InstancedBufferAttribute(bB, 4).setUsage(T.DynamicDrawUsage)); g.instanceCount = 0;
    SM.steam = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smallU({ ...LU, uHaze: U.uHaze, uFly: U.uFly }), vertexShader: SMALL_GLSL + 'attribute vec4 aA, aC; varying vec2 vU; varying vec3 vWP; varying float vK, vS; void main(){ vU = position.xy; vK = aA.w; vS = aC.w; vec3 c = aA.xyz + aC.xyz * vK * (1. - .28 * vK) + vec3(0., .34 * vK * vK, 0.); vec3 e = c - cameraPosition; float d = length(e); e /= d; vec3 r = normalize(cross(e, vec3(0., 1., 0.))), u = cross(r, e); vec3 p = c + (r * position.x + u * position.y) * mix(.05, .42, sqrt(vK)); vWP = p; vK *= 1.; vS *= smoothstep(.35, 1.3, d); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); if (vS < .004 || vK >= 1.) gl_Position = vec4(2., 2., 2., 1.); }',
      fragmentShader: SMALL_GLSL + 'uniform sampler2D uNoise; uniform vec3 uHaze; uniform vec4 uLa, uLb; uniform float uFly; varying vec2 vU; varying vec3 vWP; varying float vK, vS; void main(){ float r = length(vU), n = texture2D(uNoise, vU * .11 + vec2(vS * 9., vK * .25)).g; float a = smoothstep(1., .15, r + (n - .45) * 1.1); a *= a * (1. - vK) * (1. - vK) * smoothstep(0., .06, vK) * vS; vec3 la = uLa.xyz - vWP, lb = uLb.xyz - vWP; vec3 c = mix(uHaze * 1.1 + .16, vec3(.30, .36, .56), uFly) + vec3(1., .57, .23) * (uLa.w / (.4 + dot(la, la)) + uLb.w / (.4 + dot(lb, lb))) * 1.1 + pal(vS * 5. + vWP.y * .2) * .10 * uTrip; gl_FragColor = vec4(c, a * .55); }' });
    SM.steam.userData.vr = { grow: false }; steam = new T.Mesh(g, SM.steam); steam.frustumCulled = false; steam.renderOrder = 13; steam.name = 'breath'; steam.userData.vkR = -1; steam.userData.halo = 1; meshes.push(steam);
  }
  function puffs(d, r, fwd, v) { /* each puff leaves the nose at its moment and then stays where it was, while the animal flies on */
    const h = d.n.head.matrixWorld; for (let k = 0; k < NP; k++) { const o = (r * NP + k) * 4, t = U.uTime.value * .62 + k / NP + r * .37, a = t - Math.floor(t), beat_ = Math.sin((t - a) * 2.4 + r) > -.55 ? 1 : .35; pa.set((k % 2 ? 1 : -1) * .02, -.035, .37).applyMatrix4(h); bA[o] = pa.x; bA[o + 1] = pa.y; bA[o + 2] = pa.z; bA[o + 3] = a; const b = v * 1.05; bB[o] = -fwd.x * b + fwd.x * .5 + Math.sin(k * 7 + r) * .22; bB[o + 1] = -.05; bB[o + 2] = -fwd.z * b + fwd.z * .5 + Math.cos(k * 5 + r) * .22; bB[o + 3] = beat_ * (.6 + .4 * hash2(k, r)); } }

  /* --- a gallop with weight in it: the hind legs push nearly together, the loins bend, the head goes against it --- */
  const OFF = [3.05, 3.62, 0, .48];
  { const p0 = DEER.pose; DEER.pose = function (d, dt, v, o = {}) { p0.call(this, d, dt, v, o); const n = d.n, run = v > 3.2 || o.fly; d.flex = damp(d.flex || 0, 0, 3, dt); if (!run) { for (let i = 0; i < 4; i++) (d.toe || (d.toe = [0, 0, 0, 0]))[i] = damp(d.toe[i], Math.max(0, n.lo[i].rotation.x) * .5, 9, dt); d.tail = damp(d.tail || 0, 0, 3, dt); return; }
    const p = d.phase, A = o.fly ? 1 : clamp(v * .15, .5, 1), toe = d.toe || (d.toe = [0, 0, 0, 0]); for (let i = 0; i < 4; i++) { let q = (p + OFF[i]) % TAU; if (q < 0) q += TAU; const c = Math.cos(q + .30 * Math.sin(q)), f = q < Math.PI ? Math.pow(Math.sin(q), 1.25) : 0; if (i < 2) { n.up[i].rotation.x = (-.16 + .60 * c - .18 * f) * A; n.lo[i].rotation.x = 1.45 * f * A + .06; toe[i] = (.95 * f + .30 * Math.max(0, c)) * A; } else { n.up[i].rotation.x = (-.02 + .56 * c - .22 * f) * A; n.lo[i].rotation.x = (.98 * f * (.55 + .45 * Math.cos(q)) - .20 * Math.max(0, -c)) * A; toe[i] = (.80 * f + .35 * Math.max(0, c)) * A; } }
    d.flex = (.05 - .17 * Math.cos(p - .5)) * A; n.body.position.y = 1.02 + (.075 * Math.sin(p + .9) + (o.fly ? .05 : 0)) * A; n.body.rotation.x = .072 * Math.sin(p + 2.3) * A; n.neck.rotation.x += (-Math.sin(p + 1) * .08 + .10 * Math.sin(p + 2.0) + (o.fly ? .06 : 0)) * A; n.head.rotation.x -= .07 * Math.sin(p + 1.7) * A; d.tail = damp(d.tail || 0, 1.05 + .12 * Math.sin(p * 2), 5, dt); }; }

  /* --- once a frame: bones into the picture they are read from, hair by nearness --- */
  const BD = BT.image.data, mP = new T.Matrix4(), mI = new T.Matrix4(), mF = new T.Matrix4(), mX = new T.Matrix4(), mY = new T.Matrix4(), rx = (m, p, a) => { m.makeRotationX(a); const c = Math.cos(a), s = Math.sin(a); m.setPosition(p[0], p[1] - (p[1] * c - p[2] * s), p[2] - (p[1] * s + p[2] * c)); return m; };
  const bone = (r, b, m, p) => { const e = m.elements, o = (r * NB * 3 + b * 3) * 4; for (let k = 0; k < 3; k++) { BD[o + k * 4] = e[k]; BD[o + k * 4 + 1] = e[4 + k]; BD[o + k * 4 + 2] = e[8 + k]; BD[o + k * 4 + 3] = p ? e[12 + k] - e[k] * p[0] - e[4 + k] * p[1] - e[8 + k] * p[2] : e[12 + k]; } };
  const TOE = [0, -.345, .01], order = [], near = [], fw = V(); let hb = null;
  function sync() {
    const L = DEER.list, eye = VR.u.vrHead.value; let c = 0, t = 0, st = 0; const I = coat.geometry.attributes.aI.array, IW = wet.geometry.attributes.aI.array, IH = horn.geometry.attributes.aI.array, IL = lead.geometry.attributes.aI.array, IB = brass.geometry.attributes.aI.array; order.length = near.length = 0;
    for (let q = 0; q < L.length && c < MAXD; q++) { const d = L[q]; if (d.gone) continue; const n = d.n, B = n.body.matrixWorld, r = c++; bone(r, 0, B, null); rx(mF, PIV[1], d.flex || 0); mP.multiplyMatrices(B, mF); bone(r, 1, mP, null); bone(r, 2, n.neck.matrixWorld, PIV[2]); bone(r, 3, n.head.matrixWorld, PIV[3]); mI.copy(B).invert(); mX.multiplyMatrices(mP, mI);
      for (let i = 0; i < 4; i++) { let u = n.up[i].matrixWorld, l = n.lo[i].matrixWorld; if (i > 1) { mY.multiplyMatrices(mX, u); bone(r, 4 + i, mY, PIV[4 + i]); mY.multiplyMatrices(mX, l); l = mY; } else bone(r, 4 + i, u, PIV[4 + i]); bone(r, 8 + i, l, PIV[8 + i]); rx(mF, TOE, d.toe ? d.toe[i] : 0); mF.premultiply(l); bone(r, 12 + i, mF, PIV[8 + i]); }
      rx(mF, PIV[16], (d.tail || 0) + Math.sin(U.uTime.value * 2.1 + q * 2) * .06); mF.premultiply(mP); bone(r, 16, mF, null);
      const o = r * 4, tone = .86 + (d.col.g - .82) * .55; I[o] = IW[o] = IH[o] = r; I[o + 1] = 0; I[o + 3] = IW[o + 3] = IH[o + 3] = tone; if (d.tackS > .02) { IL[t * 4] = IB[t * 4] = r; IL[t * 4 + 3] = IB[t * 4 + 3] = 1; t++; } const e = B.elements, x = e[12] - eye.x, y = e[13] - eye.y, z = e[14] - eye.z; near.push(Math.sqrt(x * x + y * y + z * z)); order.push(r); if (r < MAXD) { fw.set(e[8], 0, e[10]).normalize(); puffs(d, r, fw, G.mode === 'fly' ? speed() : G.mode === 'moon' || G.mode === 'end' ? (Mn.sh ? 6.6 : speed()) : d.v || 0); } }
    /* hair: a number of shells for each, the nearest most */
    hb = hair.geometry.attributes.aI.array; let h = 0; const tw = VR.tier.id === 'high' ? 1 : 0; for (let r = 0; r < c; r++) { const q = near[r], n = tw * (q < 4.6 ? 20 : q < 7 ? 13 : q < 11 ? 8 : q < 20 ? 5 : q < 30 ? 3 : 0); for (let s = 1; s <= n && h < 200; s++) { hb[h * 4] = r; hb[h * 4 + 1] = s / n; hb[h * 4 + 3] = I[r * 4 + 3]; h++; } }
    coat.geometry.instanceCount = wet.geometry.instanceCount = horn.geometry.instanceCount = c; lead.geometry.instanceCount = brass.geometry.instanceCount = t; hair.geometry.instanceCount = h; hair.visible = h > 0; lead.visible = brass.visible = t > 0; steam.geometry.instanceCount = c * NP; trace.geometry.instanceCount = sN; trace.visible = sN > 0; void st;
    for (const m of [coat, wet, horn, lead, brass, hair]) m.geometry.attributes.aI.needsUpdate = true; for (const m of [trace, steam]) { m.geometry.attributes.aA.needsUpdate = true; m.geometry.attributes.aC.needsUpdate = true; } BT.needsUpdate = true;
  }
  const sceneOf = sc => { for (const m of meshes) if (m.parent !== sc) sc.add(m); };
  { const t0 = DEER.to; DEER.to = function (sc) { t0.call(this, sc); if (coat) sceneOf(sc); }; const s0 = DEER.sync; DEER.sync = function () { s0.call(this); if (coat) sync(); }; const d0 = draw; draw = dt => { sN = 0; d0(dt); if (trace) { trace.geometry.instanceCount = sN; trace.visible = sN > 0; trace.geometry.attributes.aA.needsUpdate = trace.geometry.attributes.aC.needsUpdate = true; } }; }
  { const f0 = vkFlyLoad; vkFlyLoad = () => { f0(); build(); }; }
}

return {
  id: 'fp', title: 'Fliegenpilz',
  async load(tell) {
    await boot(); if (!G.ok) throw new Error($('loadmsg').textContent || 'Fliegenpilz did not start');
    const f = Post.fin.uniforms, L = VR.look.fp.uniforms; L.uTint_ = f.uTint; L.uExp_ = f.uExp; L.uFade_ = f.uFade;
    forest.scene.traverse(o => { const m = o.material; if (m && m.isShaderMaterial && /3\.4, 2\.6, 1\.2/.test(m.fragmentShader)) m.fragmentShader = m.fragmentShader.replace('vec3(3.4, 2.6, 1.2)', 'vec3(2.5, 1.55, .52)').replace('vec3(2.6, 1.05, .16)', 'vec3(1.9, .66, .09)').replace('gl_FragColor = vec4(c * b * 1.1, 1.);', 'gl_FragColor = vec4(c * b * 1.1, b * .94);').replace('rb, tr * .5) * a * .5, 1.); return;', 'rb, tr * .5) * a * .5, 0.); return;'); });
    /* a flame covers what is behind it, so it stays orange before white snow; its halo only adds */
    forest.scene.traverse(o => { const m = o.material; if (m && m.isShaderMaterial && /b \* \.94/.test(m.fragmentShader)) { m.blending = T.CustomBlending; m.blendEquation = T.AddEquation; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.userData.vr = { add: true }; } });
    for (const k of ['garland']) if (M[k]) M[k].userData.vr = Object.assign({}, M[k].userData.vr, { see: true });
    /* what sits on trees and roofs folds with them: candles, smoke, the beams over chimneys */
    const pops = [['vec4 c = viewMatrix * modelMatrix * vec4(aP.xyz, 1.);', 'vec3 w_ = aP.xyz; on *= vrPop(w_); vec4 c = viewMatrix * vec4(w_, 1.);'], ['vec3 p = aP.xyz + vec3(cos(a) * l * l * 2.9 + l * 1.6, l * 9.5, sin(a) * l * l * 2.9);', 'vec3 w_ = aP.xyz; float pk_ = vrPop(w_); vec3 p = w_ + vec3(cos(a) * l * l * 2.9 + l * 1.6, l * 9.5, sin(a) * l * l * 2.9) * pk_;'], ['vU = uv; vec4 c = viewMatrix * vec4(aP.xyz, 1.); float z = -c.z; vA = aP.w', 'vU = uv; vec3 w_ = aP.xyz; float pk_ = vrPop(w_); vec4 c = viewMatrix * vec4(w_, 1.); float z = -c.z; vA = pk_ * aP.w']]; let popN = 0;
    for (const s of [forest.scene, village.scene]) s.traverse(o => { const m = o.material; if (m && m.isShaderMaterial) for (const [a, b] of pops) if (m.vertexShader.includes(a)) { m.vertexShader = m.vertexShader.replace(a, b); popN++; } }); if (popN < 3) console.warn('VR: only', popN, 'of the folding shaders found');
    vkMakeSky(); vkVillage(); vkHalos(); vkClouds(); vkFlyLoad(); /* fp/fly.js */ vkFirst.land.load(); /* fp/land2.js */ for (const s of [forest.scene, village.scene]) { const list = []; s.traverse(m => { if (m.isInstancedMesh) list.push(m); }); list.forEach(vkMirror); }
    for (const r of [man.root, sleigh.root, sled]) vkFuse(r);
    VR.sortKinds([forest.scene, village.scene]); { const tiles = new Set(vkTiles.map(t => t.m)); for (const s of [forest.scene, village.scene]) VR.still(s, o => tiles.has(o) || (o.isMesh && o.material.isShaderMaterial && !o.frustumCulled && !o.position.lengthSq() && o !== vkSea && !o.userData.halo)); }
    for (const n of ['g_leaf', 'g_moss']) { VR.renderer.initTexture(TX[n]); VR.squeeze(TX[n]); } hero.visible = false; vkReady = 1; tell && tell(1);
  },
  first: vkFirst, get bits() { return Bits.all; }, G, K, F, In, U, TUNE, Snd, Lq, forest, village, course, get scn() { return scene; }, get saved() { return saved; },
  /* for the tests only: the same shortcuts the flat game's test page has */
  test: { run: n => { for (let i = 0; i < n; i++) { step(.033); } }, trip(t) { G.mush = Math.round(t * 12); G.trip = G.tripT = t; }, win(w) { G.wood = Math.round(w * 56); G.deer = Math.round(w * 8); G.winter = w; G.pile = G.wood; if (w > .2) G.sled = true; if (w >= 1) DEER.list.slice(0, 8).forEach((d, i) => { d.st = 'rail'; d.slot = i; d.x = RAIL.x - 1.25; d.z = RAIL.z - 3.9 + i * 1.1; }); }, at(x, z) { K.x = x; K.z = z; K.vx = K.vz = 0; K.trail = []; G.snap = 1; }, startFlight: () => { if (!G.team || !G.team.length) G.team = DEER.list.slice(0, 8); G.team.forEach(d => { d.st = 'team'; d.gone = false; }); startFlight(); }, moon: () => startMoon(), launch: () => launch(), eval: c => VR.q.get('hold') ? eval(c) : 0 },
  start(fresh) { if (G.mode === 'pause') { G.mode = pausedFrom; } if (G.mode !== 'title') { reset(); G.mode = 'title'; $('end').hidden = true; } if (fresh) { clearSave(); saved = null; } else if (!saved) saved = load(); begin(); vkYaw = null; vkStage = Math.min(4, G.mush / 3 | 0); },
  step(dt) { step(dt); draw(dt); if (VR.frameN % 600 === 0) save(); U.uBend.value.set(0, 0); U.uSeen.value.z = 0; const eh = VR.eyeH || 1700; for (const s of [flakes, leaves, flakesF]) { s.material.uniforms.uPx.value = eh; s.geometry.setDrawRange(0, s.geometry.attributes.position.count * VR.flakes | 0); } vkSky.uniforms.uVil.value = scene === forest.scene ? 0 : 1; if (scene !== forest.scene) vkHalo(); shafts.material.uniforms.uK.value *= .55; const st = Math.min(4, G.mush / 3 | 0); if (st > vkStage) vkZoom = 3.4; vkStage = st; vkZoom = Math.max(0, vkZoom - dt); },
  /* every world and every state, seen once before play */
  warm() { const o = { x: 0, y: 0, z: 0, yaw: 0, s: 20 }; return [
    { extra: () => [...VR.plain(forest.scene), ...vkFirst.early.flatMap(f => f('wood') || [])] },
    { go: () => { G.team = DEER.list.slice(0, 8); F.s = 20; G.mode = 'fly'; scene = village.scene; DEER.to(scene); Bits.to(scene); scene.add(sleigh.root, Ropes.mesh); if (man.root.parent !== sleigh.root) sleigh.root.add(man.root); this.view(o); }, extra: () => [...VR.plain(village.scene), ...[0, 1, 2, 3, 4].map(k => present(k)), ...vkFirst.early.flatMap(f => f('sky') || [])] },
    { last: 1, go: () => { G.mode = 'title'; reset(); G.mode = 'title'; vkYaw = null; } }]; },
  scene: () => scene, sun: () => scene === forest.scene ? sun : moonL, sky: () => vkSky,
  input(i) {
    if (G.mode === 'play') { const m = Math.hypot(i.mx, i.mz); In.x = i.mx; In.z = i.mz; In.creep = !!i.act2Held && m > .05; if (i.act2Held && m < .05 && i.act2) { const d = nearHerd(); if (d) send({ k: 'stalk', o: d, x: d.x, z: d.z }); } if (!i.act2Held && !i.actHeld && In.go && In.go.k === 'stalk') letGo(); if (i.pick) vkTap(i.ray, i.spot); else if (i.act) { In.axe = 1; press(); } if (!i.actHeld) In.axe = 0; if (i.ray && m < .1) { if (VR.frameN % 3 === 0) vkOver = !!vkPickThing(i.ray); i.on = vkOver; } }
    else if (G.mode === 'fly') { In.x = vkSoftEdge(i.mx); In.z = 0; if (Math.abs(i.mx) > .08) F.want = null; else if (i.ray && !VR.stickUsed) { const c = course.at(F.s + 8), t = (c.y * .3 - i.ray.o.y) / i.ray.d.y, x = i.ray.o.x + i.ray.d.x * t - c.x, z = i.ray.o.z + i.ray.d.z * t - c.z; F.want = clamp(x * c.rx + z * c.rz, -TUNE.latMax, TUNE.latMax); } if (Math.abs(i.mx) > .08) VR.stickUsed = 1; if (i.act || i.pick || i.act2) press(); }
    else { In.x = In.z = 0; In.axe = 0; }
  },
  view(o) {
    const a = 1 - Math.exp(-3 * .014);
    if (scene === forest.scene) {
      if (G.mode === 'launch') { const s = sleigh.root.position, k = sstep(1.5, 6.5, Lq.t); o.s = mix(18, 29, k); o.x = mix(cam.t.x, s.x, sstep(0, 1.6, Lq.t)); o.z = mix(cam.t.z - .6, s.z - 5, sstep(0, 1.6, Lq.t)); o.y = Math.max(0, s.y - .37 * o.s); }
      else { o.x = cam.t.x; o.z = cam.t.z - .6; o.y = groundH(K.x, K.z) * .5; const z = sstep(0, .7, vkZoom) * sstep(3.4, 2.9, vkZoom); o.s = mix(18, 11, z); if (z > .01) { o.x = mix(o.x, K.x, z); o.z = mix(o.z, K.z - .8, z); } } o.yaw = 0;
    } else if (G.mode === 'moon' || G.mode === 'end') { const f = Mn.sh ? V(Mn.dir.x, 0, Mn.dir.z).normalize() : V(Math.sin(Mn.rot), 0, Math.cos(Mn.rot)); if (Mn.sh) { o.s = 28; o.x = Mn.c.x + f.x * 32; o.z = Mn.c.z + f.z * 32; o.y = Mn.c.y - 8.4; o.yaw = Math.atan2(-f.x, -f.z); if (!Mn.vk) { Mn.vk = 1; o.snap = 1; } } else { Mn.vk = 0; const s = sleigh.root.position, k = sstep(0, 2.6, Mn.t), y = Math.atan2(-f.x, -f.z); let d = y - (vkYaw === null ? y : vkYaw); d = Math.atan2(Math.sin(d), Math.cos(d)); /* from the rail to the climb without a jump */ o.s = VR.im ? 46 : mix(30, 29, sstep(0, 4, Mn.t)); o.x = s.x + mix(vkLast.x, f.x * 6, k); o.z = s.z + mix(vkLast.z, f.z * 6, k); o.y = mix(vkLast.y, s.y - .41 * o.s, k); o.yaw = (vkYaw === null ? y : vkYaw) + d * a; } vkYaw = o.yaw; }
    else { const p = course.at(F.s - 6), x0 = p.x, z0 = p.z, q = course.at(F.s + 30); vkFwd.set(q.x - x0, 0, q.z - z0).normalize(); const y = Math.atan2(-vkFwd.x, -vkFwd.z); if (vkYaw === null) vkYaw = y; let d = y - vkYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); vkYaw += d * a; const c = course.at(F.s + mix(11.5, 4, sstep(1, 14, F.alt))); o.s = VR.im ? 46 : 30; if (F.t < .06) o.snap = 1; o.x = c.x + c.rx * F.lat * .25; o.z = c.z + c.rz * F.lat * .25; o.y = Math.max(0, F.alt - 3); o.yaw = vkYaw; const s = sleigh.root.position; vkLast.x = o.x - s.x; vkLast.z = o.z - s.z; vkLast.y = o.y; }
    o.look = scene === village.scene && (G.mode === 'moon' || G.mode === 'end') ? (Mn.sh ? 1 : sstep(1, 5, Mn.t)) : 0;
    o.dim = 0; vkCull(o, scene); vkOutside(o, scene); if (scene !== forest.scene) { vkMoonAt(o); vkRide(o); } vkHaze.value.copy(U.uHaze.value); VR.u.vrHaze.value.set(U.uHaze.value.r, U.uHaze.value.g, U.uHaze.value.b, .9);
    if (G.mode === 'play') VR.u.vrHero.value.set(K.x, K.y + 1, K.z, 2.1); else VR.u.vrHero.value.w = 0;
  },
  hud() {
    const c = vkCount, q = todo(), s = G.sled ? Math.max(0, G.wood - TUNE.sledLogs) : G.wood, W = G.sled ? TUNE.sleighLogs : TUNE.sledLogs, st = Math.min(4, G.mush / 3 | 0), play = G.mode === 'play', t = play ? target() : null, cx = play ? context() : '', watch = cx === 'creep' && G.herd && G.herd.st === 'look'; let tag = null;
    c.wood.n = Math.min(s, W); c.wood.of = W; c.wood.plus = K.carry || 0; c.wood.done = !q.wood && !!G.sled; c.deer.n = Math.min(G.deer, 8); c.deer.plus = K.lead.length; c.deer.done = !q.deer; c.gift.n = G.toys; c.gift.of = TUNE.giftNeed; c.gift.done = !q.gift; c.mush.n = Math.min(TUNE.mushNeed, G.mush); c.mush.of = TUNE.mushNeed; c.mush.done = !q.mush;
    if (t) tag = { x: t.x, y: t.y, z: t.z, text: NAMES[t.k] || 'Pick' }; else if (play && cx === 'creep') tag = { x: K.x, y: K.y + 2.5, z: K.z, text: watch ? 'Stand still' : 'Creep: hold grip', warn: watch }; else if (play && !K.act && cx === 'chop') { const tr = nearestTree(1.75); if (tr) tag = { x: tr.x, y: tr.y + 1.9, z: tr.z, text: 'Chop' }; }
    let eye = null; const gr = G.herd; if (play && gr) { let x = 0, z = 0, n = 0, y = 0; for (const d of gr.d) if (d.st === 'graze') { x += d.x; z += d.z; y = Math.max(y, d.y); n++; } if (n) eye = { x: x / n, y: y + 3, z: z / n, n: gr.notice, st: gr.notice > .12 ? 'bad' : gr.st === 'look' ? 'look' : gr.t < .7 ? 'soon' : 'safe' }; }
    const points = []; if (play) { let b = 1e9, dp = null, gp = null; if (G.deer + K.lead.length < TUNE.deerNeeded) for (const d of DEER.list) if (d.st === 'graze' || d.st === 'bolt') { const l = Math.hypot(d.x - K.x, d.z - K.z); if (l < b) { b = l; dp = d; } } b = 1e9; if (G.sled && G.wood >= WOOD_ALL && !K.lead.length && G.toys < TUNE.giftNeed) for (const f of finds) if (f.st === 'lie') { const l = Math.hypot(f.x - K.x, f.z - K.z); if (l < b) { b = l; gp = f; } } if (Math.hypot(K.x, K.z) > 12.5) points.push({ x: 0, y: 0, z: 0, icon: 'fp-camp', sel: '#pCamp .ic', col: '#f3c566' }); if (dp) points.push({ x: dp.x, y: 0, z: dp.z, icon: 'fp-pdeer', sel: '#pDeer .ic', col: '#e9d2a6' }); if (gp) points.push({ x: gp.x, y: 0, z: gp.z, icon: 'fp-pgift', sel: '#pGift .ic', col: '#ff6a4a' }); }
    let ring = null; const A = K.act; if (play && A && A.k === 'chop' && A.tree) { const tr = A.tree, at = TUNE.chopTime * .56; ring = { x: tr.x + (K.x - tr.x) * .34, y: K.y + .95, z: tr.z + (K.z - tr.z) * .34, u: clamp(1 - A.t / at), good: !!A.sweet, on: A.sweet ? Math.max(0, 1 - (A.t - at) * 4) : A.t < at + .13 ? .95 : 0 }; }
    if (play && VR.persp === 'first' && vkFirst.marks) ({ tag, eye, ring } = vkFirst.marks({ tag, eye, ring, cx }));
    const say = $('say').classList.contains('on') && (play || G.mode === 'launch' || G.mode === 'fly' || G.mode === 'moon') ? [vkTxt('say'), $('say').children.length ? $('say').children[0].textContent : ''] : null;
    return { mode: G.mode, wood: c.wood, deer: c.deer, gift: c.gift, mush: c.mush, stage: G.mode === 'fly' || G.mode === 'moon' ? 'The Flying Reindeer' : STAGE_NAMES[st], pips: Math.min(12, G.mush), day: hud.day || 1, goal: G.mode === 'fly' ? (F.hot ? 'Now!' : 'Drop a present down every chimney') : hud.goal || '', lit: village.lit, fly: F.p || 0, say, hint: $('hint').classList.contains('on') ? $('hint').textContent : '', tag, eye, points, ring, k: Post.fin.uniforms.uK.value, trip: G.trip, night: G.winter,
      end: G.mode === 'end' ? { title: $('eTitle').textContent, text: $('eText').textContent, lines: [`${$('eC').textContent} chimneys`, `${$('eT').textContent} presents, ${$('eM').textContent} mushrooms, ${$('eA').textContent}`] } : null };
  },
  pause(on) { if ((G.mode === 'pause') !== on) pause(); }, sound(on) { if (Snd.on !== on) sound(); return Snd.on; }, gentle(on) { if (on !== undefined) setGentle(on); return G.gentle; }, quit() { save(); if (G.mode === 'pause') pause(); const s = load(); saved = null; reset(); saved = s; G.mode = 'title'; if (Snd.ctx) Snd.ctx.suspend(); },
};

} };
