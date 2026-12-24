'use strict';

// Four seasonal plates for the Beijing series. The uninterrupted sky above
// each print is the card stock, so the art also works on the night paper.
function spring({sun,fog,far,middle,ink,stock,dark,path,stroke,dot}) {
  const blush=dark?'#ad697a':'#f6c9ca';
  const petal=dark?'#ffcec8':'#e67883';
  const branch=dark?'#f2c4b5':'#64404a';
  // The TV tower across the lake, with a second skyline broken by water.
  let art=dot(sun,282,66,32)+
    stroke(stock,'M230 55h56M270 60h56M282 81h68',2)+
    stroke(far,'M137 80h67m-27 5h47M260 25h42m-18 4h49')+
    path(fog,'M0 84L26 74L79 83L135 72L169 79L201 74L224 83L271 80L306 71L320 72L360 61V190H0Z')+
    path(far,'M0 105V96H87V83H103V95H129V89H147V100H165V95H190V88H197V78H209V88H217V94H260V85H275V94H298V82H310V93H318V75H325V78H332V89H338V80H360V112H0Z')+
    stroke(ink,'M235 13V39M231 27h8M232 22h6',1.3)+
    path(ink,'M233 29H237L239 44L247 48V52L240 59L241 94L248 107H222L229 94L230 59L223 52V48L231 44Z')+
    stroke(stock,'M224 50h22M228 55h14M235 60v36',1.5)+
    path(middle,'M0 110V92L18 85L35 89L55 82L80 97L120 91L144 100L159 96L173 100L183 92L194 99L212 95L224 101L246 99L257 94L268 97L279 89L292 99L305 94L318 99L336 91L344 95L360 85V110Z')+
    path(ink,'M0 106L57 103L94 99L134 107L225 104L271 108L360 98V114H0Z')+
    path(far,'M0 119H130L102 124H272L215 128H360V190H0Z')+
    stroke(stock,'M0 117H144M190 117H321M208 121H267M219 126H249M202 132H253M224 137H251M230 142H241M125 140H168M271 151H316M332 151H360M53 171H139M157 171H193M228 185H291',2)+
    path(middle,'M0 148L128 157L45 159L227 180L173 182L207 190H0ZM360 162L280 171H322L253 190H360Z')+
    path(ink,'M132 135Q147 140 169 135L163 142H140ZM141 134L145 128H157L162 134Z')+
    stroke(ink,'M125 146h41m4 0h14M130 131l9 7',1.2);
  // A flowering bough advances from the near bank. Each blossom has five
  // notched petals cut out of the same block at different scales.
  art+=path(blush,'M0 30L17 21L30 25L42 17L64 24L69 36L96 25L111 39L129 26L159 35L161 48L139 66L115 62L108 76L69 70L57 91L37 85L18 102L0 98Z')+
    path(branch,'M0 159L31 112L56 71L101 48L148 43L112 51L83 65L119 62L75 72L60 83L44 115L72 106L98 86L78 110L42 125L0 190ZM29 117L25 75L11 59L30 71L37 106ZM66 69L57 44L40 26L63 41L72 65Z');
  const flower='M0 0Q-8 -6 -3 -11L0 -9L3 -11Q8 -6 0 0Q4 -9 10 -6L9 -3L12 -1Q9 5 0 0Q10 1 9 8L6 8L5 11Q-2 10 0 0Q2 10 -5 11L-6 8L-9 8Q-10 1 0 0Q-9 5 -12 -1L-9 -3L-10 -6Q-4 -9 0 0Z';
  for(const [x,y,s,c] of [[18,38,1.5,petal],[46,44,1.1,stock],[51,70,1.5,blush],[78,40,1.3,petal],
    [111,54,1.2,stock],[134,32,1.45,blush],[156,44,1,petal],[178,34,.7,blush],[16,88,1.2,petal],
    [97,88,1,blush],[121,80,.72,petal],[55,27,.68,blush],[17,67,.81,stock]]) {
    art+='<g transform="translate('+x+' '+y+') scale('+s+')">'+path(c,flower)+dot(c===stock?petal:stock,0,0,1.8)+'</g>';
  }
  return art+path(petal,'M171 65q8 -1 9 -7q-8 1 -9 7M120 116q-9 2 -11 -4q7 -1 11 4M183 165q9 -6 14 -1q-8 5 -14 1M84 137q8 0 9 -5q-7 -2 -9 5M277 154q9 -6 14 -1q-8 5 -14 1');
}

