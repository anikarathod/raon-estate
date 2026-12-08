
"use client";

import { useState } from "react";

type EMICalculatorProps = {
  propertyPrice?: number;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function EMICalculator({
  propertyPrice = 10000000,
}: EMICalculatorProps) {

  const [price, setPrice] = useState(
    Number.isFinite(propertyPrice) && propertyPrice > 0
      ? propertyPrice
      : 10000000
  );

  const [downPaymentPercent, setDownPaymentPercent] =
    useState(20);

  const [interestRate, setInterestRate] =
    useState(8.5);

  const [tenure, setTenure] = useState(20);

  const downPayment =
    price * (downPaymentPercent / 100);

  const loanAmount =
    Math.max(0, price - downPayment);

  const monthlyRate =
    interestRate / 12 / 100;

  const totalMonths = tenure * 12;

  const emi =
    monthlyRate === 0
      ? loanAmount / totalMonths
      : (
          loanAmount *
          monthlyRate *
          Math.pow(1 + monthlyRate, totalMonths)
        ) /
        (
          Math.pow(1 + monthlyRate, totalMonths) - 1
        );

  const totalPayment = emi * totalMonths;

  const totalInterest = Math.max(
    0,
    totalPayment - loanAmount
  );

  const principalPercent =
    totalPayment > 0
      ? (loanAmount / totalPayment) * 100
      : 100;

  const interestPercent = 100 - principalPercent;

  const sliderClass =
    "h-2 w-full cursor-pointer appearance-none rounded-full bg-[#E3E7EF] accent-[#087D23]";

  return (
    <section
      id="emi-calculator"
      className="scroll-mt-32 rounded-2xl border border-[#DCE1EB] bg-white p-5 shadow-sm sm:p-8"
    >

      {/* SECTION HEADER */}

      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#087D23]">
        Financial Planning
      </p>

      <h2 className="font-serif text-2xl font-semibold text-[#1D1945] sm:text-3xl">
        Home Loan EMI Calculator
      </h2>

      <div className="mb-5 mt-4 h-1 w-12 rounded-full bg-[#12B51C]" />

      <p className="mb-8 text-sm leading-relaxed text-[#687085]">
        Estimate your monthly home loan payments
        and plan your property purchase with confidence.
      </p>

      <div className="grid gap-8 xl:grid-cols-2">

        {/* CALCULATOR INPUTS */}

        <div className="space-y-7">

          {/* PROPERTY PRICE */}

          <div>

            <label
              htmlFor="emi-property-price"
              className="mb-3 block text-sm font-semibold text-[#1D1945]"
            >
              Property Price
            </label>

            <div className="flex items-center overflow-hidden rounded-lg border border-[#DCE1EB] focus-within:border-[#087D23]">

              <span className="bg-[#F1F3F7] px-4 py-3 font-semibold text-[#1D1945]">
                ₹
              </span>

              <input
                id="emi-property-price"
                type="number"
                min={0}
                max={10000000000}
                step={100000}
                value={price || ""}
                onChange={(e) => {
                  const value = Number(e.target.value);

                  setPrice(
                    Number.isFinite(value)
                      ? Math.min(
                          10000000000,
                          Math.max(0, value)
                        )
                      : 0
                  );
                }}
                className="w-full min-w-0 bg-white px-4 py-3 text-sm font-medium text-[#1D1945] outline-none"
              />

            </div>

            <p className="mt-2 text-xs text-[#687085]">
              {formatCurrency(price)}
            </p>

          </div>

          {/* DOWN PAYMENT */}

          <div>

            <div className="mb-4 flex items-center justify-between gap-3">

              <label
                htmlFor="emi-down-payment"
                className="text-sm font-semibold text-[#1D1945]"
              >
                Down Payment
              </label>

              <span className="rounded-md bg-[#E3F6E7] px-3 py-1.5 text-sm font-semibold text-[#087D23]">
                {downPaymentPercent}%
              </span>

            </div>

            <input
              id="emi-down-payment"
              type="range"
              min={10}
              max={90}
              step={5}
              value={downPaymentPercent}
              onChange={(e) =>
                setDownPaymentPercent(
                  Number(e.target.value)
                )
              }
              className={sliderClass}
            />

            <div className="mt-2 flex justify-between text-xs text-[#687085]">
              <span>10%</span>
              <span>90%</span>
            </div>

            <p className="mt-3 text-sm font-medium text-[#087D23]">
              {formatCurrency(downPayment)}
            </p>

          </div>

          {/* INTEREST RATE */}

          <div>

            <div className="mb-4 flex items-center justify-between gap-3">

              <label
                htmlFor="emi-interest-rate"
                className="text-sm font-semibold text-[#1D1945]"
              >
                Annual Interest Rate
              </label>

              <span className="rounded-md bg-[#E3F6E7] px-3 py-1.5 text-sm font-semibold text-[#087D23]">
                {interestRate.toFixed(1)}%
              </span>

            </div>

            <input
              id="emi-interest-rate"
              type="range"
              min={5}
              max={15}
              step={0.1}
              value={interestRate}
              onChange={(e) =>
                setInterestRate(Number(e.target.value))
              }
              className={sliderClass}
            />

            <div className="mt-2 flex justify-between text-xs text-[#687085]">
              <span>5%</span>
              <span>15%</span>
            </div>

          </div>

          {/* LOAN TENURE */}

          <div>

            <div className="mb-4 flex items-center justify-between gap-3">

              <label
                htmlFor="emi-tenure"
                className="text-sm font-semibold text-[#1D1945]"
              >
                Loan Tenure
              </label>

              <span className="rounded-md bg-[#E3F6E7] px-3 py-1.5 text-sm font-semibold text-[#087D23]">
                {tenure} Years
              </span>

            </div>

            <input
              id="emi-tenure"
              type="range"
              min={5}
              max={30}
              step={1}
              value={tenure}
              onChange={(e) =>
                setTenure(Number(e.target.value))
              }
              className={sliderClass}
            />

            <div className="mt-2 flex justify-between text-xs text-[#687085]">
              <span>5 Years</span>
              <span>30 Years</span>
            </div>

          </div>

          {/* RESET BUTTON */}

          <button
            type="button"
            onClick={() => {
              setPrice(
                Number.isFinite(propertyPrice) &&
                propertyPrice > 0
                  ? propertyPrice
                  : 10000000
              );

              setDownPaymentPercent(20);
              setInterestRate(8.5);
              setTenure(20);
            }}
            className="rounded-lg border border-[#DCE1EB] px-5 py-3 text-sm font-medium text-[#1D1945] transition-colors hover:border-[#087D23] hover:text-[#087D23]"
          >
            Reset Calculator
          </button>

        </div>

        {/* CALCULATOR RESULTS */}

        <div className="overflow-hidden rounded-2xl border border-[#DCE1EB] bg-[#FAFBFD]">

          {/* MONTHLY EMI */}

          <div className="bg-[#1D1945] px-5 py-7 text-center text-white">

            <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-[#F2D927]">
              Estimated Monthly EMI
            </p>

            <p className="break-all font-serif text-3xl font-semibold sm:text-4xl">
              {formatCurrency(emi)}
            </p>

            <p className="mt-2 text-xs text-white/70">
              Per Month
            </p>

          </div>

          <div className="flex h-1">
            <span className="w-1/4 bg-[#FF0808]" />
            <span className="w-2/4 bg-[#12B51C]" />
            <span className="w-1/4 bg-[#F2D927]" />
          </div>

          <div className="p-5">

            {/* DONUT CHART */}

            <div className="relative mx-auto my-5 h-44 w-44">

              <svg
                viewBox="0 0 120 120"
                className="h-full w-full -rotate-90"
                role="img"
                aria-label={`Loan principal ${principalPercent.toFixed(1)} percent, interest ${interestPercent.toFixed(1)} percent`}
              >

                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke="#E3E7EF"
                  strokeWidth="15"
                />

                {totalPayment > 0 && (
                  <>
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      stroke="#1D1945"
                      strokeWidth="15"
                      pathLength="100"
                      strokeDasharray={`${principalPercent} ${100 - principalPercent}`}
                    />

                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      stroke="#12B51C"
                      strokeWidth="15"
                      pathLength="100"
                      strokeDasharray={`${interestPercent} ${100 - interestPercent}`}
                      strokeDashoffset={-principalPercent}
                    />
                  </>
                )}

              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">

                <p className="font-serif text-2xl font-semibold text-[#1D1945]">
                  {tenure}
                </p>

                <p className="text-xs text-[#687085]">
                  Years
                </p>

              </div>

            </div>

            {/* CHART LEGEND */}

            <div className="mb-6 flex flex-wrap justify-center gap-4 text-xs text-[#687085]">

              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-[#1D1945]" />
                Principal
              </div>

              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-[#12B51C]" />
                Interest
              </div>

            </div>

            {/* PAYMENT BREAKDOWN */}

            <div className="divide-y divide-[#DCE1EB]">

              {[
                {
                  label: "Property Price",
                  value: price,
                },
                {
                  label: "Down Payment",
                  value: downPayment,
                },
                {
                  label: "Loan Amount",
                  value: loanAmount,
                },
                {
                  label: "Total Interest",
                  value: totalInterest,
                },
              ].map((item) => (

                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 py-3.5"
                >

                  <span className="text-xs text-[#687085] sm:text-sm">
                    {item.label}
                  </span>

                  <span className="text-right text-sm font-semibold text-[#1D1945]">
                    {formatCurrency(item.value)}
                  </span>

                </div>

              ))}

            </div>

            <div className="mt-4 rounded-xl border border-green-200 bg-[#E3F6E7] p-4">

              <p className="text-xs font-medium text-[#087D23]">
                Total Loan Repayment
              </p>

              <p className="mt-2 break-all font-serif text-2xl font-semibold text-[#087D23]">
                {formatCurrency(totalPayment)}
              </p>

              <p className="mt-1 text-xs text-[#687085]">
                Principal + Interest
              </p>

            </div>

          </div>

        </div>

      </div>

      {/* DISCLAIMER */}

      <div className="mt-7 rounded-lg border border-[#DCE1EB] bg-[#FAFBFD] p-4">

        <p className="text-xs leading-relaxed text-[#687085]">

          <strong className="text-[#1D1945]">
            Disclaimer:
          </strong>{" "}

          This calculator provides indicative estimates
          for planning purposes only. Actual interest
          rates, loan eligibility, processing fees and
          repayment terms depend on the lender.
          The calculation assumes a constant interest
          rate throughout the loan tenure and excludes
          additional charges.

        </p>

      </div>

    </section>
  );
}
