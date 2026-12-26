# Tran Cuong — Portfolio

A responsive English/Vietnamese portfolio based on Tran Cuong's CV. Built with React, TypeScript and Vite. A Three.js scene fixed behind the page follows the scroll: a chibi character built in code comes apart and reassembles in each section. `src/scene/stage.ts` holds the poses and scroll timing, `character.ts` the character and `props.ts` the props. The scene and Lenis load separately from the core UI. Visitors who prefer reduced motion get still poses, and the page works without WebGL.

```sh
npm install
npm run dev
```

`npm run build` checks TypeScript and renders the initial English page to `dist/index.html`. Run `npm run preview` to test the production output. Edit portfolio details in `src/profile.ts` and translated text in `src/locale.ts`.

For Vercel, use the Vite preset and the `npm run build` command. Set `SITE_URL` to the final public URL if you want to override Vercel’s production URL for canonical and social metadata. No backend is required. The site does not bundle the CV PDF or publish the phone number.
