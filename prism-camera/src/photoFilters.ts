import { Ionicons } from '@expo/vector-icons';
import { FilterMode, ImageFormat, MipmapMode, Skia } from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

export type FilterId = 'original' | 'mono' | 'vivid';

export type FilterDefinition = {
  id: FilterId;
  name: string;
  hint: string;
  accent: string;
  icon: keyof typeof Ionicons.glyphMap;
};

export const FILTERS: FilterDefinition[] = [
  { id: 'original', name: 'Natural', hint: 'สีจริง', accent: '#BEE3E6', icon: 'leaf-outline' },
  { id: 'mono', name: 'Mono', hint: 'ขาวดำ', accent: '#5B6775', icon: 'contrast-outline' },
  { id: 'vivid', name: 'Pop', hint: 'สีสดชัด', accent: '#FFB36B', icon: 'sunny-outline' },
];

const MONO_MATRIX = [
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0.2126, 0.7152, 0.0722, 0, 0,
  0, 0, 0, 1, 0,
];

const VIVID_MATRIX = [
  // Stable "Vivid" filter used by the original assignment: brighten each
  // colour channel without negative coefficients. This is intentionally
  // simpler than a true saturation matrix because Expo Go + Skia on iOS can
  // render matrices containing negative values as a completely black image.
  1.28, 0.04, 0.01, 0, 0,
  0.03, 1.18, 0.03, 0, 0,
  0.01, 0.04, 1.24, 0, 0,
  0, 0, 0, 1, 0,
];

export async function processPhoto(uri: string, filter: FilterId): Promise<string> {
  if (filter === 'original') return uri;

  // Camera photos can be 12MP or larger. Rendering that size in an offscreen
  // Skia surface can exhaust Expo Go's memory on iOS, so normalise and resize
  // the image before applying the colour matrix.
  const prepared = await manipulateAsync(
    uri,
    [{ resize: { width: 1600 } }],
    { compress: 0.9, format: SaveFormat.JPEG }
  );

  const data = await Skia.Data.fromURI(prepared.uri);
  const source = Skia.Image.MakeImageFromEncoded(data);
  if (!source) {
    data.dispose();
    throw new Error('Unable to decode captured image.');
  }

  const surface = Skia.Surface.MakeOffscreen(source.width(), source.height());
  if (!surface) {
    source.dispose();
    data.dispose();
    throw new Error('Unable to create image surface.');
  }

  const paint = Skia.Paint();
  let output: ReturnType<typeof surface.makeImageSnapshot> | null = null;

  try {
    paint.setColorFilter(
      Skia.ColorFilter.MakeMatrix(filter === 'mono' ? MONO_MATRIX : VIVID_MATRIX)
    );

    surface.getCanvas().drawImageRectOptions(
      source,
      { x: 0, y: 0, width: source.width(), height: source.height() },
      { x: 0, y: 0, width: source.width(), height: source.height() },
      FilterMode.Linear,
      MipmapMode.None,
      paint
    );
    surface.flush();

    output = surface.makeImageSnapshot();
    const bytes = output.encodeToBytes(ImageFormat.JPEG, 90);
    const result = new File(Paths.cache, `prism-${filter}-${Date.now()}.jpg`);
    result.create({ overwrite: true, intermediates: true });
    result.write(bytes);
    return result.uri;
  } finally {
    output?.dispose();
    paint.dispose();
    source.dispose();
    data.dispose();
    surface.dispose();
  }
}
