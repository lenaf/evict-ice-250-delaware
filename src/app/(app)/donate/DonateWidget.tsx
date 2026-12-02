import React from "react";
import Script from "next/script";

const GIVEBUTTER_SCRIPT =
  "https://widgets.givebutter.com/latest.umd.cjs?acct=rBlrlyhpJgkomh0t&p=other";
const GIVEBUTTER_FORM_ID = "pEZByX";

export const DonateWidget: React.FC = () => (
  <div className="bg-white text-black border-2 border-black p-5 md:p-6">
    <Script src={GIVEBUTTER_SCRIPT} strategy="afterInteractive" />
    <givebutter-widget id={GIVEBUTTER_FORM_ID} />
    <p className="text-xs text-black/50 mt-3">
      Donations go to Our City Buffalo Inc, a 501(c)(3) nonprofit, and are
      tax-deductible to the extent allowed by law.
    </p>
  </div>
);
