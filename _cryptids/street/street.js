/* What was read off one street photo (Mapillary sample set, Lund, photo 22), written down as cards.
   The camera stands at 0,0,0; the street runs along -z. Numbers measured with the photo's own focal length. */
export const EYE = { f: 1010, w: 1024, h: 768, vp: [520, 428] };
export const ground = z => -1.92 + 0.0295 * Math.min(60, -z);

const Zs = (za, far, near) => [-za - far, -za - near];            /* W walls: s counts from the far end */
const Ze = (zb, near, far) => [near + zb, far + zb];              /* E walls: s counts from the near end */
const W = (za, far, near, y0, y1, more) => { const [s0, s1] = Zs(za, far, near); return Object.assign({ side: 'W', s0, s1, y0, y1 }, more); };
const E = (zb, near, far, y0, y1, more) => { const [s0, s1] = Ze(zb, near, far); return Object.assign({ side: 'E', s0, s1, y0, y1 }, more); };

export const cards = {
  yellow: {
    x: [3.6, 12.6], z: [-17.7, -1.5], base: -2, eave: 2.87, top: 7.37, ridge: 'z', reach: 4.5,
    wall: '#cf9a1d', trim: '#e6e8ec', sash: '#1f3140', plinth: { top: -0.42, color: '#35332f' },
    roof: { color: '#b4513f', gutter: '#4a2620' },
    openings: [
      W(-17.7, 12.75, 11.05, 0.97, 2.04, { panes: [3, 3], trim: 0.2, sill: '#1b1f24' }),
      W(-17.7, 8.82, 7.72, 0.7, 2.11, { panes: [2, 3], wide: 1, trim: 0.2, sill: '#1b1f24' }),
      W(-17.7, 7.05, 5.8, 0.7, 2.11, { panes: [2, 3], wide: 1, trim: 0.2, sill: '#1b1f24' }),
      W(-17.7, 4.4, 3.2, 0.7, 2.11, { panes: [2, 3], wide: 1, trim: 0.2, sill: '#1b1f24' }),
      W(-17.7, 16.95, 14.35, -1.6, 2.2, { type: 'door', deep: 0.42, arch: 0.75, color: '#20251f' })
    ],
    spouts: [{ side: 'W', s: 10.1, y0: -1.7, y1: 2.15, color: '#1b1b1c' }, { side: 'W', s: 0.12, y0: -1.4, y1: 2.05, color: '#1b1b1c' }]
  },
  gable: {
    x: [3.6, 14], z: [-26.7, -17.7], base: -2, eave: 2.85, top: 7.44, ridge: 'x',
    wall: '#cf9a1d', trim: '#e6e8ec', sash: '#1f3140', plinth: { top: -0.6, color: '#35332f' },
    roof: { color: '#b4513f', gutter: '#4a2620' },
    openings: [
      W(-26.7, 21.33, 20.33, 3.63, 4.96, { panes: [2, 3], trim: 0.17 }),
      W(-26.7, 24.07, 23.07, 3.55, 4.95, { panes: [2, 3], trim: 0.17 }),
      W(-26.7, 21.6, 20.47, 0.43, 1.89, { panes: [2, 3], trim: 0.17 })
    ],
    chimneys: [{ at: [8.35, -22.2], w: 1.1, d: 0.8, y0: 6.8, y1: 8.55, color: '#8d8474', cap: '#7b7264', pipe: '#54483f' }]
  },
  gray: {
    x: [-12.5, -4.0], z: [-10.85, -1.0], base: -2, eave: 2.3, top: 6.55, ridge: 'z',
    wall: '#c3bab0', trim: '#c3bab0', sash: '#2c5468', plinth: { top: -0.95, color: '#2b2a29' },
    roof: { color: '#34343a', gutter: '#26262b' },
    openings: [
      E(-1.0, 8.58, 9.62, 0.02, 1.52, { panes: [2, 3], wide: 1, arch: 0.12 }),
      E(-1.0, 6.9, 7.94, 0.02, 1.52, { panes: [2, 3], wide: 1, arch: 0.12 }),
      E(-1.0, 4.6, 5.6, 0.02, 1.52, { panes: [2, 3], wide: 1, arch: 0.12 })
    ],
    bands: [{ side: 'E', y0: 2.02, y1: 2.32, d: 0.1, color: '#d6c9b4' }]
  },
  white: {
    x: [-14, -4.19], z: [-25.8, -15.8], base: -2, eave: 2.3, top: 6.64, ridge: 'x',
    wall: '#eceaea', trim: '#eceaea', sash: '#2b4470', plinth: { top: -0.8, color: '#2b2a29' },
    roof: { color: '#34343a', gutter: '#232327' },
    openings: [
      E(-15.8, 18.98, 19.9, 2.92, 4.48, { panes: [2, 3], wide: 1 }),
      E(-15.8, 21.6, 22.5, 2.9, 4.48, { panes: [2, 3], wide: 1 }),
      E(-15.8, 17.8, 18.7, -0.05, 1.45, { panes: [2, 3], wide: 1 }),
      E(-15.8, 22.6, 23.7, -0.13, 1.44, { panes: [2, 3], wide: 1 })
    ],
    chimneys: [{ at: [-8.9, -20.9], w: 1.2, d: 0.9, y0: 6.1, y1: 7.85, color: '#2d2d32' }],
    bands: [{ side: 'S', y0: 1.98, y1: 2.28, d: 0.08, color: '#dedcd8' }]
  }
};
