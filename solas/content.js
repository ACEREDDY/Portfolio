/* Solas: everything the school teaches, except the A to Z of words (see words.js). All text is written for this site. */
const P = "photos/", M = "../photos/";

/* ---------- Basics: [id, title, one line, paragraphs, animation, camera settings to try, quiz] ---------- */
export const BASICS = [
  { id: "light", t: "Light makes the picture", s: "A camera is a dark box with a hole in it.", a: "pinhole", p: [
    "Light travels in straight lines. If a dark room has one small hole, light from the top of a tree passes through the hole and lands low on the far wall, and light from its roots lands high. The whole scene appears upside down. That is a camera obscura, Latin for dark chamber, and it was known more than two thousand years before photography.",
    "A tiny hole gives a sharp picture but lets in little light. A bigger hole is brighter but blurred. A lens solves this: it is a big, bright hole that bends the light back into sharp points.",
    "Everything else on a camera answers two questions. How much light gets in, and what does it look like when it lands?"],
    q: ["Why is the picture in a pinhole camera upside down?", ["The hole flips the light with a mirror", "Light goes straight, so rays from the top land at the bottom", "The film is loaded upside down"], 1] },
  { id: "aperture", t: "Aperture", s: "How wide the lens opens.", a: "aperture", p: [
    "Inside the lens, a ring of blades makes a hole that can open and close, like the pupil of your eye. Its size is written as an f-number: the focal length divided by the width of the hole. So a 50 mm lens at f/2 has a hole 25 mm wide.",
    "That is why the numbers feel backwards. A small number, f/1.8, is a big hole. A big number, f/16, is a small one.",
    "Aperture does two jobs at once. It sets how much light arrives, and it sets how deep the sharp zone is. Wide open, the background melts. Stopped down, near and far are both sharp.",
    "The full stops are f/1.4, 2, 2.8, 4, 5.6, 8, 11, 16 and 22. Each step to the right halves the light."],
    x: { mode: "A", light: "golden", N: 1.4, f: 85, iso: 100 }, xt: "Move the aperture from f/1.4 to f/16 and watch the bulbs behind the model.",
    q: ["Which one gives the blurriest background?", ["f/16", "f/8", "f/1.8"], 2] },
  { id: "shutter", t: "Shutter speed", s: "How long the light is allowed in.", a: "shutter", p: [
    "The shutter is a door in front of the sensor. Shutter speed is the time it stays open, usually a fraction of a second: 1/1000 is very short, 1/30 is long, and 2 seconds is very long.",
    "Anything that moves during that time is smeared across the picture. Around 1/1000 freezes a running animal, and 1/4000 freezes a bird's wings. Half a second turns a waterfall to silk.",
    "Your own hands move too. A useful rule is to use a speed at least as fast as one over the focal length: 1/200 for a 200 mm lens. Stabilisation lets you go slower, but only for things that stand still."],
    x: { mode: "S", light: "day", f: 50, t: 1 / 2000, iso: 200, ax: -1.6, ay: 1, support: "tripod", focus: 3.9 }, xt: "Look at the fountain, then slow the shutter from 1/2000 down to 1 second.",
    q: ["You want smooth, silky water. Which speed?", ["1/4000 s", "1/250 s", "1 s, on a tripod"], 2] },
  { id: "iso", t: "ISO", s: "How much the signal is turned up.", a: "iso", p: [
    "ISO sets how bright the camera makes the light it caught. Doubling the ISO doubles the brightness. It is like turning up the volume on a quiet recording: the voice gets louder, and so does the hiss.",
    "ISO does not let more light in. The grain, called noise, is worst when little light reached the sensor, and you see it first in shadows and plain areas.",
    "Use the lowest ISO that still gives you the shutter speed you need. A sharp, noisy photo can be cleaned up. A blurred one cannot be saved."],
    x: { mode: "M", light: "night", f: 85, N: 1.8, t: 1 / 100, iso: 3200 }, xt: "It is night. Raise the ISO to 25600, then look closely at the dark trees.",
    q: ["Raising the ISO…", ["opens the lens wider", "brightens the picture and makes noise easier to see", "makes the sensor bigger"], 1] },
  { id: "triangle", t: "The exposure triangle", s: "Three controls, one brightness.", a: "triangle", p: [
    "Photographers count light in stops. One stop more is twice the light, one stop less is half. Aperture, shutter speed and ISO all work in stops, so you can trade one for another.",
    "f/4 at 1/250 and f/8 at 1/60 give the same brightness, but not the same photo. The first freezes more movement. The second keeps more in focus.",
    "So ask what the photo needs first. Is it blur, or frozen movement? Set that, then use the other two to get the brightness right."],
    x: { mode: "M", light: "day", f: 50, N: 4, t: 1 / 2000, iso: 100 }, xt: "Close the aperture by two stops, then get the meter back to zero with the shutter.",
    q: ["You go from f/4 to f/5.6. To keep the brightness you can…", ["go from 1/500 to 1/250", "go from 1/500 to 1/1000", "halve the ISO"], 0] },
  { id: "meter", t: "Metering and the histogram", s: "How the camera guesses, and how you check.", a: "meter", more: ["metering"], p: [
    "The light meter tries to make every scene average out to a middle grey. That works most of the time. It goes wrong with a white bird, a snowy hill or a black cat, because the camera turns them grey.",
    "Exposure compensation (the +/− button) is how you correct it. Add light for a bright scene, take some away for a dark one.",
    "The histogram is a graph of the picture. Blacks are on the left, whites on the right. A tall stack against the right edge warns that the bright parts are losing detail. There is no perfect shape: a night photo should lean left.",
    "On most cameras the histogram is drawn from a JPEG preview, even when you shoot RAW. So a RAW file often holds a little more in the highlights than the graph shows. In a JPEG, what is pure white is gone."],
    x: { mode: "A", light: "day", N: 5.6, f: 50, iso: 100, ec: 0 }, xt: "Change the exposure compensation and watch the histogram slide.",
    q: ["The histogram is piled up against the right edge. What happened?", ["The bright areas are losing detail", "The photo is out of focus", "The white balance is wrong"], 0] },
  { id: "focus", t: "Focus", s: "Choosing what is sharp.", a: "focus", more: ["track"], p: [
    "A lens brings the light from one distance to a sharp point. Turning the focus ring moves the glass and changes that distance. Everything nearer or farther lands as a small disc instead of a point, and that is blur.",
    "Single autofocus (AF-S or One Shot) locks once and is right for still subjects. Continuous autofocus (AF-C or Servo) keeps adjusting and is right for anything that moves.",
    "For people and animals, focus on the eye that is nearest to you. If the eye is sharp, the picture feels sharp."],
    x: { mode: "A", light: "golden", N: 2, f: 85, iso: 100 }, xt: "Tap the marigolds, then the pinwheel, then the face. The camera refocuses on each.",
    q: ["A bird is flying towards you. Which focus mode?", ["Single (AF-S)", "Continuous (AF-C)", "Manual, set to infinity"], 1] },
  { id: "dof", t: "Depth of field", s: "How deep the sharp zone is.", a: "dof", more: ["stack"], p: [
    "Only one distance is perfectly sharp, but there is a zone in front of and behind it that looks sharp enough. That zone is the depth of field.",
    "Three things make it thinner: a wider aperture, a longer lens and moving closer. Getting close has a very strong effect, and that is why close-up photos of insects have so little in focus.",
    "Sensor size plays a part too. Frame the same portrait from the same spot at the same f-number, and full frame blurs the background about one stop more than APS-C and two stops more than Micro Four Thirds, because the smaller sensor needs a shorter lens to fit the same view.",
    "Landscape photographers use the hyperfocal distance. Focus there, and everything from half that distance to the horizon looks sharp."],
    x: { mode: "A", light: "day", N: 11, f: 24, iso: 100 }, xt: "Read the sharp zone under the picture. Then try 135 mm at f/2.",
    q: ["Which change makes the background sharper?", ["Moving closer", "Going from f/2 to f/11", "Using a longer lens"], 1] },
  { id: "wb", t: "White balance", s: "Telling the camera what white looks like.", a: "wb", p: [
    "Light has a colour. A candle is orange, midday sun is neutral, and open shade is blue. Your brain corrects this without asking. A camera has to be told.",
    "The scale is in kelvin (K). Low numbers, about 2000 to 3000 K, are warm light such as bulbs. About 5500 K is daylight. Shade is 7000 K and up.",
    "On the camera, you set the colour of the light you are in, and the camera cancels it. So setting a high number in daylight makes the photo warmer. In RAW you can change it later with no loss."],
    x: { mode: "A", light: "golden", N: 2.8, f: 50, iso: 100, wb: 5500 }, xt: "Change the white balance from 3000 K to 9000 K.",
    q: ["Your indoor photo under a bulb looks orange. You should set…", ["a lower kelvin number, about 3000 K", "a higher kelvin number, about 8000 K", "a smaller aperture"], 0] },
  { id: "focal", t: "Focal length", s: "How much of the world fits in.", a: "focal", more: ["perspective"], p: [
    "Focal length, in millimetres, tells you how wide or narrow a lens sees. On a full-frame camera 24 mm is wide, 50 mm feels natural, 85 mm suits faces, and 400 mm brings a far-off animal close.",
    "Zooming is not the same as walking. Zooming only crops the view. Walking changes the perspective: how big near things look next to far ones.",
    "Stand far away with a long lens and the background looks large and close. Stand near with a wide lens and it shrinks into the distance. That is why faces look best from about two metres or more."],
    x: { mode: "A", light: "golden", N: 5.6, f: 35, dist: 2.2, iso: 200 }, xt: "Press Dolly zoom in the camera and watch the monument grow behind the model.",
    q: ["What changes perspective?", ["Zooming in", "Moving the camera nearer or farther", "Changing the ISO"], 1] },
  { id: "raw", t: "RAW and JPEG", s: "The ingredients, or the finished dish.", a: "raw", p: [
    "A JPEG is finished in the camera: contrast, colour and sharpening are baked in, and the file is made small by throwing some detail away. It is ready to share.",
    "A RAW file is the sensor's measurements, hardly touched. It looks flat at first and must be edited, but it holds far more information in the shadows and highlights.",
    "Shoot RAW when the light is difficult or the photo matters. Shoot JPEG when you need speed. Most cameras can save both at once."],
    q: ["Why do editors prefer RAW?", ["The files are smaller", "It keeps more detail to work with", "It is always sharper"], 1] },
  { id: "modes", t: "The mode dial", s: "How much the camera decides.", a: "burst", p: [
    "Auto and P (Program): the camera picks the aperture and the shutter speed. Good for quick snaps.",
    "A or Av (Aperture priority): you pick the aperture, the camera picks the speed. The favourite for portraits, travel and most daily work.",
    "S or Tv (Shutter priority): you pick the speed, the camera picks the aperture. Useful for sport and water.",
    "M (Manual): you pick everything. Best when the light does not change, in a studio, or at night on a tripod. Many wildlife photographers use M with Auto ISO, so both blur and movement stay in their hands."],
    x: { mode: "P", light: "golden", f: 50 }, xt: "Turn the mode dial and see which controls unlock.",
    q: ["You want to control background blur and let the camera do the rest.", ["A / Av", "S / Tv", "P"], 0] },
];

