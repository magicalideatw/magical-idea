import {
  SpamRejectedError,
  validateEmailFormat,
  validateEventDate,
  validateLocationContent,
  validateNameContent,
  validateNotesContent,
  validatePhoneFormat,
} from "./spam-guard";
import { getLightingSoundUsageTier, getMagicPlan } from "./pricing";
import { calculateInquiryQuote, type InquiryQuote } from "./quote";
import { getTravelFeeCity } from "./travel-fees";

export const EVENT_TYPE_OPTIONS = [
  { value: "stage-magic", label: "舞台魔術秀" },
  { value: "year-end-party", label: "尾牙春酒演出" },
  { value: "family-day", label: "企業家庭日" },
  { value: "campus", label: "校園活動" },
  { value: "wedding", label: "婚宴魔術" },
  { value: "commercial", label: "商業活動" },
  { value: "community", label: "社區活動" },
  { value: "campaign", label: "選舉／造勢活動" },
  { value: "other", label: "其他" },
] as const;

export const SERVICE_NEED_OPTIONS = [
  { value: "magic-performance", label: "魔術／舞台演出" },
  { value: "lighting", label: "舞台燈光服務" },
  { value: "sound", label: "音響設備服務" },
  { value: "other", label: "其他（備註欄描述）" },
] as const;

export const MAGIC_PERFORMANCE_SERVICE = "magic-performance";

export const TIME_SLOT_OPTIONS = Array.from({ length: 24 * 4 }, (_, index) => {
  const hour = String(Math.floor(index / 4)).padStart(2, "0");
  const minute = String((index % 4) * 15).padStart(2, "0");
  return `${hour}:${minute}`;
});

const TIME_PATTERN = /^([01]\d|2[0-3]):(00|15|30|45)$/;

const EVENT_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  EVENT_TYPE_OPTIONS.map((option) => [option.value, option.label]),
);

const SERVICE_NEED_LABELS: Record<string, string> = Object.fromEntries(
  SERVICE_NEED_OPTIONS.map((option) => [option.value, option.label]),
);

export interface InquiryFormData {
  name: string;
  phone: string;
  email: string;
  eventDate: string;
  eventCity: string;
  eventLocation: string;
  eventStartTime: string;
  eventEndTime: string;
  magicPerformanceTime: string;
  expectedGuests: string;
  eventType: string;
  services: string[];
  magicPlan: string;
  lightingSoundDuration: string;
  notes: string;
}

export interface InquiryPayload extends InquiryFormData {
  eventTypeLabel: string;
  servicesLabel: string;
  eventStartTimeLabel: string;
  eventEndTimeLabel: string;
  magicPerformanceTimeLabel: string;
  eventCityLabel: string;
  magicPlanLabel: string;
  lightingSoundDurationLabel: string;
  quote: InquiryQuote;
}

function clean(value: unknown, maxLength = 500): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function cleanServices(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();

  for (const item of value) {
    if (typeof item !== "string") continue;
    const cleaned = item.trim().slice(0, 50);
    if (!cleaned || !SERVICE_NEED_LABELS[cleaned] || seen.has(cleaned)) continue;
    seen.add(cleaned);
  }

  return SERVICE_NEED_OPTIONS.map((option) => option.value).filter((value) =>
    seen.has(value),
  );
}

function isValidTime(value: string): boolean {
  return TIME_PATTERN.test(value);
}

function formatEndTimeLabel(startTime: string, endTime: string): string {
  if (!endTime) return "";
  if (startTime && endTime < startTime) {
    return `${endTime}（隔日）`;
  }
  return endTime;
}

function reject(reason: string): never {
  throw new SpamRejectedError(reason);
}

