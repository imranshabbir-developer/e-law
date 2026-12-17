import createMiddleware from "next-intl/middleware";

export default createMiddleware({
  locales: ["en", "ur"],
  defaultLocale: "en",
  localePrefix: "as-needed",
});

export const config = {
  matcher: ["/", "/(en|ur)/:path*", "/((?!api|_next|_vercel|.*\\..*).*)"],
};