/* ---------- History ---------- */
export const HISTORY = [
  ["About 400 BCE", "A picture through a hole", "The Chinese thinker Mozi describes light passing through a small hole and making an upside-down image. Aristotle notices round sun images under trees.", 0, "pinhole"],
  ["About 1021", "Ibn al-Haytham explains it", "In his Book of Optics, the scholar tests the dark chamber step by step and shows that light travels in straight lines from things to the eye."],
  ["1500s to 1700s", "The camera obscura becomes a tool", "Artists trace the image by hand. A lens replaces the hole and the room shrinks to a box you can carry. Only one thing is missing: a way to make the picture stay.", ["camera-obscura.jpg", "A camera obscura used for drawing"]],
  ["1826 or 1827", "The oldest camera photograph that survives", "Nicéphore Niépce coats a pewter plate with bitumen, a kind of tar that hardens in light, and points a camera out of his window at Le Gras in France. The exposure is often given as eight hours; researchers now think it may have taken several days. Sun appears to light both sides of the yard.", ["le-gras.jpg", "View from the Window at Le Gras (an enhanced copy: the real plate is far fainter)"]],
  ["1835", "The first surviving negative", "In England, William Henry Fox Talbot photographs a window of his home, Lacock Abbey, on paper about the size of a postage stamp. Because it is a negative, copies can be made from it. Film worked this way for the next 150 years.", ["window.jpg", "Latticed window at Lacock Abbey"]],
  ["1838", "The first person in a photograph", "Louis Daguerre photographs a busy Paris street. The exposure takes minutes, so carts and crowds vanish. One man stays still long enough to be recorded: he is having his boots cleaned, at the lower left.", ["boulevard.jpg", "Boulevard du Temple, Paris"]],
  ["1839", "Photography goes public", "France announces the daguerreotype, a mirror-bright picture on silvered copper. In Philadelphia, Robert Cornelius uncovers his lens, runs into the frame and waits. It is one of the first self-portraits.", ["cornelius.jpg", "Robert Cornelius, 1839"]],
  ["1843", "The first book with photographs", "Anna Atkins, a botanist, records algae by laying them on sensitive paper in the sun. The blue process is called cyanotype, and builders later used it for blueprints.", ["atkins.jpg", "A cyanotype by Anna Atkins"]],
  ["1851", "Wet plates: sharp, and quick to make copies", "Frederick Scott Archer's collodion process brings exposures down to seconds. The glass plate must be coated, exposed and developed within minutes, before it dries, so photographers travel with a darkroom.", ["fenton.jpg", "Roger Fenton, Valley of the Shadow of Death, Crimea, 1855"], "film"],
  ["1861", "The first colour photograph", "James Clerk Maxwell has Thomas Sutton photograph a tartan ribbon three times, through red, green and blue filters. Projected together, they make colour. Every phone screen and sensor still works on this idea.", ["tartan.jpg", "Tartan ribbon"], "bayer"],
  ["1878", "Movement is stopped", "Eadweard Muybridge sets a row of cameras along a race track, set off by threads. The pictures show that a galloping horse lifts all four feet off the ground at once, with the legs gathered under it.", ["muybridge.jpg", "The Horse in Motion"], "burst"],
  ["1888", "Anyone can take a photograph", "George Eastman sells the Kodak, a box loaded with film for 100 round pictures. You post the whole camera back, and prints return. The slogan: “You press the button, we do the rest.”"],
  ["1907", "Colour for everyone who can wait", "The Lumière brothers sell Autochrome plates, coated with millions of tiny dyed grains of potato starch."],
  ["1911", "An empire in colour", "Sergei Prokudin-Gorskii takes three pictures one after another through three filters. Here he photographs the Emir of Bukhara. The edges show what moved in between.", ["alim-khan.jpg", "Alim Khan, with the three separate plates"]],
  ["1925", "The camera fits in a pocket", "Oskar Barnack's Leica uses 35 mm cinema film turned sideways, giving a 36 × 24 mm frame. That is where “full frame” comes from. Street photography and photojournalism follow.", 0, "range"],
  ["1935 and 1936", "Colour film in a roll", "Kodachrome arrives, then Agfacolor. Through the same years, photographers such as Dorothea Lange show how strong a black and white picture can be.", ["lange.jpg", "Dorothea Lange, Migrant Mother, 1936"]],
  ["1948", "A photo in a minute", "Edwin Land's Polaroid camera develops the print inside the camera."],
  ["1957", "The first digital image", "Russell Kirsch and his team build a scanner and feed in a photo of his baby son. The picture is only 176 pixels wide.", ["first-scan.jpg", "The first scanned image"], "mp"],
  ["1959", "The SLR takes over", "The Nikon F brings together a mirror, a prism, changeable lenses and motor drives. For fifty years, serious cameras look like this.", 0, "mirror"],
  ["1968", "The Earth, from the Moon", "Bill Anders of Apollo 8 takes Earthrise with a Hasselblad and a 250 mm lens.", ["earthrise.jpg", "Earthrise, 24 December 1968 (NASA)"]],
  ["1975", "A camera with no film", "Steven Sasson, an engineer at Kodak, builds a digital camera. It weighs about 3.6 kg, takes black and white pictures of 0.01 megapixels, and needs 23 seconds to save one to a cassette tape."],
  ["1985", "Autofocus inside the body", "The Minolta 7000 puts the autofocus motor and sensors into the camera body. Other makers follow, some with completely new lens mounts.", 0, "track"],
  ["1991", "Digital for professionals", "The Kodak DCS 100 is a Nikon F3 with a 1.3 megapixel back. Its storage unit hangs from your shoulder."],
  ["2000 to 2010", "Phones join in, film steps back", "The first camera phones appear around 2000. Affordable digital SLRs arrive from 2003, and the iPhone in 2007."],
  ["2008", "The mirror goes away", "The Panasonic G1 is the first mirrorless camera with changeable lenses and the Micro Four Thirds mount. Sony's a7 brings full frame to mirrorless in 2013.", 0, "mirror"],
  ["2018", "Everyone moves to mirrorless", "Canon announces the RF mount, Nikon the Z mount, and Leica, Panasonic and Sigma share the L-Mount, all in the same year.", 0, "flange"],
  ["2023 to 2024", "Every pixel at once", "The Sony a9 III reads its whole full-frame sensor in one instant (a global shutter), so nothing bends, and flash works at any speed.", 0, "rolling"],
];

