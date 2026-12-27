/* every variant that has no art of its own gets the look of its brand */
for (const p of window.CATJ) if (p.base && p.sp && !ART[p.id] && LAYB[p.brand]) ART[p.id] = LAYB[p.brand];
