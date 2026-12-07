/**
 * SCEAU — la voix des sorciers : à l'ouverture de son Territoire, chacun crie
 * l'ouverture puis le nom du Territoire, en japonais ou en français.
 *
 * Voix du navigateur (synthèse vocale de l'appareil) : rien à télécharger.
 * Chaque sorcier a sa voix (femme ou homme, plus grave ou plus aiguë, plus
 * lente ou plus rapide). Réglage `sceau.voix` : 'ja' | 'fr' | 'non' ; par
 * défaut le japonais si l'appareil a une voix japonaise, sinon le français.
 *
 * La formule japonaise est inventée pour le jeu : 封陣・開門 (Fūjin, kaimon :
 * « cercle du sceau, ouvre la porte »).
 */

import { estActif } from './sons.js';

const CLE = 'sceau.voix';

/** f : voix de femme ; hauteur (0,1–2) ; vitesse (0,6–1,4). */
export const PROFILS = {
  ysolde: { f: true, hauteur: 0.85, vitesse: 1.02 },
  corentin: { f: false, hauteur: 1.15, vitesse: 1.25 },
  maelle: { f: true, hauteur: 1.15, vitesse: 0.85 },
  tobias: { f: false, hauteur: 0.55, vitesse: 0.78 },
  selene: { f: true, hauteur: 1.0, vitesse: 0.95 },
  bastien: { f: false, hauteur: 0.75, vitesse: 1.05 },
  isaure: { f: true, hauteur: 1.3, vitesse: 0.88 },
  aldric: { f: false, hauteur: 1.0, vitesse: 0.95 },
  lysandre: { f: true, hauteur: 0.95, vitesse: 1.12 },
  ilian: { f: false, hauteur: 0.9, vitesse: 0.9 },
  vesna: { f: true, hauteur: 0.8, vitesse: 0.92 },
  oriane: { f: true, hauteur: 1.2, vitesse: 1.0 },
  gaspard: { f: false, hauteur: 0.65, vitesse: 0.85 },
  nell: { f: true, hauteur: 1.4, vitesse: 1.18 },
  clarisse: { f: true, hauteur: 1.25, vitesse: 1.05 },
  theo: { f: false, hauteur: 1.2, vitesse: 1.2 },
  margaux: { f: true, hauteur: 0.8, vitesse: 0.85 },
  fergus: { f: false, hauteur: 0.6, vitesse: 0.9 },
  ombeline: { f: true, hauteur: 0.7, vitesse: 0.8 },
  gedeon: { f: false, hauteur: 0.5, vitesse: 0.88 },
  rosalind: { f: true, hauteur: 1.45, vitesse: 0.82 },
  melisse: { f: true, hauteur: 1.1, vitesse: 1.15 },
  cyprien: { f: false, hauteur: 0.8, vitesse: 0.92 },
  pernelle: { f: true, hauteur: 1.15, vitesse: 0.95 },
  hector: { f: false, hauteur: 0.55, vitesse: 0.95 },
  lucie: { f: true, hauteur: 1.3, vitesse: 1.1 },
  baptiste: { f: false, hauteur: 1.05, vitesse: 1.15 },
  wilhelmine: { f: true, hauteur: 1.5, vitesse: 0.78 },
  silas: { f: false, hauteur: 0.7, vitesse: 0.8 },
  octave: { f: false, hauteur: 1.0, vitesse: 1.0 },
  ninon: { f: true, hauteur: 1.35, vitesse: 0.9 },
  come: { f: false, hauteur: 1.15, vitesse: 1.05 },
  barnabe: { f: false, hauteur: 0.65, vitesse: 1.05 },
  salome: { f: true, hauteur: 1.0, vitesse: 0.92 },
  philemon: { f: false, hauteur: 1.1, vitesse: 1.12 },
  nihil: { f: false, hauteur: 0.75, vitesse: 0.72 },
};

