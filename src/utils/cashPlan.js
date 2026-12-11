// How a guest plans to pay cash for a booking.
//   FULL_AT_CHECKIN  pay everything at the front desk when arriving
//   DEPOSIT          pay a deposit at the front desk first, the rest at check-in
// The deposit is the price of the first night (never more than the total).
export const CASH_PLANS = { FULL: "FULL_AT_CHECKIN", DEPOSIT: "DEPOSIT" };

export const depositFor = (pricePerNight, total) => Math.min(Number(pricePerNight) || 0, Number(total) || 0);

// How much of the deposit is still unpaid (0 when the booking has no deposit plan)
export const depositLeft = (booking) =>
  booking.cashPlan === CASH_PLANS.DEPOSIT
    ? Math.max(Math.round(((booking.depositDue ?? 0) - (booking.paidAmount ?? 0)) * 100) / 100, 0)
    : 0;
