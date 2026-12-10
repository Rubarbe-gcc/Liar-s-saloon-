/**
 * VESTIAIRE : les prompts des vraies images (Midjourney ou Flux) et des vidéos (Sora), avec le nom exact de chaque fichier.
 *   node scripts/vestiaire-prompts.mjs            → écrit docs/vestiaire-prompts.md
 *   node scripts/vestiaire-prompts.mjs --placer   → place les plans d'insert ({ plan: 'e101-…' }) dans l'histoire (une seule fois)
 * Les fichiers faits : images dans public/games/grand-ecran/vestiaire/images/, vidéos dans …/vestiaire/videos/,
 * puis node scripts/vestiaire-images.mjs. Un fichier absent ne gêne rien : le lecteur garde la 3D et les dessins.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* ---------------- Le style (le même pour tout, c'est ce qui rend l'ensemble cohérent) ---------------- */
export const STYLE_IMAGE = 'modern Japanese sports anime key visual, sharp cel shading, bold clean ink outlines, overexposed bright highlights, deep crisp shadows, dramatic rim light, dynamic perspective, speed lines where there is motion, highly detailed background, cinematic composition, original unbranded kits and clothing with plain fabric, only player numbers on jerseys';
export const FIN_IMAGE = '--ar 16:9 --niji 6';
export const STYLE_SORA = '2D Japanese sports anime, cel-shaded, bold ink outlines, overexposed bright light, deep shadows, limited animation at 24 fps with smears and impact frames, dynamic anime camera, no text, no logos, no watermark.';

/* ---------------- Les personnages (toujours décrits pareil : même tenue, même aura) ---------------- */
export const PERSOS = {
  noe: { nom: 'Noé Varenne', desc: 'Noé Varenne, a 16-year-old striker, lean build, messy chestnut-brown hair with a long fringe over his right eye, small scar through his left eyebrow, intense dark-blue eyes, charcoal-grey training jersey with a blue number 9, black shorts', aura: 'dark seawater rising around his ankles with a deep-blue glow' },
  raphael: { nom: 'Raphaël Desmarais', desc: 'Raphaël Desmarais "the Prince", a 17-year-old striker, short pale platinum-blond hair, narrow golden eyes, arrogant half-smile, fair skin, white jersey with a gold vertical stripe and number 10, white boots', aura: 'a thin floating crown of golden light' },
  elio: { nom: 'Elio Marchand', desc: 'Elio Marchand "the Stowaway", a 16-year-old street footballer, dark brown skin, short tight black curls, round bright eyes, mischievous grin, barefoot, oversized charcoal-grey jersey with number 7', aura: 'pale cyan electric sparks' },
  octave: { nom: 'Octave Delaunay', desc: 'Octave Delaunay "the Geometer", a 17-year-old playmaker, tall and slim, short neat black hair, narrow calm eyes, black jersey with ice-blue trim and number 6', aura: 'glowing ice-blue geometric lines and arrows drawn across the pitch' },
  lhermitte: { nom: 'Augustin Lhermitte', desc: 'Augustin Lhermitte, the director of the fort, a man in his forties, long grey hair tied in a low ponytail, tired heavy-lidded eyes, stubble, long dark wool coat', aura: 'the rotating white beam of a lighthouse' },
  malik: { nom: 'Malik Ferhat', desc: 'Malik Ferhat, a 16-year-old winger, tan skin, shaved head, lively eyes, wide smile, charcoal-grey jersey with lime-green trim and number 11', aura: 'lime-green speed trails' },
  bastien: { nom: 'Bastien Rouaud', desc: 'Bastien Rouaud, a 17-year-old defender, very tall and broad, brown curly hair, round gentle eyes, charcoal-grey jersey with number 4, orange wristband', aura: '' },
  kassim: { nom: 'Kassim N’Diaye', desc: 'Kassim N’Diaye, a 17-year-old striker, dark skin, short spiky black hair, scar on his cheek, narrow fierce eyes, red-and-black striped jersey with number 9', aura: 'red flames' },
  lestrade: { nom: 'Hugo Lestrade', desc: 'Hugo Lestrade, the 18-year-old captain of the Cormorants academy, long dark-grey hair, cold narrow eyes, all-black kit with white details', aura: 'a cold mirror-like reflection of his opponent' },
  kerval: { nom: 'Adrien Kerval', desc: 'Adrien Kerval, the 18-year-old captain of the national under-19 team, auburn hair with a side fringe, confident eyes, white jersey with a red horizontal band and number 9', aura: '' },
  desmarais: { nom: 'Jean Desmarais', desc: 'Jean Desmarais, a retired referee in his sixties, short white hair, glasses, beige raincoat', aura: '' },
  lou: { nom: 'Lou Varenne', desc: 'Lou Varenne, an 11-year-old boy, chestnut curls, big round eyes, oversized hoodie', aura: '' },
};
const D = (k) => PERSOS[k].desc;