/* ---------- What the early cameras' pictures looked like (see looks.js) ---------- */
export const LOOKS = [
  ["heliograph", "Heliograph", "1827", "Hours to days", "Bitumen on a pewter plate. A blurred, grainy shape is all that survives. You have to tilt the metal to see it."],
  ["daguerreotype", "Daguerreotype", "1839", "Minutes at first, under a minute by the 1840s", "Silver on copper, brought out with mercury vapour. Extremely sharp, silvery and unique: there is no negative. Blue skies turn white."],
  ["calotype", "Calotype", "1841", "About a minute or more", "Talbot's paper negative. The paper's own fibres soften the picture."],
  ["cyanotype", "Cyanotype", "1842", "Many minutes in the sun", "Iron salts instead of silver. Always Prussian blue."],
  ["wetplate", "Wet plate", "1851", "Seconds", "Collodion on glass. Sees blue but hardly any red, so skin looks dark and weathered. Streaks and edges come from pouring by hand."],
  ["kodak", "Kodak No. 1", "1888", "About 1/25 second", "Roll film and a simple lens. The picture is a circle because the corners were too poor to show."],
  ["autochrome", "Autochrome", "1907", "A second or more in the sun", "Coloured starch grains act as filters. Soft, dreamy, like a painting made of dots."],
  ["bw35", "35 mm black and white", "1930s on", "1/1000 second or slower", "Fast film in small cameras. Strong contrast and visible grain."],
  ["slide", "Colour slide film", "1935 on", "1/1000 second or slower", "Deep reds, rich blacks and little room for mistakes."],
  ["instant", "Instant print", "1970s", "Automatic", "Milky blacks, green-yellow tint and a white frame."],
  ["sasson", "First digital camera", "1975", "23 seconds to save", "100 × 100 pixels, black and white."],
  ["early", "Early camera phone", "About 2002", "Automatic", "640 × 480 pixels at best, heavy compression and smeared colour."],
];

/* ---------- Photographers: name, years, country, known for, why it matters, picture ---------- */
export const PEOPLE = [
  ["Nicéphore Niépce", "1765 to 1833", "France", "The first lasting camera photograph", "He called it heliography, sun writing.", "le-gras.jpg"],
  ["Louis Daguerre", "1787 to 1851", "France", "The daguerreotype", "A stage painter who made photography practical and famous.", "boulevard.jpg"],
  ["William Henry Fox Talbot", "1800 to 1877", "England", "The negative", "One negative, many prints. Film lived on this idea.", "window.jpg"],
  ["Anna Atkins", "1799 to 1871", "England", "Cyanotypes of plants", "Made the first book illustrated with photographs.", "atkins.jpg"],
  ["Julia Margaret Cameron", "1815 to 1879", "Born in Calcutta, worked in England", "Soft, close portraits", "Given her first camera at 48. Critics called her focus a mistake; it became a style.", "cameron.jpg"],
  ["Roger Fenton", "1819 to 1869", "England", "The Crimean War", "One of the first war photographers. He worked from a wine merchant's van turned into a darkroom.", "fenton.jpg"],
  ["Eadweard Muybridge", "1830 to 1904", "England and USA", "Movement, frame by frame", "His sequences led towards cinema.", "muybridge.jpg"],
  ["Raja Deen Dayal", "1844 to 1905", "India", "Palaces, people and monuments", "Court photographer to the sixth Nizam of Hyderabad. His studios recorded princely India on large glass plates."],
  ["Wilson Bentley", "1865 to 1931", "USA", "Snowflakes", "A farmer who joined a microscope to a camera and photographed more than 5,000 snow crystals.", "bentley.jpg"],
  ["Alfred Stieglitz", "1864 to 1946", "USA", "Photography as art", "The Steerage uses shapes the way a painter would.", "steerage.jpg"],
  ["Sergei Prokudin-Gorskii", "1863 to 1944", "Russia", "Early colour", "Three black and white plates, three filters, one colour picture.", "alim-khan.jpg"],
  ["Lewis Hine", "1874 to 1940", "USA", "Working people", "His pictures of children in factories helped to change labour laws.", "hine.jpg"],
  ["Dorothea Lange", "1895 to 1965", "USA", "The Great Depression", "Migrant Mother gave a national crisis a face.", "lange.jpg"],
  ["Ansel Adams", "1902 to 1984", "USA", "Black and white landscapes", "Created the Zone System with Fred Archer, a way to plan every tone from black to white.", "adams.jpg"],
  ["Henri Cartier-Bresson", "1908 to 2004", "France", "The decisive moment", "A Leica, a 50 mm lens, and patience until everything falls into place. He photographed Gandhi shortly before Gandhi's death."],
  ["Robert Capa", "1913 to 1954", "Hungary", "War, up close", "Co-founded Magnum Photos in 1947. He believed weak pictures came from standing too far away."],
  ["Homai Vyarawalla", "1913 to 2012", "India", "India's independence years", "Widely regarded as India's first woman photojournalist."],
  ["Gordon Parks", "1912 to 2006", "USA", "Life and civil rights", "The first Black staff photographer at Life magazine. He called his camera a weapon against injustice."],
  ["Vivian Maier", "1926 to 2009", "USA", "Street photographs nobody saw", "A nanny whose work, more than 100,000 frames, was discovered in 2007."],
  ["Diane Arbus", "1923 to 1971", "USA", "Direct, square portraits", "People at the edges of society, looking straight at you, often lit by flash in daylight."],
  ["Raghu Rai", "1942 to 2026", "India", "Everyday India, and Bhopal", "The first Indian photographer invited to join Magnum, known for layered frames where many things happen at once."],
  ["Steve McCurry", "Born 1950", "USA", "Colour across Asia", "Afghan Girl, 1984, taken on Kodachrome. In 2016 he was criticised for edited images: a lesson about honesty in reportage."],
  ["Sebastião Salgado", "1944 to 2025", "Brazil", "Workers, migration, nature", "Epic black and white. With his wife Lélia he also replanted a forest on worn-out farmland."],
  ["Annie Leibovitz", "Born 1949", "USA", "Portraits that tell a story", "Rolling Stone, then Vogue and Vanity Fair. Big ideas, carefully lit."],
  ["Frans Lanting", "Born 1951", "Netherlands", "Wildlife as individuals", "Gets low and close, at the animal's eye level."],
  ["Nick Brandt", "Born 1964", "England", "East Africa's animals as portraits", "Works with medium format and without long telephoto lenses, so animals look like sitters."],
];

/* ---------- Kinds of camera ---------- */
export const CAMERAS = [
  ["Phone", "Always with you. A small sensor with clever software that merges many frames.", "Good for: daily life, sharing. Weak at: far subjects, fast action in the dark.", "mp"],
  ["Compact and fixed-lens", "One small body, one lens that stays on. The Fujifilm X100 series and Ricoh GR are favourites for the street.", "Good for: travel, street. Weak at: reach.", "focal"],
  ["Bridge", "Looks like an SLR but has a fixed zoom, sometimes up to 2000 mm equivalent, and usually a small sensor.", "Good for: one-camera trips. Weak at: low light.", "crop"],
  ["DSLR", "A mirror sends the view up to an optical viewfinder. Tough, long battery life, cheap used lenses. Few new models are made.", "Good for: learning on a budget. Weak at: weight, size.", "mirror"],
  ["Mirrorless", "No mirror. The sensor shows you the finished exposure before you press the button, and autofocus can find eyes across the frame.", "Good for: nearly everything. Weak at: battery life.", "mirror"],
  ["Medium format", "A sensor larger than 36 × 24 mm. Smooth tones and huge files.", "Good for: studio, fashion, landscape. Weak at: speed, price.", "crop"],
  ["Rangefinder", "You look through a window beside the lens and line up two images to focus. Leica M is the famous one.", "Good for: quiet street work. Weak at: long lenses, close-ups.", "range"],
  ["Film camera", "35 mm, 120 roll film or large sheets. Slow, and each frame costs money, which makes you think.", "Good for: learning patience. Weak at: cost, waiting.", "film"],
  ["Large format", "A bellows camera using sheets of film 4 × 5 inches or bigger. Front and back tilt to control focus and lines.", "Good for: landscape, architecture. Weak at: anything that moves.", "tilt"],
  ["Instant", "Prints in your hand within minutes: Polaroid, Instax.", "Good for: parties, gifts. Weak at: control, copies.", "film"],
  ["Action camera", "Tiny, waterproof, very wide lens.", "Good for: sport, helmets, water. Weak at: detail, night.", "distort"],
  ["Drone", "A camera that flies. In India, check the DGCA rules and the Digital Sky map before you fly.", "Good for: landscapes, patterns from above. Weak at: wind, permission.", "stabil"],
  ["Cinema camera", "Made for video: long recording, log colour, controls for a crew.", "Good for: films. Weak at: stills.", "rolling"],
  ["Pinhole", "No lens at all. You can make one from a biscuit tin.", "Good for: understanding light. Weak at: sharpness.", "pinhole"],
];
export const SENSOR_TECH = [
  ["CCD", "The older kind. Charge is passed along from pixel to pixel and read at one corner. Lovely colour, slow and power-hungry."],
  ["CMOS", "Nearly every camera today. Each pixel has its own tiny amplifier, so it is fast and uses little power."],
  ["Back-illuminated (BSI)", "The wiring sits behind the light-sensitive layer instead of in front, so more light gets in."],
  ["Stacked", "Memory is built in under the pixels, so the sensor reads out many times faster: less bending, quicker autofocus, no blackout."],
  ["Global shutter", "Every pixel is exposed and read at the same instant. No bending at all, with a small cost in noise and dynamic range."],
  ["Bayer filter", "The usual red, green and blue mosaic. Two greens for each red and blue."],
  ["X-Trans", "Fujifilm's less regular mosaic, 6 × 6 pixels, which hides moiré patterns without a blur filter."],
  ["Foveon", "Used by Sigma. Three layers record red, green and blue at the same spot, as colour film does."],
  ["Low-pass filter", "A thin layer that blurs very slightly to stop false patterns on fabric. Many cameras now leave it out."],
];

