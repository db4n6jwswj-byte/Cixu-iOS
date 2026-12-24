'use strict';

// Separate blocks of ink for the two paper stocks. Repeated details are cut
// into a single path per colour so dragging the deck has very little to mount.
function bridge({sun,fog,far,middle,ink,stock,dark,path,stroke,dot}) {
  // The seventeen spans get progressively wider towards the crown. Leave
  // the pier faces square at the waterline, then break up the reflections.
  const widths=[10,10,12,14,17,19,23,27,32,27,23,19,17,14,12,10,10];
  const top=x=>Math.round(102-23*Math.cos((x-180)*Math.PI/296));
  let x=32,arches='',shadows='',rail='',posts='',glints='';
  for (const w of widths) {
    const a=x+2,b=x+w-2,c=x+w/2,h=116-top(c)-6;
    arches+='M'+a+' 121V116a'+(w/2-2)+' '+h+' 0 0 1 '+(b-a)+' 0V121Z';
    shadows+='M'+a+' 121v3a'+(w/2-2)+' '+h+' 0 0 0 '+(b-a)+' 0v-3Z';
    rail+='M'+x+' '+(top(x)-1)+'L'+c+' '+(top(c)-1)+'L'+(x+w)+' '+(top(x+w)-1);
    for(const p of [x,c])posts+='M'+p+' '+(top(p)-5)+'v7';
    glints+='M'+a+' '+(119-h/2)+'v-2';
    x+=w;
  }
  const span='M17 106Q48 103 88 89Q180 60 272 89Q312 103 343 106V120H17Z';
  const light=dark?sun:stock;
  return dot(sun,237,58,36)+stroke(stock,'M192 52h40M217 55h42M252 68h39',1.7)+
    stroke(far,'M30 48h67M69 44h54M273 30h37M283 34h49')+
    stroke(ink,'M80 36q5 0 8 4q3-7 9-7m5-10q4 0 6 3q3-5 7-5m5 19q4 0 6 3q2-4 7-4',1.3)+
    path(fog,'M0 84L37 70L47 74L81 56L137 78L180 64L258 84L304 62L320 68L360 54V120H0Z')+
    path(far,'M0 83L32 91L73 74L123 94L177 85L198 89L221 82L255 95L317 79L360 91V132H0Z')+
    path(fog,'M0 120H360V190H0Z')+
    path(far,'M17 120H343V134Q310 135 271 151Q180 180 89 151Q50 135 17 134Z')+
    path(fog,shadows)+
    path(ink,span)+path(dark?fog:sun,arches)+stroke(light,glints,1.4)+
    stroke(middle,rail,2)+stroke(ink,posts+'M328 97v7',1.6)+
    stroke(middle,'M0 119H360M4 137h60M320 133h40M67 155h30M120 167h80M212 162h50',2)+
    stroke(stock,'M22 121h321M0 128h75M88 128h48M166 126h42M215 131h96M99 135h61M128 140h69M235 142h58M35 147h108M154 153h62M305 151h55M105 175h101M245 170h53M4 171h53',2)+
    stroke(sun,'M206 124h59M232 129h18M214 134h46M220 139h43M229 145h21M208 152h47M214 160h56M226 168h20M214 178h39',2.5)+
    path(ink,'M0 121V93L8 103L14 76L19 102L25 89L30 110L37 113L46 121ZM318 121L330 105L334 91L337 105L345 80L351 104L360 98V121Z')+
    path(ink,'M50 150Q80 156 124 150L115 158H61ZM68 145L78 137H99L110 145Z')+
    stroke(ink,'M73 144v10M104 144v10M79 144v9M96 144v9M60 148l-23 12',1.6)+
    stroke(middle,'M46 161h72M72 165h29M79 171h21',1.5)+
    path(ink,'M263 190L290 180Q306 159 310 159L301 177L310 174L323 142L320 170Q332 154 346 151L332 168L360 155V190ZM0 175L27 170L13 179L49 190H0Z');
}