/* ---------------- Les lieux ---------------- */
export const LIEUX = {
  fort: 'the Fort du Ressac, a massive grey star-shaped stone sea fort on a rock in the Atlantic ocean, a white lighthouse on its highest tower, reached only by a long stone causeway that the tide covers',
  chaussee: 'a long wet stone causeway crossing the Atlantic at low tide toward a massive grey sea fort with a white lighthouse, puddles reflecting the sky, sea on both sides',
  phare: 'the inner courtyard of a grey stone sea fort seen from below, a white lighthouse tower above with a lit lantern room and an old loudspeaker',
  cercle: 'the Circle, a round stone arena in the heart of the sea fort, tiered stone steps full of teenage footballers, floodlights on iron poles, a small artificial pitch',
  cour: 'the inner courtyard of a stone sea fort turned into a five-a-side pitch between high walls, ramparts crowded with watching players, sea spray above the walls',
  tableau: 'the Board, a giant mechanical split-flap wall of white letters showing ninety-nine names and ranks, in a vaulted stone hall',
  dortoir: 'a vaulted stone casemate turned into a dormitory, iron bunk beds, a narrow embrasure window on the night sea',
  refectoire: 'a long vaulted stone refectory, one table for numbered players, a bench against the wall for the others, cold morning light',
  vestiaire: 'a stone locker room with eleven numbered iron lockers, one sealed with red wax',
  nuit: 'a telephone booth at the foot of a lighthouse at night, rain, the lighthouse beam sweeping the sea',
  tribune: 'a huge modern stadium on the mainland, thirty thousand fans, red seats, flags and red smoke flares',
  bateau: 'the deck of a small grey boat crossing the Atlantic, the sea fort shrinking in the distance, the coast ahead',
  hotel: 'a modern hotel for a national team, carpeted corridor, warm lamps, a television showing a sports show',
  plage: 'a beach at night behind a hotel, wet sand reflecting streetlights, small waves',
};

