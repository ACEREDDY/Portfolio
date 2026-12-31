/* Studio Planner · plain-language help for beginners: the "?" explanations, the word list, and the hands-on first lesson */

/* What each control does. "camera:" and "light:" entries win over the general one in that panel. */
export const HELP = {
  "Power": ["Power", "How strong the flash is. 1/1 is full power; 1/2 is half the light, 1/4 is half again. Each halving is called one stop. The small +0.3 or +0.6 is a third or two thirds of a stop more."],
  "Flash head": ["Flash head", "The flash unit itself. A higher Ws (watt-seconds) number means more light at full power. More power lets you use a bigger light shaper, or stand it further away."],
  "Modifier": ["Modifier", "What you put on the front of the flash to shape its light. The bigger it is, and the closer to the person, the softer the shadows."],
  "Honeycomb grid (less spill)": ["Honeycomb grid", "A mesh on the front that stops light spreading sideways. Use it to keep light off the backdrop, or to light only the face."],
  "Gel": ["Gel", "A coloured sheet over the light. Orange (CTO) warms it, blue (CTB) cools it, and strong colours are for effect. Every gel eats some light, shown as minus stops."],
  "light:Around the subject": ["Where the light stands", "Walk the light round the person. Near 0° (by the camera) the face looks flat; 30–60° to the side gives it shape; 90° lights half the face; past 100° it's behind them and only draws a bright edge."],
  "light:Distance": ["Distance", "Closer means softer shadows and brighter light. Twice as far gives only a quarter of the light, which is two stops less, and the shadows get harder."],
  "light:Height": ["Height", "Start a little above the eyes, pointing down, like daylight. Too high and the eye sockets go dark; below the face looks spooky."],
  "Points at": ["Points at", "Aim at the subject for a main, fill or edge light. Aim at the backdrop to light the wall behind."],
  "Feather": ["Feathering", "Turning the light slightly away so only its soft edge reaches the person. The light falls off more gently and less of it hits the backdrop."],
  "Surface": ["Surface", "White bounces soft, gentle light. Silver is stronger and crisper. Gold warms the skin."],
  "Silk": ["Silk", "How thick the cloth is. A 1 stop silk lets half the light through; a thicker one gives less light but hides the lamp behind it better."],
  "Lens": ["Lens", "85 to 135 mm flatters faces. 50 mm suits half or full length. 24 to 35 mm takes in more of the room but stretches faces when you're close."],
  "Aperture": ["Aperture (f-number)", "The size of the hole in the lens. It runs backwards: a bigger number lets in less light and keeps more in focus. f/8 is a safe start in a studio."],
  "ISO": ["ISO", "How strongly the camera brightens the picture. Keep it at 100 in a studio for the cleanest result, and change the flash power instead."],
  "Shutter": ["Shutter speed", "With flash, this doesn't change how bright the flash looks. It only lets in more or less room light. Stay at 1/125 to 1/200: go faster and part of the picture can turn black."],
  "Crop": ["Crop", "The shape of the picture. 4:5 suits an Instagram post, 9:16 a Reel or Story, 2:3 is the camera's own shape."],
  "camera:Distance": ["Camera distance", "How far the camera stands from the subject. Further away with a longer lens flatters a face; very close makes the nose look bigger."],
  "camera:Around the subject": ["Camera position", "Walk the camera round the subject. The lights stay where they are, so you see their effect from another side."],
  "camera:Height": ["Camera height", "Eye level feels natural. Lower makes a person look powerful; higher makes them look smaller."],
  "Framing (up / down)": ["Framing", "Tips the camera up or down to choose what's in the picture. Leave a little space above the head."],
  "Turn": ["Turn", "Rotates the subject. Turning a face towards the main light opens it up; turning it away adds drama."],
  "Shadow pattern": ["Shadow pattern", "A metal plate with shapes cut out (photographers call it a gobo). Light only gets through the holes, so its pattern falls on the person. It needs a small, hard light, so the planner switches this light to a projector."],
  "Pattern size": ["Pattern size", "Bigger shapes read better on a face; small ones turn into texture."],
  "Shadow edge": ["Shadow edge", "How sharp the pattern's edges are. In a real studio you focus the projector's lens, or move the plate nearer the person to sharpen it."],
  "Beam": ["Beam", "How wide the projector's cone of light is. Narrow lights only the face."],
  "Expression": ["Expression", "What the face is doing. From the pose picks one that suits the pose. Smiles lift the cheeks, which changes where the shadows fall."],
  "Eyes": ["Eyes", "Where the model looks. Looking into the lens connects with the viewer; looking away tells a story."],
  "Pose": ["Pose", "How the model stands or sits. Pick the one closest to your shoot: raised arms and lowered heads change where shadows fall."],
  "Paper colour": ["Backdrop colour", "The paper behind the subject. With no light on it, even white paper turns grey, and grey paper turns nearly black."],
  "Room light": ["Room light", "The ordinary lamps or daylight in the room. Studios keep this low so only the flashes light the picture."],
  "Exposure": ["Exposure", "Is the picture bright enough? 0 is right, +1 is twice as bright as it should be, −1 is half. “Match exposure” sets the aperture for you."],
  "Meter": ["Light meter", "The f-number a hand-held flash meter would show at the subject. Set the camera to it and the subject comes out correctly bright."],
  "Camera": ["Camera settings", "Aperture · shutter speed · ISO. You can copy these onto your own camera as a starting point."],
  "Key : fill": ["Key to fill ratio", "How much stronger the main light is than the light in the shadows. 2:1 is gentle, 4:1 has clear shape, 8:1 or more is dramatic."],
  "Each light at the subject": ["Each light at the subject", "How bright each light is by itself when it reaches the subject. “st” means stops compared with the main light: −1 is half as bright, −2 is a quarter."],
  "What to look for": ["Lighting patterns", "Classic setups are named after the shadow they make. Learn to spot the shadow under the nose and you can recognise almost any portrait light."],
  "Main light comes from": ["Finding the main light", "Look at the shadow under the nose: the light is on the opposite side. Then check the small reflections in the eyes: they sit where the light is."],
  "Main light height": ["Height of the main light", "The longer the shadow below the nose, the higher the light."],
  "Shadow edges": ["Soft or hard?", "Look at the edge of a shadow. A blurry edge means a big or close light. A sharp edge means a small or distant one."],
};