/* ---------- Lenses ---------- */
export const LENSES = [
  ["Fisheye", "8 to 15 mm", "Up to 180°. Straight lines bend.", "Skateboarding, skies, fun", "distort"],
  ["Ultra-wide", "14 to 20 mm", "Makes space feel huge. Things at the edge stretch.", "Interiors, stars, landscapes", "focal"],
  ["Wide", "24 to 35 mm", "Shows the subject and its place.", "Street, travel, groups, news", "focal"],
  ["Standard", "40 to 58 mm", "Feels close to how you see. The 50 mm f/1.8 is the best cheap first lens.", "Everyday, food, documentary", "focal"],
  ["Short telephoto", "85 to 135 mm", "Kind to faces, with easy background blur.", "Portraits, weddings, concerts", "perspective"],
  ["Telephoto", "200 to 300 mm", "Picks one thing out and stacks up the background.", "Sport, stage, larger animals", "perspective"],
  ["Super telephoto", "400 to 800 mm", "Long reach. Needs fast shutter speeds and support.", "Birds and wildlife", "stabil"],
  ["Macro", "60, 100, 180 mm", "Focuses close enough for life-size (1:1).", "Insects, rings, watches, eyes", "macro"],
  ["Tilt-shift", "17 to 135 mm", "The front can slide and tilt. Straightens buildings and moves the plane of focus.", "Architecture, products", "tilt"],
  ["Prime", "One focal length", "Usually brighter, sharper and lighter. You zoom with your feet.", "Low light, portraits", "aperture"],
  ["Zoom", "A range, such as 24-70", "One lens for many framings.", "Events, travel", "focal"],
  ["Superzoom", "18-300, 24-240", "Everything in one lens, a little softer and darker.", "Holidays", "focal"],
  ["Cine lens", "Any", "Smooth focus with long turns, and T-stops that measure the light that really comes through.", "Video", "focus"],
  ["Teleconverter", "1.4× or 2×", "Goes between lens and body. More reach, less light: one stop for 1.4×, two for 2×.", "Wildlife", "tele"],
];
export const MARKS = [
  ["24-70mm", "The zoom range. One number means a prime."], ["f/2.8 or 1:2.8", "The widest aperture. Two numbers, such as 1:3.5-5.6, mean it gets darker as you zoom in."], ["⌀77", "Filter thread in millimetres. Buy filters this size."],
  ["IS, VR, OSS, OIS, VC, OS", "Stabilisation: Canon, Nikon, Sony, Fujifilm and Panasonic, Tamron, Sigma."], ["USM, STM, AF-S, AF-P, XD, HSM, LM", "Kinds of focus motor. They tell you how fast and quiet it is."],
  ["L, S-Line, G Master, Art, XF", "Quality lines: Canon L, Nikon Z S-Line, Sony G Master, Sigma Art, Fujifilm XF."], ["EF-S, RF-S, DX, E (not FE), DC, Di II, XC", "Made for APS-C sensors. On full frame the camera crops, or the corners go dark."],
  ["ED, UD, SLD, FLD", "Special glass that reduces colour fringes."], ["ASPH, AL", "Aspherical glass: curved in a complex way to fix soft edges."], ["Nano, SWC, T*, BBAR", "Coatings that reduce flare."],
  ["∞  5  3  2  1.5 m", "The distance scale. ∞ is infinity."], ["AF / MF", "Switch between autofocus and manual focus."], ["0.38 m", "The nearest it can focus, measured from the sensor."],
];

/* ---------- Mounts: id, name, flange mm, coverage, note ---------- */
export const MOUNTS = [
  ["z", "Nikon Z", 16, "ff", "2018 on, mirrorless", 1], ["x", "Fujifilm X", 17.7, "apsc", "2012 on, mirrorless", 1], ["efm", "Canon EF-M", 18, "apsc", "2012 to 2023, mirrorless, ended", 1], ["e", "Sony E / FE", 18, "ff", "2010 on, mirrorless", 1],
  ["xcd", "Hasselblad XCD", 18.14, "mf", "2016 on, mirrorless", 1], ["mft", "Micro Four Thirds", 19.25, "mft", "2008 on: OM System, Panasonic", 1], ["rf", "Canon RF", 20, "ff", "2018 on, mirrorless", 1], ["l", "L-Mount", 20, "ff", "Leica, Panasonic, Sigma", 1], ["gfx", "Fujifilm G (GFX)", 26.7, "mf", "2017 on, mirrorless", 1],
  ["m", "Leica M", 27.8, "ff", "1954 on, rangefinder", 1], ["ft", "Four Thirds", 38.67, "mft", "2003 on, DSLR, ended", 0], ["fd", "Canon FD", 42, "ff", "1971 on, film, manual focus", 0], ["sr", "Minolta SR (MC, MD)", 43.5, "ff", "1958 on, film, manual focus", 0], ["ef", "Canon EF / EF-S", 44, "ff", "1987 on, SLR and DSLR", 1], ["sa", "Sigma SA", 44, "ff", "1993 on, SLR, ended", 0],
  ["a", "Sony / Minolta A", 44.5, "ff", "1985 on, SLR", 1], ["m42", "M42 screw", 45.46, "ff", "1949 on, film, screw thread", 0], ["k", "Pentax K", 45.46, "ff", "1975 on, SLR and DSLR", 1], ["cy", "Contax / Yashica", 45.5, "ff", "1975 on, film", 0], ["om", "Olympus OM", 46, "ff", "1972 on, film", 0], ["f", "Nikon F", 46.5, "ff", "1959 on, SLR and DSLR", 1], ["r", "Leica R", 47, "ff", "1964 on, film", 0],
  ["h", "Hasselblad H", 61.63, "mf", "2002 on, medium format", 1], ["m645", "Mamiya 645", 63.3, "mf", "1975 on, medium format", 0], ["p645", "Pentax 645", 70.87, "mf", "1984 on, medium format", 1], ["v", "Hasselblad V", 74.9, "mf", "1957 on, medium format", 0],
];
/* official or well-known electronic adapters: "lens>body" */
export const SMART = {
  "e>z": ["Megadap ETZ21 or Techart TZE", "Very thin electronic adapters, only 2 mm deep, with autofocus. Check that yours supports your exact camera."],
  "m42>k": ["a recessed M42 to K ring", "Both mounts use the same distance, so the ring must sit inside the mount. Rings with a wide lip stop the lens focusing on distant things. Manual focus."],
  "m42>ef": ["a thin metal ring", "A plain ring under 3 mm thick. Manual focus, and you set the aperture on the lens. On a DSLR, check that the back of the lens clears the mirror."],
  "k>ef": ["a thin metal ring", "A plain ring under 3 mm thick. Manual focus, and you set the aperture on the lens. On a DSLR, check that the back of the lens clears the mirror."],
  "cy>ef": ["a thin metal ring", "A plain ring under 3 mm thick. Manual focus, and you set the aperture on the lens. On a DSLR, check that the back of the lens clears the mirror."],
  "om>ef": ["a thin metal ring", "A plain ring under 3 mm thick. Manual focus, and you set the aperture on the lens. On a DSLR, check that the back of the lens clears the mirror."],
  "f>ef": ["a thin metal ring", "A plain ring under 3 mm thick. Manual focus, and you set the aperture on the lens. On a DSLR, check that the back of the lens clears the mirror."],
  "r>ef": ["a thin metal ring", "A plain ring under 3 mm thick. Manual focus, and you set the aperture on the lens. On a DSLR, check that the back of the lens clears the mirror."],
  "ef>rf": ["Canon Mount Adapter EF-EOS R", "Comes plain, with a control ring, or with a slot for drop-in ND and polarising filters. EF and EF-S lenses work fully, autofocus included. EF-S lenses crop the frame on full frame."],
  "ef>efm": ["Canon Mount Adapter EF-EOS M", "EF and EF-S lenses keep autofocus."],
  "f>z": ["Nikon FTZ II", "Full autofocus with AF-S, AF-P and AF-I lenses. Older AF and AF-D lenses, which need a motor in the body, are manual focus only."],
  "a>e": ["Sony LA-EA5", "For A-mount lenses. Autofocus with motorless (screw-drive) lenses depends on the body, so check Sony's list."],
  "ef>l": ["Sigma MC-21 (EF-L)", "Single autofocus only, no continuous. Made for Sigma lenses; Canon ones may work but are not promised."],
  "sa>l": ["Sigma MC-21 (SA-L)", "For Sigma's own SA lenses. Single autofocus only."],
  "ef>e": ["Sigma MC-11, and others such as Metabones", "Autofocus and aperture control, best with Sigma lenses. Speed varies from lens to lens."],
  "sa>e": ["Sigma MC-11 (SA-E)", "For Sigma's own SA lenses."],
  "h>gfx": ["Fujifilm H Mount Adapter G", "Uses the leaf shutter in the lens, so flash can sync up to 1/800 s. Manual focus."],
  "m>x": ["Fujifilm M Mount Adapter", "Manual focus. The camera can correct distortion and corner colour."],
  "m>l": ["Leica M-Adapter-L", "Manual focus. Leica SL bodies recognise coded M lenses."],
  "ft>mft": ["Olympus MMF adapters", "Autofocus and aperture work; speed depends on the body."],
  "h>xcd": ["Hasselblad's own H lens adapters", "Hasselblad sells adapters for its H lenses on X cameras. Check its list for your lens."],
};
export const BRANDS = [
  ["Canon", "Japan, 1937", "Began as a small lab whose first test camera was named Kwanon, after the goddess of mercy.", "EOS R (mirrorless, RF mount), EOS DSLRs (EF, ended or fading), PowerShot.", "Widest choice of used DSLR lenses, reliable autofocus, warm skin colour.", ["rf", "ef", "efm", "fd"]],
  ["Nikon", "Japan, 1917", "The F mount of 1959 lasted into the 2020s.", "Z (mirrorless), D series DSLRs (F mount), Coolpix.", "Excellent dynamic range and handling, strong wildlife lenses.", ["z", "f"]],
  ["Sony", "Japan, cameras with changeable lenses since 2006", "Took over Minolta's camera business, and makes sensors for many other brands.", "Alpha a7, a9, a1 (full frame), a6000 series (APS-C), RX, ZV.", "A very large range of mirrorless lenses, including from other makers.", ["e", "a"]],
  ["Fujifilm", "Japan, 1934", "A film maker that turned its film colours into settings called film simulations.", "X series (APS-C), GFX (medium format), X100, Instax.", "Dials you can feel, lovely JPEGs. Skips full frame on purpose.", ["x", "gfx"]],
  ["Leica", "Germany, first Leica 1925", "Made 35 mm photography popular.", "M (rangefinder), SL (L-Mount), Q (fixed lens).", "Small, beautifully made, and very expensive.", ["m", "l", "r"]],
  ["Panasonic Lumix", "Japan, 2001", "Built the first mirrorless camera with changeable lenses in 2008.", "S series (full frame, L-Mount), G and GH (Micro Four Thirds).", "Strong for video.", ["l", "mft"]],
  ["OM System (Olympus)", "Japan, 1919, renamed in 2021", "Famous for small, tough cameras.", "OM-1, OM-5 (Micro Four Thirds).", "Great stabilisation and weather sealing, light long lenses for birds.", ["mft", "ft", "om"]],
  ["Pentax (Ricoh)", "Japan, 1919", "Still makes DSLRs, and brought back a new film camera in 2024.", "K-1, K-3, 645, Ricoh GR.", "Tough bodies, and every K lens since 1975 can be mounted.", ["k", "m42", "p645"]],
  ["Hasselblad", "Sweden, 1941", "Went to the Moon with Apollo.", "X series, 907X (medium format).", "Superb colour, slow and thoughtful working.", ["xcd", "h", "v"]],
  ["Sigma", "Japan, 1961", "Best known for lenses sold for many brands.", "fp, BF (L-Mount) and Art, Contemporary and Sports lenses.", "Top optical quality for less money.", ["l", "sa"]],
  ["Phase One and Mamiya", "Denmark and Japan", "Modular medium format for studios and archives.", "XF and XT systems with IQ backs.", "Up to 150 megapixels, at the price of a car.", ["m645"]],
  ["Kodak", "USA, 1888", "Put a camera in every home, invented the digital camera, then lost its place to it.", "Film is still made: Portra, Tri-X, Gold, Ektachrome.", "Its films shaped how we picture the 20th century."],
  ["Polaroid", "USA, 1937", "Instant photography.", "Now, Go, I-2.", "The white frame everybody knows."],
  ["Yashica, Minolta, Contax, Olympus film", "Japan and Germany", "Names you will meet in used shops.", "Yashica Mat, Minolta X-700, Contax T2, Olympus OM-1.", "Lovely old glass you can adapt to mirrorless."],
  ["Lens makers", "Tamron, Tokina, Zeiss, Voigtländer, Samyang, Viltrox, Laowa", "They make lenses for other brands' cameras.", "Check that the lens is made for your exact mount.", "Often excellent, for much less money."],
  ["GoPro, DJI, Insta360", "USA and China", "Cameras that go where you cannot.", "Action, drone and 360-degree cameras.", "Small, stabilised, wide."],
];