/* ---------------- Les plans d'insert : où ils se placent (avant la case qui commence par `avant`), l'image et la vidéo ---------------- */
// image : ce qu'on voit (le style et la fin sont ajoutés) ; sora : ce qui bouge (le style est ajouté). Les noms : e<épisode>-<mot>.
export const PLANS = [
  /* ---- Saison 1 ---- */
  { id: 'e101-chaussee', avant: 'Au bout : le Fort du Ressac.', image: `wide establishing shot, ninety-nine teenage boys with sports bags walking in a long line on ${LIEUX.chaussee}, golden sunset, long shadows`, sora: 'Slow aerial drone shot flying low over the wet causeway, following a long line of teenage boys with sports bags walking toward the sea fort at sunset; waves start to lick the edges of the stones; the camera rises to reveal the lighthouse.' },
  { id: 'e101-phare', avant: 'Bonjour. Je m’appelle Augustin Lhermitte.', image: `extreme low angle from ${LIEUX.phare}, the silhouette of ${D('lhermitte')} standing behind the glass at the top of the lighthouse, backlit, hundreds of boys looking up`, sora: 'Low-angle shot from the courtyard up the white lighthouse; the lantern room lights up; a man with a grey ponytail appears behind the glass and lifts an old microphone; the loudspeaker crackles; the boys below look up.' },
  { id: 'e101-cercle', avant: 'Le Cercle : une arène de pierre', image: `wide shot of ${LIEUX.cercle}, dusk, six players facing each other in the middle, three in grey, three in neon-yellow bibs`, sora: 'The camera glides down the tiered stone steps into the Circle at dusk as the floodlights switch on one by one with a loud clack; six players face each other on the small pitch.' },
  { id: 'e101-frisson-1', avant: 'Le Frisson.', image: `the ball still rolling slowly on an empty pitch in ${LIEUX.cercle} after the final whistle, ${D('noe')} standing alone behind it, the winners walking away, cold light`, sora: `After the final whistle, the ball rolls slowly across the empty pitch and stops at the feet of ${D('noe')}; the other players walk away out of focus; the crowd noise fades out completely.` },
  { id: 'e101-frisson-2', avant: 'Le Frisson.', image: `extreme close-up of the dark-blue eyes of ${D('noe')}, pupils contracting to pinpoints, the world behind turning to ink and silence`, sora: `Extreme close-up on the dark-blue eyes of Noé; his pupils contract to pinpoints; the colours of the arena drain to black and white; a single heartbeat shakes the frame.` },
  { id: 'e101-frisson-3', avant: 'Le Frisson.', image: `${D('noe')} seen from behind, the whole arena turned black around him, only the ball and the goal lit in white, ink splashes`, sora: 'The background dissolves into black ink; only Noé, the ball and the far goal stay lit in white; he lowers his body like a sprinter; the ink ripples like water.' },
  { id: 'e101-frisson-4', avant: 'Mais… c’est fini, le match !', image: `${D('noe')} sprinting, speed lines, the ball dropping from the sky in front of him, ${LIEUX.cercle}`, sora: 'Slow-motion replay: Noé sprints, the ball drops out of the sky exactly where he arrives; speed lines and smears; the camera tracks alongside at ground level.' },
  { id: 'e101-frisson-5', avant: 'Mais… c’est fini, le match !', image: `impact frame, ${D('noe')} striking a mid-air volley, body twisted horizontally, shockwave around the ball`, sora: 'Impact frame: Noé hits a mid-air volley with his body almost horizontal; a white shockwave ring bursts around the ball; one frame of pure black and white; the ball leaves a blue trail.' },
  { id: 'e101-frisson-6', avant: 'Mais… c’est fini, le match !', image: `the ball bulging the net of an empty goal in ${LIEUX.cercle}, a goalkeeper in a neon-yellow bib frozen in shock, droplets in the air`, sora: 'The ball tears into the net of the goal and the net bulges violently; the goalkeeper in a yellow bib is frozen mid-dive; droplets hang in the air; then the sound comes back all at once.' },
  { id: 'e101-raphael', avant: 'Le 99 ? Il n’a même pas de maillot à perdre.', image: `${D('raphael')} lying on an iron bed in a white-painted casemate, a book open on his chest, looking up toward the viewer with a cold smile, night`, sora: 'In a white-painted dormitory at night, Raphaël lowers his book slowly and looks straight into the camera with a cold half-smile; a golden glint passes over his eyes.' },
  { id: 'e102-duel', avant: 'Tu sais pourquoi on t’a mis contre moi ?', image: `face-off in ${LIEUX.cercle}, ${D('raphael')} on the left with the ball under his sole, ${D('noe')} on the right in a low stance, split composition, golden light against blue light`, sora: 'Split-screen face-off: Raphaël rests his foot on the ball with a smile, Noé crouches low; the camera pushes in on each face alternately; gold light versus blue light; the crowd on the stone steps falls silent.' },
  { id: 'e102-nage', avant: 'Quelque chose nage vers le Fort.', image: `night, high tide, a lone boy swimming in a black sea toward ${LIEUX.fort}, the lighthouse beam passing over him`, sora: 'Night, high tide: the lighthouse beam sweeps over the black sea and reveals a lone boy swimming toward the fort with strong strokes; waves crash on the rocks.' },
  { id: 'e102-elio', avant: 'Ha… ha… Il est où, l’entrée ?', image: `${D('elio')} soaking wet, climbing onto the rocks at the foot of the fort wall at night, grinning, a sports bag tied to his back`, sora: 'Elio pulls himself out of the water onto the rocks at the foot of the fort, drenched, barefoot, laughing out of breath; he looks up at the endless stone wall and shrugs.' },
  { id: 'e103-pieds', avant: 'Le Cercle. Elio, pieds nus', image: `close-up of the bare feet of ${D('elio')} on the stone of ${LIEUX.cercle}, the ball between them, opponent's boots in the background`, sora: 'Close-up on bare feet on cold stone; the toes flick the ball up; the camera follows the ball up to Elio’s grin; cyan sparks crackle.' },
  { id: 'e103-dernierpas', avant: 'Le Dernier Pas : arriver le premier', image: `${D('noe')} arriving one step ahead of everyone at the exact spot where a falling ball lands, glowing footprint under his last step, other players frozen behind`, sora: 'Time slows: a ricochet sends the ball spinning; Noé takes one last step and arrives first exactly where it lands; a glowing blue footprint appears under his boot; the others freeze behind him.' },
  { id: 'e104-pluie', avant: 'Le Cercle, sous les projecteurs. Il pleut sur la pierre.', image: `rain at night in ${LIEUX.cercle}, ${D('noe')} versus ${D('elio')}, splashes, floodlights making the rain glow`, sora: 'Heavy rain under the floodlights of the stone arena; Elio dances around Noé with the ball; every touch splashes water; the camera circles them both.' },
  { id: 'e104-faim', avant: '(Alors je n’ai pas le choix. Je dois le vouloir.)', image: `extreme close-up of ${D('noe')} in the rain, water running down his face, eyes burning with hunger, blue light in his irises`, sora: 'Extreme close-up of Noé in the rain; water runs down his face; his eyes narrow and a blue glow lights his irises; his jaw clenches.' },
  { id: 'e105-octave', avant: 'Quatre-vingt-sept pour cent.', image: `${D('octave')} standing still in ${LIEUX.cour}, glowing geometric lines and arrows projecting from every player on the pitch, cold smile`, sora: 'Octave stands still in the middle of the courtyard pitch while glowing ice-blue lines and arrows appear from every player, predicting their runs; he points, and the lines move exactly as he said.' },
  { id: 'e105-course', avant: 'Noé ?! Qu’est-ce que tu fais au milieu ?!', image: `${D('noe')} running into an absurd empty space in the middle of the pitch, the geometric lines of the opponent shattering like glass around him`, sora: 'Noé breaks into an absurd run toward an empty zone; the ice-blue prediction lines around him crack and shatter like glass.' },
  { id: 'e106-maree', avant: 'Une eau sombre monte entre les pavés', image: `${D('noe')} in the courtyard pitch, ${PERSOS.noe.aura}, the water flowing between the cobblestones like currents only he can see, everyone else on dry ground`, sora: 'Dark seawater wells up between the cobblestones of the courtyard pitch and rises to Noé’s ankles; glowing blue currents flow around the players toward one spot; only Noé stands in the water; he looks down at the currents and starts to run.' },
  { id: 'e106-kassim', avant: 'Kassim N’Diaye. Aile Rouge.', image: `${D('kassim')} leaning in a stone doorway, backlit by red light, pointing at someone off-screen`, sora: 'A heavy door creaks open; Kassim stands in the doorway backlit by red light, leaning on the frame; he slowly raises his finger and points at the tall boy in the room.' },
  { id: 'e107-cire', avant: 'Un gardien du Fort fait couler de la cire rouge', image: `close-up of red wax dripping onto the lock of an iron locker numbered 4, steam, ${LIEUX.vestiaire}`, sora: 'Close-up: thick red wax drips onto the lock of iron locker number 4, hisses and steams, and is pressed with a lighthouse seal.' },
  { id: 'e107-chaussee', avant: 'L’eau efface la chaussée derrière eux.', image: `five small silhouettes walking away on the causeway toward the mainland while the tide rises on both sides, ${D('bastien')} turning back to wave, dusk`, sora: 'Five silhouettes walk away on the causeway at dusk; the tide rises on both sides and swallows the stones behind them; the tall one turns and waves once.' },
  { id: 'e107-maillot', avant: 'Le soir, sur la cire rouge du casier numéro 4', image: `a charcoal-grey jersey with number 4 folded neatly on the red wax seal of an iron locker, a single lamp, nobody around`, sora: 'In the empty locker room, a hand places a folded grey jersey with number 4 on top of the red wax seal and leaves; the lamp flickers.' },
  { id: 'e108-echiquier', avant: 'Une opposition sans enjeu', image: `${D('elio')} dribbling toward ${D('octave')}, cyan sparks clashing with ice-blue geometric lines, ${LIEUX.cour}`, sora: 'Elio dribbles wildly toward Octave; cyan sparks crash into a web of ice-blue geometric lines; the lines bend but do not break.' },
  { id: 'e108-tableau', avant: 'Minuit. Les lettres blanches du Tableau', image: `${LIEUX.tableau} at midnight, letters spinning, a name rising to the top, players in pyjamas watching from the doorway`, sora: 'Midnight in the stone hall: the split-flap letters of the Board start to spin one by one with loud clacks; three names fall, one name climbs to the top; players in pyjamas watch from the doorway.' },
  { id: 'e109-remparts', avant: 'Aile Grise contre Aile Blanche.', image: `${LIEUX.cour}, grey team against white team, the whole fort watching from the ramparts, a figure with binoculars at the top of the lighthouse`, sora: 'Wide shot: the grey team and the white team line up in the courtyard; the camera rises past the crowded ramparts to the top of the lighthouse where a man lifts binoculars.' },
  { id: 'e109-prince', avant: 'Deux-zéro. Il nous a pas laissé une seule occasion.', image: `${D('raphael')} walking calmly back to his half, ${PERSOS.raphael.aura}, the grey team exhausted behind him`, sora: 'Raphaël walks calmly back to his half without looking back; a thin golden crown of light flickers above his head; behind him the grey team stands bent over, out of breath.' },
  { id: 'e110-combinaison', avant: '(Si. Il va là.)', image: `${D('elio')} flicking a rainbow kick over a defender, the ball flying toward empty space where ${D('noe')} is already arriving, cyan and blue trails crossing`, sora: 'Elio flicks a rainbow kick over a defender into nowhere; Noé is already running into that nowhere; cyan and blue trails cross in the sky; the Prince turns his head too late.' },
  { id: 'e110-crampe', avant: '(Mes jambes… elles ne répondent plus.)', image: `close-up of the trembling legs of ${D('noe')}, muscles cramping, sweat drops, cracks of light`, sora: 'Close-up on Noé’s legs trembling; a cramp twists his calf; sweat drops fall in slow motion; he grits his teeth and stands straight.' },
  { id: 'e111-choix', avant: 'NOÉ ! ICI ! JE SUIS SEUL !', image: `${D('noe')} running with the ball, ${D('raphael')} in front of him, ${D('malik')} unmarked on his left shouting, split composition`, sora: 'Noé runs with the ball; Malik shouts unmarked on his left; Raphaël waits in front; the frame splits into three panels on their three faces.' },
  { id: 'e111-maree', avant: '(Non. Cette fois, je sais où le ballon doit finir.', image: `${D('noe')} knee-deep in glowing dark seawater spreading over the whole courtyard, currents all flowing toward the goal`, sora: 'The dark sea floods the whole courtyard to the knees; every current flows toward the goal; Noé walks through the water untouched while the others slow down.' },
  { id: 'e111-but', avant: 'T’as pas fait la passe…', image: `${D('noe')} on his knees after scoring, fists clenched, the grey team running toward him, ${D('raphael')} frozen in the foreground`, sora: 'Noé falls to his knees, fists clenched, screaming silently; his teammates rush in; in the foreground Raphaël stays frozen, eyes wide.' },
  { id: 'e112-tableau', avant: 'La fin de la première phase.', image: `${LIEUX.tableau}, only thirty-three names left lit, the others dark, a crowd of boys looking up`, sora: 'In the stone hall, names on the Board go dark one after another until only thirty-three stay lit; the boys below hold their breath.' },
  { id: 'e112-defi', avant: 'Je provoque le numéro 9 de l’Aile Grise.', image: `${D('raphael')} speaking into the fort loudspeaker microphone at night, golden eyes, ${D('noe')} small in the crowd below turning around`, sora: 'Night: Raphaël speaks into the old fort microphone; his voice echoes through the stone corridors; far below, Noé turns around in the crowd; the lighthouse beam passes.' },
  /* ---- Saison 2 ---- */
  { id: 'e201-minuit', avant: 'Le Cercle. Minuit.', image: `midnight in ${LIEUX.cercle}, heavy rain steaming under the floodlights, ${D('noe')} and ${D('raphael')} face to face, the whole fort standing on the steps`, sora: 'Midnight, heavy rain steams under the floodlights of the stone arena; Noé and Raphaël face each other in the middle; the camera rises over the crowd standing on the steps.' },
  { id: 'e201-plongeon', avant: 'SPLASH.', image: `${D('elio')} diving from the rocks of the fort into a black sea at high tide, the lighthouse beam lighting him mid-air`, sora: 'Elio dives from the rocks of the fort into the black sea; the lighthouse beam catches him in mid-air; splash; he swims away toward the dark coast.' },
  { id: 'e202-casier', avant: 'Le matin. Un casier vide, sans cire.', image: `an open empty iron locker numbered 7 in ${LIEUX.vestiaire}, morning light, no wax`, sora: 'Morning light moves across an open, empty locker numbered 7; the door creaks slightly in the draft.' },
  { id: 'e202-rois', avant: '(Trois rois. Un seul ballon.)', image: `${D('noe')}, ${D('raphael')} and ${D('octave')} back to back in navy jerseys with gold stripes, one ball at their feet, three auras clashing (blue water, golden crown, ice-blue lines)`, sora: 'Three strikers stand back to back in navy jerseys with gold stripes, one ball at their feet; blue water, a golden crown and ice-blue lines clash in the air around them.' },
  { id: 'e203-pacte', avant: 'Le réfectoire. Octave pose une feuille', image: `${D('octave')} placing a sheet covered in arrows on a refectory table between plates, ${LIEUX.refectoire}`, sora: 'Octave slides a sheet covered in arrows across the refectory table between the plates; the arrows start to glow.' },
  { id: 'e203-temps', avant: '(Quatre secondes… trois…', image: `${D('noe')} running while a glowing countdown 3, 2, 1 floats in the air, a pass drawn by ${D('octave')} curving toward the meeting point`, sora: 'A glowing countdown floats in the air, three, two, one; Octave’s pass curves through the defense and meets Noé at exactly zero.' },
  { id: 'e204-rebond', avant: '(Le ballon contré va rebondir', image: `a blocked shot ricocheting off a defender's knee in slow motion, ${D('noe')} already in position, blue trajectory line`, sora: 'Slow motion: Raphaël’s long shot is blocked, ricochets off a knee; a blue trajectory line traces the bounce; Noé is already waiting where it falls.' },
  { id: 'e205-bateau', avant: 'Un bateau gris accoste au pied du Fort.', image: `a grey boat docking at the foot of ${LIEUX.fort}, eleven players in all-black kits stepping off in a perfect line, ${D('lestrade')} in front`, sora: 'A grey boat docks at the foot of the fort; eleven players in black kits step off in a perfect line, in step, without a word; their captain looks up at the lighthouse.' },
  { id: 'e205-miroir', avant: '…C’est ma frappe.', image: `${D('lestrade')} striking the ball with exactly the same pose as a faint golden ghost of ${D('raphael')} behind him, mirror effect`, sora: 'Lestrade strikes the ball with exactly the same motion as a golden ghost of Raphaël overlaid behind him, like a mirror; the shot flies into the top corner.' },
  { id: 'e205-mur', avant: 'BAM. BAM. BAM.', image: `${D('raphael')} kicking a stone wall in a dark corridor at night, knuckles white, hair over his eyes`, sora: 'At night in a dark stone corridor, Raphaël kicks the wall again and again; dust falls; he stops, out of breath, hair over his eyes.' },
  { id: 'e206-silence', avant: 'Le vestiaire. Personne ne parle.', image: `the navy-and-gold team sitting in silence in ${LIEUX.vestiaire}, ${D('raphael')} staring at his white boots, a scoreboard 0-3 reflected in a puddle`, sora: 'In the silent locker room, Raphaël stares at his white boots; water drips from the ceiling into a puddle that reflects the score 0–3.' },
  { id: 'e207-passe', avant: 'Une passe.', image: `${D('raphael')} making a no-look pass for the first time, ${D('lestrade')} stunned, golden light bending toward ${D('noe')}`, sora: 'Raphaël, for the first time, plays a no-look pass; Lestrade’s mirror image shatters; the golden ball curves into Noé’s path.' },
  { id: 'e207-trahison', avant: 'Le bateau s’en va. Octave est dessus.', image: `night, a grey boat leaving the fort, ${D('octave')} on the deck looking back, ${D('noe')} alone on the rocks`, sora: 'Night: the grey boat pulls away from the fort; Octave stands on the deck looking back; Noé stays alone on the rocks as the boat lights shrink.' },
  { id: 'e208-dossier', avant: 'Un dossier jaune.', image: `a yellow folder open on a desk at the top of a lighthouse, an old newspaper photo of a footballer and a referee on the ground, lamp light`, sora: 'At the top of the lighthouse, a hand opens a yellow folder on the desk; an old newspaper photo slides out: a stadium, a torn jersey, a referee on the ground.' },
  { id: 'e208-photo', avant: 'Une deuxième photo, prise juste avant.', image: `an old sepia photo: a defender pushing a young striker in the back inside the penalty area, the referee watching and not whistling`, sora: 'Close-up on an old sepia photo; the camera slowly zooms on a hand pushing a young striker in the back, then on the referee watching, whistle at his lips, not blowing.' },
  { id: 'e209-cabine', avant: 'Une cabine téléphonique, au pied du Phare.', image: `${D('raphael')} in ${LIEUX.nuit}, forehead against the glass, phone at his ear`, sora: 'Rain streams down the glass of a telephone booth; inside, Raphaël leans his forehead on the glass, phone at his ear; the lighthouse beam passes over him.' },
  { id: 'e209-pourmoi', avant: '…Pour moi.', image: `${D('raphael')} dribbling past two defenders, his golden crown aura now bright and free, no shadow behind him`, sora: 'Raphaël dribbles past two defenders; his golden crown aura grows bright and clean; he strikes into the top corner and doesn’t celebrate.' },
  { id: 'e210-retour', avant: 'Marée basse. Une silhouette remonte la chaussée', image: `low tide, ${D('octave')} walking alone back up the causeway toward the fort with a bag, grey morning`, sora: 'Grey morning at low tide: a lone figure with a bag walks back up the causeway toward the fort; seagulls cry.' },
  { id: 'e210-feinte', avant: '(Et si, une fois, je jouais pour gagner ?)', image: `${D('octave')} dribbling for the first time, his geometric lines breaking apart into free curves, ${D('kassim')} off balance`, sora: 'Octave’s straight ice-blue lines suddenly bend into free curves as he dribbles for the first time; Kassim loses his balance.' },
  { id: 'e211-yeux', avant: 'Je t’avais dit qu’un jour je te prendrais ton 9.', image: `${D('malik')} and ${D('noe')} facing each other in ${LIEUX.cercle}, eye to eye, sunset`, sora: 'Sunset in the stone arena: Malik and Noé face each other, eye to eye; the camera turns slowly around them.' },
  { id: 'e211-onze', avant: 'Le soir. Le Tableau s’arrête pour la dernière fois.', image: `${LIEUX.tableau}, the letters stopping for the last time, eleven names lit in gold at the top`, sora: 'The split-flap letters of the Board slow down and stop for the last time; eleven names at the top light up in gold.' },
  { id: 'e212-annonce', avant: 'Contre la Sélection nationale', image: `${D('lhermitte')} at the top of the lighthouse holding a letter, the coastline and a huge stadium visible far away on the mainland`, sora: 'Lhermitte lowers a letter at the top of the lighthouse and looks toward the mainland, where the lights of a huge stadium glow on the horizon.' },
  { id: 'e212-chaussures', avant: 'Au fond du vestiaire, un garçon met ses chaussures.', image: `close-up of ${D('elio')} in a white jersey with a red band, tying football boots for the first time, in a modern locker room`, sora: 'In a brand-new locker room, a boy in a white jersey with a red band ties football boots for the first time; he looks up: it is Elio, grinning.' },
  /* ---- Le film ---- */
  { id: 'e301-finale', avant: 'Finale de la Coupe des Nations.', image: `a giant stadium at night twenty years ago, eighty thousand fans standing, a young striker with a long dark ponytail breaking away alone, grainy film look`, sora: 'Twenty years ago, grainy film look: a huge night stadium, eighty thousand fans on their feet; a young striker with a ponytail breaks away alone toward goal.' },
  { id: 'e301-poussee', avant: 'Une main dans le dos.', image: `a defender's hand pushing the young striker in the back inside the box, the referee watching, frozen moment`, sora: 'Slow motion: a hand pushes the striker in the back inside the box; he falls; the referee watches, whistle at his lips, and does not blow.' },
  { id: 'e301-poing', avant: 'CLAC.', image: `impact frame, black and white, the young striker's fist, the referee falling, flashbulbs`, sora: 'Black-and-white impact frame: a fist, the referee falls, a wall of camera flashes; then silence.' },
  { id: 'e301-titre', avant: 'VESTIAIRE · MARÉE HAUTE', image: `${LIEUX.fort} at high tide at dawn, huge waves, the lighthouse lit, epic title card composition with empty sky at the top`, sora: 'Dawn: huge waves crash against the sea fort at high tide; the lighthouse turns; the camera pulls back over the ocean.' },
  { id: 'e301-depart', avant: 'Aujourd’hui. Le Fort du Ressac, à marée basse.', image: `eleven teenage players walking down the causeway away from the fort with their bags, the lighthouse behind, morning`, sora: 'Eleven players walk down the causeway away from the fort with their bags; the camera stays behind them, then turns to the lighthouse where a man watches.' },
  { id: 'e301-bateau', avant: 'Le bateau vers le continent.', image: `${LIEUX.bateau}, ${D('noe')} and ${D('malik')} at the railing, wind in their hair`, sora: 'On the deck of a small boat, Noé and Malik lean on the railing; the fort shrinks behind them; the mainland grows ahead.' },
  { id: 'e301-plage', avant: 'La nuit. Une plage derrière l’hôtel.', image: `${LIEUX.plage}, ${D('elio')} juggling a soda can barefoot, ${D('noe')} arriving`, sora: 'At night on the beach, Elio juggles a can barefoot under a streetlight; Noé walks into the light; Elio smiles without looking at him.' },
  { id: 'e301-canette', avant: 'Il shoote dans la canette.', image: `a soda can flying through the night in a perfect arc toward a trash bin twenty meters away`, sora: 'Elio volleys the can; it flies through the night in a perfect arc and drops straight into a bin twenty meters away; both boys laugh.' },
  { id: 'e301-pere', avant: 'Le hall de l’hôtel, à minuit.', image: `${D('desmarais')} waiting alone in a hotel lobby at midnight, a folded newspaper on his knees`, sora: 'Midnight in the hotel lobby: an old man with white hair waits alone, a folded newspaper on his knees; the elevator opens; he stands up.' },
  { id: 'e301-stade', avant: 'Le stade. Trente mille personnes.', image: `${LIEUX.tribune}, the players walking out of the tunnel, wide angle`, sora: 'The players walk out of the tunnel into a stadium of thirty thousand fans; drums, flags and red smoke; the camera rises over the stands.' },
  { id: 'e301-phare', avant: 'Et loin, très loin, sur un rocher', image: `far out at sea in broad daylight, the lighthouse of the fort lit, a tiny silhouette with binoculars at the top`, sora: 'Far out at sea in broad daylight, the lighthouse of the fort lights up; at the top, a tiny figure raises binoculars.' },
  { id: 'e301-maree', avant: 'La Marée. Elle monte dans tout le stade.', image: `the whole stadium flooded by glowing dark seawater up to the knees, thirty thousand seats under water, ${D('noe')} alone in the center`, sora: 'Dark glowing seawater floods the whole stadium, over the seats, the track and the benches, up to the players’ knees; Noé stands alone in the center; the currents all point one way.' },
  { id: 'e301-deux', avant: 'Et dans la Marée, une autre silhouette', image: `${D('noe')} and ${D('elio')} (white jersey with red band) both walking knee-deep in the glowing sea toward the same falling ball, blue glow and cyan sparks`, sora: 'In the flooded stadium, a second boy walks barefoot through the water toward the same spot: Elio, in white; blue glow and cyan sparks meet under the falling ball.' },
  { id: 'e301-but', avant: 'Trente mille personnes. Pas un bruit.', image: `the ball in the net, the stadium completely silent, the water draining away, ${D('noe')} standing still`, sora: 'The ball is in the net; total silence; the glowing water drains away from the stadium; then thirty thousand people explode at once.' },
  { id: 'e301-sifflet', avant: 'Dis-lui que j’ai sifflé.', image: `${D('desmarais')} at the edge of the pitch holding an old whistle, ${D('raphael')} facing him, sunset`, sora: 'At the edge of the pitch at sunset, the old referee opens his hand: an old whistle; Raphaël looks at it for a long time.' },
  { id: 'e301-nouveaux', avant: 'La chaussée, à marée basse. Quatre-vingt-dix-neuf garçons', image: `one year later, ninety-nine new boys walking up the causeway toward ${LIEUX.fort}, spring light`, sora: 'One year later: a new line of ninety-nine boys walks up the causeway toward the fort in spring light; the camera finds a small boy with chestnut curls.' },
  { id: 'e301-lou', avant: 'C’est là que mon frère a appris', image: `${D('lou')} looking up at the lighthouse with huge eyes, sports bag bigger than him`, sora: 'The small boy with chestnut curls stops and looks up at the lighthouse with huge eyes; the wind lifts his hoodie; he smiles.' },
];

