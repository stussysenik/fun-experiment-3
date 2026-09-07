// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  devtools: { enabled: true },

  ssr: true,
  modules: [],

  runtimeConfig: {
    playwrightHeadless: true,
  },

  nitro: {
    preset: "vercel",
  },

  typescript: {
    strict: true,
  },

  vite: {
    // Don't try to pre-bundle playwright in dev (it's server-only
    // and has native deps that don't bundle well)
    optimizeDeps: {
      exclude: ["playwright", "playwright-core"],
    },
  },

  app: {
    head: {
      title: "proloq — distill any website into a spec",
      meta: [
        {
          name: "description",
          content:
            "Turn any URL into a queryable, verifiable UI spec. Pixel-rigorous tests from a single command.",
        },
      ],
    },
  },

  compatibilityDate: "2024-11-01",
});
