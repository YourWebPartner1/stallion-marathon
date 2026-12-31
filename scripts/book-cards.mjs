// The four pictures on the Book Now cards, cut from Maya's 8K artwork (31 December 2026). Only parts
// without the words on it: the prize money is off the site for now.
//   node scripts/book-cards.mjs <the 8K JPG>  → public/book/card-*.webp
import sharp from "sharp";
const src = process.argv[2], W = 1440, H = 900;
// Left, top and width in the artwork (7680 × 4320); every picture is 16:10.
const cuts = { marathon: [3348, 115, 4332], run: [3348, 914, 2074], workshops: [3150, 0, 2230], adoption: [2304, 3414, 1443] };
const svg = (inside) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${inside}</svg>`);
const over = {
  // The rider's hair and the runners' heads around the eagle fade into the night, where the tortoise stands.
  workshops: svg(`<linearGradient id="g" x2="0" y2="1"><stop offset=".61" stop-color="#260642" stop-opacity="0"/><stop offset=".69" stop-color="#260642"/><stop offset="1" stop-color="#3d0f6b"/></linearGradient><radialGradient id="h"><stop offset=".76" stop-color="#1f0438"/><stop offset="1" stop-color="#1f0438" stop-opacity="0"/></radialGradient><ellipse cx="1460" cy="590" rx="280" ry="220" fill="url(#h)"/><rect width="100%" height="100%" fill="url(#g)"/>`),
  // Quiet behind the NGOs' logos.
  adoption: svg(`<linearGradient id="g" x2="0" y2="1"><stop offset=".1" stop-color="#1f0438" stop-opacity="0"/><stop offset=".34" stop-color="#1f0438" stop-opacity=".86"/><stop offset=".66" stop-color="#1f0438" stop-opacity=".86"/><stop offset=".9" stop-color="#1f0438" stop-opacity="0"/></linearGradient><rect width="100%" height="100%" fill="url(#g)"/>`),
};
for (const [name, [left, top, width]] of Object.entries(cuts)) {
  const cut = sharp(src).extract({ left, top, width, height: Math.floor((width * H) / W) }).resize(W, H);
  const info = await cut.composite(over[name] ? [{ input: over[name] }] : []).webp({ quality: 82, smartSubsample: true }).toFile(`public/book/card-${name}.webp`);
  console.log(name, info.width, info.height, info.size);
}
