import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/env";

const STUDENT_PREFIXES = ["/play", "/match", "/ranks", "/careers", "/locker", "/cup", "/create"];
const TEACHER_PUBLIC = ["/teacher/sign-in", "/teacher/sign-up"];

/**
 * Refreshes the Supabase session cookie and keeps each side to its own
 * routes: anonymous (student device) sessions never reach /teacher, and
 * signed-out visitors are sent to the right sign-in screen. Pages still
 * check roles against the database; this is the first gate, not the only one.
 */
export async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const signedIn = Boolean(claims?.sub);
  const anonymous = Boolean(claims?.is_anonymous);
  const path = request.nextUrl.pathname;

  const redirect = (to: string) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = "";
    const r = NextResponse.redirect(url);
    for (const c of response.cookies.getAll()) r.cookies.set(c);
    return r;
  };

  if (path.startsWith("/teacher")) {
    const isPublic = TEACHER_PUBLIC.some((p) => path.startsWith(p));
    // A student device may open the sign-in pages, so a teacher can take
    // over a shared lab computer. Everything else in /teacher is for teachers.
    if (anonymous && !isPublic) return redirect("/play");
    if (!signedIn && !isPublic) return redirect("/teacher/sign-in");
    if (signedIn && !anonymous && isPublic) return redirect("/teacher");
  } else if (STUDENT_PREFIXES.some((p) => path === p || path.startsWith(p + "/"))) {
    if (!signedIn) return redirect("/join");
    if (!anonymous) return redirect("/teacher");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|fonts/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2?)$).*)"],
};
