# Tran Cuong — Portfolio

**[View the live site →](https://tran-cuong-portfolio.vercel.app)**

My personal portfolio, told as a 3D journey through space. A small character assembles itself above a planet, flies through a tunnel of light between jobs, and carries on through my projects, background and contact details as you scroll.

![The opening scene of the portfolio](docs/hero.jpg)

| Experience | Projects |
| --- | --- |
| ![Experience scene](docs/experience.jpg) | ![Projects scene](docs/work.jpg) |
| **About** | **Skills** |
| ![About scene](docs/about.jpg) | ![Skills scene](docs/skills.jpg) |
| **Flight between jobs** | **Contact** |
| ![Flying through the light tunnel](docs/flight.jpg) | ![Contact scene](docs/contact.jpg) |

## Features

- **3D built in code:** the character, props, nebula and light tunnel are made with Three.js and custom shaders, with no model files to download.
- **Interactive:** drag the character to turn it, click to make it jump, or steer it with the mouse in flight.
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
| Nebula, stars and planet | `src/scene/backdrop.ts` |
| Portal and light tunnel | `src/scene/warp.ts` |
| Poses, scene colors and scroll timing | `src/scene/stage.ts` |
| Colors and layout | `src/style.css` |

<details>
<summary>Deploying to Vercel</summary>

Every push to `main` deploys automatically. Build settings are in `vercel.json`, and no backend is needed. To use a custom domain in the canonical link and social preview, set `SITE_URL` to the full address.

</details>

## Contact

[LinkedIn](https://www.linkedin.com/in/trancuong2003/) · [GitHub](https://github.com/tcuong2003) · [Email](mailto:trancuong4896@gmail.com)
