import {colorize} from './palette.js';

const $ = id => document.getElementById(id);
const examples = {
  hello: {text:'hello, world',voice:'en-us',ipa:'həˈloʊ wɝld'},
  bonjour:{text:'bonjour le monde',voice:'fr-fr',ipa:'bɔ̃ʒuʁ lə mɔ̃d'},
  russian:{text:'здравствуй, мир',voice:'ru',ipa:'ˈzdrastvʊj mʲir'},
  japanese:{text:'こんにちは',voice:'ja',ipa:'koɲɲitɕiwa'},
  poem:{text:'autumn leaves',voice:'en-us',ipa:'ˈɔtəm livz'},
};
let mode='text', result={...examples.hello,source:'Curated example'}, words=[], generation=0;
let engineAvailable=false;

function setMode(next) {
  if(mode!==next) {
    generation++;
    mode=next;
    $('phrase').value=next==='ipa'?result.ipa:result.text;
  }
  $('text-tab').classList.toggle('active',next==='text');
  $('ipa-tab').classList.toggle('active',next==='ipa');
  $('text-tab').setAttribute('aria-pressed',next==='text');
  $('ipa-tab').setAttribute('aria-pressed',next==='ipa');
  $('input-label').textContent=next==='ipa'?'Your IPA transcription':'Your phrase';
  $('phrase').placeholder=next==='ipa'?'e.g. həˈloʊ wɝld':'Enter a word or phrase…';
  $('convert').disabled=false;
  updateCount(); clearError();
}
function updateCount() {$('count').textContent=`${$('phrase').value.length} / 600`;}
function clearError() {$('error').hidden=true;$('error').textContent='';}
function showError(message) {$('error').hidden=false;$('error').textContent=message;}
function detail(sound,button) {
  document.querySelectorAll('.sound.selected').forEach(el=>el.classList.remove('selected'));
  button.classList.add('selected');
  const swatch=document.createElement('span');swatch.className='sample-swatch';swatch.style.background=sound.color;
  const text=document.createElement('span');const strong=document.createElement('strong');
  strong.textContent=`/${sound.symbol}/ · ${sound.color} · ${sound.label}`;
  text.append(strong,document.createElement('br'),document.createTextNode(sound.reasons.join(' · ') + ` · width ${sound.width}×`));
  $('detail').replaceChildren(swatch,text);
}
function render() {
  words=colorize(result.ipa,{weighted:$('weighted').checked,voice:result.voice});
  const flat=words.flat();
  const gap=flat.length>60?2:8;
  $('bands').style.gap=gap+'px';$('phoneme-labels').style.gap=gap+'px';
  $('bands').classList.toggle('textured',$('texture').checked);
  const bands=document.createDocumentFragment(), labels=document.createDocumentFragment();
  words.forEach(word=>{
    const width=word.reduce((sum,s)=>sum+s.width,0);
    const band=document.createElement('div'), label=document.createElement('div');
    for(const el of [band,label]){el.className='word-band';el.style.flex=`${width} 1 0px`;}
    word.forEach(sound=>{
      const button=document.createElement('button'); button.type='button';button.className=`sound ${sound.kind}`;button.style.setProperty('--color',sound.color);button.style.flex=`${sound.width} 1 0px`;
      button.title=`/${sound.symbol}/ · ${sound.color}`;button.setAttribute('aria-label',button.title);
      button.addEventListener('mouseenter',()=>detail(sound,button));button.addEventListener('focus',()=>detail(sound,button));button.addEventListener('click',()=>detail(sound,button));
      band.append(button);
      const text=document.createElement('span');text.className='phoneme-label';text.style.flex=button.style.flex;text.textContent=sound.symbol;label.append(text);
    });
    bands.append(band);labels.append(label);
  });
  $('bands').replaceChildren(bands);$('phoneme-labels').replaceChildren(labels);
  $('original').textContent=result.text;$('source').textContent=result.source;
  $('transcription').textContent=`/${result.ipa.replace(/^\/+|\/+$/g,'')}/`;
  $('visual-count').textContent=`${words.length} IPA group${words.length===1?'':'s'} · ${flat.length} sounds`;
  $('palette-count').textContent=`${new Set(flat.map(s=>s.color)).size} TONES`;
  const missing=flat.filter(s=>s.kind==='unknown');
  $('detail').replaceChildren();
  const swatch=document.createElement('span');swatch.className='sample-swatch';$('detail').append(swatch,document.createTextNode(missing.length?`${missing.length} unmapped sound(s) use neutral gray. Select a band to inspect it.`:'Hover over or select a color to inspect its sound.'));
  $('export').disabled=!flat.length;
}
function chooseExample(sample) {
  generation++;result={...sample,source:'Curated example'};$('language').value=sample.voice;
  $('phrase').value=mode==='text'?sample.text:sample.ipa;updateCount();clearError();$('convert').disabled=false;render();
}
async function convert() {
  const value=$('phrase').value.trim(),voice=$('language').value;
  if(!value){showError('Enter a phrase or IPA transcription.');return;}
  clearError();const request=++generation;
  if(mode==='ipa'){
    if(!colorize(value).flat().length){showError('No IPA sounds found.');return;}
    result={text:value,ipa:value,voice,source:'Direct IPA input'};render();return;
  }
  $('convert').disabled=true;
  try {
    const response=await fetch('/api/transcribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:value,voice})});
    const body=await response.json();
    if(!response.ok)throw new Error(body.error||'Transcription failed.');
    if(request!==generation)return;
    result={text:value,ipa:body.ipa,voice,source:'eSpeak transcription'};
    render();
  } catch(error) {
    if(request!==generation)return;
    const sample=Object.values(examples).find(ex=>ex.text===value&&ex.voice===voice);
    if(sample)chooseExample(sample);
    else showError(engineAvailable?error.message:'Automatic transcription requires the local eSpeak NG backend. You can still use direct IPA mode or the examples.');
  } finally {
    if(request===generation)$('convert').disabled=false;
  }
}

$('phrase').addEventListener('input',()=>{generation++;$('convert').disabled=false;updateCount();clearError();});
$('language').addEventListener('change',()=>{generation++;$('convert').disabled=false;if(mode==='ipa'&&result.source==='Direct IPA input'){result.voice=$('language').value;render();}});
$('phrase').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();convert();}});
$('text-tab').onclick=()=>setMode('text');$('ipa-tab').onclick=()=>setMode('ipa');
$('clear').onclick=()=>{generation++;$('phrase').value='';$('phrase').focus();$('convert').disabled=false;updateCount();clearError();};
$('convert').onclick=convert;
document.querySelectorAll('[data-example]').forEach(el=>el.onclick=()=>chooseExample(examples[el.dataset.example]));
$('weighted').onchange=render;$('texture').onchange=render;
$('copy').onclick=async()=>{
  try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(result.ipa);else{const temp=document.createElement('textarea');temp.value=result.ipa;document.body.append(temp);temp.select();if(!document.execCommand('copy'))throw new Error();temp.remove();}$('copy').textContent='Copied!';setTimeout(()=>$('copy').textContent='Copy IPA',1400);}catch{$('copy').textContent='Select IPA to copy';}
};

