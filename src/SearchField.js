import React, {useImperativeHandle, useRef} from 'react';
import {Platform, StyleSheet, TextInput, View} from 'react-native';
import {Glass, Glyph, IconButton, useTheme} from './ui';

/** @param {import('./SearchField.types').SearchFieldProps} props */
export function SearchField({
  ref, value, onChangeText, placeholder, accessibilityLabel = placeholder,
  clearLabel = '清空搜索', onSubmit, onEscape, embedded = false, style,
}) {
  const t = useTheme();
  const field = useRef(null);
  function clear() {
    onChangeText('');
    field.current?.focus();
  }
  useImperativeHandle(ref, () => ({
    focus: () => field.current?.focus(),
    blur: () => field.current?.blur(),
    clear,
  }));
  const input = (
    <View style={[styles.field, {minHeight:embedded ? 54 : 45}]}>
      <Glyph name="magnifyingglass" size={17} color={t.muted} style={styles.fixed}/>
      <TextInput ref={field} value={value} onChangeText={onChangeText} placeholder={placeholder}
        accessibilityLabel={accessibilityLabel} autoCapitalize="none" autoCorrect={false} spellCheck={false}
        style={[styles.input, {fontFamily:t.system, color:t.ink}]} selectionColor={t.accent}
        placeholderTextColor={t.muted} keyboardAppearance={t.dark ? 'dark' : 'light'}
        returnKeyType="search" submitBehavior={onSubmit ? 'submit' : 'blurAndSubmit'}
        onSubmitEditing={e => onSubmit?.(e.nativeEvent.text ?? value)}
        onKeyPress={({nativeEvent:e}) => {if (e.key === 'Escape' && !('isComposing' in e && e.isComposing)) onEscape?.();}}/>
      {value ? <IconButton name="xmark" size={15} color={t.muted} label={clearLabel} onPress={clear} style={styles.fixed}/> : null}
    </View>
  );
  return embedded
    ? <Glass tone="field" radius={27} style={style}>{input}</Glass>
    : <Glass tone="field" radius={18} style={[{marginTop:9}, style]}>{input}</Glass>;
}

const styles = StyleSheet.create({
  field:{flexDirection:'row', alignItems:'center', gap:9, paddingLeft:14, paddingRight:4},
  fixed:{flexShrink:0},
  input:{flex:1, minWidth:0, minHeight:44, paddingVertical:8, paddingHorizontal:0, fontSize:17,
    ...Platform.select({web:{outlineStyle:'none'}})},
});
