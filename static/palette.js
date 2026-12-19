// Interpretive digital colors based on Vetash's descriptions, not sampled artwork.
const GROUPS = [
  ['a ɑ ɒ', '#D94237', 'vowel', 'Open / back'],
  ['æ ɐ', '#E66B43', 'vowel', 'Open / central'],
  ['ʌ ɜ ɞ ɝ', '#CF9C40', 'vowel', 'Mid central'],
  ['ə ɘ ɵ ɚ', '#C3B78B', 'vowel', 'Central'],
  ['o ɔ', '#E9B936', 'vowel', 'Back rounded'],
  ['ɤ ɯ', '#B99C45', 'vowel', 'Back unrounded'],
  ['u ʊ', '#228B62', 'vowel', 'Close back'],
  ['i ɪ', '#285BC1', 'vowel', 'Close front'],
  ['e ɛ', '#8DBB48', 'vowel', 'Front mid'],
  ['y ʏ', '#36A7A2', 'vowel', 'Front rounded'],
  ['ø œ ɶ', '#74B78E', 'vowel', 'Front rounded'],
  ['ɨ ʉ', '#508D8B', 'vowel', 'Close central'],
  ['r ɾ ɹ ɻ', '#A52C51', 'sonorant', 'Rhotic'],
  ['ʀ ʁ', '#D77942', 'sonorant', 'Uvular rhotic'],
  ['l ɫ ɭ', '#EDDC9E', 'sonorant', 'Lateral'],
  ['ʎ', '#EACCDD', 'sonorant', 'Palatal lateral'],
  ['m ɱ', '#739B72', 'sonorant', 'Labial nasal'],
  ['n ɳ', '#B8AD92', 'sonorant', 'Coronal nasal'],
  ['ɲ', '#B2A0D3', 'sonorant', 'Palatal nasal'],
  ['ŋ ɴ', '#A69356', 'sonorant', 'Back nasal'],
  ['j ɥ', '#7B86D4', 'sonorant', 'Palatal approximant'],
  ['w ʋ ɰ', '#719A4A', 'sonorant', 'Approximant'],
  ['p', '#426849', 'stop', 'Labial stop'],
  ['b ɓ', '#5A9568', 'stop', 'Voiced labial stop'],
  ['f ɸ', '#347D68', 'fricative', 'Labial fricative'],
  ['v β', '#159777', 'fricative', 'Voiced labial fricative'],
  ['ʍ', '#447F70', 'fricative', 'Labial fricative'],
  ['t ʈ', '#667885', 'stop', 'Coronal stop'],
  ['d ɗ ɖ', '#8FA8B6', 'stop', 'Voiced coronal stop'],
  ['θ ɬ', '#508B9F', 'fricative', 'Coronal fricative'],
  ['ð ɮ', '#76BAC5', 'fricative', 'Voiced coronal fricative'],
  ['s ʂ ʃ ɕ', '#316E98', 'sibilant', 'Sibilant'],
  ['z ʐ ʒ ʑ', '#459FB9', 'sibilant', 'Voiced sibilant'],
  ['c', '#7478A0', 'stop', 'Palatal stop'],
  ['ɟ ʄ', '#9399CA', 'stop', 'Voiced palatal stop'],
  ['ç', '#6686B7', 'fricative', 'Palatal fricative'],
  ['ʝ', '#80AAD3', 'fricative', 'Voiced palatal fricative'],
  ['k q', '#88663F', 'stop', 'Back stop'],
  ['ɡ g ɢ ɠ', '#B0834B', 'stop', 'Voiced back stop'],
  ['x χ', '#9B6941', 'guttural', 'Back fricative'],
  ['ɣ', '#C08D54', 'guttural', 'Voiced back fricative'],
  ['ħ h ʜ', '#A75D45', 'guttural', 'Laryngeal fricative'],
  ['ʕ ɦ ʢ', '#C77958', 'guttural', 'Voiced laryngeal fricative'],
  ['ʔ ʡ', '#745141', 'stop', 'Glottal / epiglottal stop'],
  ['ʘ ǀ ǃ ǂ ǁ', '#827970', 'stop', 'Click'],
];
export const PALETTE = Object.fromEntries(GROUPS.flatMap(([chars, color, kind, label]) =>
  chars.split(' ').map(char => [char, {color, kind, label}])));