/** Le nom de chaque Territoire en japonais : [écrit, à lire (kana), romaji]. */
export const NOMS_JA = {
  forge: ['灼熱の鍛冶場', 'しゃくねつの かじば', 'Shakunetsu no Kajiba'],
  ciel: ['裂けた空', 'さけた そら', 'Saketa Sora'],
  lac: ['静止の湖', 'せいしの みずうみ', 'Seishi no Mizuumi'],
  menhirs: ['立石の環', 'たていしの わ', 'Tateishi no Wa'],
  encre: ['墨の網', 'すみの あみ', 'Sumi no Ami'],
  echos: ['木霊の闘技場', 'こだまの とうぎじょう', 'Kodama no Tōgijō'],
  puits: ['星の井戸', 'ほしの いど', 'Hoshi no Ido'],
  miroirs: ['鏡の宮殿', 'かがみの きゅうでん', 'Kagami no Kyūden'],
  epees: ['千剣の野', 'せんけんの の', 'Senken no No'],
  horizon: ['折れた地平', 'おれた ちへい', 'Oreta Chihei'],
  atelier: ['形の工房', 'かたちの こうぼう', 'Katachi no Kōbō'],
  jardin: ['茨の庭', 'いばらの にわ', 'Ibara no Niwa'],
  clepsydre: ['逆さ砂時計', 'さかさ すなどけい', 'Sakasa Sunadokei'],
  meute: ['群狼の夜', 'ぐんろうの よる', 'Gunrō no Yoru'],
  zenith: ['影なき天頂', 'かげなき てんちょう', 'Kagenaki Tenchō'],
  tempete: ['嵐の眼', 'あらしの め', 'Arashi no Me'],
  marais: ['毒の沼', 'どくの ぬま', 'Doku no Numa'],
  maree: ['満ち潮', 'みちしお', 'Michishio'],
  eclipse: ['終わらぬ日蝕', 'おわらぬ にっしょく', 'Owaranu Nisshoku'],
  pole: ['磁極', 'じきょく', 'Jikyoku'],
  reverie: ['覚めた夢', 'さめた ゆめ', 'Sameta Yume'],
  ruche: ['黄金の巣', 'おうごんの す', 'Ōgon no Su'],
  nuee: ['鴉の空', 'からすの そら', 'Karasu no Sora'],
  origami: ['紙の都', 'かみの みやこ', 'Kami no Miyako'],
  geole: ['鎖の牢', 'くさりの ろう', 'Kusari no Rō'],
  sporee: ['胞子の森', 'ほうしの もり', 'Hōshi no Mori'],
  grandjeu: ['大勝負', 'おおしょうぶ', 'Ōshōbu'],
  limbes: ['青き辺獄', 'あおき へんごく', 'Aoki Hengoku'],
  brouillard: ['黒い霧', 'くろい きり', 'Kuroi Kiri'],
  concert: ['大演奏会', 'だいえんそうかい', 'Dai Ensōkai'],
  grandetoile: ['大いなる巣', 'おおいなる す', 'Ōinaru Su'],
  tableau: ['大黒板', 'だいこくばん', 'Dai Kokuban'],
  mecanique: ['大機構', 'だいきこう', 'Dai Kikō'],
  saline: ['白き塩田', 'しろき えんでん', 'Shiroki Enden'],
  creuset: ['銀の坩堝', 'ぎんの るつぼ', 'Gin no Rutsubo'],
  blanc: ['白の世界', 'しろの せかい', 'Shiro no Sekai'],
};
export const FORMULE = { fr: 'Ouverture du Territoire !', ja: ['封陣・開門！', 'ふうじん、 かいもん！', 'Fūjin, kaimon !'] };