/* Les portraits (le lecteur les détoure : fond vert uni) et les décors. */
const EXPRESSIONS = {
  neutre: 'calm neutral expression', serieux: 'serious focused expression, slight frown', sourire: 'confident smile',
  crie: 'shouting with all his strength, mouth wide open', choc: 'shocked, eyes wide, small pupils', ego: 'dark egoistic grin, shadowed face, glowing eyes, half of the face in black ink', triste: 'sad, eyes lowered',
};

function prompts() {
  const L = ['# VESTIAIRE — les prompts des vraies images et des vidéos', '',
    'Ce fichier est écrit par `node scripts/vestiaire-prompts.mjs`. Chaque prompt donne **le nom exact du fichier** à créer.', '',
    '- Images (Midjourney ou Flux) : dans `public/games/grand-ecran/vestiaire/images/`.',
    '- Vidéos (Sora, 5 à 8 s, 16:9, MP4 de moins de 8 Mo) : dans `public/games/grand-ecran/vestiaire/videos/`.',
    '- Puis : `node scripts/vestiaire-images.mjs` (la liste), et c’est en place. Un fichier absent ne gêne rien.', '',
    '**Conseils.** Faire d’abord les fiches des personnages, puis les donner en référence (Midjourney : `--cref <lien de la fiche> --cw 100` ; Flux : image de référence) pour que les visages restent les mêmes. Pour Sora, partir de l’image du même plan (image vers vidéo) : la tenue et le décor restent cohérents.', '',
    '## 1. Les fiches des personnages', ''];
  for (const [k, p] of Object.entries(PERSOS)) {
    L.push(`### ${p.nom} — \`fiche-${k}.png\` (référence, pas utilisée par le lecteur)`, '', '```', `character reference sheet of ${p.desc}${p.aura ? `, aura: ${p.aura}` : ''}, front view, three-quarter view, back view, three facial expressions, full body, plain white background, ${STYLE_IMAGE} ${FIN_IMAGE}`, '```', '');
  }
  L.push('## 2. Les portraits (fond vert, détourés par le lecteur)', '', 'Fond vert uni obligatoire (le lecteur enlève le vert). Format portrait.', '');
  for (const [k, p] of Object.entries(PERSOS)) {
    L.push(`### ${p.nom}`, '');
    for (const [ex, d] of Object.entries(EXPRESSIONS)) {
      if (['desmarais', 'lou'].includes(k) && !['neutre', 'triste', 'sourire'].includes(ex)) continue;
      L.push(`- \`${k}-${ex}.png\``, '', '```', `waist-up portrait of ${p.desc}, ${d}${ex === 'ego' && p.aura ? `, ${p.aura}` : ''}, centered, flat pure green background #00FF00, no shadow on the background, ${STYLE_IMAGE} --ar 3:4 --niji 6`, '```', '');
    }
  }
  L.push('## 3. Les décors (derrière les dialogues)', '');
  for (const [k, d] of Object.entries(LIEUX)) {
    if (k === 'fort') continue;
    L.push(`- \`decor-${k}.jpg\``, '', '```', `background art, no people, ${d}, ${STYLE_IMAGE} ${FIN_IMAGE}`, '```', '');
  }
  L.push('## 4. Les plans clés (image puis vidéo du même plan)', '', 'L’image : `plan-<nom>.jpg`. La vidéo : `<nom>.mp4`. Si la vidéo est là, le lecteur la joue ; sinon il montre l’image ; sinon il passe.', '');
  let ep = '';
  for (const p of PLANS) {
    const e = p.id.slice(1, 4);
    if (e !== ep) { ep = e; L.push(`### ${e === '301' ? 'Le film' : `Saison ${e[0]}, épisode ${+e.slice(1)}`}`, ''); }
    L.push(`**${p.id}**`, '', `- Image : \`plan-${p.id}.jpg\``, '', '```', `${p.image}, ${STYLE_IMAGE} ${FIN_IMAGE}`, '```', '', `- Vidéo Sora : \`${p.id}.mp4\` (5 à 8 s)`, '', '```', `${STYLE_SORA} ${p.sora}`, '```', '');
  }
  return L.join('\n');
}

