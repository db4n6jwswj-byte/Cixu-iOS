'use strict';
const {landmarks}=require('./beijingLandmarks');
const {seasons}=require('./beijingSeasons');
const inkDay={stock:'#fffaf0',ink:'#202e36',secondary:'#566463',seal:'#a43f2b',line:'#d9ceba'};
const inkNight={stock:'#303d4b',ink:'#fffaed',secondary:'#c9d3da',seal:'#ffb193',line:'#536576'};
const plates=[
  {name:'天坛 · 祈年殿',day:['#f3b377','#d6d8be','#a6beb2','#658885','#244f56'],night:['#e6ac78','#475553','#476560','#669189','#accbbd']},
  {name:'琼岛 · 白塔',day:['#e99971','#dee6de','#a1c7cd','#678fa7','#315873'],night:['#e9a185','#40546a','#4d7287','#79a5ba','#bfdadf']},
  {name:'长城 · 敌楼',day:['#f2ad71','#f0d9ac','#d6b18a','#b26f50','#774534'],night:['#f8c07a','#544953','#895b4d','#b57a5c','#edb794']},
  landmarks[1],seasons[0],landmarks[2],seasons[1],landmarks[3],seasons[2],landmarks[0],seasons[3],
];

// Hand-cut silhouettes, with the same registration across paper colours.
// No bitmap assets, additional fonts, remote fetches or per-frame SVG edits.
// The same date and index always show the same stamp. On short study days
// even the first card changes, without needing a separate image preference.
function plateAt(day,n,count){
  const d=new Date(day);
  const serial=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
  return ((serial+n)%count+count)%count;
}

