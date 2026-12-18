const SIZE = 256;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Crops the picture to a square and shrinks it, so it is small enough to store with the profile. */
export async function resizePhoto(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG or WebP image');
  if (file.size > MAX_FILE_BYTES) throw new Error('The photo must be smaller than 10 MB');

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new Error('This image could not be read');
    });
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot resize images');
    context.fillStyle = '#fff'; // transparent PNGs would turn black as JPEG
    context.fillRect(0, 0, SIZE, SIZE);
    context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
