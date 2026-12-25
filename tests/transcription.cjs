'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const {gunzipSync}=require('node:zlib');
const Module=require('node:module');
const {cardPhonetic,ipa}=require('../src/ipa');

const db=new DatabaseSync(require.resolve('../assets/dictionary.db'),{readOnly:true});
const manifest=JSON.parse(db.prepare('SELECT manifest FROM catalog').get().manifest);
const load=Module._load;
Module._load=function(request,...rest) {
  if (request==='./meaning') return {nearest:null};
  if (request==='./dictionaryDb') return {openDictionary:async()=>({manifest,
    read:async name=>JSON.parse(gunzipSync(db.prepare('SELECT payload FROM pages WHERE name = ?').get(name).payload).toString('utf8')),
    all:async(sql,values)=>db.prepare(sql).all(...values)})};
  return load.call(this,request,...rest);
};
const {search,lookup,notebookEntry,phonetic,reading,soundsAlike}=require('../src/dictionary');
Module._load=load;
const {read,shown,signs,inWords}=require('../src/transcription');

test('nearly every word of the search has a clean transcription',()=>{
  const wanted=new Set(db.prepare("SELECT word FROM words WHERE word NOT LIKE '% %'").all().map(row=>row.word.toLowerCase()));
  const found=new Map();
  let broken=0;
  for (const {payload} of db.prepare("SELECT payload FROM pages WHERE name LIKE 'e%'").all()) {
    for (const [word,raw] of JSON.parse(gunzipSync(payload).toString('utf8'))) {
      if (!raw) continue;
      const text=ipa(raw.replace('~','/'));
      if (raw[0]!=='~'&&!/^\/[ˈˌbdefhijklmnprstuvwzæðŋɑɒɔəɜɡɪʃʊʌʒθaː -]+\/$/.test(text)) broken++;
      if (raw[0]!=='~') found.set(word.toLowerCase(),text);
    }
  }
  const without=[...wanted].filter(word=>!found.has(word));
  assert.ok(broken<5,broken+' transcriptions have other signs');
  assert.ok(without.length<wanted.size*.025,without.length+' of '+wanted.size);
  for (const [word,text] of [['girlfriend','ˈɡɜːlfrend'],['online','ɒnˈlaɪn'],['permanently','ˈpɜːmənəntli'],['passengers','ˈpæsɪndʒəz'],['schedule','ˈʃedjuːl'],['rizz','rɪz']]) {
    assert.equal(found.get(word),'/'+text+'/');
  }
});

test('the words of the high-school list look like all others',()=>{
  const {cards}=require('../src/readingBook');
  const other=cards.filter(card=>cardPhonetic(card)!==card.phonetic.trim());
  assert.ok(other.length>700,other.length+' words');
  // Another letter, or a consonant that belongs behind the stress.
  const left=cards.filter(card=>/[ɹɛɐɚ]|^\/[^ˈˌaeiouæɑɒɔəɜɪʊʌ/]+[ˈˌ][aeiouæɑɒɔəɜɪʊʌ]/.test(cardPhonetic(card)));
  assert.deepEqual(left.map(card=>card.word),[]);
  for (const [word,text] of [['workshop','ˈwɜːkʃɒp'],['strip','strɪp'],['restore','rɪˈstɔː'],['consumer','kənˈsjuːmə'],['inevitable','ɪnˈevɪtəbəl'],['disorder','dɪsˈɔːdə']])
    assert.equal(cardPhonetic(cards.find(card=>card.word===word)),'/'+text+'/');
  assert.equal(cardPhonetic({word:'zzyzxq',phonetic:' /ɹˈɛd/ '}),'/ɹˈɛd/');
  assert.equal(cardPhonetic({word:'strip'}),'');
});

test('a phrase shows how it is read, an uncertain guess does not',async()=>{
  for (const [asked,text] of [['lie in','laɪ ɪn'],['Lies in','laɪ ɪn'],['spill the tea','spɪl ðə tiː'],['in the end','ɪn ði end'],["what's up",'wɒts ʌp'],['cut me some slack','kʌt ˈsʌmbədi səm slæk']]) {
    const [first]=await search(asked);
    assert.equal(first.phonetic,'/'+text+'/',asked);
  }
  assert.equal(await phonetic('look for'),'/lʊk fɔː/');
  assert.equal(await phonetic('far enough'),'/fɑːr ɪˈnʌf/');
  assert.equal(await phonetic('zzyzxq'),'');
  const unsure=JSON.parse(gunzipSync(db.prepare("SELECT payload FROM pages WHERE name = 'e0100'").get().payload)).find(row=>row[1][0]==='~')[0];
  assert.match(await reading(unsure),/^~/);
  assert.equal((await lookup(unsure)).phonetic,'');
  assert.equal(await phonetic(unsure),'');
  assert.ok(signs(await read(unsure,reading)));
  assert.equal((await notebookEntry({word:'spill the tea',dictionary:true})).phonetic,'/spɪl ðə tiː/');
});

