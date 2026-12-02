import React from "react";
import Script from "next/script";

const GIVEBUTTER_SCRIPT =
  "https://widgets.givebutter.com/latest.umd.cjs?acct=rBlrlyhpJgkomh0t&p=other";

// Givebutter form widget IDs, one per campaign.
const GIVEBUTTER_FORMS = {
  main: "pEZByX",
  puppets: "pzePZm",
} as const;

interface DonateWidgetProps {
  form?: keyof typeof GIVEBUTTER_FORMS;
}

export const DonateWidget: React.FC<DonateWidgetProps> = ({ form = "main" }) => (
  <div className="max-w-[440px]">
    <p className="text-sm text-white mb-4">
      Donations go through{" "}
      <strong className="text-[#FFD600]">Our City Buffalo Inc</strong>, a
      501(c)(3) nonprofit, and are{" "}
      <strong className="text-[#FFD600]">tax-deductible</strong>.
    </p>
    <Script src={GIVEBUTTER_SCRIPT} strategy="afterInteractive" />
    <givebutter-widget id={GIVEBUTTER_FORMS[form]} />
  </div>
);
