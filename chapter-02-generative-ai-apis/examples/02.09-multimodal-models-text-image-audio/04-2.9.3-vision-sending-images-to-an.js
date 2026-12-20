import sharp from 'sharp';       // npm i sharp

async function prepareImage(path, sideMax = 1568) {
  const buf = await sharp(path).rotate()                     // respects the EXIF orientation
    .resize({ width: sideMax, height: sideMax, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85 }).toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}
