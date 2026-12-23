import { useCallback, useEffect, useRef } from 'react';
import {
  Dimensions,
  Keyboard,
  Platform,
  TextInput,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

/** Alanın altında, klavyeyle arasında kalan boşluk */
const GAP = 24;

type Measures = {
  /** Alanın kaydırılan içerikteki yeri */
  inputTop: number;
  inputHeight: number;
  /** Şu anki kaydırma */
  offset: number;
  /** Kaydırma alanının sayfadaki yeri */
  scrollTop: number;
  scrollHeight: number;
  /** Klavye açılmadan önceki sayfa yüksekliği */
  sheetHeight: number;
  screenHeight: number;
  /** Klavyenin ekrandaki üst kenarı; yüksekliği bildirilmediyse null */
  keyboardTop: number | null;
};

/** Alanın tamamı klavyenin üstünde kalsın diye gidilecek kaydırma; zaten görünüyorsa null. */
export function getKeyboardScroll(m: Measures): number | null {
  // Klavye ekrana, diğer ölçüler sayfaya göredir; iPhone'da sayfa ekranın tepesinden başlamaz.
  const sheetTop = Math.max(m.screenHeight - m.sheetHeight, 0);
  const visibleHeight =
    m.keyboardTop === null
      ? m.scrollHeight
      : Math.min(m.scrollHeight, m.keyboardTop - sheetTop - m.scrollTop);
  // Yer çok darsa alanın üstü yukarıda kaybolmasın.
  const target = Math.min(m.inputTop + m.inputHeight + GAP - visibleHeight, m.inputTop);
  return target > m.offset ? target : null;
}

/**
 * Yazılan alanı klavyenin üstünde tutar. Telefonun kendi kaydırması alanı en iyi durumda
 * klavyeye bitişik bırakır; burada alanın tamamı ve altında boşluk görünür.
 */
export function useKeyboardScroll() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const frame = useRef({ scrollTop: 0, scrollHeight: 0, sheetHeight: 0 });

  // Hareket seçme ekranından dönünce kaydırma alanı yeniden kurulur ve en baştan başlar.
  const attach = useCallback((scroll: ScrollViewInstance | null) => {
    scrollRef.current = scroll;
    offset.current = 0;
  }, []);

  const reveal = () => {
    // Tarayıcıda ekran klavyesi bilgisi yoktur.
    if (Platform.OS === 'web') return;
    const keyboard = Keyboard.metrics();
    const input = TextInput.State.currentlyFocusedInput();
    const content = scrollRef.current?.getInnerViewRef();
    if (!keyboard || !input || !content) return;
    input.measureLayout(content, (_x, inputTop, _width, inputHeight) => {
      const y = getKeyboardScroll({
        ...frame.current,
        inputTop,
        inputHeight,
        offset: offset.current,
        screenHeight: Dimensions.get('screen').height,
        keyboardTop: keyboard.height > 0 ? keyboard.screenY : null,
      });
      if (y !== null) scrollRef.current?.scrollTo({ y, animated: true });
    });
  };

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', reveal);
    return () => subscription.remove();
  });

  return {
    /** Kaydırma alanını saran, klavye açılınca küçülebilen sayfa */
    sheetProps: {
      onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
        const { sheetHeight } = frame.current;
        frame.current.sheetHeight = Math.max(sheetHeight, nativeEvent.layout.height);
      },
    },
    scrollProps: {
      ref: attach,
      // Klavye zaten açıkken başka alana geçilince
      onFocus: reveal,
      onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
        frame.current.scrollTop = nativeEvent.layout.y;
        frame.current.scrollHeight = nativeEvent.layout.height;
        // Android'de sayfa klavyeden sonra küçülür; kaydıracak yer ancak o zaman açılır.
        reveal();
      },
      onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
        offset.current = nativeEvent.contentOffset.y;
      },
      scrollEventThrottle: 16,
    },
  };
}
