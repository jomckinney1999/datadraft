import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Deletes the signed-in account. Progress and the subscription row go with
 * the user (ON DELETE CASCADE). Stripe keeps the invoices, which is the
 * payment record the draft privacy policy says we don't erase.
 *
 * A live Season Pass is canceled first, so deleting an account can't leave
 * a card on a subscription nobody can reach. Confirmation is in the body
 * so a stray POST doesn't do it.
 */

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { confirm?: string };
  if (body.confirm !== "delete my account") {
    return NextResponse.json({ error: "Confirmation missing." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("http")) {
    return NextResponse.json({ error: "Account deletion isn't configured yet." }, { status: 503 });
  }

  const admin = createAdminClient();
  const { data: sub, error: readError } = await admin
    .from("subscriptions")
    .select("stripe_subscription_id, status")
    .eq("user_id", user.id)
    .eq("tier", "practice")
    .maybeSingle();
  if (readError) {
    console.error("[account] couldn't read the subscription", readError.message);
    return NextResponse.json({ error: "Couldn't check billing. Try again in a moment." }, { status: 500 });
  }

  const subscriptionId = sub?.stripe_subscription_id as string | null | undefined;
  if (subscriptionId && sub?.status !== "canceled") {
    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { error: "Cancel the Season Pass before deleting this account." },
        { status: 409 },
      );
    }
    try {
      await getStripe().subscriptions.cancel(subscriptionId);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!/No such subscription/i.test(message)) {
        console.error("[account] couldn't cancel Stripe", message);
        return NextResponse.json(
          { error: "Couldn't cancel billing. Use Manage or cancel, then delete the account." },
          { status: 502 },
        );
      }
    }
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("[account] delete failed", error.message);
    return NextResponse.json({ error: "Couldn't delete the account. Try again in a moment." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
