import {
  ADDON_SERVICES,
  formatNtd,
  formatPriceFrom,
  getLightingSoundUsageTier,
  getMagicPlan,
  QUOTE_ONLY_LABEL,
} from "./pricing";
import { getTravelFeeCity } from "./travel-fees";

export const ESTIMATE_DISCLAIMER =
  "以上為基本服務費用及車馬費之初步估算，非正式報價。實際費用依活動日期、時間、地點、設備規模及演出需求評估。";

export type QuoteLineItem = {
  id: string;
  label: string;
  amount: number | null;
  quoteOnly: boolean;
  display: string;
};

export type InquiryQuote = {
  lineItems: QuoteLineItem[];
  serviceSubtotal: number;
  travelFee: number | null;
  travelQuoteOnly: boolean;
  travelLabel: string;
  estimatedTotal: number | null;
  uncountedItems: string[];
  hasQuoteOnlyItems: boolean;
};

function lineDisplay(amount: number | null, quoteOnly: boolean): string {
  if (quoteOnly || amount == null) return QUOTE_ONLY_LABEL;
  return formatPriceFrom(amount);
}

export function calculateInquiryQuote(input: {
  services: readonly string[];
  magicPlanId?: string;
  lightingSoundDurationId?: string;
  city?: string;
}): InquiryQuote {
  const lineItems: QuoteLineItem[] = [];
  const uncountedItems: string[] = [];

  if (input.services.includes("magic-performance") && input.magicPlanId) {
    const plan = getMagicPlan(input.magicPlanId);
    if (plan) {
      const label = plan.duration
        ? `${plan.title}｜${plan.duration}`
        : plan.title;
      lineItems.push({
        id: plan.id,
        label,
        amount: plan.priceFrom,
        quoteOnly: plan.quoteOnly,
        display: lineDisplay(plan.priceFrom, plan.quoteOnly),
      });
      if (plan.quoteOnly) uncountedItems.push(label);
    }
  }

  const includesEquipment =
    input.services.includes("lighting") || input.services.includes("sound");
  const usageTier = includesEquipment
    ? getLightingSoundUsageTier(input.lightingSoundDurationId ?? "")
    : undefined;

  const pushEquipment = (id: "lighting" | "sound") => {
    const service = ADDON_SERVICES[id];
    if (!usageTier) return;

    const quoteOnly = usageTier.quoteOnly || usageTier.priceFrom == null;
    lineItems.push({
      id: service.id,
      label: `${service.title}｜${usageTier.label}`,
      amount: quoteOnly ? null : usageTier.priceFrom,
      quoteOnly,
      display: quoteOnly ? QUOTE_ONLY_LABEL : formatPriceFrom(usageTier.priceFrom ?? 0),
    });
    if (quoteOnly) uncountedItems.push(service.title);
  };

  if (input.services.includes("lighting")) pushEquipment("lighting");
  if (input.services.includes("sound")) pushEquipment("sound");

  if (input.services.includes("other")) {
    const service = ADDON_SERVICES.other;
    lineItems.push({
      id: service.id,
      label: service.title,
      amount: null,
      quoteOnly: true,
      display: QUOTE_ONLY_LABEL,
    });
    uncountedItems.push(service.title);
  }

  const serviceSubtotal = lineItems.reduce(
    (sum, item) => sum + (item.quoteOnly || item.amount == null ? 0 : item.amount),
    0,
  );

  const city = input.city ? getTravelFeeCity(input.city) : undefined;
  const travelQuoteOnly = Boolean(city && city.fee == null);
  const travelFee = city ? city.fee : null;
  const travelLabel = !city
    ? "請先選擇活動縣市"
    : travelQuoteOnly
      ? QUOTE_ONLY_LABEL
      : formatNtd(city.fee ?? 0);

  if (travelQuoteOnly) {
    uncountedItems.push("基本車馬費");
  }

  const travelIncluded = Boolean(city) && !travelQuoteOnly;
  const estimatedTotal = !city
    ? null
    : travelIncluded
      ? serviceSubtotal + (travelFee ?? 0)
      : serviceSubtotal > 0
        ? serviceSubtotal
        : null;

  return {
    lineItems,
    serviceSubtotal,
    travelFee,
    travelQuoteOnly,
    travelLabel,
    estimatedTotal,
    uncountedItems,
    hasQuoteOnlyItems: uncountedItems.length > 0,
  };
}

export function formatQuoteAmount(amount: number, withFrom = false): string {
  return withFrom ? formatPriceFrom(amount) : formatNtd(amount);
}

export function formatServiceSubtotal(quote: InquiryQuote): string {
  if (quote.lineItems.length === 0) return "—";
  if (quote.serviceSubtotal === 0 && quote.hasQuoteOnlyItems) {
    return `${QUOTE_ONLY_LABEL}（尚未計入）`;
  }
  return formatPriceFrom(quote.serviceSubtotal);
}

export function formatEstimatedTotal(quote: InquiryQuote): string {
  if (quote.estimatedTotal == null) {
    return quote.hasQuoteOnlyItems || quote.travelQuoteOnly
      ? `${QUOTE_ONLY_LABEL}（尚未計入）`
      : "—";
  }

  if (quote.estimatedTotal === 0 && quote.hasQuoteOnlyItems) {
    return "另行報價項目尚未計入";
  }

  const amount =
    quote.serviceSubtotal > 0
      ? formatPriceFrom(quote.estimatedTotal)
      : formatNtd(quote.estimatedTotal);

  return quote.hasQuoteOnlyItems ? `${amount}（未含另行報價項目）` : amount;
}