/* ---------- Filters and gear ---------- */
export const FILTERS = [
  ["ND (neutral density)", "Dark grey glass that cuts all light equally. Lets you use long exposures or wide apertures in bright sun.", "Water, clouds, video, portraits at f/1.4 at noon", "nd"],
  ["Variable ND", "Two polarisers that darken as you turn them. Handy for video. Cheap ones show a dark X at the strong end.", "Video, travel", "nd"],
  ["Polariser (CPL)", "Turn it to cut reflections and deepen blue sky. Strongest at a right angle to the sun. Costs 1 to 2 stops. No software can copy what it does to reflections.", "Water, leaves, glass, cars", "polar"],
  ["Graduated ND", "Dark on top, clear below. Hard edge for sea horizons, soft edge for hills, reverse for sunsets.", "Landscapes", "gnd"],
  ["UV or clear", "Mostly protection for the front glass. Digital sensors already block UV.", "Dust, salt spray, children", "flare"],
  ["Black mist", "Tiny specks spread the highlights into a soft glow.", "Night portraits, a cinema look", "blades"],
  ["Star", "Fine lines turn points of light into stars.", "City lights, jewellery", "blades"],
  ["Infrared", "Blocks visible light. Leaves glow white, skies go black. Needs long exposures or a converted camera.", "Trees, clouds", "colour"],
  ["Colour filters for black and white", "Yellow darkens the sky a little, orange more, red dramatically. Green lightens leaves.", "Film, black and white", "colour"],
  ["Light pollution", "Cuts the orange of older street lamps.", "Milky Way", "stars"],
  ["Close-up lens", "A magnifying glass that screws onto the front. No light is lost.", "Flowers, cheap macro", "macro"],
];
export const FILTER_FIT = ["Filters screw onto the front of the lens. The size is the number after ⌀, such as ⌀67 mm. It has nothing to do with focal length.", "Buy one good filter for your biggest lens and add step-up rings for the smaller ones.", "Square systems (100 mm is the usual size) slide into a holder, so a graduated filter can move up and down.", "Magnetic filters snap on and off, which is quick in the cold.", "Drop-in filters go into a slot at the back of big telephoto lenses, or into adapters such as Canon's EF-EOS R drop-in version."];
export const GEAR = [
  ["Tripod", "For long exposures, landscapes, macro and night. Carbon is lighter, aluminium cheaper. Hang your bag from the middle in wind."], ["Monopod", "One leg. Carries a heavy lens and lets you move with an animal or a player."], ["Ball head, pan-tilt, gimbal head", "Ball heads are quick, pan-tilt heads precise, gimbal heads balance long lenses."], ["Quick-release plate", "Stays on the camera and snaps into the tripod. Arca-Swiss is the common shape."],
  ["Remote release", "Fires without touching the camera, so nothing shakes. The self-timer does the same for free."], ["Intervalometer", "Takes a photo every so many seconds, for time-lapse and star trails."], ["External flash", "Turn the head to the ceiling for soft light. The guide number tells you its power."], ["Wireless trigger", "Lets the flash work away from the camera."],
  ["Reflector", "The best cheap light. White is soft, silver strong, gold warm. The black side takes light away."], ["Softbox, umbrella, beauty dish", "Make a small light bigger, and so softer. Practise with these in the Studio Planner."], ["Grey card", "A known grey for correct exposure and white balance."], ["Light meter", "A hand-held one measures the light falling on the subject, so white or black clothes do not fool it."],
  ["Memory cards", "SD, CFexpress type A and B. Look at write speed (V60, V90). Two small cards are safer than one big one."], ["Batteries", "Carry two. Keep one warm in cold weather."], ["Extension tubes", "Empty tubes that let any lens focus closer."], ["Lens hood", "Shades the glass and takes the knock when you hit something."],
  ["Blower and cloth", "Blow first, wipe after. Never touch the sensor."], ["Rain cover and silica gel", "For monsoon and humid cupboards, where fungus grows on glass. A dry box is the best storage."], ["Strap", "Across the body is safer and kinder to your neck."], ["Bean bag", "The safari tripod: rests a long lens on a car door."],
];