/** Prénoms des voix courantes (Windows, Edge, Chrome, Apple, Android) : femme ou homme. */
const FEMMES = /hortense|julie|denise|eloise|vivienne|brigitte|celeste|coralie|jacqueline|josephine|yvette|amelie|sylvie|caroline|audrey|aurelie|marie|virginie|google|lea|chantal|claire|ariane|charline|haruka|ayumi|sayaka|nanami|aoi|mayu|shiori|kyoko|o-ren|mizuki|female/i;
const HOMMES = /paul|henri|remy|alain|claude|jerome|maurice|yves|antoine|jean|fabrice|guillaume|daniel|nicolas|thomas\b|olivier|gerard|ichiro|keita|daichi|naoki|otoya|hattori|male\b/i;

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let voix = { fr: [], ja: [] };
function charger() {
  if (!synth) return;
  const toutes = synth.getVoices();
  // Les voix « en ligne » ou « naturelles » (Edge) sonnent bien mieux : en premier.
  const tri = (a, b) => /natural|online/i.test(b.name) - /natural|online/i.test(a.name);
  voix = { fr: toutes.filter((v) => /^fr/i.test(v.lang)).sort((a, b) => tri(a, b) || (/fr-FR/i.test(b.lang) - /fr-FR/i.test(a.lang))), ja: toutes.filter((v) => /^ja/i.test(v.lang)).sort(tri) };
}
if (synth) { charger(); synth.addEventListener?.('voiceschanged', charger); }

let choix = null;
try { choix = localStorage.getItem(CLE); } catch { /* ignore */ }
/** La langue des voix : 'ja', 'fr' ou 'non'. */
export function langue() {
  if (choix === 'ja' || choix === 'fr' || choix === 'non') return choix;
  return voix.ja.length ? 'ja' : 'fr';
}
/** Japonais → français → muet → japonais. */
export function basculer() {
  const l = langue();
  choix = l === 'ja' ? 'fr' : l === 'fr' ? 'non' : 'ja';
  try { localStorage.setItem(CLE, choix); } catch { /* ignore */ }
  return choix;
}
/** L'appareil a-t-il une voix pour cette langue ? */
export const disponible = (l) => { if (!voix.fr.length && !voix.ja.length) charger(); return !!(synth && voix[l]?.length); };

/** La voix d'un sorcier : une du bon genre si l'appareil en a, sinon la première, retouchée par la hauteur. */
function voixDe(p, l) {
  const liste = voix[l] || [];
  const bonnes = liste.filter((v) => (p.f ? FEMMES : HOMMES).test(v.name) && !(p.f ? HOMMES : FEMMES).test(v.name));
  return { v: bonnes[0] || liste[0] || null, ajuste: bonnes.length ? 0 : (p.f ? 0.25 : -0.3) };
}

/** Le cri d'ouverture : la formule, puis le nom du Territoire (k : sa clé, nom : son nom français). */
export function ouverture(id, k, nom) {
  if (!synth || !estActif()) return;
  if (!voix.fr.length && !voix.ja.length) charger();
  let l = langue();
  if (l === 'non') return;
  if (l === 'ja' && !voix.ja.length) l = 'fr';
  const p = PROFILS[id] || { f: true, hauteur: 1, vitesse: 1 };
  const { v, ajuste } = voixDe(p, l);
  if (!v) return;
  synth.cancel();
  const dire = (texte, hausse, vit) => {
    const u = new SpeechSynthesisUtterance(texte);
    u.voice = v; u.lang = v.lang;
    u.pitch = Math.max(0.1, Math.min(2, p.hauteur + ajuste + hausse));
    u.rate = Math.max(0.6, Math.min(1.6, p.vitesse * vit));
    u.volume = 1;
    synth.speak(u);
  };
  if (l === 'ja') { dire(FORMULE.ja[1], 0, 1.05); dire(`${NOMS_JA[k]?.[1] || nom}！`, 0.08, 0.95); }
  else { dire(FORMULE.fr, 0, 1.08); dire(`${nom} !`, 0.08, 0.95); }
}

/** Se taire (pause, fin du combat). */
export function taire() { if (synth) synth.cancel(); }

/** Prévenir quand les voix de l'appareil arrivent (elles se chargent après la page). */
export function quandPret(fn) { if (synth) synth.addEventListener?.('voiceschanged', () => { charger(); fn(); }); }
