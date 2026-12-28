/**
 * Shrink a photo on the device. Re-encoding through a canvas also removes EXIF,
 * so the GPS position phones embed in photos never leaves the device.
 */
export const compressImage = (file: Blob, maxSize = 1024, quality = 0.8): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas is not available"));
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This file could not be read as an image"));
    };
    img.src = url;
  });

export const shrinkDataUrl = async (dataUrl: string, maxSize: number, quality = 0.7): Promise<string> =>
  compressImage(await (await fetch(dataUrl)).blob(), maxSize, quality);