test('sentences are read the way they are spoken',async()=>{
  assert.equal(inWords('It cost $3.50 in 2015, about 12% more.').replace(/\s+/g,' '),'It cost three dollars fifty in twenty fifteen, about twelve percent more.');
  assert.equal(inWords('the 21st, 7:30, 1,250 and 1905').replace(/\s+/g,' ').trim(),'the twenty first, seven thirty, one thousand two hundred and fifty and nineteen oh five');
  assert.equal(inWords('$1 and £2.5 million').replace(/\s+/g,' ').trim(),'one dollar and two point five million pounds');
  assert.equal(inWords('in the 1990s').replace(/\s+/g,' ').trim(),'in the nineteen nineties');
  const say=async text=>(await read(text,reading)).map(word=>word.sound+word.stop).join(' ');
  assert.equal(await say('I have a lot of apples.'),'aɪ həv ə lɒt əv ˈæplz.');
  assert.equal(await say('Mr. Smith is here, isn\u2019t he?'),'ˈmɪstə smɪθ ɪz hɪə, ˈɪznt hi?');
  assert.equal(await say("The dog's owner slayed it"),'ðə dɒɡz ˈəʊnə sleɪd ɪt');
  // A name that nobody knows is guessed for the voice, but not shown.
  assert.equal(await say('Siminoff was here'),'siːmˈiːnɒf wəz hɪə');
  assert.equal(shown(await read('Siminoff',reading)),'');
  assert.equal(await read('……',reading),null);
  assert.equal(await say('The US gave us US$30 at 9 a.m.'),'ðə juː ˈes ɡeɪv əs juː ˈes ˈθɜːti ˈdɒləz ət naɪn ˌeɪˈem');
  assert.equal(await say('Elizabeth II after World War II'),'ɪˈlɪzəbəθ ðə ˈsekənd ˈɑːftə wɜːld wɔː tuː');
  const text=shown(await read('look after',reading));
  assert.equal(text,'/lʊk ˈɑːftə/');
});

test('the signs for the voice are those that it has learnt',()=>{
  // Taken from the table of the model, with a pause sign after each one.
  assert.deepEqual(signs([{sound:'ˈteɪbl',light:false,stop:''}]),[1,0,32,0,120,0,164,0,15,0,59,0,24,0,10,0,2]);
  // A single syllable is stressed too, unless it is a small word.
  assert.deepEqual(signs([{sound:'ðə',light:true,stop:''},{sound:'kæt',light:false,stop:'?'}]),[1,0,41,0,59,0,3,0,23,0,120,0,39,0,32,0,13,0,2]);
  assert.equal(signs(null),null);
});

test('another word with the same sound is told from a mistake',async()=>{
  const {cards}=require('../src/readingBook');
  const card=word=>cards.find(item=>item.word===word)||{word,phonetic:''};
  for (const [typed,word] of [['pier','peer'],['vain','vein'],['Troop','troupe'],['descent','dissent'],['site','sight'],
    ['principal','principle'],['stationery','stationary'],['whether','weather'],['right','write']]) {
    assert.equal(await soundsAlike(typed,card(word)),true,typed+' '+word);
  }
  for (const [typed,word] of [['per','peer'],['tendancy','tendency'],['asdfgh','tendency'],['quiet','quite'],['','tendency'],['/','tendency']]) {
    assert.equal(await soundsAlike(typed,card(word)),false,typed+' '+word);
  }
  // Two readings, each of them is right.
  assert.equal(await soundsAlike('patent',card('patent')),true);
});

