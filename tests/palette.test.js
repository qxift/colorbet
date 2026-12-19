import test from 'node:test';
import assert from 'node:assert/strict';
import {colorize, tokenize, shade} from '../static/palette.js';

test('anchor hues',()=>{const sounds=colorize('a i u').flat();assert.deepEqual(sounds.map(s=>s.color),['#D94237','#285BC1','#228B62']);});
test('stress after onset and word initial weights',()=>{const [word]=colorize('ˈba');assert.equal(word[0].width,2);assert.equal(word[1].width,3);assert.equal(colorize('ˈa')[0][0].width,4.5);});
test('nasal vowel, tied affricate, long and palatalized sounds',()=>{const [word]=colorize('t͡ʃãfːnʲ',{voice:'ru'});assert.deepEqual(word.map(s=>s.symbol),['t͡ʃ','ã','fː','nʲ']);assert.equal(word[2].width,1.5);assert.equal(word[3].color,shade('#B8AD92',.72));});
test('reduction, equal widths, unknowns',()=>{assert.equal(colorize('bə')[0][1].width,1);assert.deepEqual(colorize('aba',{weighted:false})[0].map(s=>s.width),[1,1,1]);assert.equal(colorize('☃')[0][0].kind,'unknown');});
test('IPA groups and tones',()=>{assert.equal(tokenize('/ni˧˥ hao˨˩˦/').length,2);assert.equal(tokenize('/ni˧˥ hao˨˩˦/').flat().length,5);});