$('export').onclick=()=>{
  const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=650;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#F4F1E8';ctx.fillRect(0,0,1600,650);
  ctx.fillStyle='#252A26';ctx.font='42px Georgia';ctx.fillText(result.text.replace(/\s+/g,' '),60,90,1480);
  const all=words.flat(),total=all.reduce((sum,s)=>sum+s.width,0);
  if(!total)return;
  const gap=Math.min(12,240/Math.max(1,words.length-1)), available=1480-gap*(words.length-1);
  let x=60;
  for(const word of words) {
    for(const s of word) {
      const width=available*s.width/total;ctx.fillStyle=s.color;ctx.fillRect(x,135,width,340);
      if($('texture').checked) {
        const gradient=ctx.createLinearGradient(x,135,x+width,475);
        gradient.addColorStop(0,'rgba(255,255,255,.19)');gradient.addColorStop(.5,'rgba(255,255,255,0)');gradient.addColorStop(1,'rgba(0,0,0,.12)');ctx.fillStyle=gradient;ctx.fillRect(x,135,width,340);
        if(['guttural','sibilant'].includes(s.kind)){ctx.save();ctx.beginPath();ctx.rect(x,135,width,340);ctx.clip();ctx.strokeStyle='rgba(0,0,0,.10)';for(let k=x-340;k<x+width;k+=8){ctx.beginPath();ctx.moveTo(k,135);ctx.lineTo(k+(s.kind==='sibilant'?110:8),475);ctx.stroke();}ctx.restore();}
      }
      if(width>18){ctx.fillStyle='#252A26';ctx.font='19px Arial';ctx.textAlign='center';ctx.fillText(s.symbol,x+width/2,503,width-2);ctx.textAlign='start';}x+=width;
    }x+=gap;
  }
  ctx.fillStyle='#555C55';ctx.font='24px Arial';ctx.fillText('/'+result.ipa.replace(/^\/+|\/+$/g,'')+'/',60,555,1480);
  ctx.font='15px Arial';ctx.fillText('COLORBET STUDIO  ·  Inspired by Vitaly Vetash',60,610);
  const link=document.createElement('a');link.download='colorbet-portrait.png';link.href=canvas.toDataURL('image/png');link.click();
};
fetch('/api/health').then(r=>r.json()).then(data=>{engineAvailable=Boolean(data.engine);$('engine').textContent=engineAvailable?'eSpeak ready':'IPA mode available';$('engine').classList.toggle('ready',engineAvailable);}).catch(()=>{$('engine').textContent='IPA mode available';});
updateCount();render();
