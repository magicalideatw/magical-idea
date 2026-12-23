export function formatNtd(amount: number): string {
  return `NT$${amount.toLocaleString("en-US")}`;
}

export function formatPriceFrom(amount: number): string {
  return `${formatNtd(amount)} 起`;
}

export const QUOTE_ONLY_LABEL = "另行報價";

export const BASE_PRICE_EXCLUDES_TRAVEL =
  "以上基本價格不含車馬費。車馬費依活動縣市計算，同一場活動只計一次；大型設備運輸及特殊偏遠地區另行評估。";

export const MAGIC_PERFORMANCE_MIN_PRICE = 8000;

export const MAGIC_PLANS = [
  {
    id: "classic-show",
    title: "經典魔術商業秀",
    priceFrom: 8000,
    quoteOnly: false,
    duration: "約 10–15 分鐘",
    subtitle: "約 10–15 分鐘｜精選經典魔術演出",
    description: "適合企業活動、社區活動、開幕及各類商業場合",
    pricingTitle: "經典魔術商業秀",
  },
  {
    id: "close-up",
    title: "近距離魔術",
    priceFrom: 10000,
    quoteOnly: false,
    duration: "時間依需求安排",
    subtitle: "",
    description: "適合餐會、婚宴、品牌活動等需要近距離互動的場合",
    pricingTitle: "近距離魔術",
  },
  {
    id: "stage-15",
    title: "舞台魔術",
    priceFrom: 15000,
    quoteOnly: false,
    duration: "約 15 分鐘",
    subtitle: "",
    description: "適合流程較緊湊、需要精簡舞台節目的場合",
    pricingTitle: "舞台魔術｜約 15 分鐘",
  },
  {
    id: "stage-20-30",
    title: "舞台魔術",
    priceFrom: 20000,
    quoteOnly: false,
    duration: "約 20–30 分鐘",
    subtitle: "",
    description: "適合尾牙、春酒、企業晚會等需要較完整舞台演出的場合",
    pricingTitle: "舞台魔術｜約 20–30 分鐘",
  },
  {
    id: "corporate",
    title: "企業／大型活動",
    priceFrom: null,
    quoteOnly: true,
    duration: "",
    subtitle: "",
    description: "依活動規模、演出時間與製作需求報價",
    pricingTitle: "企業／大型活動",
  },
  {
    id: "custom",
    title: "客製化演出",
    priceFrom: null,
    quoteOnly: true,
    duration: "",
    subtitle: "",
    description: "依演出內容與製作需求報價",
    pricingTitle: "客製化演出",
  },
] as const;

export type MagicPlanId = (typeof MAGIC_PLANS)[number]["id"];

export const ADDON_SERVICES = {
  lighting: {
    id: "lighting",
    title: "舞台燈光服務",
    priceFrom: 5000,
    quoteOnly: false,
  },
  sound: {
    id: "sound",
    title: "音響設備服務",
    priceFrom: 5000,
    quoteOnly: false,
  },
  other: {
    id: "other",
    title: "其他服務",
    priceFrom: null,
    quoteOnly: true,
  },
} as const;

export const LIGHTING_SOUND_USAGE_TIERS = [
  {
    id: "up-to-2",
    label: "2 小時以內",
    priceFrom: 5000,
    quoteOnly: false,
  },
  {
    id: "over-2-to-4",
    label: "超過 2 至 4 小時",
    priceFrom: 7500,
    quoteOnly: false,
  },
  {
    id: "over-4-to-6",
    label: "超過 4 至 6 小時",
    priceFrom: 10000,
    quoteOnly: false,
  },
  {
    id: "over-6",
    label: "超過 6 小時",
    priceFrom: null,
    quoteOnly: true,
  },
] as const;

export type LightingSoundUsageTierId =
  (typeof LIGHTING_SOUND_USAGE_TIERS)[number]["id"];

export const LIGHTING_SOUND_BASE_PRICE = LIGHTING_SOUND_USAGE_TIERS[0].priceFrom ?? 5000;
export const LIGHTING_SOUND_COMBO_PRICE = LIGHTING_SOUND_BASE_PRICE * 2;

export const LIGHTING_SOUND_TIME_NOTE =
  "此為活動現場使用時間，不含架設與撤場。燈光及音響服務另含架設及撤場各約 1 小時。以上基本價格不含車馬費。";

export function getLightingSoundUsageTier(id: string) {
  return LIGHTING_SOUND_USAGE_TIERS.find((tier) => tier.id === id);
}

export function lightingSoundTierPriceLabel(
  tier: (typeof LIGHTING_SOUND_USAGE_TIERS)[number],
  selectedCount: number,
): string {
  if (tier.quoteOnly || tier.priceFrom == null || selectedCount < 1) {
    return QUOTE_ONLY_LABEL;
  }
  return formatPriceFrom(tier.priceFrom * selectedCount);
}

export const MAGIC_PLAN_LABELS: Record<string, string> = Object.fromEntries(
  MAGIC_PLANS.map((plan) => [plan.id, `${plan.title}｜${plan.duration || QUOTE_ONLY_LABEL}`]),
);

export function getMagicPlan(id: string) {
  return MAGIC_PLANS.find((plan) => plan.id === id);
}

export function getMagicPlanPriceLabel(plan: (typeof MAGIC_PLANS)[number]): string {
  if (plan.quoteOnly || plan.priceFrom == null) return QUOTE_ONLY_LABEL;
  return formatPriceFrom(plan.priceFrom);
}

export const FAQ_MINIMUM_PRICE = `目前魔術表演最低為經典魔術商業秀 ${formatPriceFrom(MAGIC_PERFORMANCE_MIN_PRICE)}；近距離魔術 ${formatPriceFrom(10000)}；舞台魔術約 15 分鐘 ${formatPriceFrom(15000)}，約 20–30 分鐘 ${formatPriceFrom(20000)}。以上基本價格不含車馬費。`;

export const FAQ_PRICE_CALCULATION = `主要依演出形式、活動日期、地點、演出時間、活動規模及製作需求評估。經典魔術商業秀 ${formatPriceFrom(8000)}；近距離魔術 ${formatPriceFrom(10000)}；舞台魔術約 15 分鐘 ${formatPriceFrom(15000)}，約 20–30 分鐘 ${formatPriceFrom(20000)}。以上基本價格不含車馬費。`;

export const PRICING_HEADLINE = `專業魔術演出｜${formatPriceFrom(MAGIC_PERFORMANCE_MIN_PRICE)}`;