function turret({sun,fog,far,middle,ink,stock,dark,path,stroke,dot}) {
  const gold=dark?'#ffcd87':'#d89436';
  const brick=dark?'#9f5a55':'#b45339';
  const roof='M0 -15C-16 -4 -37 1 -56 -3L-47 5H47L56 -3C37 1 16 -4 0 -15Z';
  const eave=(x,y,scale)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+
    path(ink,roof)+path(gold,'M0 -17Q-30 1 -56 -4L-50 0H50L56 -4Q30 1 0 -17Z')+
    stroke(stock,'M-49 1H49M-37 -2L-21 -6M37 -2L21 -6',1.2)+'</g>';
  return dot(sun,103,67,29)+stroke(stock,'M65 65h48M99 69h46',2)+
    stroke(far,'M38 79h59M113 50h41M300 48h60M286 53h44')+
    path(fog,'M0 91L32 86L71 96L107 89L157 99L283 89L335 75L360 79V146H0Z')+
    path(far,'M0 111L37 98L67 108L81 99L96 103L119 95L154 105L221 92L296 96L331 80L360 98V146H0Z')+
    path(middle,'M0 113L20 104L37 111L48 87L60 107L66 98L78 109L87 94L101 112L130 102L147 115L279 108L301 78L307 100L315 87L329 108L340 83L346 98L360 78V138H0Z')+
    path(brick,'M0 117L218 97L360 114V137H0Z')+
    path(ink,'M0 117L218 95L360 113V117L218 102L0 120ZM0 134H360V142H0Z')+
    path(brick,'M185 115V69H195V47H212V34H244V47H261V69H271V115Z')+
    path(ink,'M190 91H266V114H190ZM201 56H255V74H201ZM214 36H242V51H214Z')+
    stroke(gold,'M194 91v22M205 91v22M217 91v22M229 91v22M241 91v22M253 91v22M265 91v22M207 52v20M218 52v19M238 52v19M249 52v19M221 38v11M235 38v11',2)+
    stroke(ink,'M228 10v13M213 14h30M193 33h70M181 54h94',2)+dot(gold,228,12,2.5)+
    eave(228,30,.49)+eave(228,49,.82)+eave(228,72,1.12)+
    path(brick,'M199 93V79L228 58L257 79V93Z')+
    path(ink,'M205 89L228 64L251 89ZM207 91h42v24h-42Z')+
    stroke(gold,'M214 92v21M226 92v21M231 92v21M243 92v21M210 85l18-21 18 21',2)+
    eave(228,87,1.29)+
    path(brick,'M157 137L161 112H295L299 137Z')+
    path(stock,'M158 109H298V115H158Z')+
    stroke(ink,'M157 109H299M159 116H298M152 135H304M149 138H307',2)+
    path(far,'M0 141H360V190H0Z')+
    path(middle,'M146 141H311L301 154L261 157L280 162L232 167L255 172L212 179L225 168L177 162L202 157L155 154Z')+
    stroke(fog,'M5 145h167M184 145h117M248 150h90M98 154h106M190 159h90M52 164h178M255 169h105M12 176h65M215 184h85',2)+
    stroke(sun,'M71 146h60M88 151h50M69 156h46M90 163h39M74 171h51M92 181h31',2.5)+
    path(ink,'M0 15Q34 23 58 13L41 24L76 20Q41 35 23 31L0 50ZM0 161L36 177L26 176L81 190H0Z')+
    stroke(ink,'M13 26q24 26 8 92M36 25q21 17 1 74M54 24q18 22-1 55M69 22q14 13 6 30',1.35)+
    path(ink,'M25 46Q41 57 31 74ZM25 64Q9 75 15 90ZM26 78Q38 89 24 107ZM44 50Q29 57 35 71ZM44 63Q53 79 41 88ZM62 42Q47 48 52 60ZM60 51Q72 67 56 76ZM76 29Q85 30 88 45Z');
}

