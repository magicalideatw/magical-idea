"use client";

import {
  useState,
  FormEvent,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ChangeEvent,
} from "react";
import { Send, Mail, MessageCircle, ChevronDown, Loader2 } from "lucide-react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { SITE } from "@/lib/constants";
import {
  EVENT_TYPE_OPTIONS,
  MAGIC_PERFORMANCE_SERVICE,
  SERVICE_NEED_OPTIONS,
  TIME_SLOT_OPTIONS,
} from "@/lib/inquiry";
import {
  ADDON_SERVICES,
  BASE_PRICE_EXCLUDES_TRAVEL,
  formatPriceFrom,
  getMagicPlanPriceLabel,
  LIGHTING_SOUND_TIME_NOTE,
  LIGHTING_SOUND_USAGE_TIERS,
  lightingSoundTierPriceLabel,
  MAGIC_PERFORMANCE_MIN_PRICE,
  MAGIC_PLANS,
  QUOTE_ONLY_LABEL,
} from "@/lib/pricing";
import {
  calculateInquiryQuote,
  ESTIMATE_DISCLAIMER,
  formatEstimatedTotal,
  formatServiceSubtotal,
} from "@/lib/quote";
import {
  TRAVEL_FEE_CITY_OPTIONS,
  TRAVEL_FEE_NOTE,
} from "@/lib/travel-fees";
import Toast, { ToastType } from "./Toast";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

const labelClass = "block text-gold/70 text-xs tracking-[0.15em] uppercase mb-2";
const inputClass =
  "w-full px-4 py-3.5 bg-black/50 border border-gold/10 rounded-xl text-white placeholder:text-white/25 focus:outline-none focus:border-gold/40 focus:ring-1 focus:ring-gold/20 transition-all duration-300 disabled:opacity-50";
const selectWrapperClass = "relative";
const selectClass =
  "w-full px-4 py-3.5 bg-black/50 border border-gold/10 rounded-xl text-white focus:outline-none focus:border-gold/40 focus:ring-1 focus:ring-gold/20 transition-all duration-300 appearance-none cursor-pointer disabled:opacity-50";

function Field({
  label,
  htmlFor,
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
        {required && <span className="text-gold ml-1">*</span>}
      </label>
      {children}
    </div>
  );
}

function SelectField({
  id,
  name,
  label,
  required,
  placeholder,
  options,
  disabled,
  hint,
  value,
  onChange,
}: {
  id: string;
  name: string;
  label: string;
  required?: boolean;
  placeholder: string;
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
  hint?: string;
  value?: string;
  onChange?: (value: string) => void;
}) {
  const controlled = value !== undefined;

  return (
    <Field label={label} htmlFor={id} required={required}>
      {hint ? (
        <p className="text-white/35 text-xs leading-relaxed mb-3 -mt-1">
          {hint}
        </p>
      ) : null}
      <div className={selectWrapperClass}>
        <select
          id={id}
          name={name}
          required={required}
          disabled={disabled}
          className={selectClass}
          {...(controlled
            ? {
                value,
                onChange: (event: ChangeEvent<HTMLSelectElement>) =>
                  onChange?.(event.target.value),
              }
            : { defaultValue: "" })}
        >
          <option value="" disabled className="bg-surface text-white/50">
            {placeholder}
          </option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-surface text-white">
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gold/50 pointer-events-none" />
      </div>
    </Field>
  );
}

