'use strict';
// The narrator filters empty strings. Keep the accompanying cue list aligned
// when imported cards have no example.
function radioCues(items,start,examples,continuous,shadow=false){
  const cues=[];
  for(let i=start;i<items.length;i++){
    const row=items[i],word=row?.card?.word?.trim(),line=row?.line?.en?.trim();
    if(word){
      cues.push({index:i,text:word,example:false});
      if(examples&&line&&line!==word)cues.push({index:i,text:line,example:true});
    }
    if(!continuous)break;
  }
  // Echo each phrase before moving the dial. The narrator owns the gaps
  // so a stop during silence also cancels the next utterance.
  return shadow?cues.flatMap(c=>[{...c,pass:1},{...c,pass:2}]):cues;
}

// Own only this player's queue. A late completion after a seek, opening details
// or another speech request must not advance the new track or restart playback.
function radioPlayer(stopVoice){
  let owner=null;
  function stop(){
    if(!owner)return;
    owner=null;
    stopVoice();
  }
  async function play(cues,rate,speak,onStep,onEnd){
    stop();
    if(!cues.length){onEnd(false);return;}
    const token=owner={};
    let ok=false;
    try{
      ok=await speak(cues.map(c=>c.text),{rate,gapMs:cues[0].pass?2800:900,onStep:n=>{
        if(owner===token&&cues[n])onStep(cues[n]);
      }});
    }catch{/* The retry control must stay available even if narration fails. */}
    if(owner!==token)return;
    owner=null;
    onEnd(!!ok);
  }
  return {stop,play};
}
module.exports={radioCues,radioPlayer};