/* ---------- Angles and shot sizes: camera moves for the live camera ---------- */
const aim = (h, d, ay, f, o = {}) => ({ h, dist: d, ay, f, az: -6, roll: 0, ax: 0, ox: 0, ...o });
export const SHOTS = [
  ["Shot size", "Extreme wide", "The place is the subject. The person is a small mark in it.", "Opening a story, showing scale", aim(1.5, 22, 3.6, 24)],
  ["Shot size", "Wide (full) shot", "Head to toe, with room around.", "Fashion, dance, showing what someone is doing", aim(1.3, 4.6, 1, 40)],
  ["Shot size", "Three-quarter (American)", "From mid-thigh up. Cowboy films wanted the holster in the frame.", "Relaxed portraits. Do not cut at the knee.", aim(1.4, 3.6, 1.18, 52)],
  ["Shot size", "Medium", "Waist up. Body language and face together.", "Interviews, team photos", aim(1.5, 3.2, 1.32, 70)],
  ["Shot size", "Close-up", "Face and shoulders.", "Emotion, headshots", aim(1.6, 2.6, 1.58, 135)],
  ["Shot size", "Extreme close-up", "One detail: an eye, a hand, a ring.", "Tension, texture, jewellery", aim(1.63, 1.7, 1.63, 260)],
  ["Angle", "Eye level", "Neutral and honest. You meet the subject as an equal. For children and animals, get down to their eyes.", "Portraits, wildlife", aim(1.62, 3.2, 1.45, 60)],
  ["Angle", "Low angle", "Looking up makes the subject tall and powerful, and clears a messy background.", "Heroes, buildings, athletes", aim(.35, 2.6, 1.25, 32)],
  ["Angle", "Worm's-eye", "From the ground, straight up. Dramatic and strange.", "Trees, towers", aim(.12, 1.25, 1.5, 18)],
  ["Angle", "High angle", "Looking down makes the subject smaller, softer or more alone.", "Children, flat backgrounds, crowds", aim(3.4, 2.6, .95, 35)],
  ["Angle", "Bird's-eye (top-down)", "Straight down. The world becomes a pattern.", "Food flat lays, drones", aim(7, .02, 0, 30)],
  ["Angle", "Dutch tilt", "The horizon leans on purpose. Uneasy or full of energy. A small tilt just looks like a mistake.", "Action, thrillers, use rarely", aim(1.4, 3, 1.35, 45, { roll: 17 })],
  ["Position", "Over the foreground", "Shoot past something near. The blur adds depth and makes the viewer feel hidden.", "Wildlife, weddings", aim(.98, 3.1, 1.22, 70, { ax: -.3, az: -14, ox: -.35 })],
  ["Position", "Three-quarter view", "Move around until you see one side of the face and a little of the other. More shape than from the front.", "Portraits, cars", aim(1.6, 2.8, 1.5, 85, { az: 42 })],
  ["Position", "Profile", "From the side. The outline tells the story.", "Silhouettes, wildlife", aim(1.58, 2.8, 1.5, 85, { az: 88 })],
  ["Position", "Compressed", "Far away with a long lens. The monument becomes a giant.", "City scenes, moonrise", aim(1.5, 17, 2.2, 230, { az: 0, ax: 0 })],
];
export const COMPOSE = [
  ["Rule of thirds", "Cut the frame into nine. Put the subject on a line, and the eye on a crossing point.", "17.jpg", "thirds"], ["Leading lines", "Roads, rails and walls pull the eye into the picture.", "street/10.jpg", "lead"], ["Frame within a frame", "Doors, windows and branches hold the subject and add depth.", "street/15.jpg", "frame"], ["Symmetry", "Stand exactly in the middle. Close enough is not enough.", "18.jpg", "sym"],
  ["Fill the frame", "Go closer until nothing is wasted.", "14.jpg", ""], ["Negative space", "Empty area around the subject gives it calm and importance.", "21.jpg", "space"], ["Diagonals", "Slanting lines feel alive. Level ones feel quiet.", "street/05.jpg", "diag"], ["Repetition", "A pattern pleases. Break it once and you have a subject.", "05.jpg", ""],
  ["Silhouette", "Expose for the sky and let the shape go black.", "24.jpg", ""], ["Reflection", "Get low to the water to double the picture.", "16.jpg", "mirror"], ["Room to look", "Leave space in the direction the subject faces or moves.", "02.jpg", "look"], ["Low key", "Mostly dark, with a little light on what matters.", "23.jpg", ""],
];

/* ---------- Kinds of photography: name, what, settings, lens, tip, picture ---------- */
export const GENRES = [
  ["Wildlife", "Animals living wild. Patience, knowledge and respect come before gear.", "1/1000 s or faster, f/4 to f/6.3, Auto ISO, AF-C", "300 to 600 mm", "Focus on the eye. Never bait, chase or crowd an animal for a photo.", "31.jpg"],
  ["Birds", "The fastest, smallest wildlife.", "1/2000 s or faster for flight, 20 fps, bird-eye AF", "500 mm and up", "Put the sun behind you and wait for the turn of the head.", "17.jpg"],
  ["Portrait", "A person, and something true about them.", "f/1.8 to f/4, 1/200 s, focus on the near eye", "50 to 135 mm", "Talk. The photo after the pose is usually the better one.", "model/17.jpg"],
  ["Fashion", "Clothes, attitude and style.", "f/5.6 to f/8 in the studio, 1/160 s with flash", "50 to 105 mm", "Plan the light first in the Studio Planner.", "model/13.jpg"],
  ["Street", "Unplanned life in public places.", "f/8, 1/250 s or faster, Auto ISO", "28, 35 or 50 mm", "Find the light, then wait for someone to walk into it.", "street/14.jpg"],
  ["Landscape", "The land, and the light on it.", "f/8 to f/11, ISO 100, tripod", "16 to 35 mm, also 70 to 200", "Arrive before sunrise. Put something interesting in the foreground.", "29.jpg"],
  ["Architecture", "Buildings, lines and space.", "f/8, ISO 100, camera level", "16 to 35 mm or tilt-shift", "Keep the camera level so the walls stay upright.", "street/01.jpg"],
  ["Product", "Making an object look its best.", "f/8 to f/16, ISO 100, tripod, flash or soft light", "50 to 100 mm macro", "Shiny things show the room. Light the reflection, not the object.", "product/01.jpg"],
  ["Food", "Making people hungry.", "f/2.8 to f/5.6, window light from the side or back", "50 to 100 mm", "Shoot from table height, 45 degrees or straight down. Work quickly."],
  ["Events and concerts", "Moments that will not be repeated.", "f/2.8 or wider, 1/250 s or faster, ISO 1600 to 6400", "24-70 and 70-200", "Expose for the face, not the stage lights.", "model/08.jpg"],
  ["Sport", "The peak of the action.", "1/1000 s or faster, AF-C, high speed drive", "70 to 400 mm", "Know the game so you can point the lens before it happens."],
  ["Automobile", "Cars and bikes, still or moving.", "Still: f/8 and a polariser. Panning: 1/30 to 1/125 s", "35 to 135 mm", "Low sun, clean background, wheels turned slightly to the camera.", "automobile/04.jpg"],
  ["Macro", "The world at life-size and beyond.", "f/8 to f/16, flash, focus stacking", "90 to 105 mm macro", "Early morning, when insects are cold and still."],
  ["Night and city", "Lamps, trails and blue hour.", "f/8, 5 to 30 s, ISO 100, tripod", "16 to 50 mm", "The best sky colour lasts about 20 minutes after sunset.", "street/12.jpg"],
  ["Astrophotography", "Stars, the Milky Way, the Moon.", "f/2.8 or wider, 10 to 20 s, ISO 3200", "14 to 24 mm", "For the longest time before stars streak, divide 300 by the full-frame focal length: about 15 s at 20 mm. The older rule of 500 shows trails on today's high-resolution cameras. Zoom in and check."],
  ["Photojournalism", "True stories for the news.", "Whatever gets the picture: f/5.6, 1/500 s", "24-70, 35 mm", "Never add, remove or stage anything. Write down names."],
  ["Documentary", "One subject over a long time.", "Quiet settings, natural light", "28 to 50 mm", "Trust takes longer than photography.", "street/07.jpg"],
  ["Wedding", "Portrait, event, food and family in one day.", "f/2 to f/4, two bodies, two cards", "35, 85, 70-200", "Make a list of family groups beforehand."],
  ["Still life", "Objects arranged with care.", "f/8, tripod, one soft light", "50 to 100 mm", "Move one thing at a time.", "product/08.jpg"],
  ["Fine art", "The idea comes first.", "Anything", "Anything", "Work in series, not single pictures.", "street/06.jpg"],
  ["Abstract", "Shape, colour and texture without a clear subject.", "Close, or slow shutter with movement", "Macro or telephoto", "Turn the camera until you no longer see what it is.", "19.jpg"],
  ["Black and white", "Light and form without colour.", "RAW, converted later", "Any", "Look for contrast and texture, not colour.", "18.jpg"],
  ["Aerial", "From drones, balloons and aircraft.", "1/500 s or faster, f/4 to f/5.6", "24 mm", "Look for shadows early and late in the day. Check the law first."],
  ["Underwater", "Another colour of light.", "Close subjects, strobes, 1/125 s", "Fisheye or macro", "Red disappears within a few metres. Get close, then closer."],
  ["Travel", "What a place feels like.", "Aperture priority, f/5.6, Auto ISO", "24 to 105 mm", "Wide for the place, close for the details, and one portrait.", "street/09.jpg"],
  ["Double exposure", "Two pictures in one frame.", "A dark silhouette first, a bright texture second", "Any", "The second picture shows in the dark parts of the first."],
];