const TIES = new Set(['\u0361', '\u035c']);
const AFFRICATES = new Set(['ts','dz','tʃ','dʒ','tɕ','dʑ','tʂ','dʐ','pf','kx']);
const MODIFIERS = new Set([... 'ːˑʰʲʷˠˤⁿˡʱʼ˞ᵝᵊᵐ']);
const IGNORE = new Set([...'/[]().,;:!?|‖-–—_·‿↗↘↑↓0123456789˥˦˧˨˩']);
const REDUCED = new Set(['ə','ɐ']);
const UNKNOWN = {color:'#A09D98',kind:'unknown',label:'Unmapped sound'};

export function shade(hex, ratio) {
  let rgb = hex.slice(1).match(/../g).map(x => parseInt(x,16));
  return '#' + rgb.map(c => Math.round(Math.max(0,Math.min(255,c*ratio))).toString(16).padStart(2,'0')).join('').toUpperCase();
}

export function tokenize(ipa) {
  const words = [];
  let word = [], pending = false;
  const flush = () => {if(word.length) words.push(word);word=[];pending=false;};
  const chars = [...ipa.normalize('NFD')];
  for(let i=0;i<chars.length;i++){
    const c=chars[i];
    if(/\s/u.test(c) || c==='|' || c==='‖'){flush();continue;}
    if(c==='ˈ'||c==='ˌ'){pending=c==='ˈ'?'primary':'secondary';continue;}
    if(IGNORE.has(c)||TIES.has(c)||MODIFIERS.has(c)||/\p{M}/u.test(c))continue;
    let symbol=c;
    if(TIES.has(chars[i+1]) && chars[i+2]){symbol+=chars[++i]+chars[++i];}
    else if(AFFRICATES.has(c+(chars[i+1]||''))){symbol+=chars[++i];}
    while(i+1<chars.length && (MODIFIERS.has(chars[i+1]) || (/\p{M}/u.test(chars[i+1])&&!TIES.has(chars[i+1]))))symbol+=chars[++i];
    const bases=[...symbol].filter(x=>!MODIFIERS.has(x)&&!TIES.has(x)&&!/\p{M}/u.test(x));
    const isAffricate=AFFRICATES.has(bases.join(''));
    const info=PALETTE[isAffricate?bases.at(-1):bases[0]]||UNKNOWN;
    const stress=info.kind==='vowel'?pending:false;
    if(stress)pending=false;
    word.push({symbol:symbol.normalize('NFC'),base:bases[0],...info,stress,isAffricate});
  }
  flush();
  return words;
}

export function colorize(ipa, options={}) {
  const weighted=options.weighted!==false;
  return tokenize(ipa).map(word=>word.map((sound,i)=>{
    const vowel=sound.kind==='vowel';
    let width=vowel?2:1;
    const reasons=[vowel?'Vowel ×2':'Consonant ×1'];
    if(i===0){width=vowel?3:2;reasons.push('Word-initial emphasis');}
    if(vowel && sound.stress==='primary'){width*=1.5;reasons.push('Primary stress ×1.5');}
    if(vowel && !sound.stress && REDUCED.has(sound.base)){width*=0.5;reasons.push('Reduced vowel ×0.5');}
    if(!vowel && (/[ːˑ]/u.test(sound.symbol) || ['f','ɕ'].includes(sound.base))){width*=1.5;reasons.push('Long / designated rare consonant ×1.5');}
    let color=sound.color;
    if(options.voice==='ru'&&sound.symbol.includes('ʲ')){color=shade(color,0.72);reasons.push('Russian palatalization: darker');}
    if(!weighted){width=1;reasons.length=0;reasons.push('Equal widths');}
    return {...sound,color,width,reasons};
  }));
}
