/* Gels: colour + the light they cost (transmission, roughly as the Lee/Rosco swatch books list them). Shared by the planner and the photo analyser. */
export const GELS = {
  none:    { label: "None" },
  hcto:    { label: "½ CTO · warm",      rgb: [1, .86, .7],   t: .72 },
  cto:     { label: "Full CTO · tungsten", rgb: [1, .72, .45], t: .47 },
  hctb:    { label: "½ CTB · cool",      rgb: [.82, .9, 1],   t: .52 },
  ctb:     { label: "Full CTB · daylight blue", rgb: [.68, .8, 1], t: .36 },
  yellow:  { label: "Yellow",            rgb: [1, .9, .25],   t: .7 },
  orange:  { label: "Orange",            rgb: [1, .42, .08],  t: .35 },
  red:     { label: "Red",               rgb: [1, .12, .1],   t: .1 },
  pink:    { label: "Pink",              rgb: [1, .3, .42],   t: .3 },
  magenta: { label: "Magenta",           rgb: [1, .25, .75],  t: .2 },
  purple:  { label: "Purple",            rgb: [.6, .22, 1],   t: .1 },
  blue:    { label: "Blue",              rgb: [.15, .3, 1],   t: .08 },
  sky:     { label: "Sky blue",          rgb: [.12, .55, 1],  t: .2 },
  teal:    { label: "Teal",              rgb: [.2, .85, .85], t: .3 },
  green:   { label: "Green",             rgb: [.25, 1, .3],   t: .25 },
};