function summer({sun,fog,far,middle,ink,stock,dark,path,stroke,dot}) {
  const rose=dark?'#ffafa3':'#c44e63', blush=dark?'#b35c68':'#f59394';
  return dot(sun,88,63,32)+stroke(stock,'M36 51h66M83 57h48M8 79h73',2)+
    stroke(far,'M106 33h70m-59 5h43M202 60h83M221 65h37')+
    path(fog,'M0 90L47 72L84 84L158 67L182 74L222 64L264 83L302 72L360 79V190H0Z')+
    // Distant Drum Tower and the single span of Yinding Bridge.
    path(middle,'M113 90L120 64H167L174 90ZM124 63V46H162V63Z')+
    path(ink,'M112 48L122 45L131 35H155L164 45L174 48L168 51H118ZM105 61L121 58L127 54H159L165 58L181 61L174 65H112Z')+
    stroke(stock,'M130 51v5M139 51v5M147 51v5M156 51v5M123 68h40M126 72v9M134 72v9M143 72v9M152 72v9M160 72v9',1.6)+
    path(middle,'M0 78Q18 56 31 86Q41 68 62 88Q93 71 120 86L144 79L167 85Q181 66 201 84Q216 66 231 85L257 73L289 88L325 62L360 79V105H0Z')+
    path(far,'M0 99L89 103L360 97V190H0Z')+
    path(ink,'M0 100H52Q101 79 149 100H219V106H130C122 89 79 89 71 106H0Z')+
    stroke(ink,'M43 94Q99 69 157 94M56 87v13M70 82v14M85 79v12M101 77v14M117 79v12M133 82v14M147 87v13',1.6)+
    stroke(stock,'M12 108h83M103 108h92M42 114h80M54 119h63M69 124h34M58 131h62M72 137h40M40 150h132M128 156h75M91 165h76M38 177h52',2)+
    stroke(middle,'M2 125h45M148 118h65M90 143h92M85 169h41',1.6)+
    // Reeds, shield-shaped leaves and a lotus breaking the horizon.
    stroke(ink,'M247 190Q237 140 255 85M314 190Q299 140 321 100M155 190Q166 163 177 145',3)+
    path(middle,'M156 126Q197 111 246 134L207 138L248 142Q239 166 191 155Q132 152 156 126ZM0 132Q39 115 73 140L40 144L78 149Q56 170 0 162Z')+
    path(ink,'M269 134Q305 104 360 116V190H212Q212 155 278 156L312 135ZM0 177Q89 145 183 177L132 181L190 190H0Z')+
    stroke(far,'M312 135L360 129M312 135L352 167M312 135L300 180M312 135L272 173M132 181L36 168M132 181L67 189M207 138L168 126M207 138L179 147',1.5)+
    path(rose,'M256 94Q229 93 227 49Q249 54 256 77Q274 43 291 47Q283 88 256 94ZM319 107Q302 95 330 72Q338 102 319 107Z')+
    path(blush,'M257 92Q237 69 260 29Q277 65 257 92ZM254 91Q229 60 207 67Q223 98 254 91ZM258 91Q286 61 307 66Q291 98 258 91Z')+
    path(sun,'M238 85Q257 72 273 85L259 94H253Z')+
    path(rose,'M256 96Q241 88 232 65Q251 72 256 90Q266 71 284 69Q273 91 256 96Z')+
    path(ink,'M305 86L320 102L338 92L318 113Z')+
    stroke(ink,'M193 21L216 36M200 25Q171 24 180 17Q185 15 200 25Q197 12 206 12Q212 15 200 25Z',1.35)+dot(ink,193,21,2);
}