/* ---------- Reading light: [name, sun settings] and [photo, title, what the light is doing] ---------- */
export const SUNS = [
  ["Behind you", { sunAz: 10, sunEl: 30 }], ["Three-quarter", { sunAz: 45, sunEl: 40 }], ["From the side", { sunAz: 90, sunEl: 20 }], ["Behind the person", { sunAz: 165, sunEl: 18 }],
  ["Golden hour", { sunAz: 50, sunEl: 8 }], ["Noon", { sunAz: 20, sunEl: 78 }], ["Open shade", { sunAz: 20, sunEl: 70, shade: 1 }], ["Overcast", { sunAz: 45, sunEl: 40, cloud: 1 }], ["Blue hour", { sunAz: 120, sunEl: -6 }],
];
export const DAY = [
  ["Blue hour", "Before sunrise and after sunset. The sky is the only lamp: soft, blue and dim.", "Cities, water and lit windows. Use a tripod."],
  ["Golden hour", "The sun is low, so its light is warm and comes from the side. Shadows are long and show every texture.", "Portraits, animals, land. It is short, so be ready before it starts."],
  ["Morning and afternoon", "Clear and bright, with shadows that still have a direction.", "Streets, buildings, sport."],
  ["Midday", "Hard light from above. Eyes fall into shadow and colours look bleached.", "Find shade, use a reflector, or shoot black and white, strong shapes and patterns."],
  ["Overcast", "The whole sky becomes one huge softbox. Hardly any shadow.", "Faces, flowers, forests, products. Keep the plain white sky out of the frame."],
  ["Window light", "A window is a softbox you already own. Close to it the light is soft, and it fades quickly across the room.", "Portraits, food and still life. Turn off the room lamps, or the colours will fight."],
];
export const SEEN = [
  ["29.jpg", "Low sun from the side", "The light skims along the bank. The hippos glow, and the trees behind them fall dark, so the eye goes straight to the animals."],
  ["street/03.jpg", "One bright side, one dark side", "The dome looks round because the light comes from one side. Lit from the front, it would look flat."],
  ["street/10.jpg", "Straight into the sun", "People and cars turn into dark shapes, and the dust in the air shines. The glow is the subject."],
  ["24.jpg", "After the sun has gone", "Exposed for the sky, so the land goes black. A silhouette needs a clear outline and nothing else."],
  ["12.jpg", "Soft light, true colour", "No hard shadows anywhere. The green stays rich and every fold of the elephant's skin can be read."],
  ["26.jpg", "Shade against a bright sky", "The leopard is under a tree. Exposing for the fur lets the sky go pale, and that is the right choice."],
];

/* ---------- Fix my photo ---------- */
export const FIXES = [
  { id: "shake", g: "Blurry", t: "Everything is blurred", see: "Nothing is sharp anywhere, and small lights turn into little squiggles.", why: "The camera moved while the shutter was open. The longer the lens, the more a small shake shows.", chg: ["Shutter 1/8 → 1/250", "ISO 100 → 800"], next: "Keep the shutter at 1 over the focal length or faster, raise the ISO without fear, or rest the camera on something.", edit: ["No", "Sharpening cannot rebuild detail that was never recorded."],
    bad: { mode: "S", light: "golden", f: 135, t: 1 / 8, iso: 100, dist: 5 }, good: { mode: "S", light: "golden", f: 135, t: 1 / 250, iso: 800, dist: 5 }, task: "Your hands are shaking the picture. Get it sharp without a tripod." },
  { id: "motion", g: "Blurry", t: "Only the moving thing is blurred", see: "The street is sharp, but the rickshaw is a smear.", why: "The camera was still. The subject was faster than the shutter.", chg: ["Shutter 1/60 → 1/1600", "ISO 100 → 400"], next: "People walking: 1/250. Running: 1/1000. Vehicles and birds: 1/1600 or faster. Or swing the camera with it and blur the background on purpose.", edit: ["No", "It has to be right in the camera."],
    bad: { mode: "S", light: "day", f: 80, t: 1 / 60, iso: 100, support: "tripod", ox: 3.4, ax: 3.4, ay: 1.2, h: 1.3, dist: 3, az: 0, focus: 14, moment: 6.457 }, good: { mode: "S", light: "day", f: 80, t: 1 / 1600, iso: 400, support: "tripod", ox: 3.4, ax: 3.4, ay: 1.2, h: 1.3, dist: 3, az: 0, focus: 14, moment: 6.457 }, task: "Freeze the rickshaw." },
  { id: "missed", g: "Blurry", t: "The wrong thing is sharp", see: "The background is crisp and the face is soft.", why: "The camera chose the focus point for you, and it chose the background.", chg: ["Focus on the background → focus on the eye"], next: "Switch on eye focus, or pick one small focus point yourself and put it on the nearest eye.", edit: ["No", "Focus cannot be moved after the photo is taken."],
    bad: { mode: "A", light: "golden", f: 85, N: 2, iso: 100, focus: "inf" }, good: { mode: "A", light: "golden", f: 85, N: 2, iso: 100, focus: "eye" }, task: "Tap the face to put the focus where it belongs." },
  { id: "dark", g: "Light", t: "The whole photo is too dark", see: "Everything is dim, and the histogram is pushed to the left.", why: "Too little light reached the sensor.", chg: ["Shutter 1/2000 → 1/250"], next: "Look at the meter before you shoot. Give it time with a slower shutter, then a wider aperture, and only then a higher ISO.", edit: ["Mostly", "A RAW file can be brightened a few stops, with extra grain. A JPEG much less."],
    bad: { mode: "M", light: "golden", f: 85, N: 4, t: 1 / 2000, iso: 100 }, good: { mode: "M", light: "golden", f: 85, N: 4, t: 1 / 250, iso: 100 }, task: "Bring the meter to 0." },
  { id: "bright", g: "Light", t: "The whole photo is too bright", see: "Pale and washed out. The bright parts are pure white, with no detail.", why: "Too much light. Often a wide aperture or a high ISO left over from last night.", chg: ["Shutter 1/800 → 1/4000"], next: "Set the ISO back to 100 in daylight, and check the settings when you switch the camera on.", edit: ["Partly", "RAW can recover a little. What is pure white is gone."],
    bad: { mode: "M", light: "day", f: 85, N: 2.8, t: 1 / 800, iso: 100 }, good: { mode: "M", light: "day", f: 85, N: 2.8, t: 1 / 4000, iso: 100 }, task: "Bring the meter to 0." },
  { id: "face", g: "Light", t: "The face is dark, the background is fine", see: "A dark face in front of a bright scene.", why: "The light is behind the person. The meter looked at the bright background and turned everything down.", chg: ["Exposure compensation 0 → +0.5", "A reflector added in front"], next: "Add +1 on the exposure compensation, bounce light back with a reflector or a white wall, use a little flash, or walk around so the light is on the face.", edit: ["Mostly", "Lifting the shadows works well on a RAW file."],
    bad: { mode: "A", light: "free", sunAz: 165, sunEl: 18, f: 120, N: 4, iso: 200, az: 0, dist: 3.2, h: 1.6, ay: 1.56 }, good: { mode: "A", light: "free", sunAz: 165, sunEl: 18, f: 120, N: 4, iso: 200, az: 0, dist: 3.2, h: 1.6, ay: 1.56, refl: 1, ec: .5 }, task: "Make the face bright enough with exposure compensation." },
  { id: "sky", g: "Light", t: "The sky is white and empty", see: "The land looks right, but the sky has lost its colour.", why: "The sky is much brighter than the ground, and one exposure cannot hold both.", chg: ["A graduated ND filter, 2 stops, over the sky"], next: "Use a graduated ND, go back at sunrise or sunset, expose for the sky and lift the ground later, or join two exposures (HDR).", edit: ["Partly", "Only if the sky still has some tone in it. So when in doubt, shoot a little darker."],
    bad: { light: "golden", mode: "M", f: 24, N: 8, t: 1 / 25, iso: 100, support: "tripod", ay: 2.1 }, good: { light: "golden", mode: "M", f: 24, N: 8, t: 1 / 25, iso: 100, gnd: 2, support: "tripod", ay: 2.1 }, task: "Bring the colour back into the sky with a filter." },
  { id: "harsh", g: "Light", t: "Dark eyes and hard shadows", see: "Black eye sockets and a shadow under the nose and chin.", why: "The sun is high, so the brow shades the eyes.", chg: ["Bright sun → open shade under a tree"], next: "Move into the shade near its edge, turn the person towards the open sky, hold a reflector low, or wait for the evening.", edit: ["Hardly", "Hard shadows on a face are slow and difficult to repair."],
    bad: { mode: "A", light: "free", sunAz: 20, sunEl: 78, f: 120, N: 4, iso: 200, az: 0, dist: 3.2, h: 1.6, ay: 1.56 }, good: { mode: "A", light: "free", sunAz: 20, sunEl: 78, shade: 1, ec: 1, f: 120, N: 4, iso: 200, az: 0, dist: 3.2, h: 1.6, ay: 1.56 } },
  { id: "grain", g: "Colour and quality", t: "Grainy and speckled", see: "Coloured dots, mostly in the dark parts.", why: "The sensor got very little light, so the camera turned the ISO far up.", chg: ["Aperture f/5.6 → f/1.8", "Shutter 1/125 → 1/80", "ISO 51200 → 3200"], next: "Open the aperture first, then slow the shutter as far as you safely can. Raise the ISO last.", edit: ["Mostly", "Noise reduction is very good now, but fine detail softens a little."],
    bad: { mode: "M", light: "night", f: 85, N: 5.6, t: 1 / 125, iso: 51200 }, good: { mode: "M", light: "night", f: 85, N: 1.8, t: 1 / 80, iso: 3200 }, task: "Get the ISO down to 3200 or less and keep the picture bright." },
  { id: "colour", g: "Colour and quality", t: "The colours look wrong", see: "The whole picture is blue. It can also be orange or green.", why: "The white balance was set for a different light, here for indoor bulbs.", chg: ["White balance 2800 K → 5500 K"], next: "Use Auto, and shoot RAW. Check it again when you move between indoors and outdoors.", edit: ["Yes", "Completely, if you shot RAW. In a JPEG, only partly."],
    bad: { mode: "A", light: "day", f: 85, N: 4, iso: 100, wb: 2800 }, good: { mode: "A", light: "day", f: 85, N: 4, iso: 100, wb: 5500 }, task: "Find the white balance that makes the path look grey." },
  { id: "glare", g: "Colour and quality", t: "Reflections hide the subject", see: "The sky shines on the water, and you can hardly see the fish.", why: "Water, glass and wet leaves reflect the sky.", chg: ["A polarising filter added"], next: "Turn the polariser until the shine goes. Without one, change your angle. At a window, put the lens hood right against the glass.", edit: ["No", "What is under the reflection was not recorded."],
    bad: { mode: "A", light: "day", f: 60, N: 8, iso: 100, ax: -1.15, ay: .8, h: 1.8, focus: 6.5 }, good: { mode: "A", light: "day", f: 60, N: 8, iso: 100, pol: 1, ax: -1.15, ay: .8, h: 1.8, focus: 6.5 }, task: "Make the fish appear." },
  { id: "busy", g: "Framing", t: "The background is distracting", see: "Trees, lights and a monument all compete with the person.", why: "A wide lens and a small aperture keep everything in the frame, and all of it sharp.", chg: ["Lens 35 mm → 135 mm", "Aperture f/11 → f/2", "Step back, 2.2 m → 7 m"], next: "Use a longer lens and a wider aperture, move the person away from the background, or take one step to the side.", edit: ["Partly", "You can blur it later, but hair and edges often look false."],
    bad: { mode: "A", light: "day", f: 35, N: 11, iso: 200, dist: 2.2, ay: 1.45 }, good: { mode: "A", light: "day", f: 135, N: 2, iso: 100, dist: 7, ay: 1.45 }, task: "Make the person stand out." },
  { id: "nose", g: "Framing", t: "The face looks stretched", see: "A big nose, small ears and a face that is not quite right.", why: "You were too close. The nose is much nearer to the lens than the ears, so it looks larger.", chg: ["Stand back, 0.4 m → 3 m", "Lens 16 mm → 135 mm"], next: "Stand 2 metres away or more and zoom in. On a phone, step back and use the 2× or 3× lens.", edit: ["Hardly", "It is a matter of where you stood, not of the lens."],
    bad: { mode: "A", light: "golden", f: 16, N: 8, iso: 400, dist: .4, h: 1.6, ay: 1.6, az: 0 }, good: { mode: "A", light: "golden", f: 135, N: 8, iso: 800, dist: 3, h: 1.6, ay: 1.6, az: 0 }, task: "Step back and use a longer lens until the face looks natural." },
  { id: "tilt", g: "Framing", t: "The horizon is crooked", see: "The road runs downhill and the monument leans.", why: "The camera was tilted a little. It is easy to miss while you watch the person.", chg: ["Camera tilt 6° → level"], next: "Switch on the grid or the level in the viewfinder, and line it up with something you know is straight.", edit: ["Yes", "Rotate and crop. Leave some space around the edges for it."],
    bad: { mode: "A", light: "day", f: 28, N: 8, iso: 100, dist: 5, roll: 6, ay: 1.6 }, good: { mode: "A", light: "day", f: 28, N: 8, iso: 100, dist: 5, roll: 0, ay: 1.6 } },
];
export const FAULTS = [
  ["A soft glow over everything", "A fingerprint on the lens, or the sun shining into it.", "Clean the lens with a cloth. Shade it with your hand."],
  ["Grey spots in the same place", "Dust on the sensor. You see it most at f/11 and above.", "Use the camera's cleaning mode or a hand blower. Never canned air."],
  ["Fog on the lens", "You came from a cold, air-conditioned room into warm, damp air.", "Wait 15 to 20 minutes. Keep the camera in a closed bag while it warms up."],
  ["Dark stripes across the photo", "LED or tube lights flicker faster than you can see.", "Use 1/50 or 1/100 s where the mains is 50 Hz, as in India. Turn on anti-flicker."],
  ["Coloured blobs", "Lens flare from a bright light in or near the frame.", "Use the lens hood or move a little."],
  ["Purple or green edges", "Colour fringing on high-contrast edges, mostly wide open.", "Close the aperture by a stop or two. One click fixes it in editing."],
  ["Dark corners", "A hood that is on crooked, stacked filters, or a lens used wide open.", "Check the hood, take off a filter, or stop down."],
  ["Red eyes", "Flash next to the lens lights up the back of the eye.", "Bounce the flash, or move it away from the camera."],
];

