import type {Ref} from 'react';
import type {StyleProp, ViewStyle} from 'react-native';

export interface SearchFieldProps {
  value: string;
  onChangeText(value: string): void;
  placeholder: string;
  accessibilityLabel?: string;
  clearLabel?: string;
  embedded?: boolean;
  onSubmit?(value: string): void;
  onEscape?(): void;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<{focus(): void, blur(): void, clear(): void}>;
}
