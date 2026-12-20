// Content and game rules are loaded by the server only.
export const scratchTiers = [
        { id: 't1', name: 'D级配给', cost: 1000, internalEv: 0.50, mult: 1 },
        { id: 't2', name: '外勤站点', cost: 3000, internalEv: 0.56, mult: 3 },
        { id: 't3', name: '收容金库', cost: 10000, internalEv: 0.62, mult: 10 },
        { id: 't4', name: '深渊凭证', cost: 20000, internalEv: 0.68, mult: 20 },
        { id: 't5', name: '董事特批', cost: 50000, internalEv: 0.74, mult: 50 },
        { id: 't6', name: 'O5最高秘钥', cost: 100000, internalEv: 0.80, mult: 100 }
      ];
export const scratchReturnPercent=120;
export const scratchSuperJackpot=Object.freeze({multiplier:2000,chance:1/12500000});
export const scratchClimbMultipliers=Object.freeze([0,.2,.5,.8,1,1.2,2,3,5,10,20,50,100]);
// Probabilities are per ticket, before the lucky-number stamp multiplies fees.
export const scratchBombRules = Object.freeze({
  chance: .015,
  maxSealMultiplier: 5,
  outcomes: Object.freeze([
    Object.freeze({penaltyMultiplier: 2, chance: .009}),
    Object.freeze({penaltyMultiplier: 10, chance: .0045}),
    Object.freeze({penaltyMultiplier: 100, chance: .0015})
  ])
});
export const scratchGameTypes = [
        {
          type: 'three_match',
          sub: '集章领赏',
          title: '三印报喜',
          tagline: '集齐三枚同印，领取当班津贴',
          icon: '🔺',
          cellsCount: 12,
          baseTopPrize: 325000,
          bgBand: 'bg-[#141413] text-white',
          cardBg: 'bg-[#e8e2d2]',
          accentColor: 'text-[#9e1b1b]',
          rules: [
            '一、刮开票面上的 12 枚公司印章',
            '二、同一收容印章凑满三枚即成一组',
            '三、组内三格津贴相加，多组可叠加'
          ]
        },
        {
          type: 'lucky_num',
          sub: '凭号领赏',
          title: '幸运号签',
          tagline: '对上领赏号码，就有一份小惊喜',
          icon: '📡',
          cellsCount: 13,
          baseTopPrize: 650000,
          bgBand: 'bg-[#26292e] text-white',
          cardBg: 'bg-[#dfe3e6]',
          accentColor: 'text-[#141413]',
          rules: [
            '一、刮开上方 3 个领赏号与核准印',
            '二、刮开下方 9 个票号，对上领赏号即得对应奖金',
            '三、对应奖金相加，再乘核准印所示倍数'
          ]
        },
        {
          type: 'step_climb',
          sub: '十二站巡签',
          title: '步步添彩',
          tagline: '十二站升降，按终点层数领取津贴',
          icon: '⚡',
          cellsCount: 12,
          baseTopPrize: 325000,
          bgBand: 'bg-[#4a1612] text-white',
          cardBg: 'bg-[#ebe4d8]',
          accentColor: 'text-[#9e1b1b]',
          rules: [
            '一、从 0 层出发，刮开十二站的升降步数',
            '二、上升加层、回落减层，停留不变',
            '三、按最终到达的层数领取对应津贴'
          ]
        }
      ];
export const slot5x3Symbols = [
        { id: 'eye', icon: '👁️', name: '收容之眼', m3: 88, m4: 468, m5: 2600 },
        { id: 'rad', icon: '☢️', name: '高危核心', m3: 34, m4: 78, m5: 187 },
        { id: 'lock', icon: '🔺', name: '几何抑制锁', m3: 17, m4: 36, m5: 78 },
        { id: 'file', icon: '📁', name: '机密卷宗', m3: 9, m4: 18, m5: 32 },
        { id: 'dna', icon: '🧬', name: '记忆血清', m3: 6, m4: 9, m5: 15 },
        { id: 'pill', icon: '💊', name: '理智镇定剂', m3: 4, m4: 6, m5: 8 }
      ];
export const slot5x3Lines = [
        { id: 1, name: '① 中线', rows: [1, 1, 1, 1, 1] },
        { id: 2, name: '② 上线', rows: [0, 0, 0, 0, 0] },
        { id: 3, name: '③ 下线', rows: [2, 2, 2, 2, 2] },
        { id: 4, name: '④ 谷线', rows: [0, 1, 2, 1, 0] },
        { id: 5, name: '⑤ 山线', rows: [2, 1, 0, 1, 2] }
      ];
export const departmentsData = [
        {
          code: 'DIV-01 // CONTAINMENT',
          name: '收容部',
          minister: '',
          motto: '交班前请确认门锁、封条和在册数量。',
          desc: '收容部负责执行针对异常体的外勤任务，进行现场调查与初步评估收容，并对公司内收容物进行状态监测与风险管理。',
          hasBgCard: false
        },
        {
          code: 'DIV-02 // TACTICAL ARMS',
          name: '武装部',
          minister: '',
          motto: '装备领用、出勤和回收均需登记。',
          desc: '武装部负责管理公司内部的武器，维护各类武器装备的状态以满足外勤行动需求，并及时记录装备领用相关情况。',
          hasBgCard: false
        },
        {
          code: 'DIV-03 // LOGISTICS',
          name: '后勤部',
          minister: '',
          motto: '领用物资请登记，缺货可提交补给申请。',
          desc: '后勤部负责保障公司日常运行，对基础设施进行维护修缮，管理调配日常所需物资，并提供最为重要的餐饮服务。',
          hasBgCard: false
        },
        {
          code: 'DIV-04 // RESEARCH',
          name: '科研部',
          minister: '',
          motto: '实验记录请写清条件、过程和结果。',
          desc: '科研部负责收容物及异常现象的理论研究，对相关异常特性进行实验与分析，为其她部门提供技术支持。',
          hasBgCard: false
        },
        {
          code: 'DIV-05 // MEDICAL',
          name: '医疗部',
          minister: '',
          motto: '身体或精神状态异常，请联系值班人员。',
          desc: '医疗部负责为全体人员提供全面的医疗服务，承担伤病人员的救治，处理可能存在的精神污染，并为外勤任务提供必要的医疗保障。',
          hasBgCard: true // 绑定您上传的第3张医疗部宣发卡
        }
      ];
export const stocksData = [
        { code: 'AVED.VIV', name: 'VIVARIUM BIO-CORE // 活体生态舱指数', price: 4850, change: +3.4, holding: 0 },
        { code: 'AVED.ANC', name: 'REALITY ANCHOR // 现实扭曲抑制器', price: 3200, change: -1.8, holding: 0 },
        { code: 'AVED.MEM', name: 'CLASS-B AMNESTICS // 记忆滤除药剂', price: 1650, change: +1.2, holding: 0 }
      ];