function autumn({sun,fog,far,middle,ink,stock,dark,path,stroke,dot}) {
  const red=dark?'#a45242':'#bf5843', tile=dark?'#dcc59a':'#334d4f';
  let art=dot(fog,188,87,52)+path(fog,'M0 92H360V190H0Z')+
    path(far,'M0 89L67 108L125 90L164 99L194 88L234 97L284 76L360 85V127H0Z')+
    path(red,'M0 79L189 110H228L360 73V147L214 125H165L0 146Z')+
    path(tile,'M0 69L188 106H221L360 64V75L224 113H185L0 83Z')+
    stroke(stock,'M0 76L187 110H221L360 70M0 135L169 123M232 124L360 137',2)+
    path(sun,'M0 144L178 121H222L360 144V190H0Z')+
    path(fog,'M12 190L185 122H213L348 190Z')+
    path(far,'M0 153L123 135L194 132L148 139L69 150L218 145L360 162V169L193 150L33 160L186 165L268 158L360 173V184L262 166L182 170L0 168Z');
  // Avenue of ginkgos, with tapering depth towards the park wall.
  for(const side of [1,-1]){
    art+=side===1?'<g>':'<g transform="translate(360 0) scale(-1 1)">';
    art+=path(ink,'M147 128L150 87L141 63L154 84L165 64L156 91L157 128ZM119 133L124 82L103 45L129 77L142 52L131 88L132 133ZM82 141L89 80L55 38L93 67L115 43L100 77L101 141ZM15 158L29 68L0 36L39 54L73 29L50 72L46 157Z')+
      stroke(middle,'M40 79L34 147M96 89L91 133M128 92L126 126',2)+
      path(far,'M0 25L36 14L67 25L98 18L108 34L144 41L151 63L171 61L179 85L165 93L144 86L119 93L110 75L83 84L66 65L32 81L0 69Z')+
      path(sun,'M0 37L31 18L53 33L79 27L100 41L120 40L135 60L162 56L156 70L138 76L113 58L99 68L87 52L65 64L46 55L23 67L0 60Z')+
      path(middle,'M0 48L16 36L45 42L23 49L22 60ZM75 32L98 27L112 44L91 43ZM142 73L159 67L167 80L149 81Z')+
      path(ink,'M0 154L22 146L39 152L71 150L42 158L0 165ZM72 141L99 136L120 140L74 144Z')+'</g>';
  }
  // A cyclist crosses the last patch of light.
  for(const x of [177,210])art+=dot(ink,x,139,11)+dot(fog,x,139,9);
  art+=stroke(ink,'M177 139L186 125L193 139ZM193 139L204 124H186L183 120H178M210 139L201 117H207',1.7)+
    dot(ink,198,100,4.5)+path(ink,'M198 108L204 116L195 116L189 121L197 127L193 137H190L192 129L181 122L183 116L192 105Z')+
    stroke(ink,'M195 109L201 116H207M185 121L181 133H186',2.5);
  // Wind-borne fans are cut into the negative space between the crowns.
  const fan='M0 0L-8 -8Q-5 -12 -2 -12L0 -8L1 -13Q7 -12 9 -8L1 0L1 5H0Z';
  for(const [x,y,r,c] of [[145,40,-45,middle],[180,63,27,sun],[221,43,48,far],[60,117,36,sun],
    [129,111,-28,sun],[257,103,40,far],[331,128,66,sun],[64,183,68,middle],[242,179,-35,middle]]) {
    art+='<g transform="translate('+x+' '+y+') rotate('+r+')">'+path(c,fan)+'</g>';
  }
  return art;
}

