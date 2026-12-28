/* One authored campaign per original game. Keep this index light for the lobby. */
(function (root) {
  const chapters = {};
  function group(file, zone, rows) {
    for (const line of rows.trim().split('\n')) {
      const [id, title, blurb] = line.trim().split(' ');
      chapters[id] = { file, zone, title, blurb };
    }
  }
  group(
    'puzzles',
    'night',
    `
mirrorlight 极光灯塔 调整光路，让棱镜后的灯塔亮起来
firefly 月下花田 观察花纹，点亮整座花园
starpath 星轨航图 沿着星座画一笔，经过每条航线
pipes 深海管道 接好管道，让水流到达所有出口
robot 登月计划 编排路线，捡齐能源再回舱
memory 夜空配对 记住星图，找回成对的图案
sudoku 星格研究所 用行、列和小宫格里的线索补齐数字
`,
  );
  group(
    'puzzles',
    'forest',
    `
boxtrail 蜂蜜山谷 把蜂蜜箱推上花朵标记
colorsort 果汁工坊 分开分层的果汁，配好整瓶颜色
trafficpark 海湾车站 挪开车队，给小红车让路
bridge 山涧栈道 按照跨度架桥，帮小车过河
tangram 拼图岛 旋转拼块，填满岛上的空地
sheepguard 牧场巡逻 用有限的围栏堵住狼的去路
leapfrog 荷塘寻珠 连续跳吃，留下最后一只青蛙
twinhike 双子森林 左右镜像走位，让两只小兔同时回家
`,
  );
  group(
    'lessons',
    'sun',
    `
hanzi 字里藏画 从图意和偏旁推理汉字
mathtrain 山地快车 算出每节车厢缺少的数字
wordbuilder 造字工坊 按结构组合汉字部件
sentencepost 远方来信 把打散的词语拼成完整的信
bearclock 环球时刻表 拨好时针和分针，赶上下一班车
fairshare 森林派对 把点心公平分给每位小客人
englishshop 海岛集市 按英文清单装好不同数量的货物
market 零钱小掌柜 核算商品总价，用硬币找零
colormix 水彩画室 按配方混合颜料，修复风景画
icecream 甜点快递 记住订单，按顺序叠好冰淇淋
quietbook 旅行衣橱 按目的地搭配服装和随身物品
aquarium 珊瑚育幼园 照顾不同的小鱼，喂对每一餐
rhythm 鼓点接力 观察鼓面闪光，敲回节奏
`,
  );
  group(
    'arcade',
    'night',
    `
shooter 星云护航 躲避弹幕，收集火力，击破旗舰
snake 流星果园 绕过岩石，穿过星门吃果子
tetris 极地清障 填补冰墙缺口，消掉底部冰层
2048 数字熔炉 绕开封锁格，在规定步数内完成合成
`,
  );
  group(
    'arcade',
    'sun',
    `
fruitcut 夏日果园 连切整批果子，避开炸弹
critterdrop 漂浮群岛 借助弹性碰撞，合出目标小动物
birdblast 飞鸟破冰 拖动彩鸟聚成群，解救冰中的伙伴
petlink 潮汐沙滩 限两次拐弯，清除不断移动的贝壳
candyland 蜜糖矿洞 交换糖果，发动连锁，打碎糖霜
`,
  );
  group(
    'field',
    'forest',
    `
fireice 双人遗迹 交替控制两位伙伴，打开遗迹的闸门
buildracer 山地试车场 改装赛车，跨过起伏的坡道
mushroomwar 海峡争夺 占领增援岛，包围敌方据点
zumapath 花园环线 瞄准移动的珠链，触发同色连消
slingblocks 高塔营救 判断落点，弹射小球击倒积木
bombergarden 森林迷阵 预判十字水花，击败巡逻小怪
tankguard 雪原防线 驾驶坦克穿过掩体，保卫基地
tripletown 林间新区 在新的地块上连锁合成建筑
waterworks 引泉入海 疏通水道，让泉水经过小鸭子
bubblepop 彩虹穹顶 反弹彩球救出被困的小伙伴
brickball 晶石回廊 用墙壁反弹，击碎层层晶石
goldminer 深井寻宝 抓取矿石，完成每一份委托
ropefeast 风洞实验室 利用摆动切断绳索，让糖果落入口中
snailquest 云端小径 掌握开桥时机，护送蜗牛到达终点
`,
  );
  group(
    'world',
    'forest',
    `
toydefense 河谷城堡 选择塔位和升级顺序，抵御多路来袭
pvz 晨露花园 收集露水，布置花圃挡住害虫
cushion 海岸球房 瞄准击球，挑战不同的开局球形
den 迷雾夺旗 借助地形和兵种克制夺回旗帜
fourfall 山巅棋局 从残局开始，抢先连成四颗
campfire 峡谷远征 安排每天的行动，完成营地委托
minnows 深蓝洋流 逆流游动，长大后穿越鱼群
mooninn 观星旅店 安排不同旅客，周转客房赚取星币
`,
  );
  const count = 8;
  function read(id) {
    try {
      const a = JSON.parse(localStorage.getItem('childgame.chapter.' + id + '.wins'));
      if (Array.isArray(a)) return [...new Set(a.filter((n) => Number.isInteger(n) && n >= 1 && n <= count))];
    } catch {}
    return [];
  }
  const api = { chapters, count, read };
  if (typeof module === 'object') module.exports = api;
  else root.ChapterCatalog = api;
})(globalThis);
