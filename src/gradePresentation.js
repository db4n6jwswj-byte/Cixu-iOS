'use strict';
// Display the actual persisted score, even after switching back to simple
// mode. Do not collapse Hard/Easy into Good or omit a historical label.
const labels=Object.freeze({0:'熟词',1:'不认识',2:'有点难',3:'认识',4:'很轻松'});
const gradeLabel=grade=>labels[grade]??'评分';
function gradeOptions(detailed,selected){
  return (detailed||selected===2||selected===4?[1,2,3,4]:[1,3]).map(id=>({id,title:gradeLabel(id)}));
}
function mayMarkFamiliar(item){return item?.practice!==true;}
module.exports={labels,gradeLabel,gradeOptions,mayMarkFamiliar};
