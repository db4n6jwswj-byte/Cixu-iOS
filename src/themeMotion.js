'use strict';
const {profiles}=require('./festivalEditions');

// Short, bounded interaction timings and stepped reflection placement derived
// from the shipped edition profiles. No independent artwork or audio tracks.
const recipes=Object.freeze({
  default:Object.freeze({press:64,release:172,progress:198,finish:300,shift:8,facet:'trailing'}),
  scroll:Object.freeze({press:72,release:190,progress:220,finish:318,shift:9,facet:'leading'}),
  current:Object.freeze({press:62,release:164,progress:184,finish:296,shift:8,facet:'flow'}),
  orbit:Object.freeze({press:80,release:202,progress:240,finish:332,shift:6,facet:'center'}),
  post:Object.freeze({press:76,release:198,progress:214,finish:314,shift:6,facet:'trailing'}),
  table:Object.freeze({press:68,release:178,progress:206,finish:304,shift:7,facet:'leading'}),
  ticker:Object.freeze({press:58,release:158,progress:168,finish:282,shift:6,facet:'flow'}),
  desk:Object.freeze({press:66,release:172,progress:192,finish:292,shift:7,facet:'trailing'}),
  verdantia:Object.freeze({press:70,release:192,progress:218,finish:320,shift:8,facet:'leading'}),
  radio:Object.freeze({press:58,release:156,progress:178,finish:288,shift:7,facet:'flow'}),
  stars:Object.freeze({press:80,release:208,progress:232,finish:334,shift:6,facet:'center'}),
  press:Object.freeze({press:74,release:170,progress:190,finish:306,shift:6,facet:'trailing'}),
  cape:Object.freeze({press:78,release:200,progress:230,finish:328,shift:8,facet:'flow'}),
  folio:Object.freeze({press:68,release:184,progress:212,finish:310,shift:7,facet:'leading'}),
});
// Each existing festival actor informs its own small interaction rhythm.
// Reuse the seven layout families but do not make all holidays feel identical.
// [existing actor, press ms, return ms, progress ms, completion ms, cue weight]
const festivalRhythm=Object.freeze({
  spring:['blossom',73,192,222,318,.95],dragon:['fly',62,161,184,296,.98],
  moon:['carp',81,208,238,334,.86],christmas:['fox',77,202,216,316,.91],
  newyear:['skiff',59,161,170,285,.90],laba:['wisp',78,201,218,318,.82],
  kitchen:['lantern',72,186,211,312,.90],eve:['wisp',70,183,209,305,.84],
  lantern:['lantern',74,193,224,322,.96],valentine:['blossom',69,181,198,302,.79],
  women:['satellite',61,164,174,288,.87],arbor:['butterfly',67,176,204,306,.94],
  qingming:['skiff',64,168,191,300,.78],easter:['butterfly',71,182,211,309,.97],
  labor:['skiff',60,159,181,292,.92],youth:['plane',75,191,209,310,.96],
  mother:['butterfly',68,179,200,301,.82],children:['balloon',79,199,234,330,1],
  father:['skiff',65,170,193,298,.83],qixi:['comet',82,209,242,338,.92],
  teachers:['leaf',66,174,196,294,.89],national:['lantern',71,187,215,314,.93],
  double9:['leaf',76,196,229,324,.80],halloween:['bat',57,154,166,280,1],
  thanks:['leaf',72,188,214,311,.85],solstice:['wisp',80,210,225,330,.77],
});
const festivalRecipes=Object.freeze(Object.fromEntries(Object.entries(festivalRhythm).map(([id,[actor,press,release,progress,finish,cue]])=>[
  id,Object.freeze({...recipes[profiles[id]],actor,press,release,progress,finish,cue})
])));
const sceneActors=Object.freeze({verdantia:'city-cascade-tram',radio:'airwaves',stars:'star-tracks',press:'type-proof',cape:'lighthouse',folio:'botanical-plate'});
const sceneRecipes=Object.freeze(Object.fromEntries(Object.entries(sceneActors).map(([id,actor])=>[id,Object.freeze({...recipes[id],actor,cue:.9})])));
function themeMotion(t){
  const id=t?.festival?.id;
  return (id?festivalRecipes[id]:sceneRecipes[t?.scene?.id])||recipes.default;
}
// A contact may animate only while its surface remains reachable. Reduced
// motion keeps stationary feedback rather than replaying a stored transition.
const movingAllowed=(t,active=true)=>!!active&&!t?.lessMotion&&!t?.reader;
module.exports={themeMotion,movingAllowed,recipes,festivalRecipes,sceneRecipes};
