
export function cropTransparentImage(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(src);
      ctx.drawImage(img, 0, 0);

      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let minX = canvas.width, minY = canvas.height;
      let maxX = 0, maxY = 0;
      let found = false;

      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const alpha = data[(y * canvas.width + x) * 4 + 3];
          if (alpha > 10) {
            found = true;
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
          }
        }
      }

      if (!found) return resolve(src);

      const size = Math.max(maxX - minX, maxY - minY);
      const out = document.createElement("canvas");
      out.width = size;
      out.height = size;
      const outCtx = out.getContext("2d");
      if (!outCtx) return resolve(src);

      const offsetX = (size - (maxX - minX)) / 2;
      const offsetY = (size - (maxY - minY)) / 2;

      outCtx.drawImage(
        img,
        minX,
        minY,
        maxX - minX,
        maxY - minY,
        offsetX,
        offsetY,
        maxX - minX,
        maxY - minY
      );

      resolve(out.toDataURL("image/png"));
    };
    img.src = src;
  });
}