/** Place les { plan } dans l'histoire, devant la case qui commence par `avant` (une seule fois). */
function placer() {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'shared', 'vestiaire');
  const fichiers = { 1: 'saison1.js', 2: 'saison2.js', 3: 'saison3.js' };
  const textes = Object.fromEntries(Object.entries(fichiers).map(([k, f]) => [k, fs.readFileSync(path.join(dir, f), 'utf8')]));
  for (const p of PLANS) {
    const s = p.id[1];
    if (textes[s].includes(`plan: '${p.id}'`)) continue;
    const motif = `', '${p.avant}`;
    const lignes = textes[s].split('\n');
    const i = lignes.findIndex((l) => l.includes(motif));
    if (i < 0 || lignes.findIndex((l, j) => j > i && l.includes(motif)) >= 0) throw new Error(`${p.id} : « ${p.avant} » introuvable ou pas unique`);
    const ind = lignes[i].match(/^\s*/)[0];
    lignes.splice(i, 0, `${ind}{ plan: '${p.id}' },`);
    textes[s] = lignes.join('\n');
  }
  for (const [k, f] of Object.entries(fichiers)) fs.writeFileSync(path.join(dir, f), textes[k]);
  console.log(`${PLANS.length} plans d'insert dans l'histoire.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--placer')) placer();
  const sortie = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'vestiaire-prompts.md');
  fs.mkdirSync(path.dirname(sortie), { recursive: true });
  fs.writeFileSync(sortie, prompts());
  // La version gratuite (Leonardo pour les images, Kling pour les vidéos) : sans les réglages propres à Midjourney.
  const gratuit = prompts()
    .replace('# VESTIAIRE — les prompts des vraies images et des vidéos', '# VESTIAIRE — les prompts, version gratuite (Leonardo.ai pour les images, Kling AI pour les vidéos)\n\nLe format se choisit dans les réglages du site : 16:9 pour les fiches, les décors et les plans, 3:4 pour les portraits. Dans Leonardo, la fiche du personnage se donne en « Character Reference ». Dans Kling, « Image to Video » avec l’image du plan.')
    .replaceAll(' --ar 16:9 --niji 6', '').replaceAll(' --ar 3:4 --niji 6', '')
    .replaceAll('- Vidéo Sora :', '- Vidéo (Kling, image vers vidéo) :').replaceAll('(Sora, 5 à 8 s', '(Kling ou Sora, 5 à 10 s');
  fs.writeFileSync(sortie.replace('.md', '-gratuit.md'), gratuit);
  console.log(`Prompts : docs/vestiaire-prompts.md et docs/vestiaire-prompts-gratuit.md (${PLANS.length} plans, ${Object.keys(PERSOS).length} personnages).`);
}
