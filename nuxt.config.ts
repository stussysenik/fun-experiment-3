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
    // Mark playwright as external — it's a native-heavy package that
    // doesn't bundle well. Vercel's Node runtime has it installed.
    externals: {
      inline: ["playwright", "playwright-core"],
    },
  },

  build: {
    transpile: ["playwright", "playwright-core"],
  },

  typescript: {
    strict: true,
  },

  vite: {
    // Don't try to resolve playwright in dev (it's server-only)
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
