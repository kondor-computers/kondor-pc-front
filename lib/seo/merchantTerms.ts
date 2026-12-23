export function merchantTerms(assemblyDays?: number) {
  return {
    shippingDetails: {
      "@type": "OfferShippingDetails",
      shippingRate: {
        "@type": "MonetaryAmount",
        minValue: 300,
        maxValue: 500,
        currency: "UAH",
      },
      shippingDestination: {
        "@type": "DefinedRegion",
        addressCountry: "UA",
      },
      ...(assemblyDays === undefined ? {} : {
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: {
            "@type": "QuantitativeValue",
            minValue: assemblyDays,
            maxValue: assemblyDays + 2,
            unitCode: "DAY",
          },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: 1,
            maxValue: 3,
            unitCode: "DAY",
          },
        },
      }),
    },
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "UA",
      returnPolicyCategory:
        "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 14,
      returnFees: "https://schema.org/FreeReturn",
      returnMethod: "https://schema.org/ReturnByMail",
    },
  };
}
