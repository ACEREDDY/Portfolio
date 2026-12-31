/* Keshav Reddy Studios — Studio Planner: expressions
   Each expression moves the small bones in the model's face. Values are millimetres in the face's own directions:
   [outwards from the nose, up, forward]. `jaw` opens the mouth and `lids` closes the eyes, both 0 to 1. */
export const FACES = {
  neutral:   { label: "Neutral" },
  soft:      { label: "Soft smile", MouthCorner: [2.6, 2.6, -1], Cheek: [.6, 1.6, .8], lids: .06 },
  smile:     { label: "Big smile", MouthCorner: [6, 5, -2.6], Cheek: [1.4, 3.6, 1.8], Upperlip: [1, 1.8, -.4], UpperLipM: [0, 1.6, -.4], MouthBottom: [2, -1, -.6], jaw: .16, lids: .2, OuterEyebrow: [0, .8, 0] },
  laugh:     { label: "Laughing", MouthCorner: [6.5, 6, -3], Cheek: [1.6, 4.6, 2.2], Upperlip: [1.4, 2.8, -.4], UpperLipM: [0, 2.6, -.4], MouthBottom: [2.4, -1.4, -.6], jaw: .42, lids: .5, InnerEyebrow: [0, 1.6, 0], OuterEyebrow: [0, 1.4, 0] },
  confident: { label: "Confident", MouthCorner: [1.6, 1.4, -.5], one: { side: 1, MouthCorner: [2.2, 2.2, -.8], OuterEyebrow: [0, 1.8, 0] }, lids: .22, InnerEyebrow: [0, -.8, .2] },
  serious:   { label: "Serious", InnerEyebrow: [-.8, -1.8, .5], OuterEyebrow: [0, -.6, 0], MouthCorner: [.4, -1, 0], lids: .16 },
  fierce:    { label: "Fierce", InnerEyebrow: [-1.4, -3.4, 1], OuterEyebrow: [0, 1.4, 0], MouthCorner: [0, -1.4, 0], Cheek: [-.8, 0, -.8], lids: .3 },
  surprised: { label: "Surprised", InnerEyebrow: [0, 4.6, 0], OuterEyebrow: [0, 4.4, 0], lids: -.5, jaw: .5, MouthCorner: [-2.6, 0, .6] },
  dreamy:    { label: "Dreamy", lids: .42, jaw: .09, InnerEyebrow: [0, 1, 0], MouthCorner: [.6, .6, 0] },
  sad:       { label: "Wistful", InnerEyebrow: [-.4, 3, 0], OuterEyebrow: [0, -1.2, 0], MouthCorner: [-.4, -2.4, 0], lids: .28 },
  pout:      { label: "Pout", MouthCorner: [-3.4, -.4, 1.4], UpperLipM: [0, .4, 2.4], BottomLipM: [0, 0, 2.4], Cheek: [-1.4, .4, -1], lids: .14 },
  closed:    { label: "Eyes closed", lids: 1, MouthCorner: [1.2, 1.2, -.4] },
};
export const GAZES = { camera: "Into the lens", ahead: "Straight ahead", left: "Camera left", right: "Camera right", up: "Up", down: "Down" };
