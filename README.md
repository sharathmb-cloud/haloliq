# HALO

The launch site for HALO, over-ear wireless headphones. One continuous, scroll-directed film in real-time 3D.

`index.html` is the whole site: one file, no external requests. Any static host can serve it.

## Host it

On Vercel, import this repository, leave the framework preset on **Other**, and leave the build command and root directory empty.

## Change it

The readable code is in `source/src`. After an edit, rebuild `index.html`:

```bash
cd source
npm install
npm run build
```

| File | What it holds |
| --- | --- |
| `body.html` | All the words, prices and specs |
| `style.css` | Type and layout |
| `01-util.js` | Maths, the calendar file, the ten part captions |
| `02-glsl.js`, `03-model.js` | Studio light, materials, the headphones |
| `04-sky.js`, `05-post.js`, `06-cymatic.js` | Sky, liquid glass, visible sound |
| `07-main.js` | Renderer and quality levels |
| `08-score.js` | The timeline: camera, light and timing for every scene |
| `09-ui.js`, `10-sound.js`, `11-loop.js` | Interface, sound, main loop |

## Credits

[three.js](https://threejs.org) (MIT). Typefaces: Anybody and Mona Sans (SIL Open Font License 1.1). Licence texts are in `source/licenses`.