function skyline({sun,fog,far,middle,ink,stock,dark,path,stroke,dot}) {
  let windows='',grid='',lit='';
  for(let i=0;i<7;i++) {
    const x=8+i*51,y=98-(i*23)%35;
    const w=22+(i*7)%14;
    grid+='M'+x+' 155V'+y+'h'+w+'V155Z';
    for(let j=0;j<7;j++)windows+='M'+(x+4)+' '+(y+7*j+5)+'h'+(w-8);
  }
  for(let i=0;i<18;i++)lit+='M'+(193-(i-6)**2*.06)+' '+(28+i*6)+'h'+(10+(i-6)**2*.12);
  return dot(sun,114,71,41)+stroke(stock,'M55 48h63M94 53h72M125 69h54',2)+
    stroke(far,'M0 32h46M26 36h42M247 28h84M287 33h73M242 39h44')+
    path(fog,'M0 88H31V73H48V103H76V98H97V81H134V64H161V81H181V98H211V90H253V76H267V87H310V80H336V96H360V167H0Z')+
    path(far,grid)+stroke(fog,windows,2)+
    path(middle,'M0 145V77H23V145ZM108 145V70L134 60V145ZM138 145V52H164V145ZM219 145V77H244V145ZM329 145V55H354V145Z')+
    stroke(far,'M8 77v65M14 77v65M115 70v69M124 67v70M143 54v85M150 54v85M157 54v85M335 57v80M343 57v80M349 57v80',2)+
    path(ink,'M173 145Q193 61 180 21L199 12L216 21Q205 64 225 145Z')+
    path(middle,'M200 17L213 22Q202 70 222 144H200Z')+
    stroke(sun,lit,1.4)+stroke(fog,'M178 142Q196 60 184 23L199 16L216 24M199 16V139',1.5)+
    path(ink,'M20 143L38 72L94 59L110 143H88L76 83L56 89L43 143Z')+
    path(middle,'M28 142L43 75L61 71L39 142ZM71 68L90 64L104 142H94L82 79H69Z')+
    stroke(fog,'M28 123l19 8-12-25 19 8-13-26 18 8M85 89l11 9-7 10 11 10-6 8 11 9M42 74l11 9 9-13 11 9 7-12 9 7')+
    path(ink,'M244 145V98H267V145ZM273 145V54L289 44L308 54V145ZM313 145V71H324V145Z')+
    stroke(far,'M278 55v85M284 51v89M290 47v93M296 52v88M302 54v86M317 74v60',1.55)+
    stroke(sun,'M7 93h11M7 99h11M9 118h8M117 86h6M115 91h13M143 65h17M143 75h10M149 98h9M227 91h13M248 105h15M248 110h9M290 71h8M278 92h12M290 106h13M335 70h10M341 81h8',2)+
    path(ink,'M0 123L47 134L105 128L181 139L250 132L300 138L360 118V190H0Z')+
    path(middle,'M0 134Q81 156 204 146T360 130V142Q206 173 0 154Z')+
    stroke(fog,'M0 136Q91 159 212 148T360 132',1.5)+
    path(dark?fog:far,'M0 152Q161 179 360 143V156Q226 186 0 166Z')+
    path(dark?stock:middle,'M0 155Q135 178 360 145V153Q215 183 0 162Z')+
    stroke(sun,'M19 159Q123 174 236 161M274 158L343 149M165 168L251 163',2)+
    path(far,'M0 190V174Q78 189 237 178T360 163V190Z')+
    path(middle,'M0 190V182Q165 199 360 170V190Z');
}