const prints=[[],[]];
function pressPlate(plate,dark){
  const cache=prints[dark?1:0];
  if(!cache[plate]) cache[plate]=cut(plate,dark);
  return cache[plate];
}
function cut(plate,dark) {
  const [sun,fog,far,middle,ink]=plates[plate][dark?'night':'day'];
  const stock=(dark?inkNight:inkDay).stock;
  const path=(color,d)=>'<path fill="'+color+'" d="'+d+'"/>';
  const stroke=(color,d,w=1)=>'<path fill="none" stroke="'+color+'" stroke-width="'+w+'" d="'+d+'"/>';
  const dot=(color,x,y,r)=>'<circle fill="'+color+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const wrap=body=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 190" preserveAspectRatio="xMidYMax meet">'+body+'</svg>';
  if(plates[plate].draw)return wrap(plates[plate].draw({sun,fog,far,middle,ink,stock,dark,path,stroke,dot}));
  const birds=stroke(ink,'M61 42q5 0 8 4q3-6 8-7m7-11q4 0 7 3q2-5 7-6m11 22q3 0 6 3q2-4 6-5',1.3);
  let print=dot(sun,plate===2?103:263,plate===1?55:59,plate===2?32:26)+
    stroke(stock,plate===2?'M57 73H118M94 79h50':'M212 58h52M242 66h70',2)+
    stroke(far,plate===2?'M192 33h53m-28 5h51':'M300 39h31M279 44h39M21 64h92M5 69h75');
  if (plate===0) {
    // Qinian Dian, triple eaves over a three-tiered marble platform.
    print+=birds+
      path(fog,'M0 94L22 83L44 88L82 72L95 74L122 62L165 79L211 63L243 81L279 72L311 81L337 69L360 74V190H0Z')+
      path(far,'M0 103L25 94L60 101L72 93L103 90L146 105L226 100L271 90L301 98L319 91L360 88V190H0Z');
    for(let i=0;i<3;i++){
      const scale=1+i*.24,top=49+i*22;
      print+='<g transform="translate(180 '+top+') scale('+scale+' 1)">'+
        path(ink,i?'M-22 -6Q-32 1 -50 2L-44 6H44L50 2Q32 1 22 -6Z':
          'M0 -29 Q-9 -10 -41 -1L-49 0L-42 5H42L49 0L41 -1Q9 -10 0 -29Z')+
        path(middle,'M-35 5H35V23H-35Z')+stroke(ink,'M-35 5h70M-35 8h70M-34 9v13M34 9v13M0 9v13',1.6)+
        stroke(stock,'M-29 9v13M-18 9v13M-7 9v13M7 9v13M18 9v13M29 9v13')+
        (i===0?stroke(middle,'M-32 -1L-5 -20M-19 -1L-3 -20M19 -1L3 -20M32 -1L5 -20'):'')+'</g>';
    }
    print+=dot(ink,180,19,3.1)+stroke(ink,'M180 13V22')+
      path(ink,'M0 126V112L9 96L12 113L20 88L25 111L31 97L39 115L51 99L62 116L79 91L87 111L104 101L131 119H230L248 102L255 110L266 90L276 112L284 93L296 110L314 97L323 110L330 83L339 103L346 95L360 115V190H0Z')+
      path(fog,'M110 114H250V122H260V129H273V138H87V129H100V122H110Z')+
      stroke(middle,'M104 122H255M95 129H265M88 137H273',1.3)+
      path(stock,'M170 114H190L205 139H155Z')+stroke(far,'M168 119H192M165 124H195M162 129H198M159 134H201')+
      path(middle,'M0 154L91 142H264L360 157V190H0Z')+
      path(ink,'M0 165L116 144H243L360 170V190H0Z')+
      path(far,'M147 139H213L325 190H35Z')+path(fog,'M167 139H193L237 190H123Z')+
      stroke(middle,'M133 146H228M111 155H250M89 166H271M55 181H304');
  } else if (plate===1) {
    print+=birds+path(fog,'M0 101L33 87L65 96L100 83L158 103L218 85L254 92L288 79L331 92L360 86V133H0Z')+
      path(far,'M0 111L85 104L126 98L171 76L205 80L228 97L278 104L360 111V130H0Z')+
      path(middle,'M63 122Q95 89 138 95Q143 84 162 88L187 66L222 83Q244 81 254 103Q276 93 297 122Z')+
      path(ink,'M173 36L187 30L202 36L198 38H176ZM182 39H193V63H182ZM164 91H212V95H164Z')+
      path(dark?ink:stock,'M184 28L187 20L191 28ZM181 41H194L197 60Q216 73 201 83L205 91H170L174 83Q159 73 178 60Z')+
      stroke(middle,'M181 41H194L197 60Q216 73 201 83L205 91H170L174 83Q159 73 178 60Z',1.2)+
      stroke(ink,'M187 18V30M181 42H194M180 46H195M180 50H195M179 54H196M178 58H197M174 82H201M173 86H203M171 89H204')+
      path(ink,'M0 121L9 104L14 112L21 98L30 111Q60 96 76 119L90 114L107 93L116 108L128 87L134 106Q143 97 160 102L175 114L190 95L203 111L216 98L238 112L261 89L269 112Q293 98 302 116L330 99L348 114L360 96V127H0Z')+
      path(far,'M0 128H360V190H0Z')+
      stroke(stock,'M0 132H235M242 132h41M303 132h57M20 138h65M94 138h48M143 135h61M154 139h72M159 143h52M167 150h55M175 154h23M164 160h53M185 165h15M239 146h64M311 146h49M121 158H69M0 167h80M289 175h82M221 182h43M122 180h49',2)+
      path(ink,'M52 154Q81 159 104 153L96 161H62ZM64 153L73 146H91L99 153Z')+
      stroke(middle,'M40 164H105M0 175h61M290 161h33M250 155h90M103 169h15',1.5);
  } else {
    print+=stroke(ink,'M251 18q5 0 8 4q3-6 8-7m15 16q3 0 6 3q2-4 6-5',1.4)+
      path(fog,'M0 86L27 74L65 85L113 60L130 72L167 57L187 71L245 39L286 68L303 56L360 70V190H0Z')+
      path(far,'M0 123L36 96L70 111L119 84L136 92L188 78L236 87L276 74L298 79L347 63L360 71V190H0Z')+
      path(middle,'M0 110L34 119L83 96L125 118L167 102L221 114L311 83L360 80V190H0Z')+
      path(ink,'M0 160Q70 150 95 131Q129 98 185 98Q220 73 265 84Q320 92 360 126V190H0Z')+
      path(far,'M0 98L12 95Q29 104 70 112T147 95Q165 86 236 89L227 99Q164 95 154 105Q115 135 73 125T0 107Z')+
      path(fog,'M0 92Q35 109 72 109T143 91Q172 76 236 83L235 91Q167 83 148 97Q110 123 71 116T0 99Z')+
      path(ink,'M60 112L62 89H58V85L75 80L94 85V89H90L93 114ZM201 92L206 55H202V51L227 44L254 51V55H250L256 96Z')+
      stroke(fog,'M61 89H91M204 55H250M206 78H253M213 62v8M222 62v8M232 62v8M242 62v8M69 94v7M77 94v7M85 94v7',2.4)+
      path(middle,'M227 92L243 93Q276 104 255 118T293 152L295 190H102Q137 142 218 122T227 92Z')+
      stroke(fog,'M225 92Q274 105 211 121T96 190M245 93Q281 104 261 118T315 156L339 190',6)+
      stroke(far,'M222 116H266M198 128H254M161 144H278M128 165H311',1.6);
  }
  return wrap(print);
}


module.exports={plates,inkDay,inkNight,plateAt,pressPlate};