export function parseInquiryForm(body: unknown): InquiryPayload {
  if (!body || typeof body !== "object") {
    reject("invalid-body");
  }

  const data = body as Record<string, unknown>;

  const name = clean(data.name, 100);
  const phone = clean(data.phone, 30);
  const email = clean(data.email, 200);
  const eventDate = clean(data.eventDate, 20);
  const eventCity = clean(data.eventCity, 50);
  const eventLocation = clean(data.eventLocation, 200);
  const eventStartTime = clean(data.eventStartTime, 10);
  const eventEndTime = clean(data.eventEndTime, 10);
  const magicPerformanceTime = clean(data.magicPerformanceTime, 10);
  const expectedGuests = clean(data.expectedGuests, 20);
  const eventType = clean(data.eventType, 50);
  const services = cleanServices(data.services);
  const magicPlan = clean(data.magicPlan, 50);
  const lightingSoundDuration = clean(data.lightingSoundDuration, 50);
  const notes = clean(data.notes, 2000);

  if (!name) reject("missing-name");
  if (!validateNameContent(name)) reject("invalid-name");

  if (!phone) reject("missing-phone");
  if (!validatePhoneFormat(phone)) reject("invalid-phone");

  if (!email) reject("missing-email");
  if (!validateEmailFormat(email)) reject("invalid-email");

  if (!eventDate) reject("missing-date");
  if (!validateEventDate(eventDate)) reject("invalid-date");

  const city = getTravelFeeCity(eventCity);
  if (!eventCity || !city) reject("invalid-city");

  if (!eventLocation) reject("missing-location");
  if (!validateLocationContent(eventLocation)) reject("invalid-location");

  if (expectedGuests && !/^[1-9]\d{0,5}$/.test(expectedGuests)) {
    reject("invalid-guests");
  }

  if (!eventStartTime) reject("missing-start-time");
  if (!isValidTime(eventStartTime)) reject("invalid-start-time");

  if (eventEndTime && !isValidTime(eventEndTime)) {
    reject("invalid-end-time");
  }

  if (!eventType || !EVENT_TYPE_LABELS[eventType]) {
    reject("invalid-event-type");
  }

  if (services.length === 0) {
    reject("missing-services");
  }

  const includesMagic = services.includes(MAGIC_PERFORMANCE_SERVICE);
  const resolvedMagicTime = includesMagic ? magicPerformanceTime : "";
  const resolvedMagicPlan = includesMagic ? magicPlan : "";

  if (includesMagic && !getMagicPlan(resolvedMagicPlan)) {
    reject("missing-magic-plan");
  }

  if (resolvedMagicTime && !isValidTime(resolvedMagicTime)) {
    reject("invalid-magic-time");
  }

  const includesEquipment =
    services.includes("lighting") || services.includes("sound");
  const resolvedLightingSoundDuration = includesEquipment
    ? lightingSoundDuration
    : "";

  if (
    includesEquipment &&
    !getLightingSoundUsageTier(resolvedLightingSoundDuration)
  ) {
    reject("missing-lighting-sound-duration");
  }

  const quote = calculateInquiryQuote({
    services,
    magicPlanId: resolvedMagicPlan,
    lightingSoundDurationId: resolvedLightingSoundDuration,
    city: eventCity,
  });

  if (!validateNotesContent(notes)) reject("invalid-notes");

  return {
    name,
    phone,
    email,
    eventDate,
    eventCity,
    eventLocation,
    eventStartTime,
    eventEndTime,
    magicPerformanceTime: resolvedMagicTime,
    expectedGuests,
    eventType,
    services,
    magicPlan: resolvedMagicPlan,
    lightingSoundDuration: resolvedLightingSoundDuration,
    notes,
    eventTypeLabel: EVENT_TYPE_LABELS[eventType],
    servicesLabel: services
      .map((service) => SERVICE_NEED_LABELS[service])
      .join("、"),
    eventStartTimeLabel: eventStartTime,
    eventEndTimeLabel: formatEndTimeLabel(eventStartTime, eventEndTime),
    magicPerformanceTimeLabel: resolvedMagicTime,
    eventCityLabel: city.label,
    magicPlanLabel: resolvedMagicPlan
      ? (getMagicPlan(resolvedMagicPlan)?.title ?? "")
      : "",
    lightingSoundDurationLabel: resolvedLightingSoundDuration
      ? (getLightingSoundUsageTier(resolvedLightingSoundDuration)?.label ?? "")
      : "",
    quote,
  };
}

export function parseContactForm(body: unknown): InquiryPayload {
  if (!body || typeof body !== "object") {
    reject("invalid-body");
  }

  const data = body as Record<string, unknown>;

  return parseInquiryForm({
    name: data.name,
    phone: data.phone,
    email: data.email,
    eventDate: data.date,
    eventCity: data.eventCity,
    eventLocation: data.location,
    eventStartTime: data.eventStartTime,
    eventEndTime: data.eventEndTime,
    magicPerformanceTime: data.magicPerformanceTime,
    expectedGuests: data.expectedGuests,
    eventType: data.eventType,
    services: data.services,
    magicPlan: data.magicPlan,
    lightingSoundDuration: data.lightingSoundDuration,
    notes: data.message ?? "",
  });
}
