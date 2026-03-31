import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Rutas completamente públicas (no requieren sesión ni redirección)
  if (
    pathname.startsWith("/api/payments/") ||
    pathname.startsWith("/api/public/") ||
    pathname.startsWith("/api/cron/") ||
    pathname.startsWith("/checkout/")
  ) {
    return supabaseResponse;
  }

  // Rutas de auth sin sesión requerida
  if (
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/invite/")
  ) {
    return supabaseResponse;
  }

  // Auth routes: redirect to dashboard if already logged in
  if (pathname.startsWith("/login") || pathname.startsWith("/register")) {
    if (user) {
      return redirectAfterLogin(user.id, supabase, request);
    }
    return supabaseResponse;
  }

  // All protected routes require a user
  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  // Admin routes: require is_saas_admin
  if (pathname.startsWith("/admin")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_saas_admin")
      .eq("id", user.id)
      .single();

    if (!profile?.is_saas_admin) {
      // Redirect to tenant dashboard or login
      return redirectAfterLogin(user.id, supabase, request);
    }
    return supabaseResponse;
  }

  // Tenant routes: verify user belongs to the requested tenant slug
  if (pathname.startsWith("/t/")) {
    const slug = pathname.split("/")[2];
    if (!slug) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    const { data: tenantUser } = await supabase
      .from("tenant_users")
      .select("tenant_id, tenants!inner(slug)")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .single();

    const tenantData = (tenantUser as unknown as { tenants: { slug: string } | null } | null)?.tenants;

    if (!tenantUser || tenantData?.slug !== slug) {
      // User doesn't belong to this tenant — redirect to their own tenant or login
      if (tenantUser && tenantData) {
        return NextResponse.redirect(
          new URL(`/t/${tenantData.slug}/dashboard`, request.url)
        );
      }
      return NextResponse.redirect(new URL("/login", request.url));
    }

    return supabaseResponse;
  }

  return supabaseResponse;
}

async function redirectAfterLogin(
  userId: string,
  supabase: ReturnType<typeof createServerClient>,
  request: NextRequest
): Promise<NextResponse> {
  // Check if saas admin
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_saas_admin")
    .eq("id", userId)
    .single();

  if (profile?.is_saas_admin) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  // Get tenant slug
  const { data: tenantUser } = await supabase
    .from("tenant_users")
    .select("tenants!inner(slug)")
    .eq("user_id", userId)
    .eq("is_active", true)
    .single();

  const tenantData = tenantUser?.tenants as { slug: string } | null;

  if (tenantData?.slug) {
    return NextResponse.redirect(
      new URL(`/t/${tenantData.slug}/dashboard`, request.url)
    );
  }

  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/auth).*)",
  ],
};
