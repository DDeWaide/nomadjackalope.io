/* ---------- A plate that does not stand in the picture ----------
   At an ending the world is the thing to look at. As long as a game has set VR.aside = { mid, half, stay }, a plate that comes by itself
   hangs to the left of the picture: mid is where the picture lies (yaw in the world, radians), half how far it reaches to the side.
   stay(): called by a third button, "Stay a while", that sends the plate away again. call = 1: he asked for it, so it comes to where he
   looks. The counters stay down as well. */
VR.aside = null;
{
  const p0 = ui.panel, u0 = VR.uiStep, turn = a => Math.atan2(Math.sin(a), Math.cos(a)); let moved = false;
  ui.panel = (title, sub, list) => {
    const A = VR.aside, own = A && list && VR.mode === 'play', fresh = own && !ui.menuOn; if (own && A.stay && !list.some(b => b.stay)) list = [...list, { t: 'Stay a while', stay: 1, f: () => { ui.panel(); A.stay(); } }];
    p0(title, sub, list); if (fresh) vw.menuYaw = A.mid + Math.min(Math.max(A.half, turn(vw.menuYaw + seen.yaw - A.mid) + .95), 2.7) - seen.yaw;
  };
  VR.uiStep = dt => {
    const A = VR.aside; if (A && A.call && ui.menuOn && VR.im) { A.call = 0; const g = yawOf(headR.q), d = turn(vw.menuYaw - g); if (Math.abs(d) > .95) vw.menuYaw = g + .72; }
    u0(dt); if (VR.aside) ui.rail.mesh.visible = false; if (VR.im) { moved = false; return; } /* over the chest: beside the miniature, turned to him */
    if (VR.aside && ui.menuOn && VR.mode === 'play') { moved = true; ui.menu.mesh.position.set(-.80, .34, .40); ui.menu.mesh.rotation.set(-.22, .62, 0, 'YXZ'); } else if (moved) { moved = false; VR.viewUIBack(); }
  };
}
