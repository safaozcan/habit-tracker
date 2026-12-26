import type { ReactNode } from 'react';
import { Modal } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

type Props = {
  visible: boolean;
  /** Android geri tuşu ve iPhone'da aşağı çekme */
  onRequestClose: () => void;
  children: ReactNode;
};

/** Aşağıdan açılan sayfa. Android'de ekranın tamamını kaplar; altta ve üstte gri şerit kalmaz. */
export function Sheet({ visible, onRequestClose, children }: Props) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onRequestClose}
    >
      <SafeAreaProvider>{children}</SafeAreaProvider>
    </Modal>
  );
}
