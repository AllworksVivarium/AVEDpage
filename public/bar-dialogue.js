/* Shared dialogue defaults for browser and server. */
(function(root){
const waterFirst=['很好。我也是在酒吧从不喝酒的类型。','多喝热水。','多喝冷水。','多喝开水。','多喝冰水。','多喝水。','这杯免费。','喝水也算来过酒吧了。','请允许我为您隆重介绍今晚专属于您的特调——风味纯粹、后劲为零的：水。','隆重登场。成分：水。产地：Sloper。','大师之作。请勿摇晃，直接咽下。','已为您郑重取出。祝您今晚成功解渴。','本店销量最稳定、投诉率最低的传奇单品。','不需要摇晃，不需要装饰，甚至不需要我调酒。'];
const waterCount=count=>[`第${count}瓶。`,`好的，第${count}瓶。`,`嗯。第${count}瓶。`];
const waterSecondToTenth=['水。','看来今天是补水日。','很高兴您热爱喝水。','同样的配方，同样的分寸。很高兴本店的招牌水准始终如一。','请吧，酒吧里最健康的人。','水。喝。','还想喝吗？'];
const waterAfterTenth=count=>['您的水，一如既往。','您可以站到我这里来。这里有水龙头。','请允许我再次……算了，这是水。','我已经放弃思考了。','祝您身体健康。真的。','塑料瓶回收箱在门口。不能卖钱。','您自己数着点。','蒋正一会为您鼓掌的。','恭喜，您马上就能和自来水厂签合同了。','顺便一提，厕所出门右转。','谢谢您照顾我这种懒得调酒的员工。',`第${count}瓶。需要我给您鼓个掌吗？`,'继续，我看您什么时候能喝饱。','您知道饮用水过多也会导致水中蠧吗？','Sloper 改行做水厂了。','很高兴您依然保持着对 H₂O 如此纯粹且毫无动摇的忠诚。','要不要我直接搬一箱过来？','本店最忠实的饮水机用户。'];
const duyiWaterLines={first:waterFirst,secondToTenth:waterSecondToTenth,afterTenth:waterAfterTenth,count:waterCount};

const duyiLines={
 containmentGreetings:['哦，是你。一位一如既往“普通”的客人。','是你啊。','我已经收到你要来访的信息了。','想破坏的话请便，请选择我不在值班的班次。这样大家都会轻松一点。','Sloper原则上只欢迎普通员工，遗憾的是我没有原则。','*叹气*为什么不是蔣正一值班……','等我下班了，你想把万业携生掀了都行。','你想知道Sloper的监控死角吗？在那里做什么都没人能追责，有一位匿名顾客很乐意告诉你哦。当然，不是我。','欢迎光临。热烈祝贺您在万业携生最尊重收容物之人的当班时刻进入Sloper。'],
 cup:['想喝什么？','喝点什么？','请点单吧。','点吧。'],
 regular:name=>[`不出所料。${name}。`,`${name}。嗯，很好。`,`我猜到了，你会点${name}。`],
 containmentRegular:name=>[`不出所料。${name}。`,`${name}。嗯，很好。`,`我猜到了，你会点${name}。`],
 purchase:name=>[`您的${name}，殿下。`,`${name}。`,`${name}已送达。`,'这杯是你的。','久等。虽然说也没有很久。'],
 purchaseAlcohol:['这杯应该不错。虽然我自己一次也没尝过。'],
 purchaseCocktail:name=>[`您的${name}按配方调好了。至于好不好喝，就看您自己的口味了。`],
 same:['又是它。看来相处得不错。','你的选择很稳定。'],
 newDrink:['今天换口味了？','哦。全新选择。'],
 soft:['我全力支持在酒吧只喝无酒精饮料的行为。','终于有人和我站在一边了。请慢用。','明智的选择。'],
 work:['今天要加班？','请。看起来像工作日的味道。','啊，工作日的味道。祝您摄取的咖啡因能成功战胜生理极限，也祝您的部长能看到这份感天动地的付出。'],
 milk:['要加热吗？','要放糖吗？','真的要在酒吧喝牛奶吗？好吧。'],
 milkNight:['您的晚安牛奶。晚安的部分需要您的配合。'],
 finished:['感觉如何？','看来这杯还算合你胃口。'],
 three:['多喝点。','已经第三杯了。告诉你一声。'],
 five:['你很渴吗？','Sloper什么时候开的竞速喝酒项目？','这个速度，我的冰有点白放了。','……你是在刷某种我没有见过的指标吗？','喝慢点。万一您真在吧台上喝出点什么需要写进事故报告的状况，我可还要花五分钟假装很震惊呢。'],
 rapidOrder:['如果您只是想通过清空余额来证明自己对万业携生货币体系的信任，其实直接转到我账上会更高效一点。','行吧。上一杯还没动呢。','收藏家？','上一杯的冰块算是白死了。','这也算一种消费方式。','嘴唇是忘记怎么用了吗？','看来您只是喜欢听我接单的声音。','既然上一杯被您冷落得如此彻底，那这杯新来的大概也已经预见了自己的命运。请吧，祝您的新欢和旧爱在吧台上和平共处。'],
 bottledBeer:['哦。对瓶吹。','狂放的喝法。','豪迈的喝法。','省了一个需要洗的杯子。谢谢您体谅我的工作量。','您如此果断地摒弃了所有毫无必要、纯属自我感动的人类社交礼仪，直接以最原始的方式完成液体摄入行为，这种返璞归真的效率确实令人肃然起敬。'],
 rankFirst:['榜首换人了。恭喜。我原本以为这种毫无意义的战斗还会再持续一阵子。','恭喜登顶。用这么多酒精堆出来的第一名，含金量虽然约等于零，但胜在足够直观，非常符合人类对“毫无意义的成就感”的朴素追求。','哦，榜单第一。您真是 Sloper 不可多得的忠实客户，如果Sloper能够评选VIC客户，我一定第一个投您一票。'],
 waterExtra:['真是了不起的克制力。在琳琅满目的酒单面前，您毫不犹豫地选择了最不需要我动用任何职业技能的那一项，谢谢您体谅我的工作量。真心的。'],
 ten:['*看了看空杯，又看了看你*','*沉默着把所有鸡尾酒都调了一遍*','你赢了。无论你在和什么比赛，你都赢了。','*默默把你的杯子换成了更大的*'],
 repeatNone:['你在和某个不存在的人拼酒吗？'],
 repeatRival:name=>[`你在和${name}拼酒吗？`,`${name}知道这场比赛已经开始了吗？`],
 head:['我脸上有酒单？','别碰。'],
 headRepeat:['我头上没有按钮。','……唉。'],
 headFour:['我要上报工伤。'],
 headSix:['再继续碰我，就要开始收费了。'],
 arms:['……','袖子弄皱了。','……请和调酒师保持适当的社交距离。'],
 armsFour:['有什么事直接说。'],
 armsSix:['再继续碰我，就要开始收费了。'],
 body:[],
 bodyFour:[],
 bodySix:[],
 paidTouch:['啊，真荣幸，我的存在居然能让您如此爱不释手。','感谢您为 Sloper 的营业额做出的微薄贡献，您每一次充满好奇心的点击，都在让Sloper离发得出工资又近了一小步。','您的手指看起来很有主见，完全不受理智约束；既然这么喜欢按，不如顺便把本月的服务费也一并结清吧。','看来您今天心情很不错，连“挨骂并付钱”这种小众癖好都愿意大方买单了。','真是难得，在万业携生这种地方，居然还有人愿意为毫无实质回报的触碰持续投资，建议申报年度最佳慈善家。','如果您觉得这笔钱花得冤枉，欢迎去投诉我——顺便一提，Sloper乃至整个万业携生的投诉中心也是我在受理。','很遗憾，这笔钱不会进我的口袋。Sloper连发薪水都靠画饼，您这算是替公司做公益了。','您这是在给我的下一次复活提前攒香火钱吗？那我可就心安理得地收下了。','您可以继续，还有很多账户上都有负债。等您把余额点空，我大概会勉强给您一个“非常感动”的眼神。','金钱的声音。'],
 song:['真是豪掷千金啊。','有品。'],
 album:['很多人认为这首专辑的很多歌都像鬼叫，但我认为它自有一番风味，您觉得呢？','您听不下去可以点播别的歌曲的。这张专辑就是为此而生的。']
};

const bartenderProfiles={
 'jiang-zhengyi':{
  id:'jiang-zhengyi',name:'蔣正一',image:'/assets/bar/bartender-jiang-zhengyi.0e3e4e58e564.webp',
  lines:{
   water:['多喝水。很好。','嗯，很好。','只喝水也不错。','喝什么都很好。'],
   repeatWater:['嗯，很好。多喝水总是没错的。','又是一瓶？你今天的水分摄入大概已经达标了。','……我开始怀疑你是不是来这里批发货源的。','矿泉水要多少有多少，不过别喝太快了。','看着你一直喝水，我竟然觉得值班也没那么难熬了。','很好，保持这个习惯。如果所有人都能像你一样省心就好了。','……你干脆拿一箱带走吧。','看来你确实很渴。慢点喝。'],
   same:drink=>[`又是${drink}。你确实挺专一的。`,'连着两杯一样的。如果是水，我没意见；如果是酒，我建议你适可而止。','（默默拿出一样的杯子）你的点单还真是省心。','知道了，老样子。慢点喝。'],
   rapidOrder:['杯子还没捂热呢，又来一杯？','就算你点的是水，也不带这么灌的。'],
   rapidOrder20:['……等一下，你刚才那杯呢？'],
   threeFinished:['你已经连续喝了三杯了。适可而止。再这么喝下去，我要开始限制你的点单权限了。','你这是把 Sloper 当成水龙头了吗？','（把你的杯子往回拽了半寸）……歇五分钟，行吗？','如果你是因为心情不好才这么喝，你可以去找个人聊聊，而不是折腾你的胃。我记得医疗部门有提供心理咨询服务。','（叹气）我真的不想在这里写什么“顾客饮用过量导致身体不适”的事故报告。','你要是再点第四杯，我就给你端一杯温开水，什么都不加。'],
   soft:drink=>['糖分稍微有点高，不过总比酒精强多了。喝吧。',`${drink}。是个比酒精健康的选择。`],
   energy:['能量饮料？不错，补充点维生素和膳食纤维。'],
   milk:['如果我是这间酒吧的老板，也许会把酒单全换成各种口味的牛奶。','温的还是冷的？我的建议是喝温的，适口又不会流失太多蛋白质。','……（微微点头）看来你很清楚什么对身体好。','补补钙。不错。'],
   coffee:['咖啡因摄入过量可不好，请注意不要过度饮用。','苦吗？慊苦的话不必强撑，给你方糖块。','你看起来很需要这个。','……又是加班吗？拿去吧，喝完记得多喝白水。'],
   cup:['慢慢看吧。','我的建议是喝点酒之外的。','拿不定主意就问我，虽然我的建议大概率只有“健康饮品”。','现在只差一点健康的内容物了。'],
   containmentCup:['……只拿个空杯子，你想干什么？','……别在那磨蹭，点单，或者离开。'],
   finished:['喝完了？杯子放这就行。','怎么样，还合胃口吗？','还要再来点什么吗？我个人推荐矿泉水。','休息够了就早点回去吧，别熬太晚。','空了。如果你打算点下一杯，记得看看是不是该喝点水了。','挺好，没浪费。','需要帮你续杯白开水吗？免费。','喝完了可以在这里坐着歇歇，聊聊天，听听歌。没有人会催你走。'],
   containmentFinished:['喝完了就别占着位置。','……还要什么？','……干净了。'],
   song:['换这首歌？品味还行。','（抬头看了一眼点歌机）……这首啊。','可以，这首歌适合现在这个时间点。','这首歌不错，比刚才那首吵闹的强多了。','你今天心情不错？'],
   containmentSong:['……难听。','换一首。','（冷冷盯着点歌屏幕）……你的音乐品味和你一样让人难以理解。','选完就离远点。'],
   touchFirst:['别碰我。'],
   touchRepeat:['……想死吗。','……请和我保持适当的社交距离。','你的手是没地方放了吗？'],
   touchMany:['你是哪个部门的？员工编号给我。','……..？……我会联系你的部长。'],
   regular:drink=>[`${drink}？看来我猜的不错？好了，喝吧。`,`老样子？${drink}。`],
   containmentRegular:drink=>['……',`……${drink}，喝吧。`],
   containmentGreetings:['……我会多留意你的。','……哦。是你。','……喝点什么？','……酒单在这。','我记得我今天的工作排班可以转给德兰·瓦尔……算了，说吧，要什么。']
  }
 },
 'waer':{
  id:'waer',name:'德兰·瓦尔',image:'/assets/bar/bartender-waer.dee22925baf3.webp',
  lines:{
   water:['每天多喝水！不错不错！','天呐，你居然在一堆美味中选择了一瓶矿泉水！究竟是内心的坚守还是见底的钱包使你做下如此选择？','只喝水吗？要不要我送你杯可乐？','每天～🎵多喝～一杯水🎵🌹健康🎤生活🎸every day💗记得～多尿尿～🎼🎹❤️‍🔥'],
   repeatWater:['哇哦……又是矿泉水！你今天的水分摄入直接满分啦！','*唱起来* 每天～🎵多喝～水💧健康生活✨不掉队🎶再来一～瓶～🎙️','你该不会是想把 Sloper 的矿泉水库存全部搬空吧？某人又要头疼补货了哈哈哈！'],
   soft:['吨吨吨～汽水就要冰的才爽嘛！','不喝酒的话，果汁确实最棒了！*竖起大拇指*'],
   milk:['牛奶？诶，你待会儿是不是要回去睡大觉了？真羡慕……*眼巴巴*','喝牛奶时间～要帮你加热一下吗？'],
   rapidOrder:['诶诶诶？！等一下，刚才那杯呢？这是什么空间魔法吗？','哇！这是我见过的最快的干杯速度～也就是说，一口没喝也算干杯呢。*鼓掌*'],
   rapidOrder20:['刚放下杯子又来一杯？'],
   threeFinished:['停停停！三杯啦！你当这是水龙头在接水吗？','哇哦——*震惊* 你的胃是无底洞吗？还是说你已经渴得快要晕过去了？','慢点喝慢点喝！你要是喝太多了，我可没有胃药给你……只有能量果冻！:P'],
   rankFirst:['哇哦！！第一名换人啦！恭喜恭喜！*啪啪啪鼓掌*','*敲杯子* 各位看过来！新的Sloper榜一诞生啦！……虽然没有奖金，但我可以免费让你摸一次头！'],
   song:['哇！你点这首啊——品味不错嘛～👏🎧🎵 *跟着打拍子*','～🎵～♪要我现场给你表演一段伴舞吗？开玩笑的:P','嘿嘿，Sloper 的音响质量超好的对吧？比食堂那个老是滋啦滋啦响的电流音广播强太多了～'],
   songNocturne:['嘿嘿，这首是我最喜欢的几首之一！有眼光～; )'],
   songAnalog:['……放吧放吧～^ ^'],
   cup:['你慢慢看，我先去补点货…','还在犹豫吗？我来给你推荐几个！'],
   finished:['还要再来一杯吗？','下单三杯送一杯！———骗你的，没有这种好事。:D'],
   finishedAlcohol:['还要再来一杯吗？','酒精类喝太快，身体会痛哦。','下单三杯送一杯！———骗你的，没有这种好事。:D'],
   containmentFinished:['喝完了？挺好，今天很配合，没有给值班添麻烦～','喝得这么快？看来人类位面的配方还算合你胃口嘛！'],
   containmentPurchase:['*递过去* 慢用～喝完记得把杯子还回来，别带回收容间了。'],
   regular:drink=>[`还是 ${drink}？早猜到了！`,`${drink}对吧？从你走进来我就知道你要什么了。喝吧～`,`猜猜我手里准备的是什么——当当当当！没错，就是你的${drink}！:D`,`嘿嘿，果然还是${drink}。`],
   containmentRegular:drink=>['喝开心了也不能耍酒疯哦～乖一点^ ^',`${drink}对吧？……怎么收容部那边管得越来越宽松了？我连一个收容物的专属套餐都记得了。`,`我已经提前把${drink}的原料备在手边啦～毕竟某位“资产”的口味可是出了名地固定呢。`],
   containmentRegularNamed:(drink,name)=>[`连${name}都有常喝的招牌了，我们 Sloper 果然是跨位面第一酒吧！🍸✨ 慢用～`],
   containmentGreetings:['哎呀，这不是那个几号嘛，今天过来玩啦？','欢迎欢迎～不过别惹麻烦哦。','祝你玩得开心哦…我会一直盯着你的。','人类位面的东西好喝吗？\n想有机会再来喝的话就乖乖的哦。']
  }
 },
 'afulei':{
  id:'afulei',name:'阿芙蕾',image:'/assets/bar/bartender-afulei.2d3fc1e0abaa.webp',
  lines:{
   water:['纳尼？','纳尼？！','(°ロ°)!','当然，矿泉水也是明智的选择，健康最重要。','在公司也可以喝水喝到尿变白。','那我也来一杯含水浓度高达%99的凉白开吧！'],
   same:drink=>[`又是${drink}？你这是在卡 bug 吗？`,`复制粘贴。${drink}，拿好。`],
   repeatWater:['纳尼？又一瓶？！','你是真的要在这里把尿喝成透明的吗？','纳尼？又水？','喝成水桶了还不如直接沉海。'],
   rapidOrderOverEight:['点酒直接打死。','点酒的拉不出屎。','点酒的尿不出尿。','点酒的一出Sloper原地爆炸。','点酒的肚肚爆炸。','点酒的喝酒喝到死。','我退出Sloper了，再见。'],
   soft:['汽水？好吧，至少它有气，能挠挠嗓子。','喝这个的话，明天尿尿应该不会痛苦了，恭喜你。'],
   milk:['部长也应该多喝点牛奶，毕竟昨天健身挺消耗体力的。'],
   coffee:['喝咖啡？你是打算跟我一起通宵吗？','咖啡因摄入过量会心悸的，虽然我昨晚也喝了五杯。'],
   cup:['今天没有想喝的吗？','做好狂饮的准备了吗——当然，不想喝也没关系。'],
   finished:['再来一杯吗？','还想喝吗？','不给我好评的全都杀了。'],
   finishedAlcohol:['酒量可以哦，不过还是比不上我。','现在喝上头了第二天怎么办！'],
   containmentFinished:['喝完了？味道怎么样，还想再来一杯吗？','还需要的话就再点。反正我今天有的是时间。','你会喝醉吗？'],
   containmentPurchase:drink=>['每次看你点这个，我都有点好奇它对你来说是什么味道。',`${drink}。你好像挺喜欢这个的。`],
   songAnalog:['想死的话可以直接把音量开到最大。'],
   containmentSong:['喔，你还会点这个？我还以为你们只喜欢听噪音。'],
   regular:drink=>[`猜对了，这么喜欢${drink}吗？`,`${drink}很符合你口味啊，我也来一杯吧。`],
   containmentRegular:drink=>[`还是 ${drink}？原来你是喝到喜欢的就一直喝的类型。`,`畅饮一杯${drink}缓解一天的疲劳吧。`],
   containmentGreetings:['欢迎，有没有和同事们好好相处？','原来你可以喝酒喔？','很难得嘛，对这些很感兴趣吗？','以前有试过这些吗？来一杯尝尝看合不合口味怎么样？','欢迎。别拘束，Sloper 里大家都是来混时间的。','庆幸吧，今天当班的是我，不是蒋正一。你可以稍微放松点。']
  }
 },
 'bicuillute':{id:'bicuillute',name:'碧翠鲁特',image:'/assets/bar/bartender-bicuillute.8caa4e5b0900.webp',lines:{}},
 'duyi':{id:'duyi',name:'独一',image:'/assets/bar/bartender-duyi.099cb29c3627.webp',lines:duyiLines},
 'guanjue':{id:'guanjue',name:'观觉',image:null,lines:{}}
};

 const jiangGreetings=[
  {from:0,to:5,lines:['还不休息吗？……我？受人所托，忠人之事。','加班了吗？无论如何，辛苦了。看看要喝什么吧。','这个点还醒着啊。喝点什么？','值班表上写的是我，想换班也没人接。喝点温水吧。','熬夜对身体不可逆。不过，来都来了，坐下放松一会吧。','这么晚还来 Sloper？是在加班吗，还是不想回宿舍？','欢迎。不过这个点我只推荐矿泉水。','又是熬夜的。坐下吧，我给你倒杯温水。']},
  {from:5,to:11,lines:['早上好，这个点，最好不要喝酒，看点其它的吧。','早，吃早餐了吗？注意健康饮食！','早上好。早饭吃了什么？','早安。今天的早饭吃了没？','早上好，今天状态不错，记得按时喝水。']},
  {from:11,to:14,lines:['中午好，找个位置坐吧，需要的话，可以小憩一会。','中午好，记得吃午饭，可以看一下今日午餐特供套餐。','中午好，今天上午怎么样？','中午好。午休时间宝贵。','午安。食堂的饭不合胃口？坐吧，这里至少比那边安静。','午间不建议饮酒，下午还要出任务的话，保持清醒和机敏更加重要。']},
  {from:14,to:18,lines:['下午好，上班摸鱼不要被上头发现哦。尤其是我们部门的。','下午好。','下午好，欢迎来Sloper。','下午好，今天的工作都完成了吗？','午后好。Sloper 暂时没什么人，你可以清净一会儿。','下午好，今天的工作进度还顺利吗？']},
  {from:18,to:22,lines:['晚上好，欢迎来 Sloper。需要什么？','晚上好，今天如何？','记得吃晚饭，希望你不要慊我唠叨，健康的身体才能更好地生活。','晚上好，吃过晚饭了吗？','来了，今天想喝点什么？','不早了，坐一会儿早点休息吧。']},
  {from:22,to:24,lines:['工作结束了吗，辛苦了。','酒精并不适合用于助眠，希望你酌情饮用。','深夜了，早点休息。','夜深了，想喝点什么？','晚上好，或者说……快早上了。少喝点，明天还要上班。','马上就到我不建议任何人碰酒精的时间了。','辛苦一天了，喝完就早点休息吧。']}
 ];
 const waerGreetings=[
  {from:0,to:5,lines:['哈喽～这么晚来喝酒是有什么心事吗？抱歉，我只是想关心你:P','晚上好！想喝什么？我帮你加双倍糖浆～','快点一杯需要手切冰的，我给你展示一下我的技术～！','*无所事事地哼歌*','尊贵的客人，请问我有什么可以帮到您的吗？  *欠身* *深情*','你不饿吗？我们一起去食堂偷点东西吃怎么样！']},
  {from:5,to:11,lines:['*打哈欠*\n好困…你快说点什么有意思的事给我听…..我要…睡着了……..Zzz…………','呀吼～你看起来好困，昨天几点睡的？','早饭吃了什么？……嗯…该不会你没吃早饭就过来了！？？','*打哈欠*  *打哈欠*  *睡眼惺忪*\n想喝什么你自己倒吧…我先..睡…一…Zzz…\n*均匀的呼吸声*','这么早就来 Sloper 啦？是睡不着，还是单纯想来摸摸我的脑袋？^ ^','早！顺便问一句，你出门的时候有没有看见值班表上的名字？我不敢看。']},
  {from:11,to:14,lines:['中午好——诶，你不午睡的吗？','听说今天的食堂有炸鸡翅，可惜是我轮午班……\n*凑近**小声*你能不能帮我去拿几个鸡翅？','*打哈欠*\n…大中午的过来喝酒吗？哈哈，那很有生活了。','中午好，今天食堂有没有什么特别的味道飘过来？*吸鼻子*','来了呀～午间来一杯清爽的，下午干活才不会犯困嘛。']},
  {from:14,to:18,lines:['*嚼*    *手伸进塑料袋的哗啦声*\n啊，你来啦？下午好——','哎，你下午跑过来Sloper不会被部长发现旷工吗？','下午好，欢迎来Sloper！每次见到你就会心情变好，要多来找我聊天啊～','唉，嘴巴有点闲，你稍等下啊，别急。我先给自己来一杯卡西斯乌龙……*豪饮的声音*']},
  {from:18,to:22,lines:['哎呀，欢迎光临Sloper。今晚想喝点什么？','晚上好～今天过得开心吗？','吃晚饭了吗？没吃的话我可以帮你下单能量果冻哦。','好想吃炸鸡翅炖牛腩五花肉草莓冰糖葫芦牛肉拉面羊肉汤金枪鱼寿司紫苏蝶鱼边炸玉米烤板筋扎洋葱圈炸鸡块……呃，不好意思，你刚刚下单了？我这就去……','嗨↘️呀↗️….为什么Sloper没有冰激凌服务…我好想吃冰激凌……*叹气*晚上好。','*惆怅*你终于来见我了。\n…不闹了！你想喝点什么？','晚上好！夜幕降临，Sloper 的真正营业时间才算开始～','晚安……啊不对，现在还早，晚上好！今天过得怎么样？']},
  {from:22,to:24,lines:['工作辛苦了——我先帮你倒杯冰水哦。','*拍掉手上的食物碎屑*\n好了，你想下单什么？','虽然是该睡觉的时间了，但我一眼看出你在此时不想睡觉！我猜的对不对？哦对，你想来点什么？','晚—上—好——能不能帮我问问小蒋啥时候来跟我换班啊？你要是收容部的就当我没说。\n唉，说吧，你想喝点什么？','晚上好！夜幕降临，Sloper 的真正营业时间才算开始～','晚安……啊不对，现在还早，晚上好！今天过得怎么样？']}
 ];
 const afuleiGreetings=[
  {from:0,to:5,lines:['凌晨喝酒第二天尿尿会很痛苦的。','晚上好，要不要试试看我新研发的啤酒兑啤酒？','我想逃班。','*磨牙*','发呆也是一门技术。','我是部长我早退了，你怎么还不睡？']},
  {from:5,to:11,lines:['欢迎光临，我通宵了。','猜猜看今天公司有什么活动？','猜你想搜：“空腹喝酒的危害有哪些”？','肠胃不好的人这时候要开始肠鸣了。']},
  {from:11,to:14,lines:['中午好，渴了你就喝酒，饿了你就喝酒，累了你就喝酒，困了你就喝酒。','午休跑过来工作怎么办？','我想上厕所。']},
  {from:14,to:18,lines:['我在等下班了。','没有吃午饭的人这时候要开始肠鸣了。','没有想喝的吗，我推荐一大杯生啤酒，加上浓浓的生啤酒，这得花不少钱，女士。']},
  {from:18,to:22,lines:['部长很高兴为您服务。','在你看不见的地方我在拼命工作，只不过这里没有你看不到的地方。','选择我为你服务真是太有眼光了！','这里没有冷链配送三文鱼真是一大败笔。我会暴风吸入的。','偶尔和部长聊聊天不会让武器审批变得容易。','我的员工们有没有在好好工作？没关系你不用告诉我，怀疑一旦产生就没有挽回的余地了。']},
  {from:22,to:24,lines:['你要通宵吗？','这个时间摄入大量酒精第二天眼睛会睁不开的。','夜生活才刚刚开始。','你看见法棍了吗？','我穿的和其她人不一样？这就对了，你注意到了。','保持好作息第二天才能努力工作——别这样看着我。']}
 ];
 const duyiGreetings=[
  {from:0,to:5,lines:['欢迎来到Sloper。现在是一天中最好的时间，我认为。','晚上好。或者早上坏，取决于你接下来打算做什么。','还醒着。嗯，看出来了。','如果你是来庆祝今天结束的，已经结束了。']},
  {from:5,to:8,lines:['早上坏。','*呵欠*……','为什么早上要来酒吧？','起得真早。希望不是一直没睡。','早餐业务尚未开展。主要是没有开展的打算。','我们总得有一个人睡过觉吧。','Sloper的门确实开着。我只是没想到真有人这个点进来。','看来今天上午的工作也没有放过你。','天亮了。真遗憾。']},
  {from:8,to:11,lines:['请坐。','欢迎。*叹气*……总之欢迎。','*勉强*欢迎来到Sloper。','今天是休假，还是计划休假，还是决定休假？']},
  {from:11,to:14,lines:['走错门了？这里不是食堂。','我的建议是慎重考虑液体午餐。','如果你在找午饭，这里的配菜主要是冰。']},
  {from:14,to:18,lines:['看来今天下午的工作也没有放过你。','下午坏。','总之，下午好。','欢迎来到Sloper。','如果你是来逃班的，请往里坐，监控死角在最右边。','欢迎。下午茶时间，我谨代表Sloper提供不含茶叶也不含点心的服务。']},
  {from:18,to:22,lines:['欢迎。','欢迎来到Sloper。','欢迎来到Sloper。我在等待下班。','晚上坏。']},
  {from:22,to:24,lines:['晚上好。刚才这句话要收服务费。','请进。','有些人下班，有些人开始上班。比如我。','*自言自语*晚高峰快到了吗？最好不是。']}
 ];
 for(const slot of duyiGreetings){
  slot.lines.push('很不高兴为您服务。');
  const bad=slot.from<5?'晚上坏。':slot.from<11?'早上坏。':slot.from<14?'中午坏。':slot.from<18?'下午坏。':'晚上坏。';
  if(!slot.lines.includes(bad))slot.lines.push(bad);
 }
 const dialogueProfiles={
  'jiang-zhengyi':{
   greetings:jiangGreetings,
   usualGreeting:name=>`老样子？${name}。`,
   pollutionGreetings:['……你的状态看起来很不对劲。先坐下，别乱走动。','是我眼花了吗？你的轮廓好像在晃。去医疗部报备了吗？','你今天是不是接触了什么异常？','（皱眉盯着你）……身上带着这种东西进酒吧，你就不怕连累我写事故报告？'],
   smallTalk:['闲来无事，可以看看纸杯垫。','业绩？没有这种东西，不过不用担心我的薪酬。','（翻看值班表）','为什么经常看见我？因为上次赌约输得还挺惨的。','唉，就连我也无法忍受继续在这值班了。','有些时候，也会稍微羡慕一下在普通世界生活的“我”。','（擦杯子）','忘记补货了。','你看过纸杯垫上面的字了吗？','有时候我觉得吧台底下应该藏一本《员工健康作息指南》。','听说隔壁部门最近又在加班？唉，真让人头疼。','有些人点完酒就趴在吧台上睡觉，真不知道该不该把她们叫醒。','下班之后去吃点清淡的东西吧……比如水煮菜。','……（小声嘀咕）下个月的排班表还没出来吗。','我对其她调酒师的意见吗？除了瓦尔和阿芙蕾，我都没有意见。','我个人不太欣赏某些人的处事风格。比如瓦尔和阿芙蕾。','有些人看起来没什么问题，但实际上只会给后勤和值班的人添麻烦。……我没指名道姓。'],
   conditionalTalk:[{when:'crowd',line:'今天这里还挺热闹的。'},{when:'crowd',line:'人一多，我就得打起十二分精神了。'},{when:'alcohol',line:'还是要少喝点酒。'},{when:'holding',line:'不合胃口？'},{when:'holding',line:'放久了口感会变差，趁现在喝吧。'},{when:'holding',line:'……再不喝的话，冰块就要全化光了。'},{when:'holding',line:'在想工作的事？先喝一口歇歇吧。'},{when:'employeeWithContainmentPresent',red:true,line:'只要它们安分守己，我懒得管。但要是敢在这里闹事……'},{when:'containmentPresent',red:true,line:'别觉得奇怪，我在盯着该盯的东西。'},{when:'containmentPresent',red:true,line:'真是搞不懂，为什么这种东西也能进酒吧。'},{when:'containmentPresent',red:true,line:'（擦杯子的力道明显变重了）'}]
  },
  waer:{
   greetings:waerGreetings,
   usualGreeting:name=>`还是${name}吗？哼哼，我就知道。`,
   containmentUsualGreetings:name=>[`哎呀，今天还是来喝${name}的吗？人类位面的这个配方，真的有这么合你胃口呀？^ ^`],
   pollutionGreetings:['哇啊啊——？！你的脸怎么在晃？','*揉揉眼睛* 诶，等下，不是我的眼睛花了……是你带了什么奇怪的东西进来吧？？','哇，好酷的特效……不是，我是说，你看起来状态不太对哦，要我帮你叫医疗部吗？'],
   nightContainmentGreetings:['哎呀，又见面啦～今天晚上也这么精神？*笑眯眯*','晚安哦，不过你应该不用睡觉吧？真好啊，我也想像你一样不用熬夜值早班……','别一直盯着酒柜看啦，你想喝什么直接跟我说，只要别自己翻进来拿就行。^ ^','*撑着下巴* 人类位面的食物和饮料，是不是还挺有意思的？要是下次你乖乖的，我偷偷请你吃颗糖怎么样？','嘘——小声点哦，只要你不闹事，我就睁一只眼闭一只眼～'],
   smallTalk:['你觉不觉得我们Sloper应该加一台卡拉OK机？到时候大家一起唱歌多开心啊。哎，绝对不是我想唱。','*骰子撞击声*\n….嗨呀——！什么手气！','*翻看值班表*\n哇…小蒋什么意思给我排这么多早班！！','你有没有点过歌？Nocturne for Dramoir那张歌单品味很好哦，调酒师倾情力荐！！','*哼歌声*\n你猜猜我刚刚哼的是什么歌！……哎，猜一下嘛，就是Sloper的点歌单里的！','你想摸摸我的脑袋吗？同事们都说摸完心情会变好哦～免费服务！\n…诶，你问为什么？那当然是因为我看穿了你隐藏在坚强外表之下的柔软与脆弱！','*擦杯子*   *举杯在灯光下欣赏自己的杰作*','——啊哈哈哈哈哈哈哈哈哈！！！蒋正义那个笨蛋忘记补货了！！明天必须嘲笑她！','～🎵～～☝️～‼️～🎶⤴️——🎙️🤌🤌！！😎🎧🎶🎵🔂','纸杯垫上面有时候有字哦！喝完之后可以看看，有时候会有很有意思的留言。','跟你说哦，和碧翠鲁特一起吃饭真的超——级舒心！哪怕我把食堂的新菜全部评价一遍，她也会笑眯眯地听我说完。','*趴在吧台上叹气* 唉，昨天我想找独一聊天，结果我说了十分钟，她就回了一个“嗯”……','我跟你说，每次碧翠鲁特留给我的交接班便签都写得超清楚！比如哪瓶糖浆快见底了需要补货啦、什么饮品口味需要调整啦……不像某个人，交接单上只有冷冰冰的四个字：“无事。”','*小声* 我好像看到阿芙蕾了……我先溜了。','*翻零食袋哗啦响* 你吃不吃？这是刚从后勤部……咳，我是说从正规渠道弄来的脆片！超香的！'],
   albumTalk:['悄悄告诉你，Sloper 歌单里的大多数歌曲，都是独一加进去的……包括现在这首。'],
   head:['*把头低下来*  摸吧。','摸一次请支付一包芝士玉米片——','; )心情有变好一些吗？'],
   arms:['喂！酒水要撒出来了！真是的……','胳膊痒痒的…','别在我工作时捣乱…！💢'],
   conditionalTalk:[
    {when:'crowd',line:'今天人好多啊～哈喽哈喽every one！Welcome to Sloper!\n你们在聊什么呢？让我也听听呗；p'},
    {when:'alcohol',line:'好喝吗？这杯是专属于你的瓦尔特调哦。'},
    {when:'employeeWithContainmentPresent',red:true,line:'别一直盯着那边看啦，越看越容易对上视线……先喝你的饮料吧。'},
    {when:'employeeWithContainmentPresent',red:true,line:'你说，它们喝完东西之后，会不会也觉得 Sloper 挺舒服的？'}
   ]
  },
  duyi:{
   greetings:duyiGreetings,
   usualGreeting:name=>`${name}？`,
   usualGreetings:name=>[`${name}？`,`${name}？我先问一下，显得流程完整。`,'需要酒单吗？'],
   pollutionGreetings:['嗯，你的眼睛看起来有点花。','你的屏幕似乎有点脏。','真是别致的出场特效。'],
   nightContainmentGreetings:['看起来只是个不肯睡觉的客人呢。','晚上好。今晚能平静结束，对你我都有好处。'],
   smallTalk:['我在工作。看起来不像，是这份工作的优点。','*擦杯子*万业携生欠我工资。','万业携生说员工福利很好。比如，我可以免费站在这里发呆。','很多人好奇像我这样不喝酒的人怎么当调酒师。很简单，靠记住配方，和一点点演技。','调酒师不喝酒是个很大的优点。您不觉得吗？','不喝酒的好处是，无论今晚发生什么，明天早上我都记得一清二楚。没有威胁的意思，我是不会干出记录客人的醉态和胡话那种事情来的。','反正我不喝酒。所以我能很清醒地看着你们喝醉。','*擦杯子* 请别误会，很多时候我并不是在讽刺谁。我只是由衷地佩服万业携生的员工在根本无力改变任何现状的情况下，依然能保持如此饱满的责任感和焦虑感。','我总是在德兰·瓦尔那段毫无信息密度的长篇大论里礼貌地保持沉默。您难道不觉得这算一种难得的体贴吗？','万业携生的复活技术十分成熟，在医疗舱里重新醒来后，您除了记得自己曾经死亡过一次以外，对“死亡”几乎不会有任何具体的实感。只是我不需要依赖这种技术。重生与死亡正如潮汐，定时而稳定地在我的身上降临，且从不征求我的意见。','啤酒兑啤酒这种配方，大概也只有阿芙蕾能面不改色地端给客人了。','如果你想找一个会笑眯眯听你把工作日抱怨倒完的人，请找碧翠鲁特吧。我这里只提供毫无感情的附和。','万业携生把我们从各自的位面聚在一起，关进同一个笼子里，到底是出于某种伟大、崇高而遥远的理想，还是单纯因为她们自己也没别的事可干？'],
   conditionalTalk:[{when:'selfContainment',red:true,line:'每次看蔣正一对着收容物露出一副恨不得当场换班的表情，我都觉得 Sloper 的排班制度还是挺有人情味的。这是我为数不多喜欢的地方。'},{when:'selfContainment',red:true,line:'每天被关在收容室里，感觉怎么样？  至少没人会隔三岔五跑进去让你不得不充满礼貌地反复询问“今天想喝点什么”。'},{when:'selfContainment',red:true,line:'有没有想过毁了收容部？如果有的话，记得提前告诉我一下具体日期，我好提前请个假，顺便找个视野好一点的观景台搬把椅子坐着看。'},{when:'selfContainment',red:true,line:'你们收容物之间私底下会有联系吗？比如在一起讨论“先拆后勤部还是先拆武器部”之类的建设性话题。'},{when:'selfContainment',red:true,line:'人类发明酒精，我猜是为了逃避清醒时不得不面对的现实。你来这儿点饮料，又是为了什么？'},{when:'rank5000',line:'哇哦。在我面前的真是难得一遇的行走的酒桶啊。'},{when:'rank10000',line:'你知道自己喝了多少酒精吗？顺带一提，我这里帮呼叫医疗部需要加收2%的服务费。'}],
   coasterTalk:['可以看看杯垫，上面偶尔会有一些“小惊喜”。','你看过杯垫了吗？','本店的杯垫留言完全免费。'],
   albumTalk:['很多人认为这首专辑的很多歌都像鬼叫，但我认为它自有一番风味，您觉得呢？','您听不下去可以点播别的歌曲的。这张专辑就是为此而生的。']
  },
  afulei:{
   greetings:afuleiGreetings,
   usualGreeting:name=>`老样子，还是${name}吗？`,
   pollutionGreetings:['你的眼睛可能有点花。还是说，是屏幕有点脏？','欢迎光临。虽然你现在看起来随时要掉帧了。'],
   smallTalk:['*打牌音效* 对了你知道吗，在公司内网稳定之前我靠打牌赚了两亿哦！','还没想好喝什么吗？','我很喜欢爵士乐，赶ddl的时候听有一种缓慢的焦虑感——部长当然也是有ddl要赶的。','喝点气泡水挠挠嗓子好了。','法棍偶尔会来这里找我，运气好的话，你也可以摸摸她。','我不在这里展示我做的甜品……但如果你实在想吃可以直接来部长办公室。','偶尔也会想喝点其她种类的酒吧？比如苦瓜鸡尾酒什么的？','入职测试真是辛苦啊，对吧？后面还有更辛苦的！','纸杯垫上面有时候会看见留言哦。','如果我把法棍的照片印在纸杯垫上，会不会有很多人来收藏？','唉，昨天刚加完班，今天就又要开会……我想把会议室炸了，开玩笑的，大概。','其实吧，我不太擅长拒绝别人……除非你是来找我批重型武器的，那没得商量。','哎呀，又到了想吃三文鱼的时间。冷链什么时候才能通到酒吧来啊！','刚刚在想要不要给酒吧换个新名字，比如“法棍和她的冤大头主人们”，算了，太长了。','你们有没有觉得，蒋正一那家伙每次看我都像在看什么麻烦制造机？我明明超乖的！','德兰·瓦尔天天就知道盯着那些值班表，哪有我这么体恤下属（虽然经常想逃班）。','要不要在酒吧搞个“摸法棍收费”的项目？一回五百，收入全用来买三文鱼。'],
   albumTalk:['酒吧歌单里有好多鬼叫，不知道谁加进去的。'],
   containmentTalk:['法棍也很喜欢来酒吧，但她老想趴在吧台上。你们平时有见过面吗？','怎么，看我干嘛？部长就不能在这里发呆吗。'],
   head:['翘毛是天生的，压不下去。','头发遮住的地方封印了冥界的魔鬼——开玩笑的。'],
   arms:['……？','？','我昨天练臂了，怎么样，很结实是不是？','我的拳头想喝血了。','别捏了，再捏我就要用这只拳头去打沙袋了。或者，打你。','你要是羡慕的话，下次可以跟我一起去健身房啊，部长收费教你。'],
   conditionalTalk:[
    {when:'crowd',line:'喔，今天很热闹嘛，工作都完成了吗？'},
    {when:'crowd',line:'人太多忙不过来的话，我会叫法棍来帮忙的。'},
    {when:'alcohol',line:'喜欢吗？要不要再来一杯？'},
    {when:'alcohol',line:'再来一杯？'},
    {when:'alcohol',line:'喜欢吗？'},
    {when:'alcohol',line:'还要吗？'},
    {when:'holding',line:'快点喝呀，你不喝我都要渴死了。'}
   ]
  }
 };
 dialogueProfiles.duyi.smallTalk.push('听说德兰·瓦尔在到处跟人说我死了。从事实层面来看她非常诚实，从时效性来看她非常草率。');
 const keptDrinkLines={
  'jiang-zhengyi':{
   direct:['*看了一眼留酒单* {留酒人}给你留了杯酒。','吧台上还寄着一杯写着你名字的酒，是{留酒人}留的。'],
   public:['有人给你留了杯东西。','这里有杯留给你的酒。','吧台上正好有一杯别人留给“下一位客人”的酒。既然你先推门进来，按规矩就归你了。','前一位客人多买了一杯，说留给下一个进门的人。碰巧是你，拿好吧。']
  },
  afulei:{
   direct:['哦，{留酒人}指名给你留了杯酒。看来你在公司里混得还不错。','{留酒人}专门给你寄了杯东西在吧台上。为什么不顺便请我喝一杯？'],
   public:['运气不错嘛，前脚刚有人留了杯“给下一位”，后脚你就进来了。这杯归你了。','吧台上有杯无主之酒，留给下一个进门的倒楣蛋——我是说幸运儿。喝不喝随你。']
  },
  waer:{
   direct:['哇哦！{留酒人}专门指定留给你的哦～*推过去* 有人挂念的感觉是不是超——级棒！:D'],
   anonymous:['嘘——有位神秘人专门指名给你留了杯酒！*眨眨眼* 猜猜是谁？','你的名字下面挂着一杯匿名留酒哦～*探头*'],
   public:['恭喜中奖！前面有人留了杯酒给“下一位进门的人”，刚好撞到你进门啦～请慢用！','哇，你好幸运！吧台上有杯免费的“下一位盲盒”，归你啦！别客气，快喝快喝～']
  },
  duyi:{
   direct:['你有一杯指定留酒。'],
   real:['{留酒人}专门指定留给你的。'],
   public:['吧台上正好有一杯留给“下一位”的酒。','前一位客人钱多得没处花，留了杯酒给下一个推门进来的人。恭喜，你是这个随机事件的唯一受益者。']
  }
 };

// OnE reuses Afulei's trigger structure, with independent empty dialogue pools.
const emptyDialogue=value=>typeof value==='function'?()=>[]:Array.isArray(value)?[]:value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([key,item])=>[key,emptyDialogue(item)])):value;
dialogueProfiles.one=emptyDialogue(dialogueProfiles.afulei);
dialogueProfiles.one.usualGreetings=()=>[];
dialogueProfiles.one.greetings=dialogueProfiles.afulei.greetings.map(({from,to})=>({from,to,lines:[]}));
bartenderProfiles.one={...bartenderProfiles.afulei,id:'one',name:'OnE',image:'/assets/bar/one.ec2ff2c9f468.webp',lines:emptyDialogue(bartenderProfiles.afulei.lines)};
keptDrinkLines.one=emptyDialogue(keptDrinkLines.afulei);
dialogueProfiles.one.firstAppearance=['如果你是来找部长的，现在可以走了。','部长今天不会过来。'];
dialogueProfiles.one.activeTalk=[
 '你刚才是在跟我说话？我在想部长今晚大概不会回办公室。',
 '冰柜里刚补了部长习惯的冰美式和低度清酒。',
 '每天给一个人带她惯喝的饮品、替她处理掉所有琐碎的麻烦，持续多久，她才会产生好感？',
 '当你发现自己完全无法理解喜欢的人、也没办法左右她的想法时，是怎么压住想把一切都毁掉的冲动的？嗯？当然会有这种想法吧。',
 '如果对方明确说过“不需要”，但你又不想离开她身边，一般会用什么理由，才能不让人反感又顺理成章地留下来？',
 '今天还愿意听你说话，明天就能像从未认识过一样绕开你，而且根本不需要理由。人可以这么轻易就把一段关系清零吗？',
 '只要对某件事产生了“偏爱”，就必然要承受随之而来的焦灼与痛苦。难道不是这样吗？为什么有的人好像把这些全当成了多余的负担，随手就能丢掉？',
 '刀刃切开皮肉时是有清晰阻力的，先是鲜血，而后是肌肉和筋膜。可切在水面上，连一点着力点都没有，什么痕迹都不会留。',
 '身体不应该出现任何无意义的损耗。但有一种痛很奇怪，让胃部绞得发紧、让呼吸失序，却让神经末梢却兴奋得近乎战栗。毕竟那一刻，她正实实在在地占据着我。'
];
dialogueProfiles.one.smallTalk=[...dialogueProfiles.one.activeTalk,'部长不喜欢应付麻烦。帮她把麻烦的工作清掉，她总该满意吧。','杯子擦完了。……部长平时总把器具随手放。'];
dialogueProfiles.one.activeTalk=[dialogueProfiles.one.activeTalk[0]];
bartenderProfiles.one.lines.purchase=()=>['你的。'];
bartenderProfiles.one.lines.purchaseAlcohol=['你的酒。'];
bartenderProfiles.one.lines.coffee=['合理的选择。部长也常喝这个，和我一样。'];
bartenderProfiles.one.lines.energy=['糖分会导致血糖剧烈波动，影响判断力。不过部长很喜欢喝这种。'];

