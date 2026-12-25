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
function themeMotion(t){
  const id=t?.festival?.id;
  const key=id?profiles[id]:t?.scene?.id;
  return recipes[key]||recipes.default;
}
// A contact may animate only while its surface remains reachable. Reduced
// motion keeps stationary feedback rather than replaying a stored transition.
const movingAllowed=(t,active=true)=>!!active&&!t?.lessMotion&&!t?.reader;
module.exports={themeMotion,movingAllowed,recipes};
