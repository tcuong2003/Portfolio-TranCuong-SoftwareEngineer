# Tran Cuong — Portfolio

**[View the live site →](https://tran-cuong-portfolio.vercel.app)**

My personal portfolio, told as a 3D scroll story. A small character breaks apart and rebuilds itself in a new scene as you scroll through my experience, projects and contact details.

![The opening scene of the portfolio](docs/hero.jpg)

| Experience | Projects |
| --- | --- |
| ![Experience scene](docs/experience.jpg) | ![Projects scene](docs/work.jpg) |
| **About** | **Contact** |
| ![About scene](docs/about.jpg) | ![Contact scene](docs/contact.jpg) |

## Features

- **3D built in code:** the character and props are made with Three.js, with no model files to download.
- **English and Vietnamese**, with light and dark themes.
- **Responsive:** the layout adapts to desktops, tablets and phones.
- **Works for everyone:** still poses for visitors who prefer reduced motion, and a readable page without WebGL.
- **Adapts to slower devices:** rendering quality steps down when the frame rate stays low.

## Built with

React · TypeScript · Vite · Three.js · Lenis

## Run it locally

```sh
npm install
npm run dev
```

To check the production version:

```sh
npm run build
npm run preview
```

## Where things are

| To change | Edit |
| --- | --- |
| Links, experience, project, skills | `src/profile.ts` |
| English and Vietnamese text | `src/locale.ts` |
| Character and hair | `src/scene/character.ts`, `src/scene/hair.ts` |
| Props in each scene | `src/scene/props.ts` |
| Poses and scroll timing | `src/scene/stage.ts` |
| Colors and layout | `src/style.css` |

<details>
<summary>Deploying to Vercel</summary>

Every push to `main` deploys automatically. Build settings are in `vercel.json`, and no backend is needed. To use a custom domain in the canonical link and social preview, set `SITE_URL` to the full address.

</details>

## Contact

[LinkedIn](https://www.linkedin.com/in/trancuong2003/) · [GitHub](https://github.com/tcuong2003) · [Email](mailto:trancuong4896@gmail.com)
