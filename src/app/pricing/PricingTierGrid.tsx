"use client";

import AnimatedSection from "@/components/AnimatedSection";
import SectionHeading from "@/components/SectionHeading";
import { PRICING_DISCLAIMER } from "@/lib/seo";
import {
  BASE_PRICE_EXCLUDES_TRAVEL,
  getMagicPlanPriceLabel,
  MAGIC_PLANS,
  PRICING_HEADLINE,
} from "@/lib/pricing";

function isFixedPrice(price: string) {
  return price.startsWith("NT$");
}

export default function PricingTierGrid() {
  return (
    <section className="section-padding bg-surface">
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12">
        <AnimatedSection>
          <SectionHeading
            align="left"
            title="演出價格"
            description={PRICING_HEADLINE}
          />
        </AnimatedSection>

        <div className="grid w-full max-w-5xl grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-6">
          {MAGIC_PLANS.map((tier, index) => {
            const price = getMagicPlanPriceLabel(tier);
            return (
              <AnimatedSection
                key={tier.id}
                delay={index * 0.06}
                className="h-full min-w-0 w-full"
              >
                <article className="flex h-full w-full min-w-0 flex-col rounded-xl border border-gold/10 bg-black/30 px-5 py-8 sm:px-7 sm:py-10">
                  <h2 className="mb-4 font-display text-lg leading-relaxed tracking-premium text-white/90 sm:text-xl">
                    {tier.pricingTitle}
                  </h2>
                  <p
                    className={`font-light leading-relaxed text-gold/80 break-words ${
                      isFixedPrice(price)
                        ? "text-xl sm:text-2xl"
                        : "text-base sm:text-lg"
                    }`}
                  >
                    {price}
                  </p>
                  {tier.subtitle ? (
                    <p className="mt-4 text-sm leading-relaxed text-white/55">
                      {tier.subtitle}
                    </p>
                  ) : null}
                  {tier.description ? (
                    <p className="mt-2 text-sm leading-relaxed text-white/45">
                      {tier.description}
                    </p>
                  ) : null}
                </article>
              </AnimatedSection>
            );
          })}
        </div>

        <AnimatedSection delay={0.1}>
          <p className="mt-8 max-w-3xl text-sm leading-relaxed text-white/45 sm:mt-10 sm:text-base">
            {PRICING_DISCLAIMER}
          </p>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/45 sm:text-base">
            {BASE_PRICE_EXCLUDES_TRAVEL}
          </p>
        </AnimatedSection>
      </div>
    </section>
  );
}
