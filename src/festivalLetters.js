'use strict';

// Braces mark the actual form in the sentence. Inflections need not be
// guessed at runtime, and hiding a word also hides its inflected spelling.
const pages={
  spring:[
    ['reunion','n.','团聚','Our family {reunion} lasted until dawn.','一家人欢聚到天亮。'],
    ['threshold','n.','门槛','Red slippers lay on the {threshold}.','一双红拖鞋搁在门槛上。'],
    ['linger','v.','久久不散','The scent of ginger {lingered} in the hall.','姜香在厅里久久不散。'],
    ['prosperity','n.','兴旺','The fish stands for {prosperity}.','鱼象征着富足兴旺。'],
    ['embrace','v.','拥抱','She {embraced} her son at the station.','她在车站拥抱了儿子。'],
    ['anticipation','n.','期待','We held our breath in {anticipation}.','我们屏住呼吸，满怀期待。'],
  ],
  dragon:[
    ['rhythm','n.','节奏','Eight paddles found a common {rhythm}.','八支桨渐渐划出了同一个节拍。'],
    ['wake','n.','尾波','Foam swirled in the boat’s {wake}.','泡沫在船尾的波浪里打转。'],
    ['surge','v.','猛冲','At the last beat, the boat {surged} ahead.','最后一声鼓响，龙舟猛冲向前。'],
    ['momentum','n.','势头','We gained {momentum} after the bend.','驶过河湾后，我们势头渐盛。'],
    ['rival','n.','对手','Our {rivals} were a stroke ahead.','对手领先我们一桨。'],
    ['narrow','adj.','微弱的','We won by a {narrow} margin.','我们以微弱优势获胜。'],
  ],
  moon:[
    ['reflection','n.','倒影','A fish broke the moon’s {reflection}.','一尾鱼搅碎了月亮的倒影。'],
    ['drift','v.','飘落','Golden blossoms {drift} onto the tiles.','金色的花瓣飘落在瓦片上。'],
    ['glimpse','n.','一瞥','I caught a {glimpse} of the moon.','我瞥见了一轮明月。'],
    ['faint','adj.','淡淡的','A {faint} scent rose from the tea.','茶里飘起一缕淡淡的清香。'],
    ['emerge','v.','显现','The moon {emerged} from the clouds.','月亮从云层后露了出来。'],
    ['distant','adj.','遥远的','We share the moon from {distant} shores.','相隔遥远的两岸，共赏一轮月。'],
  ],
  christmas:[
    ['glow','n.','柔光','A warm {glow} filled the window.','窗里透出一片暖光。'],
    ['trace','n.','痕迹','Snow hid every {trace} of our visit.','雪盖住了我们来过的所有痕迹。'],
    ['flicker','v.','闪烁','Tiny lights {flicker} in the branches.','枝丫间，点点灯火忽明忽暗。'],
    ['shelter','n.','庇护','We found {shelter} beneath a pine.','我们在松树下找到了避风处。'],
    ['muffle','v.','使声变轻','Snow {muffled} the sound of our steps.','积雪让脚步声变得轻柔。'],
    ['deliver','v.','投递','Her letter was {delivered} on the 24th.','她的信在二十四日送到了。'],
  ],
};
const titles={spring:'灯下家书',dragon:'竞渡手记',moon:'月下拾句',christmas:'雪夜邮局'};

for(const collection of [require('./tradLetters'),require('./civicLetters'),require('./worldLetters')]){
  Object.assign(pages,collection.pages);
  Object.assign(titles,collection.titles);
}

// A newly opened set starts at the first word. Only an explicit turn wraps.
function getLetter(id,at=0,hidden=false,translated=true){
  const group=pages[id];
  const total=group.length;
  const index=((at%total)+total)%total;
  const [word,pos,meaning,marked,zh]=group[index];
  const [before,form,after]=marked.split(/[{}]/);
  const highlight=hidden?'____':form;
  return {title:titles[id],index,total,word:hidden?'____':word,pos,meaning:translated?meaning:'',
    before,highlight,after,sentence:before+highlight+after,translation:translated?zh:''};
}
// A browse card is always built from the complete original letter, never
// from translated/hidden presentation state. It shares the formal study path
// with today's recommendation, without inventing a dictionary pronunciation.
function letterStudyCard(id,at=0){
  if(!Object.hasOwn(pages,id)||!Number.isSafeInteger(at))return null;
  const page=getLetter(id,at,false,true);
  return {word:page.word,meaning:page.pos+' '+page.meaning,phonetic:'',example:page.sentence,
    examples:[{en:page.sentence,zh:page.translation,usage:'',source:{title:'词序 · '+page.title}}]};
}
// Recommend only from this theme's curated six words. No random fallback
// or new tracking events. Opening freezes this choice; all pages still wrap.
function preferredThemeLetter(id,state){
  if(!Object.hasOwn(pages,id)||!Array.isArray(state?.cards))return 0;
  const {existingWord,exampleDeck,spellingKey}=require('./exampleWords');
  const {status}=require('./learningIndex');
  const deck=exampleDeck(state.homeDeck),learned=new Set(state.cards.filter(card=>status(card)!=='new').map(card=>spellingKey(card.word)));
  let fallback=-1,priority=-1;
  for(let i=0;i<pages[id].length;i++){
    const word=pages[id][i][0];if(learned.has(spellingKey(word)))continue;
    const kept=existingWord(state.cards,word,word,deck);
    if(!kept)return i;
    if(status(kept)!=='new')continue;
    if(kept.priorityAt!=null){if(priority<0)priority=i;continue;}
    if(kept.deck===deck||!state.homeDeck)return i;
    if(fallback<0)fallback=i;
  }
  return fallback>=0?fallback:priority>=0?priority:0;
}
module.exports={getLetter,letterStudyCard,preferredThemeLetter};