/* One line for the light shaper that's chosen */
export const SHAPERS = {
  softbox: "Softbox: soft light with a fairly tidy edge. A good first choice for almost anything.",
  octa: "Octabox: large, round and very soft. Flattering for faces, with round reflections in the eyes.",
  strip: "Strip box: tall and thin. Best from behind or the side, to draw a bright edge.",
  dish: "Beauty dish: between soft and hard. Shows cheekbones and skin texture; used for beauty and fashion.",
  umbrella: "Umbrella: soft light that goes everywhere. Easy fill, but hard to keep off the backdrop.",
  standard: "Standard reflector: small and hard. Sharp shadows and strong contrast; good for backdrops and drama.",
  projector: "Projector: a hard light with a lens. Slide a pattern in front of it to throw shadows such as blinds or leaves.",
  snoot: "Snoot: a tube that makes a small spot of light. For hair, jewellery or a circle on the backdrop.",
};

export const WORDS = [
  ["The lights", [
    ["Key light", "The main light. It decides where the shadows fall, so set it first."],
    ["Fill light", "A weaker light (or a white card) that brightens the shadows the key makes."],
    ["Rim or edge light", "A light behind the person that draws a bright outline, so they don't melt into a dark background."],
    ["Hair light", "A small light from above and behind, just for the hair."],
    ["Background light", "A light that only hits the backdrop."],
  ]],
  ["How light behaves", [
    ["Soft light", "Shadows with blurry edges. Comes from a big light, or one that's close."],
    ["Hard light", "Shadows with sharp edges. Comes from a small light, or one that's far away."],
    ["Stop", "The unit photographers use for light. One stop more is twice the light; one stop less is half."],
    ["Fall-off", "Light fades quickly with distance. That's how a white wall can turn grey, or a grey one black."],
    ["Spill", "Light landing where you don't want it, often on the backdrop. Grids and flags stop it."],
    ["Catchlight", "The small reflection of a light in the eyes. It makes them look alive, and shows where the light was."],
  ]],
  ["The tools", [
    ["Reflector or bounce card", "A white, silver or gold panel that throws light back. It's the cheapest fill there is."],
    ["Flag", "A black panel that blocks light."],
    ["Scrim or silk", "White cloth in a frame. Shine a light through it to make a big, soft source."],
    ["V-flat", "Two tall boards joined like a book. White side bounces light; black side deepens shadows."],
    ["Sync speed", "The fastest shutter speed that works with flash, usually around 1/200."],
  ]],
];

/* The first lesson: each step changes one thing, so its effect is easy to see. Lights: [modifier, name, angle, distance, height, stops below key] */
export const LESSON = [
  { t: "One light, just above the camera", d: "Everything facing you is lit, so there are hardly any shadows. The face looks flat, like a phone flash.", look: "Both cheeks are equally bright, with no shadow to the side of the nose.", l: [["softbox", "Key", 0, 2.9, .45]] },
  { t: "Move it to the side", d: "Same light, 45° to camera left. Now one side is brighter and the face has shape.", look: "The camera-right cheek is in shadow.", l: [["softbox", "Key", -45, 1.4, .1]] },
  { t: "Raise it", d: "Lift it above the eyes, pointing down, like daylight. This is called loop lighting, and it suits most people.", look: "A small shadow from the nose points down towards the corner of the mouth.", l: [["softbox", "Key", -45, 1.4, .9]] },
  { t: "Make it small", d: "Same place, but a bare reflector instead of a softbox. Small lights make hard shadows.", look: "The shadow edges on the face and neck are now sharp.", l: [["standard", "Key", -45, 1.4, .9]] },
  { t: "Make it big, and add fill", d: "A big octabox softens the edges. A weaker umbrella on the other side lifts the shadows without removing them.", look: "You can see detail in the shadow side again.", l: [["octa", "Key", -45, 1.4, .9], ["umbrella", "Fill", 35, 2.3, .1, 2]] },
  { t: "Separate them from the background", d: "A strip box behind draws a thin bright edge. That's a classic three-light portrait.", look: "A bright line runs along the hair and shoulder on camera right.", l: [["octa", "Key", -45, 1.4, .9], ["umbrella", "Fill", 35, 2.3, .1, 2], ["strip", "Rim", 140, 1.4, .4, .3]] },
];
