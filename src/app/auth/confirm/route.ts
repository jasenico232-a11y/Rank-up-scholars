import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getServerClient } from "@/lib/supabase/server";

/**
 * Where email links land (sign-up confirmation and sign-in links). Swaps
 * the one-time token for a session cookie, then sends the teacher on.
 * `next` may only point inside /teacher, so the link cannot bounce anyone
 * to another site.
 */
const Params = z.object({
  token_hash: z.string().min(10).max(200).optional(),
  code: z.string().min(10).max(200).optional(),
  type: z.enum(["signup", "magiclink", "email", "recovery", "invite", "email_change"]).optional(),
  next: z.string().regex(/^\/teacher(\/[A-Za-z0-9/_-]*)?$/).catch("/teacher").optional(),
});

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const p = Params.safeParse(Object.fromEntries(url.searchParams));
  const fail = NextResponse.redirect(new URL("/teacher/sign-in?error=link", url.origin));
  if (!p.success) return fail;
  const sb = await getServerClient();
  if (!sb) return fail;

  const { token_hash, code, type } = p.data;
  const { error } = token_hash && type
    ? await sb.auth.verifyOtp({ token_hash, type: type as EmailOtpType })
    : code
      ? await sb.auth.exchangeCodeForSession(code)
      : { error: new Error("no token") };
  if (error) return fail;
  return NextResponse.redirect(new URL(p.data.next ?? "/teacher", url.origin));
}
