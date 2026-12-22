export async function resizeAndCompressImage(file, maxWidth = 1200, quality = 0.75) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await new Promise((resolve) => img.onload = resolve);
  const naturalWidth = img.naturalWidth;
  const naturalHeight = img.naturalHeight;
  const ratio = naturalWidth / naturalHeight;
  const targetWidth = Math.min(maxWidth, naturalWidth);
  const targetHeight = targetWidth / ratio;
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  const blob = new Blob([canvas.toBlob()], { type: 'image/jpeg' });
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      resolve(blob);
    }, 'image/jpeg', quality);
  });
}