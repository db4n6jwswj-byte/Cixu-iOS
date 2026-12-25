'use strict';

// How a phrase or a sentence is read, put together from the transcriptions of
// its words. The page shows it for phrases, and the voice speaks from it.
const vowel='(?:eɪ|aɪ|ɔɪ|aʊ|əʊ|ɪə|eə|ʊə|iː|uː|ɑː|ɔː|ɜː|[iueæɑɒɔəʌɪʊ])';
const startsOpen=new RegExp('^[ˈˌ]?'+vowel), endsOpen=/(?:ə|ɔː|ɑː|ɜː)$/;
const table=text=>new Map(text.split(' ').map(pair=>pair.split(':')));
// Inside a sentence these words are short. The last word of all keeps its full
// form: "look for" ends in fɔː, "for me" begins with fə.
const weak=table('a:ə an:ən the:ðə of:əv to:tə and:ənd for:fə from:frəm at:ət as:əz than:ðən but:bət can:kən was:wəz were:wə are:ə have:həv has:həz had:həd do:du does:dəz must:məst them:ðəm us:əs her:hə him:hɪm am:əm would:wəd should:ʃəd could:kəd some:səm');
const plain=table("a:ə an:æn the:ðə of:ɒv to:tuː and:ænd for:fɔː from:frɒm at:æt as:æz than:ðæn but:bʌt can:kæn was:wɒz were:wɜː are:ɑː have:hæv has:hæz had:hæd do:duː does:dʌz must:mʌst them:ðem us:ʌs her:hɜː him:hɪm am:æm would:wʊd should:ʃʊd could:kʊd some:sʌm i:aɪ you:ju he:hi she:ʃi we:wi they:ðeɪ me:mi it:ɪt its:ɪts my:maɪ your:jɔː his:hɪz our:aʊə their:ðeə this:ðɪs that:ðæt these:ðiːz those:ðəʊz is:ɪz be:bi been:biːn in:ɪn on:ɒn or:ɔː if:ɪf by:baɪ with:wɪð not:nɒt so:səʊ no:nəʊ sb:ˈsʌmbədi sth:ˈsʌmθɪŋ one's:wʌnz sb's:ˈsʌmbədiz live:lɪv mr:ˈmɪstə mrs:ˈmɪsɪz ms:mɪz dr:ˈdɒktə st:seɪnt etc:etˈsetərə ok:əʊˈkeɪ a-m:ˌeɪˈem p-m:ˌpiːˈem");
const small=new Set("a an the of to and for from at as than but can was were are have has had do does must them us her him am would should could some i you he she we they me it its my your his our their this that is be been in on or if by with so there it's i'm he's she's we're you're they're i've you've we've i'll you'll he'll she'll we'll they'll i'd he'd she'd".split(' '));
const letters=table('a:eɪ b:biː c:siː d:diː e:iː f:ef g:dʒiː h:eɪtʃ i:aɪ j:dʒeɪ k:keɪ l:el m:em n:en o:əʊ p:piː q:kjuː r:ɑː s:es t:tiː u:juː v:viː w:ˈdʌbəljuː x:eks y:waɪ z:zed');
const spelled=word=>[...word.toLowerCase()].map(c=>letters.get(c)).filter(Boolean).map((s,i,all)=>i===all.length-1?'ˈ'+s.replace('ˈ',''):s).join(' ');

