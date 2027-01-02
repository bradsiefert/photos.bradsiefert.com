// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  app: {
    head: {
      htmlAttrs: {
          lang: 'en',
      },
      title: 'Brad Siefert / Photography',
      meta: [
        { name: 'description', content: "I'm a Chicago-based photographer and Product Designer experienced in portraits, landscapes, travel, long-exposure, and instant film photography." },
        { property: "og:image", content: 'https://photos.bradsiefert.com/sharing-tile.jpg' },
      ],
      script: [
       { src: '/jquery-1.11.1.min.js', tagPosition: 'bodyClose' },
       { src: '/bootstrap.min.js', tagPosition: 'bodyClose' },
       { src: '/jquery.flexslider.js', tagPosition: 'bodyClose' }
      ]
    }
  },
  router: {
    options: {
      linkExactActiveClass: 'active',
    }
  },
  css: [
    '@/css/fontfaces.css',
    '@/css/bootstrap.css',
    '@/css/customize.css',
    '@/css/flexslider.css'
  ],
  modules: ['@nuxt/image', '@nuxt/a11y', '@nuxt/hints'],
  image: {
    quality: 81,
    format: ['avif', 'webp'],
    // @ts-ignore - process.env is available at build time
    provider: process.env.NUXT_IMAGE_PROVIDER || 'ipx'
  },
  ssr: true,
  srcDir: '.',
  compatibilityDate: '2025-10-09',
  vite: {
    ssr: {
      noExternal: ['ipx']
    }
  }
})