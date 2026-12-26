import { Text, useWindowDimensions, type TextProps } from 'react-native';

/**
 * Tek satırlık yazı: sığmazsa biraz küçülür, yine sığmazsa sonu "…" olur. Telefonda büyük yazı seçiliyse
 * okunabilsin diye alt satıra geçebilir.
 */
export function OneLine(props: TextProps) {
  const single = useWindowDimensions().fontScale <= 1.3;
  return (
    <Text
      numberOfLines={single ? 1 : undefined}
      adjustsFontSizeToFit={single}
      minimumFontScale={0.85}
      {...props}
    />
  );
}
