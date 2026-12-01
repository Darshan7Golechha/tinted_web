"use client";

import { useState } from "react";
import { Money } from "@/domain/shared/value-objects/money";

export function EarningsCalculator() {
  const [units, setUnits] = useState(25);
  const [price, setPrice] = useState(1500);

  const totalRevenueMoney = Money.fromINR(units * price);
  const commissionMoney = totalRevenueMoney.platformFee();
  const netEarningsMoney = totalRevenueMoney.subtract(commissionMoney);

  const totalRevenue = totalRevenueMoney.inr;
  const netEarnings = netEarningsMoney.inr;

  return (
    <div className="bg-white border rounded-2xl p-6 md:p-8 shadow-sm">
      <h3 className="text-xl font-bold text-gray-900 font-display mb-6 text-center md:text-left">
        Calculate Your Earnings
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        {/* Sliders / Inputs */}
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-sm font-semibold">
              <span className="text-gray-600">Products sold per month</span>
              <span className="text-primary">{units} units</span>
            </div>
            <input
              type="range"
              min="1"
              max="100"
              value={units}
              onChange={(e) => setUnits(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm font-semibold">
              <span className="text-gray-600">Average price per product (₹)</span>
              <span className="text-primary">₹{price.toLocaleString("en-IN")}</span>
            </div>
            <input
              type="number"
              min="100"
              max="50000"
              value={price}
              onChange={(e) => setPrice(Math.max(0, parseInt(e.target.value) || 0))}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium transition-all"
            />
          </div>
        </div>

        {/* Live Calculation Output */}
        <div className="bg-stone-50 border border-stone-100 rounded-2xl p-6 text-center space-y-4">
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Estimated Monthly Revenue
            </p>
            <p className="text-xl font-bold text-gray-700 mt-1">
              ₹{totalRevenue.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="border-t pt-4">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Net Earnings (After 1% Commission)
            </p>
            <p className="text-3xl md:text-4xl font-bold text-primary mt-1 font-display">
              ₹{netEarnings.toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
