# Friday Ice Cream: concept website

React, Vite and Three.js. Every gelato pan is made from a shape, colour, sauce and topping, so there are no 3D model files to update.

## Run it on your computer
Needs Node 20 or newer.

    npm install
    npm run dev

## Put it online

**Option A: just the website (Vercel, Cloudflare Pages, any host).**
Build command `npm run build`, output folder `dist`. The Friday form then saves only in the browser that uses it.

**Option B: website plus a working owner's form (Cloudflare Workers).**

    npx wrangler login
    npx wrangler kv namespace create MENU     # paste the id it prints into wrangler.toml
    npx wrangler secret put OWNER_KEY         # choose a long password for the owner
    npm run deploy

The owner opens `your-address/#owner`, changes a pan and types that password. Customers see the new menu within about a minute.

Link previews on WhatsApp and Instagram need your final address: make a file called `.env` containing `VITE_SITE_URL=https://your-address` before you build.

## Where things are
| File | What it holds |
| --- | --- |
| `src/data.js` | Menu, past flavours, address, hours, phone |
| `src/App.jsx` | The page |
| `src/Owner.jsx` | The Friday form (`#owner`) |
| `src/Story.jsx` | The story picture of a cup |
| `src/Lite.jsx`, `public/still/` | The light version for devices without 3D |
| `src/gl/bake.js` | Makes the gelato surface |
| `src/gl/shop.js` | The building: sign, room, counter, courtyard, compound wall, red gate |
| `src/gl/man.js` | The man in the orange cap, his wave and the "hi" bubble |
| `src/gl/brand.js` | The red FRI/DAY sign. It is set in Nunito Sans, a close open font; swap in the owner's logo file here |
| `src/gl/front.js`, `Stage.js` | Big pan and cup; camera, scrolling and speed control |
| `worker/index.js`, `wrangler.toml` | The small server for option B |

## Before a real launch
- Ask the owner to approve the site and confirm the menu, hours, cup sizes and phone number, and ask for the original logo file.
- The man is a cartoon in the shop's uniform, not a portrait. Making him look like a real member of staff needs that person's permission first.
- Then remove the "Concept demo" line in `src/App.jsx` and `index.html`, and the `noindex` line in `index.html` so Google can list the site.
- If you change the look of the shop or the built-in menu, the pictures in `public/still/` and `public/share.jpg` need new screenshots.
