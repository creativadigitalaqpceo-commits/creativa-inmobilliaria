export const MAX_PROPERTY_PHOTOS = 4;

/**
 * Normaliza la lista de fotos de una propiedad asegurando entre 1 y 4 fotos únicas.
 */
export function normalizePropertyPhotos(imageUrl?: string, galleryUrls?: string[]): string[] {
  const result: string[] = [];
  const pushUnique = (url?: string) => {
    if (!url || typeof url !== 'string') return;
    const trimmed = url.trim();
    if (!trimmed) return;
    if (!result.includes(trimmed)) {
      result.push(trimmed);
    }
  };

  pushUnique(imageUrl);
  if (Array.isArray(galleryUrls)) {
    for (const u of galleryUrls) {
      if (result.length >= MAX_PROPERTY_PHOTOS) break;
      pushUnique(u);
    }
  }

  return result.slice(0, MAX_PROPERTY_PHOTOS);
}

export type ImageUploadPurpose = 'avatar' | 'logo' | 'banner' | 'receipt' | 'property' | 'other';

export const IMAGE_UPLOAD_PRESETS: Record<
  ImageUploadPurpose,
  { maxDimension: number; quality: number; preserveTransparency: boolean }
> = {
  avatar: { maxDimension: 512, quality: 0.84, preserveTransparency: false },
  logo: { maxDimension: 512, quality: 0.86, preserveTransparency: true },
  banner: { maxDimension: 1200, quality: 0.78, preserveTransparency: false },
  receipt: { maxDimension: 1000, quality: 0.78, preserveTransparency: false },
  property: { maxDimension: 1200, quality: 0.78, preserveTransparency: false },
  other: { maxDimension: 1000, quality: 0.8, preserveTransparency: true },
};

/**
 * Comprime y redimensiona una imagen seleccionada desde PC o Cámara/Galería de Móvil
 * usando Canvas para mantener cada foto ligera y compatible con Supabase.
 * Si preserveTransparency = true y el archivo soporta canal alfa (PNG/WEBP/SVG),
 * conserva la transparencia (ideal para logos).
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1200,
  quality = 0.78,
  preserveTransparency = false
): Promise<string> {
  const isImageMime = file.type.startsWith('image/');
  const hasImageExt = /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif|svg)$/i.test(file.name);

  if (!isImageMime && !hasImageExt) {
    throw new Error(`El archivo "${file.name}" no es una imagen válida (JPG, PNG, WEBP).`);
  }

  const mayHaveAlpha =
    preserveTransparency &&
    (/image\/(png|webp|gif|svg)/i.test(file.type) || /\.(png|webp|gif|svg)$/i.test(file.name));

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const imageEl = new Image();
      imageEl.onload = () => resolve(imageEl);
      imageEl.onerror = () =>
        reject(new Error(`No se pudo procesar la imagen "${file.name}". Intenta con JPG, PNG o WEBP.`));
      imageEl.src = objectUrl;
    });

    let targetWidth = img.naturalWidth || img.width;
    let targetHeight = img.naturalHeight || img.height;

    if (targetWidth <= 0 || targetHeight <= 0) {
      throw new Error(`La imagen "${file.name}" no tiene dimensiones válidas.`);
    }

    if (targetWidth > maxDimension || targetHeight > maxDimension) {
      if (targetWidth >= targetHeight) {
        targetHeight = Math.round((targetHeight * maxDimension) / targetWidth);
        targetWidth = maxDimension;
      } else {
        targetWidth = Math.round((targetWidth * maxDimension) / targetHeight);
        targetHeight = maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return await readFileAsDataURL(file);
    }

    if (!mayHaveAlpha) {
      // Fondo blanco limpio para fotos estándar al convertir a JPEG
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    } else {
      ctx.clearRect(0, 0, targetWidth, targetHeight);
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    if (mayHaveAlpha) {
      // Intentar WebP con transparencia; fallback a PNG si el navegador no codifica WebP
      const webpDataUrl = canvas.toDataURL('image/webp', quality);
      if (webpDataUrl.startsWith('data:image/webp')) {
        return webpDataUrl;
      }
      return canvas.toDataURL('image/png');
    }

    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo de imagen.'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo local.'));
    reader.readAsDataURL(file);
  });
}