const ones='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens='  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
function counted(n) {
  if (n<20) return ones[n];
  if (n<100) return tens[Math.floor(n/10)]+(n%10?' '+ones[n%10]:'');
  if (n<1000) return ones[Math.floor(n/100)]+' hundred'+(n%100?' and '+counted(n%100):'');
  for (const [name,size] of Object.entries({billion:1e9,million:1e6,thousand:1e3})) if (n>=size) {
    return counted(Math.floor(n/size))+' '+name+(n%size?(n%size<100?' and ':' ')+counted(n%size):'');
  }
  return '';
}
const ordinals={one:'first',two:'second',three:'third',five:'fifth',eight:'eighth',nine:'ninth',twelve:'twelfth'};
const ordinal=n=>counted(n).replace(/[a-z]+$/,word=>ordinals[word]||word.replace(/y$/,'ie')+'th');
const year=n=>n%100===0?counted(n/100)+' hundred':counted(Math.floor(n/100))+(n%100<10?' oh ':' ')+counted(n%100);
const amount=text=>{
  const [whole,part]=text.replace(/,/g,'').split('.');
  return counted(+whole)+(part?' point '+[...part].map(digit=>ones[+digit]).join(' '):'');
};
const currencies={$:'dollar','£':'pound','€':'euro'}, coins={$:'cents','£':'pence','€':'cents'};
const sizes={k:' thousand',m:' million',bn:' billion',tn:' trillion'};
function money(sign,text,more='') {
  const [whole,part]=text.split('.');
  if (!+whole&&part?.length===2&&!more) return counted(+part)+' '+coins[sign];
  const name=currencies[sign]+(amount(whole)==='one'&&!more?'':'s');
  if (part?.length!==2||more) return amount(text)+more+' '+name;
  return amount(whole)+' '+name+(+part?' '+counted(+part):'');
}
const units={kg:'kilograms',g:'grams',km:'kilometres',m:'metres',cm:'centimetres',mm:'millimetres',ml:'millilitres'};
const parts={'½':'a half','¼':'a quarter','¾':'three quarters'};
const starts=/^(?:He|She|It|We|They|You|I|The|A|An|This|That|These|Those|But|And|In|On|At|There|His|Her|Its|My|Our|Their|If|When|What|Then|So)$/;
const roman={I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7,VIII:8,IX:9};
// Numbers and signs as they are read.
function inWords(text) {
  return text.replace(/[‘’]/g,"'").replace(/\be\.g\./gi,'for example').replace(/\bi\.e\./gi,'that is')
    // "U.S." and "a.m." have no end of a sentence inside.
    .replace(/\b(?:[A-Za-z]\.){2,}(?=\s*(\S*))/g,(short,next)=>(/[a-z]/.test(short)?short.slice(0,-1).replace(/\./g,'-').toLowerCase():short.replace(/\./g,''))+(starts.test(next.replace(/\W+$/,''))?'.':''))
    .replace(/(^|[\s(])[-−](?=\d)/g,'$1minus ').replace(/(\d)?\s?([½¼¾])/g,(_,n='',sign)=>n?n+' and '+parts[sign]:' '+parts[sign].replace(/^a /,'')+' ')
    .replace(/[“”"()[\]{}*_]/g,' ').replace(/\s*(?:—|–|…|\.{3}|--)\s*/g,', ').replace(/&/g,' and ').replace(/=|\+/g,' ')
    .replace(/([$£€])((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)(?:( (?:hundred|thousand|million|billion|trillion))|\s?(k|m|bn|tn)\b)?/g,(_,sign,n,more,size)=>' '+money(sign,n,more||sizes[size]))
    .replace(/(\d)\s*([ap])\.?m\b\.?/gi,(_,n,half)=>n+' '+half.toLowerCase()+'-m').replace(/\s*°\s*([CF])\b/g,(_,scale)=>' degrees '+(scale==='C'?'celsius':'fahrenheit'))
    .replace(/\b([A-Z][a-z]+) (III?|IV|VI{0,3}|IX)\b/g,(_,name,sign)=>name+' '+(/^(?:War|Part|Act|Chapter|Book|Type|Phase|Stage|Level|Class|Title|Volume|Section|Grade)$/.test(name)?counted(roman[sign]):'the '+ordinal(roman[sign])))
    .replace(/\b(War|Act|Chapter|Volume|Type|Phase|Stage|Section) I\b/g,'$1 one').replace(/\b2000s\b/g,'two thousands')
    // "2.5kg" is a number and a word.
    .replace(/(\b(?:an?|the) (?:\d+\.)?)?\b(\d+)\s?(kg|g|km|m|cm|mm|ml)\b/gi,(all,article='',n,unit)=>!units[unit]?all:unit==='g'&&/^[2-6]$/.test(n)?article+n+' G':article+n+' '+(article||n==='1'?units[unit].slice(0,-1):units[unit])).replace(/(\d)(?=[A-Za-z])(?!(?:st|nd|rd|th|s)\b)/g,'$1 ')
    .replace(/\b(in|of|since|by|from|until|after|before) (10\d\d)\b/gi,(_,word,n)=>word+' '+year(+n))
    .replace(/\d{1,3}(?:,\d{3})+(?:\.\d+)?/g,amount)
    .replace(/(\d)\s*%/g,'$1 percent').replace(/\b(\d{1,2}):(\d\d)\b/g,(_,h,m)=>counted(+h)+(+m?' '+(m<10?'oh ':'')+counted(+m):' o\'clock')).replace(/ o'clock(?=\s*[ap]-?m\b)/gi,'')
    .replace(/\b(1[1-9]\d\d|20[1-9]\d)(s?)\b/g,(_,n,s)=>s?year(+n).replace(/y$/,'ies').replace(/([^s])$/,'$1s'):year(+n))
    .replace(/\b(\d{1,9})(?:st|nd|rd|th)\b/g,(_,n)=>ordinal(+n)).replace(/\b(\d{1,2})0s\b/g,(_,n)=>counted(+n*10).replace(/y$/,'ies'))
    .replace(/\d+\.\d+/g,amount)
    .replace(/\d{1,12}/g,n=>' '+(n.length>1&&n[0]==='0'?[...n].map(digit=>ones[+digit]).join(' '):counted(+n))+' ');
}

const vowels=new RegExp(vowel);
const past=sound=>/[td]$/.test(sound)?'ɪd':/[pkfθsʃ]$/.test(sound)?'t':'d';
const going=sound=>/(?:ə|ɔː|ɑː|ɜː|eə|ɪə|ʊə)$/.test(sound)?'rɪŋ':'ɪŋ';
const plural=sound=>/(?:[szʃʒ])$/.test(sound)?'ɪz':/[ptkfθ]$/.test(sound)?'s':'z';
/** @type {[string, string[], (sound: string) => string][]} */
const endings=[["'ll",[''],()=>'əl'],["'ve",[''],()=>'əv'],["'d",[''],()=>'d'],['ies',['y','ie'],plural],['es',['','e'],plural],['s',[''],plural],['ied',['y'],past],['ed',['','e'],past],['ing',['','e'],going]];
// Joined on by one rule: "John's", "co-worker", "BBC".
// "US" is not "us".
const initials=word=>/^[A-Z]{2}$/.test(word)&&!/^(?:NO|DO|GO|SO|OK|MY|ME|WE|HE|IS|IN|ON|OF|TO|BE|AT|BY|IF|OR|AN|AS|UP|OH|MR|DR|ST|MS)$/.test(word);
async function wordSound(word,find) {
  const key=word.toLowerCase();
  if (initials(word)) return spelled(word);
  if (plain.has(key)) return plain.get(key);
  if (/^[A-Z]{2,4}$/.test(word)&&!/[AEIOU]/.test(word)) return spelled(word);
  const own=await find(key);
  if (own) return own;
  if (key.endsWith("'s")) {
    const base=await wordSound(word.slice(0,-2),find);
    return base&&base+plural(base);
  }
  if (key.endsWith("'")) return wordSound(word.slice(0,-1),find);
  if (key.includes('-')) {
    const parts=[];
    for (const part of word.split('-').filter(Boolean)) parts.push(letters.get(part.toLowerCase())||await wordSound(part,find));
    return parts.every(Boolean)?parts.join(' '):'';
  }
  if (key.length===1) return letters.get(key)||'';
  if (/^[A-Z]{2,5}$/.test(word)||/^[bcdfghjklmnpqrstvwxz]{2,5}$/.test(key)) return spelled(word);
  // "slayed", "selfies", "doomscrolling"
  for (const [ending,tails,add] of endings) {
    if (!key.endsWith(ending)) continue;
    const stem=key.slice(0,-ending.length);
    for (const base of [...tails.map(tail=>stem+tail),stem.slice(-1)===stem.slice(-2,-1)?stem.slice(0,-1):''].filter(base=>base.length>2)) {
      const sound=(plain.get(base)||await find(base)).replace(/\/$/,'');
      if (sound) return sound+add(sound);
    }
  }
  return '';
}

// A name that no dictionary has: "Siminoff". Read by its letters, with the stress
// on the last vowel but one, it is still better than a sentence in another voice.
const spelling=table('tch:tʃ sch:ʃ dge:dʒ igh:aɪ tion:ʃən sion:ʒən eau:əʊ ch:tʃ sh:ʃ zh:ʒ th:θ ph:f kh:k gh:ɡ wh:w ck:k qu:kw ts:ts ng:ŋ ee:iː ea:iː oo:uː ou:uː ow:əʊ oi:ɔɪ oy:ɔɪ ai:aɪ ay:eɪ au:aʊ aw:ɔː ei:eɪ ie:iː oa:əʊ ue:uː eu:juː ew:juː iao:jaʊ ao:aʊ ia:iə io:iəʊ b:b c:k d:d f:f g:ɡ h:h j:dʒ k:k l:l m:m n:n p:p q:k r:r s:s t:t v:v w:w x:ks z:z');
const closed=table('a:æ e:e i:ɪ o:ɒ u:ʌ y:ɪ'), open=table('a:ɑː e:eɪ i:iː o:əʊ u:uː y:iː'), final=table('a:ə i:i o:əʊ u:uː y:i'), before=table('a:ɑː e:ɜː i:ɜː o:ɔː u:ɜː y:ɜː');
function guessed(word) {
  const text=word.toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[^a-z]/g,'').replace(/([a-z])\1(?=[^eo]|$)/g,(two,one)=>/[eo]/.test(one)?two:one);
  const parts=[];
  for (let at=0;at<text.length;) {
    const rest=text.slice(at), sign=[4,3,2].map(n=>rest.slice(0,n)).find(part=>part.length>1&&spelling.has(part));
    if (sign) {parts.push(spelling.get(sign));at+=sign.length;continue;}
    const [letter,next='',after='']=rest;
    if (/[aeiouy]/.test(letter)&&!(letter==='y'&&/[aeiou]/.test(next))) {
      if (letter==='e'&&!next&&parts.some(part=>vowels.test(part))) {}
      else if (next==='r'&&!/[aeiouy]/.test(after)) {parts.push(before.get(letter));at++;}
      else parts.push((!next&&final.get(letter)||(/[^aeiouyx]/.test(next)&&/[aeiouy]/.test(after)?open:closed).get(letter)));
    }
    else if (letter==='y') parts.push('j');
    else if (letter==='x'&&!at) parts.push(next==='i'||next==='u'?'ʃ':'z');
    else if (/[cg]/.test(letter)&&/[eiy]/.test(next)) parts.push(letter==='c'?'s':'dʒ');
    else parts.push(spelling.get(letter));
    at++;
  }
  const places=parts.flatMap((part,i)=>vowels.test(part)?[i]:[]);
  if (!places.length) return spelled(word);
  if (places.length>1) {
    const at=places.at(-2);
    parts[at]='ˈ'+parts[at];
  }
  return parts.join('');
}
// "legspace", "NextGen": two words that are known.
async function unknown(word,find) {
  const key=word.toLowerCase(), hump=word.search(/[a-z][A-Z]/)+1;
  // A name only falls apart where it has another capital.
  for (let at=hump||(key===word?key.length-3:0);at>2;at=hump?0:at-1) {
    const [one,two]=[await find(key.slice(0,at)),await find(key.slice(at))];
    if (one&&two&&!/[~ ]/.test(one+two)) return one+two.replace('ˈ','ˌ');
  }
  return guessed(word);
}

// Words with two readings: first as a noun or an adjective, then as a verb. What
// stands beside one tells which it is, and the last sign says what it is if not.
const double=new Map(`record:ˈrekɔːd:rɪˈkɔːd:n records:ˈrekɔːdz:rɪˈkɔːdz:n project:ˈprɒdʒekt:prəˈdʒekt:n projects:ˈprɒdʒekts:prəˈdʒekts:n object:ˈɒbdʒekt:əbˈdʒekt:n
objects:ˈɒbdʒekts:əbˈdʒekts:n present:ˈprezənt:prɪˈzent:n presents:ˈprezənts:prɪˈzents:n increase:ˈɪnkriːs:ɪnˈkriːs:n increases:ˈɪnkriːsɪz:ɪnˈkriːsɪz:n decrease:ˈdiːkriːs:dɪˈkriːs:n
decreases:ˈdiːkriːsɪz:dɪˈkriːsɪz:n produce:ˈprɒdjuːs:prəˈdjuːs:v contract:ˈkɒntrækt:kənˈtrækt:n contracts:ˈkɒntrækts:kənˈtrækts:n conduct:ˈkɒndʌkt:kənˈdʌkt:n conducts:ˈkɒndʌkts:kənˈdʌkts:v
conflict:ˈkɒnflɪkt:kənˈflɪkt:n conflicts:ˈkɒnflɪkts:kənˈflɪkts:n subject:ˈsʌbdʒekt:səbˈdʒekt:n subjects:ˈsʌbdʒekts:səbˈdʒekts:n permit:ˈpɜːmɪt:pəˈmɪt:n permits:ˈpɜːmɪts:pəˈmɪts:n
export:ˈekspɔːt:ɪkˈspɔːt:n exports:ˈekspɔːts:ɪkˈspɔːts:n import:ˈɪmpɔːt:ɪmˈpɔːt:n imports:ˈɪmpɔːts:ɪmˈpɔːts:n transport:ˈtrænspɔːt:trænsˈpɔːt:n protest:ˈprəʊtest:prəˈtest:n
protests:ˈprəʊtests:prəˈtests:n progress:ˈprəʊɡres:prəˈɡres:n perfect:ˈpɜːfɪkt:pəˈfekt:n contrast:ˈkɒntrɑːst:kənˈtrɑːst:n survey:ˈsɜːveɪ:səˈveɪ:n upgrade:ˈʌpɡreɪd:ʌpˈɡreɪd:n
update:ˈʌpdeɪt:ʌpˈdeɪt:n insult:ˈɪnsʌlt:ɪnˈsʌlt:n suspect:ˈsʌspekt:səˈspekt:v suspects:ˈsʌspekts:səˈspekts:n compound:ˈkɒmpaʊnd:kəmˈpaʊnd:n extract:ˈekstrækt:ɪkˈstrækt:n
desert:ˈdezət:dɪˈzɜːt:n deserts:ˈdezəts:dɪˈzɜːts:n refuse:ˈrefjuːs:rɪˈfjuːz:v rebel:ˈrebəl:rɪˈbel:n convert:ˈkɒnvɜːt:kənˈvɜːt:v discharge:ˈdɪstʃɑːdʒ:dɪsˈtʃɑːdʒ:n attribute:ˈætrɪbjuːt:əˈtrɪbjuːt:v
console:ˈkɒnsəʊl:kənˈsəʊl:n use:juːs:juːz:v uses:ˈjuːsɪz:ˈjuːzɪz:v abuse:əˈbjuːs:əˈbjuːz:n excuse:ɪkˈskjuːs:ɪkˈskjuːz:n house:haʊs:haʊz:n close:kləʊs:kləʊz:n
separate:ˈsepərət:ˈsepəreɪt:n estimate:ˈestɪmət:ˈestɪmeɪt:n estimates:ˈestɪməts:ˈestɪmeɪts:n moderate:ˈmɒdərət:ˈmɒdəreɪt:n alternate:ɔːlˈtɜːnət:ˈɔːltəneɪt:n deliberate:dɪˈlɪbərət:dɪˈlɪbəreɪt:n
associate:əˈsəʊʃɪət:əˈsəʊʃɪeɪt:n associates:əˈsəʊʃɪəts:əˈsəʊʃɪeɪts:n advocate:ˈædvəkət:ˈædvəkeɪt:n advocates:ˈædvəkəts:ˈædvəkeɪts:n graduate:ˈɡrædʒuət:ˈɡrædʒueɪt:n graduates:ˈɡrædʒuəts:ˈɡrædʒueɪts:n
elaborate:ɪˈlæbərət:ɪˈlæbəreɪt:n delegate:ˈdelɪɡət:ˈdelɪɡeɪt:n duplicate:ˈdjuːplɪkət:ˈdjuːplɪkeɪt:n appropriate:əˈprəʊprɪət:əˈprəʊprɪeɪt:n live:laɪv:lɪv:v lives:laɪvz:lɪvz:n
wind:wɪnd:waɪnd:n winds:wɪndz:waɪndz:n tear:tɪə:teə:n tears:tɪəz:teəz:n bow:bəʊ:baʊ:n read:red:riːd:v learned:ˈlɜːnɪd:lɜːnd:v aged:ˈeɪdʒɪd:eɪdʒd:v blessed:ˈblesɪd:blest:v`
  .split(/\s+/).map(row=>{const [word,...rest]=row.split(':').reduce((all,part)=>part===''?[...all.slice(0,-1),all.at(-1)+'ː']:[...all,part],[]);return [word,rest];}));
// "presented" and "objecting" only come from the verb. Dictionaries often give
// them with the stress of the noun.
const verbForms=new Map();
for (const [word,[one,two]] of double) {
  if (one===two||/^(?:read|live|learned|aged|blessed)$/.test(word)||word.endsWith('s')&&word!=='progress') continue;
  const stem=word.replace(/e$/,'').replace(/(rebe|permi)(.)$/,'$1$2$2'), stressed=/ˈ/.test(two)?two:'ˈ'+two;
  verbForms.set(stem+'ing',stressed+going(two));
  if (!/^(?:wind|tear)$/.test(word)) verbForms.set(stem+'ed',(past(two)==='ɪd'?stressed:two)+past(two));
}
const verbForm=word=>verbForms.get(word)||'';
const set=text=>new Set(text.split(' '));
const beforeVerb=set("to will would can could shall should may might must do does did don't doesn't didn't won't can't cannot couldn't wouldn't shouldn't i you we they i'll you'll we'll they'll i'd let's please people");
const beforeOther=set("a an the this that these those my your his her its our their no any some every each another one two three of in on for with from by at as into about without very so too more most is are was were be been being how");
const beforeName=set("a an the this these those my your his her its our their me us him them it all some each every what how");
const beforeEnding=set('he she it who which that everyone nobody');
const been=set("have has had i've you've we've they've having was were is are be been being he she widely");
const over=set('yesterday ago last was were had did when once after');
const persons=set('father mother dad mum mom grandfather grandmother grandpa grandma brother sister uncle aunt husband wife son daughter parents family friend friends teacher teachers student students people children man men woman women boy boys girl girls neighbour neighbours everyone everybody nobody somebody villagers farmers workers');
const habits=set('be have live say think go work like love know smoke drink believe belong enjoy hate spend walk come dream');
const particles=set('down in off up out apart around');
function choose(words,i) {
  const {word,stop,name}=words[i], next=stop?'':words[i+1]?.word||'';
  if (word==='polish') return name&&i?'ˈpəʊlɪʃ':'';
  if (!double.has(word)&&word!=='used') return '';
  let at=i-1;
  while (at>0&&/^(?:not|also|never|always|often|then|just|soon|(?!family|only|early|reply|supply|july|italy)\w+ly)$/.test(words[at].word)) at--;
  const past=words[at]&&!words[at].stop?words[at].word:'', after=words[i+2]?.word||'';
  // "He used to sing", "she got used to it", but "a tool used to cut".
  // A name and a person have habits, a tool has none.
  if (word==='used') return next==='to'&&(/^(?:i|you|he|she|it|we|they|that|who|there|not|got|get|getting|never)$/.test(past)||!after||persons.has(past)||habits.has(after)||
    words[at]?.name&&at>=0&&!words[at].stop||/ing$/.test(after)||beforeName.has(after))?'juːst':'juːzd';
  const [one,two,usual]=double.get(word), far=/^(?:sb|sth)$/.test(next)?after:next;
  // An entry such as "object to" or "close down" begins with a verb.
  if (!i&&(/^(?:object|associate|graduate|present|excuse|contrast|protest)$/.test(word)&&/^(?:to|with|from|against|sb|sth)$/.test(next)||word==='close'&&(particles.has(far)||next==='sth'))) return two;
  if (word==='graduate'&&next==='from'&&/[^s]s$/.test(past)) return two;
  if (word==='read') {
    if (been.has(past)) return one;
    // "Tom read" is over, or it would be "reads". With others the sentence tells.
    const open=!past||/^(?:and|i|we|they|who|you|people)$|[^s]s$/.test(past);
    if (open) return i&&words.some(item=>over.has(item.word)||/[a-z]{2}ed$/.test(item.word))?one:two;
    return beforeVerb.has(past)||/^(?:how|or|well)$/.test(past)?two:one;
  }
  if (word==='live') return /^(?:a|the|this|our|was|were|is|are|be|went|go|streamed|with|of)$/.test(past)||/^(?:music|show|shows|performance|performances|concert|concerts|broadcast|images|pictures|interviews|report|reports|television|animals|audience|band|video|stream|coverage|bands|events|theatre|theater|streaming|stream|streams|streamer|streamers|room|rooms)$/.test(next)||/^(?:concert|performance|music|show|match|game|broadcast)$/.test(past)?one:two;
  if (word==='lives') return beforeEnding.has(past)||/^(?:in|on|at|with|near|alone|here|there|next)$/.test(next)&&!/^(?:our|their|your|people's|of|human|the|many|all)$/.test(past)?two:one;
  if (/^(?:up|down|apart|off|around)$/.test(far)&&/^(?:winds?|tears?)$/.test(word)) return two;
  if (word==='tear'&&next==='in') return two;
  if (word==='produce'&&/^(?:to|from|at|in|for|and)$/.test(next)&&!beforeVerb.has(past)) return one;
  if (/^uses?$/.test(word)&&(!next||next==='for'||past&&/^(?:has|is|was|within|with|among)$/.test(next))&&!beforeVerb.has(past)&&!beforeEnding.has(past)) return one;
  if (/^(?:learned|aged|blessed)$/.test(word)) return /^(?:a|the|most|very)$/.test(past)&&!stop?one:two;
  if (beforeVerb.has(past)||word.endsWith('s')&&word!=='progress'&&beforeEnding.has(past)) return two;
  if (beforeOther.has(past)&&!(past==='that'&&usual==='v')||next==='of') return one;
  if (beforeName.has(next)&&(past||i===0)) return two;
  return usual==='n'?one:two;
}

// [{sound, light, stop}], or null when there is nothing to read in it.
async function read(text,find) {
  let line=String(text??'');
  // A headline in capitals is not made of abbreviations.
  if (!/[a-z]/.test(line)&&/\S+\s+\S+\s+\S/.test(line)) line=line.toLowerCase();
  const words=inWords(line).match(/[A-Za-z\u00c0-\u024f][A-Za-z\u00c0-\u024f'-]*|[.,!?;:]+/g)||[], out=[];
  for (const [at,word] of words.entries()) {
    if (/^[.,!?;:]/.test(word)) {
      // "Mr. Smith" does not end there.
      if (out.length&&!(word==='.'&&/^(?:mr|mrs|ms|dr|st)$/.test(out.at(-1).word))) out.at(-1).stop=/[?!]/.exec(word)?.[0]||word[0].replace(':',',').replace(';',',');
      continue;
    }
    const key=word.toLowerCase().replace(/^'+|'+$/g,'');
    if (!key) continue;
    const plainWord=word.replace(/^'+|'+$/g,'');
    // "vitamin A", but "They saw A Tale of Two Cities".
    const letter=plainWord==='A'&&out.length>0&&!out.at(-1).stop&&!/^[A-Z]/.test(words[at+1]||'');
    const sound=letter?letters.get('a'):await wordSound(plainWord,find)||'~'+await unknown(plainWord,find);
    // Some entries give a second reading: "ˈkɒndʌktˌ -dəkt".
    out.push({word:letter||initials(plainWord)?plainWord:key,name:/^[A-Z]/.test(word),sound:sound.replace(/[~/()]/g,'').replace(/(.)[ˌ,]?\s*-.*$/,'$1'),unsure:sound.includes('~'),light:!letter&&!initials(plainWord)&&small.has(key),stop:''});
  }
  if (!out.length) return null;
  if (out.length>1) out.map((_,i)=>choose(out,i)).forEach((sound,i)=>{if (sound) out[i].sound=sound;});
  out.forEach((item,i)=>{
    const next=out[i+1];
    if (next&&!item.stop&&weak.has(item.word)) item.sound=weak.get(item.word);
    if (!next||item.stop) return;
    if (startsOpen.test(next.sound)) {
      if (item.word==='the') item.sound='ði';
      else if (item.word==='to') item.sound='tu';
      // "far away": the r is only heard before a vowel.
      else if (/re?$/.test(item.word)&&endsOpen.test(item.sound)) item.sound+='r';
    }
  });
  return out;
}

const shown=words=>words?.length&&words.length<8&&!words.some(item=>item.unsure)?'/'+words.map(item=>item.sound).join(' ')+'/':'';

// The signs that the voice has learnt, as numbers: a stress stands directly
// before its vowel, and every sign is followed by a pause sign.
const numbers=table("e:61 r:88 a:14 b:15 d:17 f:19 h:20 i:21 j:22 k:23 l:24 m:25 n:26 p:28 s:31 t:32 u:33 v:34 w:35 z:38 æ:39 ð:41 ŋ:44 ɑ:51 ɒ:52 ɔ:54 ə:59 ɜ:62 ɡ:66 ɪ:74 ʃ:96 ʊ:100 ʌ:102 ʒ:108 ˈ:120 ˌ:121 ː:122 θ:126 aɪ:161 aʊ:162 ɔɪ:163 eɪ:164 ,:8 .:10 !:4 ?:13");
const stressed=new RegExp('([ˈˌ])((?:(?!'+vowel+')[^ˈˌ ])*)','g');
// It has learnt "table" and "prism" with a short vowel before the last sound, and
// "near" with the vowel of "happy". Measured against 3000 recordings of the voice.
const consonants='bdfɡkpstvzðʃʒθ';
const learnt=sound=>sound.replace(new RegExp('(['+consonants+'mnŋ])l(?![aeiouæɑɒɔəɜɪʊʌjˈˌ])','g'),'$1əl')
  .replace(/([zð])m(?![aeiouæɑɒɔəɜɪʊʌjˈˌ])/g,'$1əm').replace(new RegExp('(['+consonants+'])n(?![aeiouæɑɒɔəɜɪʊʌjˈˌ])','g'),'$1ən')
  .replace(/hw/g,'w').replace(/(^|[^aeɔ])ɪ(?=[əeæɑɒɔʌ])/g,'$1i');
function signs(words) {
  if (!words?.length) return null;
  const out=[1,0];
  const add=n=>out.push(n,0);
  words.forEach(({sound,light,stop},i)=>{
    if (i) add(3);
    for (let part of learnt(sound).split(' ')) {
      if (!/[ˈˌ]/.test(part)&&!light) part='ˈ'+part;
      for (const [sign] of part.replace(stressed,'$2$1').matchAll(/eə|eɪ|aɪ|aʊ|ɔɪ|./gu)) {
        if (sign==='eə') {add(18);add(59);}
        else if (numbers.has(sign)) add(+numbers.get(sign));
      }
    }
    if (stop) add(+numbers.get(stop));
  });
  if (!words.at(-1).stop) add(10);
  out.push(2);
  return out;
}

module.exports={read,shown,signs,inWords,verbForm};
