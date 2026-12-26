const {test}=require('node:test');
const assert=require('node:assert/strict');
const {widgetLink}=require('../src/widgetLinks');
test('widgets may navigate to approved destinations and literal word IDs',()=>{
  for (const type of ['study','stats','library','daily','missed','learn','review'])
    assert.deepEqual(widgetLink('cixu-community://widget/'+type),{type});
  for (const id of ['book-00000011','自选 &/?#=+%','ABC-123'])
    assert.deepEqual(widgetLink('cixu-community://widget/word?id='+encodeURIComponent(id)),{type:'word',id});
  for (const url of [null,'https://widget/stats','cixu-community://widget/delete','cixu-community://widget/word?id=%',
    'cixu-community://widget/word?id=abc&grade=3','cixu-community://widget/word?id=','cixu-community://widget/word?id=%00',
    'cixu-community://widget/word?id='+'x'.repeat(257),'cixu-community://widget/study?deck=abc'])
    assert.equal(widgetLink(url),null);
});