function winter({sun,fog,far,middle,ink,stock,dark,path,stroke,dot}) {
  const snow=dark?'#d4e6e9':stock, door=dark?'#793f43':'#99433c';
  let art=dot(sun,243,57,28)+stroke(stock,'M199 47h47M226 52h81',2)+
    path(fog,'M0 81L109 47L161 76L204 69L237 90L288 66L360 70V190H0Z')+
    // Snow caps on receding rooftops and a bare persimmon tree.
    stroke(middle,'M312 111L303 67L271 43L252 38M292 58L287 34L270 20M302 68L326 45L338 21M319 51L350 45M287 34L293 17M280 50L250 55',2)+
    dot(sun,266,46,3)+dot(sun,343,52,4)+dot(sun,351,51,3)+dot(sun,290,26,3)+
    path(far,'M127 101L150 88H215L235 98L252 87H285L317 115V151H127Z')+
    path(middle,'M132 111L149 87H216L239 110ZM220 110L246 83H296L317 110Z')+
    stroke(snow,'M141 92H220M239 91H305M136 112H296',4)+
    path(ink,'M0 131H360V190H0Z')+
    path(fog,'M0 167L204 131H247L360 169V190H0Z')+
    path(snow,'M218 134H249L315 165L279 163L345 190H16L108 171L88 165Z')+
    path(far,'M360 68L251 112V136L360 168Z')+
    path(ink,'M360 62L248 106L245 115L360 81Z')+
    stroke(snow,'M249 108L360 66M253 135L360 162',4)+
    path(middle,'M0 51L196 100V136L0 174Z')+
    path(ink,'M0 48L79 31L102 61L209 98L197 105L0 72Z')+
    path(snow,'M0 43L75 23L107 59L208 93L203 98L0 55Z')+
    path(dark?far:fog,'M75 23L107 59L208 93L104 65ZM0 43L75 23L0 48Z')+
    stroke(dark?stock:far,'M13 53L68 31M39 56L72 34M69 59L76 36M90 62L83 42',1.25)+
    path(ink,'M18 157V63L114 78V143Z')+
    path(door,'M29 76L104 85V143L29 155Z')+
    stroke(ink,'M69 80V150M30 90L101 96M29 141L103 131',2)+
    dot(sun,58,114,5)+dot(sun,80,113,5)+dot(door,58,114,3)+dot(door,80,113,3)+
    path(far,'M14 158L119 141L124 147L17 169L6 166Z')+
    stroke(snow,'M11 159L117 141M1 170L125 146',3)+
    stroke(ink,'M126 102L190 106M133 110L178 111M127 129L170 124M278 120L355 112M300 129L360 130',1)+
    // A ridged red lantern hangs from the gate beam.
    stroke(ink,'M139 66V85M128 82h22',3)+
    path(sun,'M130 83C110 88 111 111 130 116H148C166 110 167 89 148 83ZM136 117H142L144 132H134Z')+
    stroke(door,'M135 84Q119 99 135 115M143 84Q159 99 143 115M139 84V115M129 117h20',1.7)+
    stroke(middle,'M226 143l4 1M216 149l6 2M203 159l8 2M181 167l11 3M157 182l15 4',2.4);
  for(const [x,y,r] of [[8,20,2],[128,42,2.5],[187,19,2],[214,42,1.5],[240,25,2],[298,59,2],
    [157,71,2],[211,92,2],[52,82,1.5],[177,119,2.5],[27,131,3],[310,137,2],[344,96,2.5],[254,113,1.5]]) {
    art+=dot(!dark&&y<65?far:snow,x,y,r);
  }
  return art;
}

const seasons=[
  {name:'玉渊潭 · 春樱',day:['#f5ac78','#dee1dc','#abc9cd','#659198','#344b62'],night:['#edac83','#414f60','#4d6c7d','#78a5ad','#c0d6d4'],draw:spring},
  {name:'什刹海 · 荷风',day:['#f9bd77','#dce5cd','#aed4bd','#4b9c87','#155959'],night:['#ffc789','#3c535b','#3a696b','#59988a','#a5d9bc'],draw:summer},
  {name:'地坛 · 银杏',day:['#ffcb47','#f7e4ad','#e9ab3d','#be752a','#563e33'],night:['#efb449','#584655','#aa6135','#ffdc8f','#efd3a9'],draw:autumn},
  {name:'胡同 · 初雪',day:['#f87d4d','#dce7ea','#a1bdce','#6687a0','#334f6b'],night:['#ff915e','#445a74','#506d8b','#7595af','#a4bdcc'],draw:winter},
];
module.exports={seasons};