function TimeSelectField({
  id,
  label,
  required,
  value,
  onChange,
  disabled,
  placeholder,
}: {
  id: string;
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder: string;
}) {
  return (
    <Field label={label} htmlFor={id} required={required}>
      <div className={selectWrapperClass}>
        <select
          id={id}
          required={required}
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={selectClass}
          aria-label={`${label}（24 小時制）`}
        >
          <option
            value=""
            disabled={required}
            className="bg-surface text-white/50"
          >
            {placeholder}
          </option>
          {TIME_SLOT_OPTIONS.map((option) => (
            <option key={option} value={option} className="bg-surface text-white">
              {option}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gold/50 pointer-events-none" />
      </div>
    </Field>
  );
}

function ServiceNeedsField({
  selected,
  onChange,
  disabled,
}: {
  selected: string[];
  onChange: (values: string[]) => void;
  disabled?: boolean;
}) {
  const toggle = (value: string) => {
    if (disabled) return;

    onChange(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value],
    );
  };

  return (
    <Field label="需要的服務" htmlFor="service-magic-performance" required>
      <p className="text-white/35 text-xs leading-relaxed mb-3 -mt-1">
        可複選多項服務
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {SERVICE_NEED_OPTIONS.map((option) => {
          const isSelected = selected.includes(option.value);

          return (
            <button
              key={option.value}
              type="button"
              id={
                option.value === "magic-performance"
                  ? "service-magic-performance"
                  : undefined
              }
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => toggle(option.value)}
              className={`w-full px-4 py-3.5 rounded-xl border text-left text-sm transition-all duration-300 disabled:opacity-50 ${
                isSelected
                  ? "border-gold/50 bg-gold/10 text-white"
                  : "border-gold/10 bg-black/50 text-white/60 hover:border-gold/25 hover:text-white/80"
              }`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`w-4 h-4 rounded border shrink-0 flex items-center justify-center ${
                    isSelected
                      ? "border-gold bg-gold text-black"
                      : "border-gold/30 bg-transparent"
                  }`}
                  aria-hidden="true"
                >
                  {isSelected ? (
                    <span className="text-[10px] font-bold leading-none">✓</span>
                  ) : null}
                </span>
                <span className="flex-1">
                  {option.label}
                  <span className="block text-xs text-gold/70 mt-1">
                    {option.value === "magic-performance"
                      ? formatPriceFrom(MAGIC_PERFORMANCE_MIN_PRICE)
                      : option.value === "lighting"
                        ? formatPriceFrom(ADDON_SERVICES.lighting.priceFrom)
                        : option.value === "sound"
                          ? formatPriceFrom(ADDON_SERVICES.sound.priceFrom)
                          : QUOTE_ONLY_LABEL}
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Field>
  );
}

function MagicPlanField({
  selected,
  onChange,
  disabled,
}: {
  selected: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Field label="魔術演出方案" htmlFor="magic-plan-classic-show" required>
      <p className="text-white/35 text-xs leading-relaxed mb-3 -mt-1">
        請選擇一項演出方案。{BASE_PRICE_EXCLUDES_TRAVEL}
      </p>
      <div className="grid grid-cols-1 gap-3">
        {MAGIC_PLANS.map((plan) => {
          const isSelected = selected === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              id={plan.id === "classic-show" ? "magic-plan-classic-show" : undefined}
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => onChange(plan.id)}
              className={`w-full px-4 py-3.5 rounded-xl border text-left text-sm transition-all duration-300 disabled:opacity-50 ${
                isSelected
                  ? "border-gold/50 bg-gold/10 text-white"
                  : "border-gold/10 bg-black/50 text-white/60 hover:border-gold/25 hover:text-white/80"
              }`}
            >
              <span className="flex items-start gap-3">
                <span
                  className={`mt-0.5 w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                    isSelected
                      ? "border-gold bg-gold text-black"
                      : "border-gold/30 bg-transparent"
                  }`}
                  aria-hidden="true"
                >
                  {isSelected ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-black" />
                  ) : null}
                </span>
                <span>
                  <span className="block text-white/90">
                    {plan.title}
                    {plan.duration ? `｜${plan.duration}` : ""}
                  </span>
                  <span className="block text-gold/80 mt-1">
                    {getMagicPlanPriceLabel(plan)}
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Field>
  );
}

function LightingSoundDurationField({
  selected,
  selectedCount,
  onChange,
  disabled,
}: {
  selected: string;
  selectedCount: number;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Field
      label="燈光／音響活動使用時間"
      htmlFor="lighting-sound-duration-up-to-2"
      required
    >
      <p className="text-white/35 text-xs leading-relaxed mb-3 -mt-1">
        {LIGHTING_SOUND_TIME_NOTE}
      </p>
      <div className="grid grid-cols-1 gap-3">
        {LIGHTING_SOUND_USAGE_TIERS.map((tier) => {
          const isSelected = selected === tier.id;
          return (
            <button
              key={tier.id}
              type="button"
              id={
                tier.id === "up-to-2"
                  ? "lighting-sound-duration-up-to-2"
                  : undefined
              }
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => onChange(tier.id)}
              className={`w-full px-4 py-3.5 rounded-xl border text-left text-sm transition-all duration-300 disabled:opacity-50 ${
                isSelected
                  ? "border-gold/50 bg-gold/10 text-white"
                  : "border-gold/10 bg-black/50 text-white/60 hover:border-gold/25 hover:text-white/80"
              }`}
            >
              <span className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-3">
                  <span
                    className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                      isSelected
                        ? "border-gold bg-gold text-black"
                        : "border-gold/30 bg-transparent"
                    }`}
                    aria-hidden="true"
                  >
                    {isSelected ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-black" />
                    ) : null}
                  </span>
                  <span className="text-white/90">{tier.label}</span>
                </span>
                <span className="text-gold/80 shrink-0">
                  {lightingSoundTierPriceLabel(tier, selectedCount)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Field>
  );
}

function EstimatePanel({
  quote,
}: {
  quote: ReturnType<typeof calculateInquiryQuote>;
}) {
  return (
    <div className="p-5 sm:p-6 rounded-xl border border-gold/15 bg-black/40 space-y-4">
      <p className="font-display text-base text-white/90">即時預估費用</p>
      {quote.lineItems.length === 0 ? (
        <p className="text-white/40 text-sm leading-relaxed">
          選擇服務方案與活動縣市後，將顯示初步費用估算。
        </p>
      ) : (
        <div className="space-y-3">
          {quote.lineItems.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-4 text-sm"
            >
              <span className="text-white/60">{item.label}</span>
              <span className="text-gold/85 text-right shrink-0">
                {item.display}
                {item.quoteOnly ? (
                  <span className="block text-white/40 text-xs mt-0.5">
                    尚未計入
                  </span>
                ) : null}
              </span>
            </div>
          ))}
          <div className="h-px bg-gold/10" />
          <div className="flex items-start justify-between gap-4 text-sm">
            <span className="text-white/60">服務費用小計</span>
            <span className="text-gold/85">{formatServiceSubtotal(quote)}</span>
          </div>
          <div className="flex items-start justify-between gap-4 text-sm">
            <span className="text-white/60">基本車馬費</span>
            <span className="text-gold/85 text-right">
              {quote.travelLabel}
              {quote.travelQuoteOnly ? (
                <span className="block text-white/40 text-xs mt-0.5">
                  尚未計入
                </span>
              ) : null}
            </span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <span className="text-white/80 text-sm">預估總金額</span>
            <span className="font-display text-lg text-gold text-right">
              {formatEstimatedTotal(quote)}
            </span>
          </div>
        </div>
      )}
      {quote.uncountedItems.length > 0 ? (
        <p className="text-white/45 text-xs leading-relaxed">
          尚未計入：{quote.uncountedItems.join("、")}
        </p>
      ) : null}
      <p className="text-white/35 text-xs leading-relaxed">{TRAVEL_FEE_NOTE}</p>
      <p className="text-white/35 text-xs leading-relaxed">{ESTIMATE_DISCLAIMER}</p>
    </div>
  );
}

export default function ContactForm() {
  const [loading, setLoading] = useState(false);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [magicPlan, setMagicPlan] = useState("");
  const [lightingSoundDuration, setLightingSoundDuration] = useState("");
  const [eventCity, setEventCity] = useState("");
  const [eventStartTime, setEventStartTime] = useState("");
  const [eventEndTime, setEventEndTime] = useState("");
  const [magicPerformanceTime, setMagicPerformanceTime] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(
    null,
  );

  const formLoadedAtRef = useRef(Date.now());
  const turnstileRef = useRef<TurnstileInstance>(null);

  useEffect(() => {
    formLoadedAtRef.current = Date.now();
  }, []);

  const closeToast = useCallback(() => setToast(null), []);

  const includesMagic = selectedServices.includes(MAGIC_PERFORMANCE_SERVICE);
  const includesLighting = selectedServices.includes("lighting");
  const includesSound = selectedServices.includes("sound");
  const includesEquipment = includesLighting || includesSound;
  const equipmentCount = Number(includesLighting) + Number(includesSound);
  const quote = useMemo(
    () =>
      calculateInquiryQuote({
        services: selectedServices,
        magicPlanId: magicPlan,
        lightingSoundDurationId: lightingSoundDuration,
        city: eventCity,
      }),
    [selectedServices, magicPlan, lightingSoundDuration, eventCity],
  );

  const resetTimeFields = () => {
    setEventStartTime("");
    setEventEndTime("");
    setMagicPerformanceTime("");
  };

  const handleServicesChange = (values: string[]) => {
    setSelectedServices(values);
    if (!values.includes(MAGIC_PERFORMANCE_SERVICE)) {
      setMagicPerformanceTime("");
      setMagicPlan("");
    }
    if (!values.includes("lighting") && !values.includes("sound")) {
      setLightingSoundDuration("");
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setToast(null);

    if (selectedServices.length === 0) {
      setToast({
        type: "error",
        message: "請至少選擇一項需要的服務。",
      });
      return;
    }

    if (includesMagic && !magicPlan) {
      setToast({
        type: "error",
        message: "請選擇魔術演出方案。",
      });
      return;
    }

    if (includesEquipment && !lightingSoundDuration) {
      setToast({
        type: "error",
        message: "請選擇燈光／音響活動使用時間。",
      });
      return;
    }

    const resolvedMagicTime = includesMagic ? magicPerformanceTime : "";

    if (!eventStartTime) {
      setToast({
        type: "error",
        message: "請選擇活動開始時間。",
      });
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setToast({
        type: "error",
        message: "送出失敗，請稍後再試。",
      });
      return;
    }

    setLoading(true);

    const form = e.currentTarget;
    const formData = new FormData(form);

    const payload = {
      name: formData.get("name"),
      phone: formData.get("phone"),
      email: formData.get("email"),
      date: formData.get("eventDate"),
      eventCity,
      location: formData.get("eventLocation"),
      eventStartTime,
      eventEndTime,
      magicPerformanceTime: resolvedMagicTime,
      expectedGuests: formData.get("expectedGuests") ?? "",
      eventType: formData.get("eventType"),
      services: selectedServices,
      magicPlan,
      lightingSoundDuration: includesEquipment ? lightingSoundDuration : "",
      message: formData.get("notes") ?? "",
      website: formData.get("website") ?? "",
      _formLoadedAt: formLoadedAtRef.current,
      turnstileToken: turnstileToken || undefined,
    };

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      let result: { success?: boolean; error?: string } = {};

      try {
        result = (await response.json()) as { success?: boolean; error?: string };
      } catch {
        result = {};
      }

      if (response.ok && result.success === true) {
        form.reset();
        setSelectedServices([]);
        setMagicPlan("");
        setLightingSoundDuration("");
        setEventCity("");
        resetTimeFields();
        setTurnstileToken("");
        turnstileRef.current?.reset();
        formLoadedAtRef.current = Date.now();
        setToast({
          type: "success",
          message: "詢價已送出，我們會盡快與您聯絡。",
        });
        return;
      }

      setToast({
        type: "error",
        message: result.error ?? "送出失敗，請稍後再試。",
      });
      turnstileRef.current?.reset();
      setTurnstileToken("");
    } catch {
      setToast({
        type: "error",
        message: "送出失敗，請稍後再試。",
      });
      turnstileRef.current?.reset();
      setTurnstileToken("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Toast
        message={toast?.message ?? ""}
        type={toast?.type ?? "success"}
        visible={toast !== null}
        onClose={closeToast}
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16">
        <div className="lg:col-span-2 space-y-8">
          <div>
            <p className="text-gold text-xs tracking-[0.3em] uppercase mb-3 font-light">
              Get In Touch
            </p>
            <h3 className="font-display text-2xl md:text-3xl text-white mb-4">
              <span className="gold-gradient-text">聯絡方式</span>
            </h3>
            <p className="text-white/50 text-sm leading-relaxed">
              歡迎填寫詢價表單或透過 LINE 與我們聯繫，
              我們將在 24 小時內回覆您的需求。
            </p>
            <div className="mt-6 h-px w-12 shimmer-line" />
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-4 p-5 rounded-2xl bg-surface-elevated/40 border border-gold/10 hover:border-gold/25 transition-colors">
              <div className="w-11 h-11 rounded-xl bg-gold/10 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5 text-gold" />
              </div>
              <div>
                <p className="text-gold/60 text-xs uppercase tracking-wider">LINE</p>
                <p className="text-white/80 text-sm mt-0.5">{SITE.lineDisplay}</p>
              </div>
            </div>
            <a
              href={`mailto:${SITE.email}`}
              className="flex items-center gap-4 p-5 rounded-2xl bg-surface-elevated/40 border border-gold/10 hover:border-gold/25 transition-colors"
            >
              <div className="w-11 h-11 rounded-xl bg-gold/10 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5 text-gold" />
              </div>
              <div>
                <p className="text-gold/60 text-xs uppercase tracking-wider">Email</p>
                <p className="text-white/80 text-sm mt-0.5 hover:text-gold transition-colors break-all">
                  {SITE.email}
                </p>
              </div>
            </a>
          </div>
        </div>

        <div className="lg:col-span-3">
          <form
            onSubmit={handleSubmit}
            className="relative p-8 md:p-10 rounded-2xl bg-surface-elevated/40 border border-gold/10 gold-glow space-y-6"
          >
            <div
              aria-hidden="true"
              className="absolute -left-[9999px] h-px w-px overflow-hidden opacity-0"
            >
              <label htmlFor="website">Website</label>
              <input
                type="text"
                id="website"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                defaultValue=""
              />
            </div>

            <div className="pb-2 border-b border-gold/10 mb-2">
              <p className="font-display text-lg text-white/90">詢價表單</p>
              <p className="text-white/40 text-xs mt-1">
                標示 <span className="text-gold">*</span> 為必填欄位
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <Field label="姓名" htmlFor="name" required>
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  disabled={loading}
                  className={inputClass}
                  placeholder="請輸入姓名"
                />
              </Field>

              <Field label="電話" htmlFor="phone" required>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  required
                  disabled={loading}
                  className={inputClass}
                  placeholder="請輸入聯絡電話"
                />
              </Field>
            </div>

            <Field label="Email" htmlFor="email" required>
              <input
                type="email"
                id="email"
                name="email"
                required
                disabled={loading}
                className={inputClass}
                placeholder="請輸入 Email"
              />
            </Field>

            <Field label="活動日期" htmlFor="eventDate" required>
              <input
                type="date"
                id="eventDate"
                name="eventDate"
                required
                disabled={loading}
                min={new Date().toISOString().split("T")[0]}
                className={`${inputClass} [color-scheme:dark]`}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <TimeSelectField
                id="eventStartTime"
                label="活動開始時間"
                required
                value={eventStartTime}
                onChange={setEventStartTime}
                disabled={loading}
                placeholder="請選擇開始時間"
              />

              <TimeSelectField
                id="eventEndTime"
                label="活動結束時間"
                value={eventEndTime}
                onChange={setEventEndTime}
                disabled={loading}
                placeholder="請選擇結束時間"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <SelectField
                id="eventCity"
                name="eventCity"
                label="活動縣市"
                required
                disabled={loading}
                placeholder="請選擇活動縣市"
                options={TRAVEL_FEE_CITY_OPTIONS}
                value={eventCity}
                onChange={setEventCity}
              />

              <Field label="詳細活動地點" htmlFor="eventLocation" required>
                <input
                  type="text"
                  id="eventLocation"
                  name="eventLocation"
                  required
                  disabled={loading}
                  className={inputClass}
                  placeholder="例：信義區某飯店"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <SelectField
                id="eventType"
                name="eventType"
                label="活動類型"
                required
                disabled={loading}
                placeholder="請選擇活動類型"
                options={EVENT_TYPE_OPTIONS}
              />

              <Field label="預計活動人數" htmlFor="expectedGuests">
                <input
                  type="number"
                  id="expectedGuests"
                  name="expectedGuests"
                  min={1}
                  disabled={loading}
                  className={inputClass}
                  placeholder="例：200"
                />
              </Field>
            </div>

            <ServiceNeedsField
              selected={selectedServices}
              onChange={handleServicesChange}
              disabled={loading}
            />

            {includesMagic ? (
              <>
                <MagicPlanField
                  selected={magicPlan}
                  onChange={setMagicPlan}
                  disabled={loading}
                />
                <TimeSelectField
                  id="magicPerformanceTime"
                  label="預計魔術演出時間"
                  value={magicPerformanceTime}
                  onChange={setMagicPerformanceTime}
                  disabled={loading}
                  placeholder="請選擇演出時間"
                />
              </>
            ) : null}

            {includesEquipment ? (
              <LightingSoundDurationField
                selected={lightingSoundDuration}
                selectedCount={equipmentCount}
                onChange={setLightingSoundDuration}
                disabled={loading}
              />
            ) : null}

            <EstimatePanel quote={quote} />

            <Field label="備註（選填）" htmlFor="notes">
              <textarea
                id="notes"
                name="notes"
                rows={4}
                disabled={loading}
                className={`${inputClass} resize-none`}
                placeholder="如有特殊演出需求、預算考量、場地設備或其他需求，歡迎在此補充說明。"
              />
            </Field>

            {TURNSTILE_SITE_KEY ? (
              <div className="flex justify-start">
                <Turnstile
                  ref={turnstileRef}
                  siteKey={TURNSTILE_SITE_KEY}
                  onSuccess={setTurnstileToken}
                  onExpire={() => setTurnstileToken("")}
                  onError={() => setTurnstileToken("")}
                  options={{ theme: "dark", size: "normal" }}
                />
              </div>
            ) : null}

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-10 py-4 bg-gold text-black font-medium rounded-full hover:bg-gold-light transition-all duration-300 gold-glow disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    送出中...
                  </>
                ) : (
                  <>
                    送出詢價
                    <Send className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
