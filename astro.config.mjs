import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import sitemap from "@astrojs/sitemap";

const site = "https://dasveganequartett.de";

const publicCardIds = Array.from({ length: 54 }, (_, index) => index + 1);

const cardPages = publicCardIds.map(
  (id) => `${site}/cards/${id}/`
);

const publicCardPaths = new Set(
  publicCardIds.map((id) => `/cards/${id}/`)
);

export default defineConfig({
  site,
  output: "server",
  adapter: vercel(),

  integrations: [
    react(),

    sitemap({
      customPages: cardPages,

      filter: (page) => {
        const pathname = new URL(page).pathname;

        const excludedPrefixes = [
          "/account/",
          "/admin/",
          "/checkout/",
        ];

        const excludedPages = [
          "/freischalten/",
          "/preorder/success/",
          "/preorder/cancelled/",
          "/forum/suggest/",
          "/forum/suggest/new/",
          "/preorder/",
        ];

        if (
          /^\/cards\/\d+\/?$/.test(pathname)
        ) {
          const normalizedPath = pathname.endsWith("/")
            ? pathname
            : `${pathname}/`;

          return publicCardPaths.has(normalizedPath);
        }

        return (
          !excludedPrefixes.some((prefix) =>
            pathname.startsWith(prefix)
          ) &&
          !excludedPages.includes(pathname)
        );
      },
    }),
  ],
});