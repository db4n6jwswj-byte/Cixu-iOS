'use strict';

// Full dictionary headwords, in translation order. Some phrases have no
// entry in the smaller reverse index. Only match the whole Chinese query.
const expressions = new Map();
for (const [queries, words] of [
  [['你好', '您好', '你们好', '大家好', '你好啊', '你好呀', '哈喽', '哈啰'], ['hello', 'hi']],
  [['嗨', '嗨喽'], ['hi', 'hello', 'hey']],
  [['你好吗', '您好吗', '最近好吗', '最近怎么样'], ['how are you', 'how are you doing']],
  [['早上好', '早安', '上午好'], ['good morning']],
  [['下午好'], ['good afternoon']],
  [['晚上好'], ['good evening']],
  [['晚安'], ['good night', 'goodnight']],
  [['好久不见'], ['long time no see']],
  [['很高兴认识你', '很高兴见到你', '幸会'], ['nice to meet you']],
  [['欢迎'], ['welcome']],
  [['谢谢', '谢谢你', '谢谢您', '感谢', '感谢你', '感谢您'], ['thank you', 'thanks']],
  [['多谢', '非常感谢', '太感谢了'], ['many thanks', 'thank you', 'thanks']],
  [['不客气', '不用谢', '别客气', '不用客气'], ["you're welcome", 'my pleasure', 'no problem']],
  [['对不起', '抱歉', '很抱歉', '不好意思'], ['sorry', 'excuse me']],
  [['打扰一下', '劳驾', '借过', '请问'], ['excuse me']],
  [['请再说一遍', '请再说一次'], ['pardon me']],
  [['没关系', '没事', '不要紧'], ['no worries', 'never mind', 'no problem']],
  [['没问题'], ['no problem']],
  [['当然', '当然可以'], ['of course']],
  [['好的', '好吧'], ['okay', 'all right']],
  [['再见', '再会'], ['goodbye', 'bye', 'see you']],
  [['拜拜', '拜了'], ['bye', 'bye-bye', 'goodbye']],
  [['回头见', '待会见', '一会儿见'], ['see you later', 'see you']],
  [['明天见'], ['see you tomorrow']],
  [['保重', '多保重'], ['take care']],
  [['祝你好运', '祝好运', '好运'], ['good luck']],
  [['祝你愉快', '祝你有美好的一天'], ['have a nice day']],
  [['祝一切顺利', '万事如意'], ['all the best']],
  [['恭喜', '恭喜你', '祝贺你'], ['congratulations']],
  [['新年快乐', '新春快乐'], ['happy new year']],
  [['干得好', '做得好'], ['well done', 'good job']],
  [['加油'], ['come on']],
  [['干杯'], ['cheers']],
  [['玩得开心', '玩得愉快'], ['have fun', 'enjoy yourself']],
  [['别紧张', '放轻松'], ['take it easy']],
  [['慢慢来', '不着急'], ['take your time']],
  [['快点', '赶快'], ['hurry up']],
  [['等一下', '等一等', '稍等', '稍等一下'], ['wait a minute', 'just a moment']],
  [['我爱你'], ['i love you']],
]) {
  for (const query of queries) expressions.set(query, words);
}

function translations(term) {
  return expressions.get(term.replace(/[。！？!?.]+$/, '').trimEnd()) || [];
}

// Keep the other senses, part of speech and technical notes in the source.
// This also applies to short prefix previews and newly saved entries.
function expandGloss(word, meaning) {
  switch (word) {
    case 'hello': return meaning.replace('喂，嘿', '你好，您好，喂，嘿');
    case 'hi': return meaning.replace('喂', '嗨，你好，喂');
    case 'bye': return meaning.replace('再会，回头见', '再见，再会，回头见');
    case 'sorry': return 'interj. 对不起，抱歉，不好意思\n' + meaning;
    case 'thank you': return '谢谢，谢谢你，感谢您';
    case "you're welcome": return '不客气，不用谢';
    case 'good morning': return '早上好，早安，上午好';
    default: return meaning;
  }
}

module.exports = { translations, expandGloss };
