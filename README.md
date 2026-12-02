# photos.bradsiefert.com / Website Setup
This is my personal photography portfolio website. It was originally made using flat HTML files, then Nuxt. This branch is a static Next.js port. For more information, read the [Next.js documentation](https://nextjs.org/docs).

---

## Setup the site locally
Make sure to install the dependencies:

1. Clone the site's repository
2. In your terminal app, install the site's dependancies. (I use pnpm as my package manger to manage dependancies.):
```bash
pnpm install
```
3. In your terminal app, start the development server
```bash
pnpm run dev
```
This will on start the local development server at: http://localhost:3000

4. Navigate to the local development server in your web browser and confirm the site is running locally.

## Dealing with the production/live site
The website is hosted at [Netlify](https://netlify.com) and has continuous integration setup with the Github repository. Anytime a change is pushed to a branch, the site is rebuilt and published on Netlify.

If the change is pushed to the `master` branch, it will immediate go live to the internet at photos.bradsiefert.com. If the change is pushed to any other branch, the change will create a Deploy Preview in Netlify where the changes can be reviewed. The changes on that branch must be merged into the `master` branch for them to be built and to go live on the production site (photos.bradsiefert.com).

## Production build

`master` is still the Nuxt site. This branch builds a static export into `out/`.

```bash
pnpm run build
```