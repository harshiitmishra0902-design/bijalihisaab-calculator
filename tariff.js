/**
 * Chhattisgarh (CSPDCL LV-1 Domestic) Electricity Bill & Watt Calculator
 */

export const CSPDCL_SLABS = [
  { id: 'slab1', label: '0 – 100 units', limit: 100, rate: 4.4 },
  { id: 'slab2', label: '101 – 200 units', limit: 100, rate: 4.5 },
  { id: 'slab3', label: '201 – 400 units', limit: 200, rate: 6.0 },
  { id: 'slab4', label: '401 – 600 units', limit: 200, rate: 7.0 },
  { id: 'slab5', label: 'Above 600 units', limit: Infinity, rate: 8.8 },
];

/**
 * Calculate inclusive/elapsed days between two YYYY-MM-DD dates.
 */
export function calculateDaysBetween(startDateStr, endDateStr) {
  if (!startDateStr || !endDateStr) return 0;
  const start = new Date(`${startDateStr}T00:00:00`);
  const end = new Date(`${endDateStr}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diffMs = end.getTime() - start.getTime();
  return Math.round(diffMs / 86400000);
}

/**
 * Compute energy, watt-hours, average watts, and itemized CSPDCL or flat-rate bill.
 */
export function calculateBill({
  startReading,
  endReading,
  startDate,
  endDate,
  mode = 'cspdcl', // 'cspdcl' | 'flat'
  prorateSlabs = true,
  flatRate = 6.5,
  sanctionedLoadKw = 1,
  includeFixedCharge = true,
  includeVca = true,
  vcaRate = 0.3,
  includeDuty = true,
  dutyPercent = 8,
  applyHalfBijli = false,
}) {
  const days = calculateDaysBetween(startDate, endDate);
  const validDates = days > 0;
  const units = Math.max(0, Number((endReading - startReading).toFixed(1)));
  const wattHours = Math.round(units * 1000);
  const avgDailyUnits = validDates ? units / days : 0;
  const avgWatts = validDates ? wattHours / (days * 24) : 0;
  const billingMonths = validDates ? Math.max(1, days / 30) : 1;

  let energyCharge = 0;
  const slabBreakdown = [];

  if (mode === 'flat') {
    energyCharge = units * flatRate;
    slabBreakdown.push({
      label: `Flat Rate (${units.toFixed(1)} kWh × ₹${flatRate.toFixed(2)})`,
      units,
      rate: flatRate,
      amount: energyCharge,
    });
  } else {
    const scale = prorateSlabs && validDates ? billingMonths : 1;
    let remaining = units;

    for (const slab of CSPDCL_SLABS) {
      if (remaining <= 0) break;
      const scaledLimit = slab.limit === Infinity ? Infinity : slab.limit * scale;
      const usedInSlab = Math.min(remaining, scaledLimit);
      const amount = usedInSlab * slab.rate;

      slabBreakdown.push({
        label: slab.label,
        units: usedInSlab,
        rate: slab.rate,
        amount,
      });

      energyCharge += amount;
      remaining = Number((remaining - usedInSlab).toFixed(4));
    }
  }

  const fixedCharge =
    mode === 'cspdcl' && includeFixedCharge
      ? sanctionedLoadKw * 20 * (prorateSlabs && validDates ? billingMonths : 1)
      : 0;

  const vcaCharge = mode === 'cspdcl' && includeVca ? units * vcaRate : 0;
  const dutyCharge = mode === 'cspdcl' && includeDuty ? energyCharge * (dutyPercent / 100) : 0;

  // Half Bijli Yojana: 50% subsidy on energy charge up to 400 units/month
  let subsidyDiscount = 0;
  if (mode === 'cspdcl' && applyHalfBijli) {
    const monthlyLimit = 400 * (prorateSlabs && validDates ? billingMonths : 1);
    if (units <= monthlyLimit) {
      subsidyDiscount = energyCharge * 0.5;
    } else if (units > 0) {
      // Pro-rata portion of energy charge for first 400 units/month
      let eligibleCharge = 0;
      let rem = monthlyLimit;
      for (const item of slabBreakdown) {
        if (rem <= 0) break;
        const take = Math.min(rem, item.units);
        eligibleCharge += take * item.rate;
        rem -= take;
      }
      subsidyDiscount = eligibleCharge * 0.5;
    }
  }

  const totalAmount = Math.max(
    0,
    energyCharge + fixedCharge + vcaCharge + dutyCharge - subsidyDiscount
  );

  const effectivePerUnit = units > 0 ? totalAmount / units : 0;

  return {
    days,
    validDates,
    billingMonths,
    units,
    wattHours,
    avgDailyUnits,
    avgWatts,
    slabBreakdown,
    energyCharge,
    fixedCharge,
    vcaCharge,
    dutyCharge,
    subsidyDiscount,
    totalAmount,
    effectivePerUnit,
  };
}