test('no word list shows a j where the sound of "down" or "good" belongs',async()=>{
  const {deckCards}=require('../src/dictionary');
  for (const [word,own,wanted] of [['innovative','/ˈɪnəjveɪtɪv/','/ˈɪnəʊveɪtɪv/'],['goodwill','/ɡjdˈwɪl/','/ɡʊdˈwɪl/'],['popularise','/ˈpɒpjjləraɪz/','/ˈpɒpjʊləraɪz/'],
    ['few','/fjuː/','/fjuː/'],['renewable','/rɪˈnjʊ(ː)əbl/','/rɪˈnjʊ(ː)əbl/']]) assert.equal(cardPhonetic({word,phonetic:own}),wanted);
  for (const id of ['gaokao','ielts','toefl','gre','tem8']) {
    for (const card of await deckCards(id)) assert.doesNotMatch(cardPhonetic(card),/j(?![ˈˌ(]*[aeiouæɑɒɔəɜɪʊʌ])/,id+' '+card.word);
  }
});

test('a word with two readings is read by what stands beside it',async()=>{
  const sound=async(text,word)=>(await read(text,reading)).filter(item=>item.word===word).map(item=>item.sound).join(' ');
  for (const [word,...rows] of [
    ['read',['She had read it twice.','red'],['Tom read the letter aloud.','red'],['I want to read it.','riːd'],['Read the text.','riːd'],['I read an interesting book yesterday.','red']],
    ['record',['They record the footsteps.','rɪˈkɔːd'],['He broke the record.','ˈrekɔːd']],
    ['use',['You can use a compass.','juːz'],['The use of video is new.','juːs']],
    ['used',['He used to sing.','juːst'],['A tool used to cut wood.','juːzd']],
    ['live',['People live here.','lɪv'],['We heard live music.','laɪv']],
    ['close',['Please close the door.','kləʊz'],['It is close to home.','kləʊs']],
    ['present',['He gave her a present.','ˈprezənt'],['They will present the results.','prɪˈzent']],
    ['separate',['They sleep in separate rooms.','ˈsepərət'],['We must separate them.','ˈsepəreɪt']],
    ['learned',['The family learned to talk.','lɜːnd']],
  ]) for (const [text,wanted] of rows) assert.equal(await sound(text,word),wanted,text);
});

test('the voice of the phone can read every word and example of the app',async()=>{
  const book=require('../src/readingBook'),{examples}=require('../src/dictionary');
  const {initialState}=require('../src/model');
  const texts=new Set(book.cards.map(card=>card.word));
  for (const card of initialState().cards) for (const row of examples(card)) texts.add(row.en);
  assert.ok(texts.size>7000,texts.size+' texts');
  for (const text of texts) {
    const list=signs(await read(text,reading));
    assert.ok(list?.length>5&&list.length<=1500,text);
  }
});

test('mistakes of the sources are corrected wherever a word is shown or read',async()=>{
  const {corrected}=require('../src/ipa');
  for (const [word,text] of corrected) {
    assert.match(text,/^\/[ˈˌa-zæɑɒɔəɜʌɪʊʃʒθðŋɡː]+\/$/,word);
    assert.equal(cardPhonetic({word,phonetic:'/x/'}),text);
    assert.equal('/'+await reading(word)+'/',text);
  }
  assert.equal((await lookup('empathy')).phonetic,'/ˈempəθi/');
});

test('forms of a verb are read like the verb and dance has the vowel of father',async()=>{
  for (const [word,sound] of [['presented','prɪˈzentɪd'],['objecting','əbˈdʒektɪŋ'],['rebelled','rɪˈbeld'],['closed','kləʊzd'],['housing','ˈhaʊzɪŋ'],
    ['dance','dɑːns'],['handicraft','ˈhændɪkrɑːft'],['grassland','ˈɡrɑːslænd'],['chores','ˈtʃɔːz'],['checkpoints','ˈtʃekpɔɪnts'],['BMI','ˌbiːemˈaɪ']]) {
    assert.equal(await reading(word),sound,word);
    assert.equal((await lookup(word)).phonetic,'/'+sound+'/',word);
  }
  assert.equal(cardPhonetic({word:'dance',phonetic:'/dæns/'}),'/dɑːns/');
  assert.equal(cardPhonetic({word:'draft',phonetic:'/dræft/ · /drɑːft/'}),'/dræft/ · /drɑːft/');
});

test('abbreviations, units and signs are spoken as people say them',async()=>{
  const plain=text=>inWords(text).replace(/\s+/g,' ').trim();
  for (const [text,wanted] of [['It weighs 2.5kg.','It weighs two point five kilograms.'],['a 3.5mm jack','a three point five millimetre jack'],['a 4g network','a four G network'],
    ['It costs $3.5bn.','It costs three point five billion dollars.'],['$0.99','ninety nine cents'],['in the 2000s','in the two thousands'],['1½ hours','one and a half hours'],['½ cup','half cup'],
    ['It is -5 there','It is minus five there'],['pages 5-6','pages five - six'],['World War I began','World War one began'],['10:00 a.m. today','ten a-m today'],['the 1st and 3rd','the first and third']])
    assert.equal(plain(text),wanted,text);
  const say=async text=>(await read(text,reading)).map(word=>word.sound+word.stop).join(' ');
  for (const [text,wanted] of [['He lives in the U.S. now.','hi lɪvz ɪn ðə juː ˈes naʊ.'],['Vitamin A is good.','ˈvaɪtəmɪn eɪ ɪz ɡʊd.'],['She works in IT.','ʃi wɜːks ɪn aɪ ˈtiː.'],
    ['IT IS GOOD NEWS','ɪt ɪz ɡʊd njuːz'],['e.g. a dog','fər ɪɡˈzɑːmpl ə dɒɡ']]) assert.equal(await say(text),wanted,text);
});

test('an entry that begins with a verb, and habits, are read as such',async()=>{
  const sound=async(text,word)=>(await read(text,reading)).filter(item=>item.word===word).map(item=>item.sound).join(' ');
  for (const [text,word,wanted] of [['object to','object','əbˈdʒekt'],['close down','close','kləʊz'],['close to','close','kləʊs'],['associate with','associate','əˈsəʊʃɪeɪt'],['wind sth up','wind','waɪnd'],
    ['Students graduate from here.','graduate','ˈɡrædʒueɪt'],['a graduate from Oxford','graduate','ˈɡrædʒuət'],['live streaming','live','laɪv'],['My father used to smoke.','used','juːst'],
    ['Tom used to eat meat.','used','juːst'],['be used to','used','juːst'],['Its use within the city grew.','use','juːs']]) assert.equal(await sound(text,word),wanted,text);
});