/* ---------- Wildlife ---------- */
// Keshav's own stories: add ["Question", "Answer"] pairs and the section appears on the page.
export const KESHAV = [];
export const ANIMALS = [["Elephant", 5.5, 2.8], ["Tiger", 2, 1], ["Lion", 1.9, 1.1], ["Leopard", 1.3, .65], ["Spotted deer", 1.4, .9], ["Langur, sitting", .5, .65], ["Great egret", .6, .95], ["Parakeet", .15, .4], ["Small owl", .12, .21]];
export const FIELD = [
  ["Resting or feeding", "1/250 to 1/500, f/5.6, Auto ISO", "Wait for the head to lift. The eyes make the photo."],
  ["Walking", "1/500 to 1/1000, AF-C", "Leave space in front of the animal, on the side it is moving towards."],
  ["Running or fighting", "1/1600 or faster, AF-C, burst", "Shoot a little wider than you want, and crop later."],
  ["Birds in flight", "1/2000 to 1/3200, AF-C, bird detection", "Birds take off into the wind. Stand with the wind and the sun behind you."],
  ["Streaked background", "1/30 to 1/60, low burst", "Swing smoothly with the animal and keep swinging after the click. Expect many misses."],
  ["Last light", "Widest aperture, 1/125 to 1/250, high ISO", "Grain is better than blur. Rest the lens on a bean bag."],
  ["White bird, dark forest", "Exposure compensation −0.7 to −1.3", "Protect the white feathers. Check for blinking highlights."],
  ["Dark animal, bright sky", "Exposure compensation +1 or more", "Or let it go black, and shoot the outline."],
];
export const LESSONS = [
  ["31.jpg", "Wait for the look", "A lion lying in grass is a record. A lion looking at you is a photo. The body turns away and the face turns back, and that gives the picture its shape."],
  ["17.jpg", "Choose the background first", "The white bird stands out because everything behind it is golden and soft. Move a step left or right until the background is plain, and then watch the animal."],
  ["12.jpg", "Show where it lives", "You do not always need a longer lens. The trees and the fallen branch tell you more about the elephant than a close-up would."],
  ["05.jpg", "Look for pattern", "Stripes on stripes. Without colour, the shapes and the rhythm of the legs carry the photo."],
  ["26.jpg", "Stay for the quiet moments", "Sleeping, yawning, grooming. When an animal rests its chin on its paw, it has stopped worrying about you."],
  ["14.jpg", "Be honest about where it was", "The wire is part of this picture, and it changes the story. If an animal is in a zoo or a rescue centre, say so in the caption."],
];
export const RULES = [
  ["The animal comes first", "If it stops feeding, stares at you, calls, or moves off, you are too close. Back away slowly."],
  ["Never bait, call or chase", "No food, no recorded bird calls, no throwing things to make it look up."],
  ["Leave nests and young alone", "A parent that is scared away leaves eggs and chicks to heat, cold and predators. Do not trim leaves for a clearer view."],
  ["No flash at night", "It can dazzle owls and other animals of the dark. In many parks it is not allowed at all."],
  ["Keep rare places secret", "Remove the location from photos of nests, dens and rare species before you share them."],
  ["Follow the park, not the crowd", "Stay in the vehicle and on the track, and never push the driver to go closer. Several Indian tiger reserves now restrict phones in their core areas, so check the reserve's own rules before each visit."],
];
export const CHOICES = [
  ["A tiger is walking down the road towards your jeep. The driver asks if you want to go closer.", ["Yes, this may never happen again", "No. Stop, stay quiet, and leave the road open", "Follow it off the track"], 1, "It is already coming to you. With space, it will keep walking naturally, and that is the photo you want."],
  ["A small bird keeps flying away from a bush and coming back with food in its beak.", ["Wait closer, it will get used to you", "Move a branch to see better", "Move well back, because there is probably a nest"], 2, "It is afraid to land while you are there, and the chicks are waiting. Go back until it behaves as if you were gone."],
  ["You found an owl asleep in a tree. A photo group asks for the exact place.", ["Share the pin", "Share the photo without the place", "Share it with friends only"], 1, "Even friends share. Crowds at one tree can drive an owl away from its home."],
  ["The forest is silent. Someone offers to play a recorded call to bring a bird out.", ["Just once is fine", "Say no, and wait"], 1, "The bird thinks a rival has arrived. It leaves its food or its nest to fight something that is not there."],
];
export const KIT = ["Batteries charged, and one spare", "Empty memory cards", "Lens cleaned, blower packed", "Bean bag or monopod", "Clothes in dull, natural colours", "Water, hat and a rain cover", "Permit, ID and the park's rules read", "Camera sound off, flash off", "Camera already set: AF-C, burst, 1/1000, Auto ISO", "Someone knows where you are going"];
