import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { signedInUser } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/site";

/**
 * Opens Stripe's billing portal for the signed-in member: change plan,
 * update the card, see receipts, and cancel. That last one is the "cancel in
 * two clicks" the offer promises (docs/OFFER.md), so it has to stay one
 * button on the account page and one in the portal.
 */
export async function POST(request: Request) {
  // Not set up (no accounts or no Stripe key) is a 503, not a crash.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("http") || !process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: "Billing isn't switched on yet." }, { status: 503 });
  }
  const auth = await signedInUser();
  if (!auth) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { supabase, user } = auth;

  // The member's own row, through their own session (RLS allows reading it).
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .eq("tier", "practice")
    .maybeSingle();
  if (!sub?.stripe_customer_id) {
    return NextResponse.json({ error: "No Season Pass on this account." }, { status: 404 });
  }

  const origin = request.headers.get("origin") ?? SITE_URL;
  try {
    const portal = await getStripe().billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      return_url: `${origin}/account`,
    });
    return NextResponse.json({ url: portal.url });
  } catch (err) {
    console.error("[billing-portal]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Stripe didn't answer. Try again in a minute." }, { status: 502 });
  }
}
