'use strict';

// The marked span is what gets hidden, including any inflection.
const pages={
  valentine:[
    ['enclose','v.','随信附上','She {enclosed} a rose petal in the letter.','她随信附上了一瓣玫瑰。'],
    ['hesitate','v.','犹豫','I {hesitated} over the first line.','写第一行时，我犹豫了。'],
    ['confession','n.','表白','His {confession} took just three words.','他只用了三个字就表白了。'],
    ['anonymous','adj.','匿名的','The card was {anonymous}, but I knew the hand.','卡片没署名，我却认得那笔迹。'],
    ['fragrance','n.','芳香','The envelope still held a faint {fragrance}.','信封里还留着一缕淡香。'],
    ['cherish','v.','珍爱','She {cherished} even his unfinished letters.','连他没写完的信，她也珍藏着。'],
  ],
  women:[
    ['orbit','n.','轨道','Her capsule slipped into {orbit}.','她乘坐的飞船顺利入轨。'],
    ['pioneer','n.','先驱','A {pioneer} in space, she trained the next crew.','作为航天先驱，她培训了下一批乘员。'],
    ['altitude','n.','高度','She checked her {altitude} before descent.','下降前，她核对了飞行高度。'],
    ['adjust','v.','调整','She {adjusted} the angle of the solar panel.','她调整了太阳能板的角度。'],
    ['horizon','n.','地平线','The {horizon} curved beneath her feet.','脚下的地平线弯成一道弧。'],
    ['transmit','v.','传送','She {transmitted} a photo of Earth to her class.','她给班上的学生传了一张地球照片。'],
  ],
  mother:[
    ['blossom','v.','开花','The first carnations {blossomed} in May.','第一批康乃馨在五月开了。'],
    ['delicate','adj.','娇嫩的','She cupped the {delicate} petals in her palm.','她把娇嫩的花瓣拢在掌心。'],
    ['bouquet','n.','花束','I tucked her note inside the {bouquet}.','我把给她的字条塞进花束里。'],
    ['trim','v.','修剪','Mum {trimmed} each stem at an angle.','妈妈斜着剪短了每根花茎。'],
    ['tender','adj.','温柔的','Her touch was as {tender} as I remembered.','她的轻抚和记忆里一样温柔。'],
    ['affection','n.','爱意','She showed her {affection} in small ways.','她用细微的举动表达爱意。'],
  ],
  father:[
    ['navigate','v.','驾驶船只穿过','Dad {navigated} the narrow channel.','爸爸驾船驶过狭窄的水道。'],
    ['anchor','n.','锚','We dropped {anchor} near the lighthouse.','我们在灯塔附近抛了锚。'],
    ['steady','v.','稳住','He {steadied} the boat as I stepped aboard.','我上船时，他稳住了船身。'],
    ['tension','n.','拉力','I felt the {tension} in the rope ease.','我感觉绳上的拉力小了。'],
    ['current','n.','水流','A strong {current} swept us past the pier.','一股急流把我们冲过了码头。'],
    ['reassure','v.','使安心','His calm voice {reassured} me in the fog.','雾里，他平静的声音让我安心。'],
  ],
  halloween:[
    ['carve','v.','雕刻','We {carved} a grin into the pumpkin.','我们在南瓜上刻了个大笑脸。'],
    ['disguise','n.','伪装','My dog saw through my {disguise}.','我的狗识破了我的伪装。'],
    ['peculiar','adj.','奇怪的','A {peculiar} sound came from the tower.','塔里传来一种怪声。'],
    ['creak','v.','吱呀作响','The rusty gate {creaked} open.','生锈的大门吱呀一声开了。'],
    ['vanish','v.','消失','A shadow {vanished} behind the curtains.','一个黑影消失在窗帘后。'],
    ['relief','n.','如释重负','I sighed with {relief}. It was only a cat.','我松了口气。原来是一只猫。'],
  ],
  easter:[
    ['conceal','v.','藏起','Tall grass {concealed} a bright blue egg.','高草丛里藏着一枚亮蓝色的蛋。'],
    ['scatter','v.','撒开','We {scattered} painted eggs across the lawn.','我们把彩蛋撒在草坪各处。'],
    ['inspect','v.','仔细查看','She {inspected} every patch of grass.','她仔细查看了每一块草地。'],
    ['suspicious','adj.','可疑的','That lump under the blanket looks {suspicious}.','毯子下鼓起的那一块很可疑。'],
    ['detect','v.','察觉','I {detected} a slight rustle in the hedge.','我听见树篱里有轻微的沙沙声。'],
    ['triumph','n.','胜利','He held up the last egg in {triumph}.','他得意地举起了最后一枚彩蛋。'],
  ],
  thanks:[
    ['abundant','adj.','丰盛的','An {abundant} harvest filled both barns.','丰收的粮食装满了两座谷仓。'],
    ['surplus','n.','余粮','We shared the {surplus} with our neighbours.','我们把余粮分给了邻居。'],
    ['contribute','v.','贡献','Every guest {contributed} a dish.','每位客人都带来一道菜。'],
    ['portion','n.','一份','We saved a {portion} for the late guest.','我们给迟到的客人留了一份。'],
    ['gratitude','n.','感激','She raised her glass in {gratitude}.','她举杯致谢。'],
    ['savour','v.','细细品味','We {savoured} the last slice of apple pie.','我们细细品尝最后一块苹果派。'],
  ],
};
const titles={
  valentine:'花瓣信封',women:'轨道日志',mother:'温室花语',father:'航海手记',
  halloween:'古堡奇遇',easter:'寻蛋线索',thanks:'谷仓餐桌',
};
module.exports={pages,titles};