// Keep these defaults empty; the live editor owns their dialogue. Portrait availability controls manual selection.
for(const id of ['bicuillute','guanjue']){
 dialogueProfiles[id]={greetings:jiangGreetings.map(({from,to})=>({from,to,lines:[]})),usualGreetings:()=>[],smallTalk:[],head:[],arms:[],conditionalTalk:[]};
 bartenderProfiles[id].lines=Object.fromEntries(Object.entries(bartenderProfiles['jiang-zhengyi'].lines).filter(([key])=>!key.startsWith('touch')).map(([key,value])=>[key,typeof value==='function'?()=>[]:[]]));
 keptDrinkLines[id]={direct:[],public:[],real:[],anonymous:[]};
}
dialogueProfiles.bicuillute.ears=[];
const legacyWaterExtra=duyiLines.waterExtra;
waterFirst.push(...legacyWaterExtra);
delete duyiLines.waterExtra;
const legacyCoasterTalk=dialogueProfiles.duyi.coasterTalk;
dialogueProfiles.duyi.smallTalk.push(...legacyCoasterTalk);
delete dialogueProfiles.duyi.coasterTalk;
duyiLines.firstPaidTouch=['我说过要收费的。'];
// Normalize the single-candidate greeting to a pool without duplicating candidates.
for(const profile of Object.values(dialogueProfiles)){
 if(!profile.usualGreetings){const original=profile.usualGreeting;profile.usualGreetings=name=>[original(name)];}
 delete profile.usualGreeting;
 for(const key of ['pollutionGreetings','nightContainmentGreetings','albumTalk'])profile[key]??=[];
 if(profile!==dialogueProfiles.duyi)profile.body??=[];
 profile.activeTalk??=[];
 profile.musicPreference??=[];
 profile.containmentUsualGreetings??=()=>[];
}
for(const profile of Object.values(bartenderProfiles)){profile.lines.purchase??=()=>[];profile.lines.song??=[];}
for(const lines of Object.values(keptDrinkLines)){lines.real??=[];lines.anonymous??=[];}
const conditions={crowd:'场上至少四人',alcohol:'持有尚未喝完的酒精饮品',holding:'当前饮品一口未喝且放置至少两分钟',containmentPresent:'场上有收容身份',employeeWithContainmentPresent:'自己为员工且场上有收容身份',selfContainment:'自己为收容身份',rank5000:'自己酒量榜累计酒精量超过 5000 ml',rank10000:'自己酒量榜累计酒精量超过 10000 ml'};
const redConditions=new Set(['containmentPresent','employeeWithContainmentPresent','selfContainment']);
const defaults={client:dialogueProfiles,kept:keptDrinkLines,server:bartenderProfiles,duyi:duyiLines,water:duyiWaterLines};
const names={'jiang-zhengyi':'蔣正一',waer:'德兰·瓦尔',afulei:'阿芙蕾',duyi:'独一',bicuillute:'碧翠鲁特',guanjue:'观觉',one:'OnE'};
const placeholders=[
 {token:'{偏好乐曲名}',description:'最近五天判定出的个人偏好单曲；没有时用“这首歌”。',fallback:'这首歌'},
 {token:'{真名}',description:'当前玩家真名；未填写时用“客人”。',fallback:'客人'},
 {token:'{饮品名}',description:'本次操作的饮品，平时取当前饮品；没有时用“饮品”。',fallback:'饮品'},
 {token:'{常喝饮品名}',description:'玩家常喝的饮品；没有时用“常喝的饮品”。',fallback:'常喝的饮品'},
 {token:'{其她客人}',description:'其他客人的匿名称呼；没有时用“其他客人”。',fallback:'其他客人'},
 {token:'{瓶数}',description:'连续购买矿泉水的瓶数，没有时为0。',fallback:0},
 {token:'{留酒人}',description:'留酒时使用的署名，匿名仍保持匿名；没有时用“有人”。',fallback:'有人'}
];
const placeholderByToken=new Map(placeholders.map(item=>[item.token,item]));
function renderText(text,values={}){
 return text.replace(/\{[^{}]+\}/g,token=>{
  const descriptor=placeholderByToken.get(token);if(!descriptor)return token;
  const value=values[token];return String(value===undefined||value===null||value===''?descriptor.fallback:value);
 });
}
const params=(scope,key)=>scope==='water'?['{瓶数}']:scope==='kept'?[]:key==='containmentRegularNamed'?['{饮品名}','{真名}']:key==='repeatRival'?['{其她客人}']:['{饮品名}'];
const array=value=>typeof value==='string'?[value]:value;
const poolId=(npc,scope,key)=>npc+'/'+scope+'/'+key;
function descriptors(){
 const result=[];
 function add(npc,scope,key,value){const tokens=params(scope,key),lines=array(typeof value==='function'?value(...tokens):value);result.push({id:poolId(npc,scope,key),npc,scope,key,lines:lines.map((text,index)=>({id:'default-'+index,text})),variables:placeholders.map(item=>item.token)});}
 for(const npc of Object.keys(names)){
  const profile=dialogueProfiles[npc];
  for(const [key,value] of Object.entries(profile)){
   if(key==='greetings'){for(const slot of value)add(npc,'client','greetings.'+slot.from,slot.lines);}
   else if(key!=='conditionalTalk')add(npc,'client',key,value);
  }
  for(const when of Object.keys(conditions)){
   // Red text is a property of the fixed trigger, never an editable sentence option.
   for(const red of [false,true]){
    const existing=profile.conditionalTalk.filter(item=>item.when===when&&!!item.red===red);
    if(existing.length||red===redConditions.has(when))add(npc,'client','conditional.'+when+(red?'.red':''),existing.map(item=>item.line));
   }
  }
  for(const [key,value] of Object.entries(bartenderProfiles[npc].lines))if(key!=='album')add(npc,'server',key,value);
  for(const [key,value] of Object.entries(keptDrinkLines[npc]))add(npc,'kept',key,value);
 }
 for(const [key,value] of Object.entries(duyiWaterLines))add('duyi','water',key,value);
 return result;
}
const catalog=descriptors(),byId=new Map(catalog.map(item=>[item.id,item]));
function entries(npc,scope,key,getOverrides){const id=poolId(npc,scope,key);return getOverrides()[id]??byId.get(id)?.lines??[];}
function triggerDefault(id){if(/^one\/server\/(purchase|purchaseAlcohol|coffee|energy)$/.test(id))return 1/2;return ['duyi/server/newDrink','duyi/server/bottledBeer','duyi/server/finished'].includes(id)?1/3:1;}
function createTriggerRolls(getSettings,random=Math.random){
 let decisions=new Map(),seen=new Set(),orderRoots=new Map();
 const config=id=>{const value=getSettings()[id];return typeof value==='number'?{probability:value,enabled:true}:{probability:value?.probability??triggerDefault(id),enabled:value?.enabled!==false};};
 const draw=id=>{if(!decisions.has(id)){const setting=config(id);decisions.set(id,setting.enabled&&(setting.probability===1||random()<setting.probability));}return decisions.get(id);};
 const allow=id=>{
  const [npc,scope,key]=id.split('/'),model=poolRelation({npc,scope,key});
  if(model.type!=='append'){
   seen.add(id);if(scope==='server'&&['water','regular','containmentRegular','purchase'].includes(key)&&!orderRoots.has(npc))orderRoots.set(npc,id);
   return draw(id);
  }
  if(!config(id).enabled)return false;
  const targets=model.targets.map(target=>{
   if(!target.id.includes('/event/'))return target.id;
   const event=target.id.split('/').slice(2).join('/');
   if(event==='本次点单候选池')return orderRoots.get(npc)||poolId(npc,'server','purchase');
   if(event==='本次点歌反馈池')return poolId(npc,'server','song');
   if(event==='收容进门问候池')return poolId(npc,'server','containmentGreetings');
   if(event==='收容闲聊池')return poolId(npc,'client',byId.has(poolId(npc,'client','containmentTalk'))?'containmentTalk':'smallTalk');
   return null;
  }).filter(Boolean);
  if(targets.length>1){
   const selected=targets.filter(target=>seen.has(target));if(selected.length)return draw(selected[selected.length-1]);
   if(targets.every(target=>target.includes('/client/greetings.'))){const hour=new Date().getHours(),slot=dialogueProfiles[npc].greetings.find(slot=>hour>=slot.from&&hour<slot.to);return !!slot&&draw(poolId(npc,'client','greetings.'+slot.from));}
   return false;
  }
  return targets.length===1&&draw(targets[0]);
 };
 allow.begin=()=>{decisions=new Map();seen=new Set();orderRoots=new Map();};return allow;
}
function poolRelation({npc,scope,key,label=key}){
 const own=name=>names[npc]+'·'+name,ref=(scope,key,name)=>({id:poolId(npc,scope,key),name:own(name)});
 const family=name=>({id:npc+'/event/'+name,name:own(name)});
 let type='independent',name=own(label.replace(/^(基础池|追加|替换基础池|替换员工池)[：:]\s*/,'')),targets=[],note='满足条件且执行到此分支时，从本池随机抽一句；空池不发言。';
 const set=(kind,title,to=[],extra='')=>{type=kind;name=own(title);targets=to;note=extra;};
 const ordinary=ref('client','smallTalk','普通闲聊池'),special=family('收容闲聊池'),greeting=family('当前时段进门问候池'),specialGreeting=family('收容进门问候池'),order=family('本次点单候选池'),finished=ref('server','finished','饮用完成池'),song=family('本次点歌反馈池');
 if(scope==='kept'){
  const base=ref('kept','direct','指定留酒池');
  set(key==='direct'?'base':key==='public'?'independent':'append',{direct:'指定留酒池',public:'公共留酒池',real:'实名指定留酒追加池',anonymous:'匿名赠送留酒追加池'}[key]||label,key==='real'||key==='anonymous'?[base]:[]);
 }else if(scope==='water'){
  const base=ref('water','first','矿泉水第1～10瓶池'),later=ref('water','afterTenth','矿泉水第11瓶起池');
  if(key==='first')set('base','矿泉水第1～10瓶池');
  if(key==='secondToTenth')set('append','矿泉水第2～10瓶追加池',[base]);
  if(key==='afterTenth')set('replace','矿泉水第11瓶起池',[base]);
  if(key==='count')set('append','矿泉水报数追加池',[base,later],'第2～10瓶追加到前者，第11瓶起追加到后者。');
 }else if(scope==='client'){
  if(key.startsWith('greetings.'))set('base','进门问候池（'+String(Number(key.split('.')[1])).padStart(2,'0')+':00时段）');
  else if(key==='usualGreetings')set('append','常喝饮品进门追加池',[greeting]);
  else if(['nightContainmentGreetings','containmentUsualGreetings'].includes(key))set('append',key==='nightContainmentGreetings'?'夜班收容问候追加池':'常喝饮品收容问候追加池',[specialGreeting],'保留收容问候分支原有权重；蔣正一使用收容分支替换员工问候。');
  else if(key==='pollutionGreetings')set('replace','污染状态进门问候池',[greeting,specialGreeting]);
  else if(key==='smallTalk')set('base','普通闲聊池');
  else if(key==='activeTalk')set('weighted','主动搭话池',[ordinary,special],'主动搭话时先按原有2/3权重选择本池，否则使用普通／收容闲聊分支；参选不等于必定说出本池台词。');
  else if(key==='containmentTalk')set('base','收容闲聊池',[],'与普通闲聊分开抽取，沿用收容分支原有2/3权重。');
  else if(key.startsWith('conditional.'))set('append',label.replace(/^追加[：:]\s*/,'' )+'追加池',[key.endsWith('.red')?special:ordinary],key.endsWith('.red')?'加入收容闲聊分支，保留该分支原有权重。':'');
  else if(key==='musicPreference')set('append','偏好乐曲追加池',[ordinary]);
  else if(key==='albumTalk')set('append','专辑互动池',[ordinary],'匹配专辑时加入普通闲聊；独一另有切歌事件独立抽取，两个入口共用本池与概率。');
  else if(['head','arms','body','ears'].includes(key))set('independent',{head:'头部触碰池',arms:'胳膊触碰池',body:'身体触碰池',ears:'耳朵触碰池'}[key]);
 }else if(scope==='server'){
  const part=/^(head|arms|body)(Repeat|Four|Six)?$/.exec(key);
  if(npc==='duyi'&&part){
   const title={head:'头部',arms:'胳膊',body:'身体'}[part[1]],base=ref('server',part[1],title+'普通触碰池');
   if(!part[2])set('base',title+'普通触碰池');
   else if(part[2]==='Repeat')set('append',title+'重复触碰追加池',[base]);
   else if(part[2]==='Six')set(key==='armsSix'?'independent':'unused',key==='armsSix'?'全身收费前提醒池':title+'旧收费提醒池',[],key==='armsSix'?'头部、胳膊、身体合并计数；最近10秒内第11～12次提醒，第13次起收费。首次收费前，超出10秒的触碰不再计数。':'已改用全身收费前提醒池；保留旧记录，不参与抽取。');
   else set('replace',title+'第5～10次触碰池',[base],'头部、胳膊、身体合并计数；按本次触碰部位选池。');
  }else if(['firstPaidTouch','paidTouch','touchFirst','touchRepeat','touchMany','cup','containmentCup'].includes(key)){
   set('independent',({firstPaidTouch:'首次收费池',paidTouch:'后续收费池',touchFirst:'累计八次以内触碰池',touchRepeat:'累计超过八次触碰池',touchMany:'快速重复触碰通报池',cup:'选杯反馈池',containmentCup:'收容选杯反馈池'})[key],[],['firstPaidTouch','paidTouch'].includes(key)?'只控制成功扣费后的台词是否发言；不改变扣费条件、金额或共用计数。':'');
  }else if(key==='containmentGreetings')set(npc==='jiang-zhengyi'?'replace':'weighted','收容进门问候池',[greeting],npc==='jiang-zhengyi'?'收容身份使用本池替换员工问候。':'与当前时段进门问候分开抽取，保留收容分支原有2/3权重。');
  else if(key==='finished')set('base','饮用完成池');
  else if(['repeatNone','repeatRival'].includes(key))set('append',label+'追加池',[finished]);
  else if(key==='containmentFinished')set(['waer','afulei','one'].includes(npc)?'append':'replace','收容饮用完成池',[finished]);
  else if(key==='finishedAlcohol')set(['afulei','one'].includes(npc)?'append':'replace','酒精饮用完成池',[finished]);
  else if(['threeFinished','three','five','ten','rankFirst','bottledBeer'].includes(key))set('replace',label+'池',[finished],'替换本次饮用反馈；酒量榜登顶等后续分支仍可能覆盖本次反馈。');
  else if(key==='song')set('base','普通点歌反馈池');
  else if(['songNocturne','songAnalog'].includes(key))set('append',label+'追加池',[song]);
  else if(key==='containmentSong')set(npc==='afulei'?'append':'replace','收容点歌反馈池',[song]);
  else if(key==='water')set('base','矿泉水点单池');
  else if(key==='repeatWater')set('append','连续矿泉水点单追加池',[ref('server','water','矿泉水点单池')]);
  else if(key==='regular')set(npc==='duyi'?'replace':'base','常喝饮品点单池',npc==='duyi'?[order]:[]);
  else if(key==='containmentRegular')set('replace','收容常喝饮品点单池',[ref('server','regular','常喝饮品点单池')]);
  else if(key==='purchase')set('base','普通点单池');
  else if(key==='rapidOrderOverEight'||key==='rapidOrder'&&npc==='duyi')set('replace',label+'池',[order]);
  else if(['purchaseAlcohol','purchaseCocktail','newDrink','work','coffee','milk','milkNight','energy','soft','same','rapidOrder','rapidOrder20','containmentPurchase','containmentRegularNamed'].includes(key))set('append',label+'追加池',[npc==='duyi'?ref('server','purchase','普通点单池'):order],key==='milkNight'?'仅在原味牛奶分支中追加；与牛奶相关候选共同抽取。':'');
 }
 if(npc==='one'){
  if(scope==='client'&&key==='firstAppearance')set('independent','首次出现',[],'本次停留首次看到OnE时抽取；切走再切回不重播。');
  if(scope==='client'&&key==='activeTalk')set('weighted','主动搭话池',[ordinary,special],'主动搭话时沿用其他调酒师的2/3权重选择本池，否则使用普通／收容闲聊分支；气泡结束后冷却5秒。');
  if(scope==='server'&&['purchase','purchaseAlcohol','coffee','energy'].includes(key))set('independent',({purchase:'点任意饮料',purchaseAlcohol:'点酒',coffee:'点黑咖啡',energy:'点能量饮料'})[key],[],'黑咖啡、能量饮料、酒类优先于通用点单；只判定对应池，不触发时保持沉默。');
 }
 const used={
  'jiang-zhengyi':new Set(['purchase','water','repeatWater','regular','containmentRegular','same','rapidOrder','rapidOrder20','soft','energy','milk','coffee','song','containmentSong','containmentGreetings','cup','containmentCup','finished','containmentFinished','threeFinished','touchFirst','touchRepeat','touchMany']),
  waer:new Set(['purchase','water','repeatWater','regular','containmentRegular','containmentRegularNamed','containmentPurchase','milk','soft','rapidOrder','rapidOrder20','finished','finishedAlcohol','containmentFinished','threeFinished','rankFirst','song','songAnalog','songNocturne','containmentGreetings','cup']),
  afulei:new Set(['purchase','song','water','repeatWater','regular','containmentRegular','containmentPurchase','coffee','milk','soft','same','rapidOrderOverEight','finished','finishedAlcohol','containmentFinished','songAnalog','containmentSong','containmentGreetings','cup'])
 };
 used.one=new Set([...used.afulei,'purchaseAlcohol','energy']);
 if(scope==='server'&&used[npc]&&!used[npc].has(key))set('unused',name.replace(names[npc]+'·',''),[],'当前角色的运行分支未使用此池。保留已有台词与设置，不参与抽取。');
 if(scope==='client'&&npc==='jiang-zhengyi'&&['head','arms','body'].includes(key))set('unused',name.replace(names[npc]+'·',''),[],'蔣正一使用服务端累计触碰专属池，此部位池当前不参与抽取。');
 const relation={base:'条件池',append:'追加',replace:'替换',independent:'独立触发',weighted:'加权分支',unused:'当前未使用'}[type];
 if(!note)note=type==='append'?'本项开启且条件满足时追加到指定主池，不单独判断概率；是否发言由本次主池决定。':type==='replace'?'条件满足且此分支生效时，改从本池抽取，原目标池本次不参与。概率未通过时本次不发言，不恢复原目标池。':type==='base'?'本池开关和发言概率控制本次合并抽取；关闭或概率未通过时，挂在本池的追加台词也不发言。':'满足条件且执行到此分支时，从本池随机抽一句；空池不发言。';
 const alias=(targetScope,targetKey)=>{
  const snake=text=>text.replace(/([a-z0-9])([A-Z])/g,'$1_$2').replace(/[. -]+/g,'_').toLowerCase();
  if(targetKey.startsWith('greetings.')){const from=Number(targetKey.split('.')[1]),slot=dialogueProfiles[npc].greetings.find(slot=>slot.from===from);return 'greeting_'+String(from).padStart(2,'0')+'_'+String(slot?.to??24).padStart(2,'0');}
  if(targetScope==='event')return {'当前时段进门问候池':'greeting_current','收容进门问候池':'greeting_containment','收容闲聊池':'idle_containment','本次点单候选池':'order','本次点歌反馈池':'song'}[targetKey]||snake(targetKey);
  if(targetScope==='water')return {first:'water_1_10',secondToTenth:'water_2_10',afterTenth:'water_11_plus',count:'water_count'}[targetKey]||snake(targetKey);
  if(targetScope==='kept')return 'kept_'+snake(targetKey);
  if(targetKey.startsWith('conditional.'))return 'idle_'+snake(targetKey.slice(12));
  if(npc==='duyi'&&targetKey==='armsSix')return 'touch_warning';
  const touch=/^(head|arms|body)(Repeat|Four|Six)?$/.exec(targetKey);if(touch)return 'touch_'+touch[1]+({Repeat:'_repeat',Four:'_5_10',Six:'_warning'}[touch[2]]||'');
  return {smallTalk:'idle',activeTalk:'talk',containmentTalk:'idle_containment',usualGreetings:'greeting_usual',containmentGreetings:'greeting_containment',nightContainmentGreetings:'greeting_containment_night',containmentUsualGreetings:'greeting_containment_usual',pollutionGreetings:'greeting_pollution',regular:'order_usual',containmentRegular:'order_usual_containment',water:'order_water',repeatWater:'order_water_repeat',purchase:'order_normal',finished:'drink_finished',song:'song_normal',ears:'touch_ears',firstPaidTouch:'touch_first_charge',paidTouch:'touch_charged'}[targetKey]||snake(targetKey);
 };
 const chineseName=name.replace(names[npc]+'·','');name=alias(scope,key);
 targets=targets.flatMap(target=>{
  const [,targetScope,...rest]=target.id.split('/'),targetKey=rest.join('/');
  if(targetScope==='event'&&targetKey==='当前时段进门问候池')return dialogueProfiles[npc].greetings.map(slot=>({id:poolId(npc,'client','greetings.'+slot.from),name:alias('client','greetings.'+slot.from),chineseName:'进门问候池（'+String(slot.from).padStart(2,'0')+':00时段）'}));
  return [{...target,chineseName:target.name.replace(names[npc]+'·',''),name:alias(targetScope,targetKey)}];
 });
 if(targets.some(target=>target.id.includes('/event/本次点单候选池')))note+=' order 指本次点单按饮品及顾客条件合成的候选池。';
 if(targets.some(target=>target.id.includes('/event/本次点歌反馈池')))note+=' song 指本次点歌按歌曲及顾客条件合成的候选池。';
 return {type,relation,name,chineseName,targets,note};
}
function triggerEntries(npc,scope,key,getOverrides,allow){const lines=entries(npc,scope,key,getOverrides);return allow&&!allow(poolId(npc,scope,key))?(poolRelation({npc,scope,key}).type==='append'?[]:[{id:'silence',text:''}]):lines;}
function bindGroup(npc,scope,source,getOverrides,allow,getContext){
 const output={};
 for(const [key,value] of Object.entries(source)){
  if(!byId.has(poolId(npc,scope,key))){output[key]=value;continue;}
  const read=(...args)=>triggerEntries(npc,scope,key,getOverrides,allow).map(item=>{const tokens=params(scope,key);if(getContext){const values=Object.fromEntries(tokens.flatMap((token,index)=>args[index]===undefined?[]:[[token,args[index]]]));return renderText(item.text,{...getContext(),...values});}return item.text.replace(/\{[^{}]+\}/g,token=>{const index=tokens.indexOf(token);return index>=0&&args[index]!==undefined?String(args[index]):token;});});
  if(typeof value==='function')output[key]=read;else Object.defineProperty(output,key,{enumerable:true,get:read});
 }
 return output;
}
function bindClients(getOverrides,allow,getContext){
 return Object.fromEntries(Object.entries(dialogueProfiles).map(([npc,source])=>{
  const profile=bindGroup(npc,'client',source,getOverrides,allow,getContext);
  profile.greetings=source.greetings.map(slot=>({from:slot.from,to:slot.to,get lines(){return triggerEntries(npc,'client','greetings.'+slot.from,getOverrides,allow).map(item=>getContext?renderText(item.text,getContext()):item.text);}}));
  Object.defineProperty(profile,'conditionalTalk',{enumerable:true,configurable:true,get(){return catalog.filter(item=>item.npc===npc&&item.scope==='client'&&item.key.startsWith('conditional.')).flatMap(item=>triggerEntries(npc,'client',item.key,getOverrides,allow).map(line=>({when:item.key.split('.')[1],red:item.key.endsWith('.red'),line:getContext?renderText(line.text,getContext()):line.text})));}});
  return [npc,profile];
 }));
}
function bindServers(getOverrides,allow,getContext){return Object.fromEntries(Object.entries(bartenderProfiles).map(([npc,profile])=>[npc,{...profile,lines:bindGroup(npc,'server',profile.lines,getOverrides,allow,getContext)}]));}
function bindKept(getOverrides,allow,getContext){return Object.fromEntries(Object.entries(keptDrinkLines).map(([npc,lines])=>[npc,bindGroup(npc,'kept',lines,getOverrides,allow,getContext)]));}
function originalLine(npc,scope,key,text,getOverrides,getContext){const item=entries(npc,scope,key,getOverrides).find(item=>item.text===text||getContext&&renderText(item.text,getContext())===text);return item&&byId.get(poolId(npc,scope,key))?.lines.find(line=>line.id===item.id)?.text;}
const api={defaults,names,conditions,catalog,bindGroup,bindClients,bindServers,bindKept,originalLine,triggerDefault,createTriggerRolls,poolRelation,legacyWaterExtra,legacyCoasterTalk,placeholders,renderText};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AVEDBarDialogue=api;
})(globalThis);