function pavilion({sun,fog,far,middle,ink,stock,dark,path,stroke,dot}) {
  const red=dark?'#de8361':'#ab5838';
  const gold=dark?'#ffd590':'#e2a13e';
  let tower='',roof='',trees='',facades='',doors='';
  for(let i=0;i<3;i++){
    const y=39+20*i,w=26+4*i;
    tower+='<g transform="translate(138 '+y+') scale('+(w/30)+' 1)">'+
      path(red,'M-23 0H23V25H-23Z')+
      path(ink,'M-20 4H20V16H-20Z')+
      stroke(stock,'M-16 4v12M-9 4v12M0 4v12M9 4v12M16 4v12',1.5)+
      stroke(gold,'M-25 17H25M-22 20H22',2)+
      path(ink,'M-17 -9Q-25 -1 -40 -3L-33 3H33L40 -3Q25 -1 17 -9Z')+
      path(gold,i?'M-20 -6Q-26 -2 -40 -4L-34 -1H34L40 -4Q26 -2 20 -6Z':
        'M0 -21Q-17 -3 -40 -4L-34 -1H34L40 -4Q17 -3 0 -21Z')+'</g>';
  }
  for(const [x,y] of [[39,125],[67,114],[171,117],[219,130],[287,141]]){
    roof+='M'+x+' '+y+'l8 -7h20l8 7Z';
    facades+='M'+(x+5)+' '+y+'h26v9h-26Z';
    for(let i=0;i<4;i++)doors+='M'+(x+10+5*i)+' '+(y+2)+'v6';
  }
  for(let i=0;i<16;i++) {
    const x=i*23,y=154-Math.round(Math.sin(i/5)*24)-i*13%11;
    trees+='M'+(x-15)+' '+y+'q-2 -13 9 -13q9 -17 18 0q12 2 8 16v22h-35Z';
  }
  return dot(sun,266,51,26)+stroke(stock,'M238 57h49M253 61h54',2)+
    stroke(far,'M0 51h44M30 46h45M217 31h36M299 78h61M313 73h38')+
    stroke(ink,'M193 48q6-1 10 4q3-6 9-7m3 18q4 0 8 3q2-5 7-5',1.4)+
    path(fog,'M0 81L24 72L45 82L91 66L147 84L218 75L235 83L274 65L315 84L355 69L360 70V175H0Z')+
    path(far,'M0 106L43 96L73 98L102 81L184 97L232 90L288 102L325 88L360 98V172H0Z')+
    path(middle,'M0 126Q77 120 88 89L116 91L141 76L175 94L197 85L226 113L245 107L295 130L360 116V180H0Z')+
    path(ink,trees)+path(red,roof)+path(fog,facades)+stroke(middle,doors,2.5)+
    stroke(ink,'M138 11V25',2)+dot(gold,138,14,3)+tower+
    path(stock,'M97 101H179V108H97Z')+
    path(red,'M97 108H179L188 144H88Z')+
    path(fog,'M121 122H155L163 146H113ZM86 144H190V149H86Z')+
    stroke(middle,'M97 106H179M120 125H156M119 129H157M118 133H158M116 138H160',1.75)+
    stroke(gold,'M102 111H174M101 116H175',2)+
    path(middle,'M0 134Q36 113 63 144L73 118L84 138L96 123L104 152H185L201 127L208 143Q255 135 271 157L335 128L360 130V168H0Z')+
    path(ink,'M0 145L45 153L89 147L114 160L174 156L190 148L222 156L269 144L311 153L360 135V165H0Z')+
    path(far,'M0 165H360V190H0Z')+
    stroke(fog,'M0 168h113M137 168h159M310 168h50M110 173h58M97 178h51M20 179h43M63 185h54M198 177h39M297 182h63',2)+
    path(ink,'M226 171Q254 176 282 171L276 178H234ZM236 170L245 163H264L273 170Z')+
    stroke(middle,'M221 181h69M250 186h27',1.6);
}

const landmarks=[
  {name:'颐和园 · 十七孔桥',day:['#f4b560','#e3e8d5','#adccc2','#709a91','#28555b'],night:['#ffc880','#405966','#4f747f','#7ca9aa','#cde5d9'],draw:bridge},
  {name:'故宫 · 角楼',day:['#f6b880','#dcded1','#aecac3','#708f8c','#413e42'],night:['#ed9f72','#3d5162','#597583','#79959c','#e3d2b3'],draw:turret},
  {name:'国贸 · 天际线',day:['#f7af7a','#e0e2e7','#aabad1','#667e9e','#2d445f'],night:['#ffbe7a','#484f71','#586f93','#7394b4','#c3dcee'],draw:skyline},
  {name:'颐和园 · 佛香阁',day:['#f7c36d','#dbe2cb','#afc5a9','#659382','#25504d'],night:['#f6b976','#465967','#507470','#76a090','#c4dcb9'],draw:pavilion},
];

module.exports={landmarks};
