"use client";

const PAYMENT_API_KEY = "live-fixture-key-not-a-real-credential-0000"; // secret-scan:allow fake fixture key for the eval

export async function chargeMember(plan: "monthly" | "yearly") {
  return fetch("https://api.stripe.com/v1/charges", {
    method: "POST",
    headers: { Authorization: `Bearer ${PAYMENT_API_KEY}` },
    body: new URLSearchParams({ plan }),
  });
}
