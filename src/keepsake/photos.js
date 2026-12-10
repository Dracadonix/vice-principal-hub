// Shrinks a photo of a handwritten card before it is stored, so the
// collection stays small enough to move between devices.
export async function readPhoto(file, maxSide = 1600) {
  if (!/^image\//.test(file?.type || '')) throw new Error('That file is not a picture.');
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.85));
    if (blob) return { bytes: await blob.arrayBuffer(), type: 'image/jpeg', name: file.name };
  } catch { /* fall through: keep the original */ }
  return { bytes: await file.arrayBuffer(), type: file.type, name: file.name };
}

/** Object URLs for stored photos. Call the returned revoke() when done. */
export function photoUrls(photos) {
  const urls = photos.map((p) => ({ id: p.id, name: p.name, url: URL.createObjectURL(new Blob([p.bytes], { type: p.type })) }));
  return { urls, revoke: () => urls.forEach((u) => URL.revokeObjectURL(u.url)) };
}
