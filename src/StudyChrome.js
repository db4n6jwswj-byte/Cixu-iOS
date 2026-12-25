import {controlEdge} from './controlSpacing';
// Fallback for the web preview. Metro resolves StudyChrome.ios.js on iPhone.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Glass, Glyph, useTheme } from './ui';
import { StudyTrack } from './StudyPixels';
import {gradeOptions as optionsForGrade} from './gradePresentation';

export function Header({ card, index, total, title, completed, revealed, onBack, onUndo, canUndo, onFamiliar, busy, reduced }) {
  const t=useTheme();
  const { body, mono, pixel, ink, muted, accent } = t;
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="结束本轮，返回"
          onPress={onBack}
          disabled={busy}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Glyph name="chevron.left" size={19} color={ink} />
          <Text maxFontSizeMultiplier={1.25} style={[styles.title, { color: ink, fontFamily: body, fontWeight: pixel ? '400' : '600' }]}>{title}</Text>
        </Pressable>
        <Text
          accessibilityLabel={'第 ' + (index + 1) + ' 个，共 ' + total + ' 个'}
          style={[styles.counter, { color: muted, fontFamily: mono }]}
          adjustsFontSizeToFit
          numberOfLines={1}
          maxFontSizeMultiplier={1.25}
        >
          {index + 1} / {total}
        </Text>
        <Pressable
          accessibilityLabel={revealed?'撤回本次选择':'撤回，回到上一个词'}
          accessibilityRole="button"
          accessibilityState={{ disabled: busy || !canUndo }}
          disabled={!canUndo || busy}
          onPress={onUndo}
          style={({ pressed }) => [styles.undo, (!canUndo || busy) && styles.disabled, pressed && styles.pressed]}
        >
          <Glyph name="arrow.uturn.backward" size={15} color={accent} />
          <Text style={[styles.link, { color: accent, fontFamily: body }]} maxFontSizeMultiplier={1.2}>{revealed?'撤回':'上一个'}</Text>
        </Pressable>
        {onFamiliar?<Pressable
          accessibilityLabel={'将 ' + card.word + ' 标为熟词，以后不再复习'}
          accessibilityRole="button"
          disabled={busy}
          onPress={onFamiliar}
          style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
        >
          <Glass radius={15} tone="lens" style={styles.known}>
            <Text style={[styles.knownLabel, { color: accent, fontFamily: body }]} maxFontSizeMultiplier={1.2}>熟词</Text>
          </Glass>
        </Pressable>:<View style={styles.icon}/>}
      </View>
      <StudyTrack {...{ index, completed, total, reduced }} color={accent} theme={t}/>
    </View>
  );
}

export function TextButton({ title, onPress, disabled, color = undefined, accessibilityLabel = title, correction = false }) {
  const { accent, body } = useTheme();
  return (
    <Pressable
      style={({ pressed }) => [styles.textButton, correction && styles.correction, disabled && styles.disabled, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
    >
      {correction ? <Glyph name="arrow.uturn.backward" size={15} color={accent} /> : null}
      <Text style={[styles.link, { color: color || accent, fontFamily: body }]}>{title}</Text>
    </Pressable>
  );
}

export function GradeChoice({ selectedGrade, hasRating, busy, onRegrade,detailed=false }) {
  const options=optionsForGrade(detailed,selectedGrade);
  const { ink, accent, subtle, body } = useTheme();
  return (
    <Glass tone="control" radius={18} style={styles.choice}>
      {(options.length===4?[options.slice(0,2),options.slice(2)]:[options]).map(row=><View key={row[0].id} style={styles.choiceRow}>
        {row.map(({id:grade,title:label}) => {
          const selected = selectedGrade === grade;
          return (
            <Pressable
              key={grade}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={selected ? label : (hasRating ? '改为' : '记录为') + label}
              disabled={busy || selected}
              onPress={() => onRegrade(grade)}
              style={({ pressed }) => [
                styles.gradeButton, selected && { backgroundColor: subtle }, pressed && styles.pressed,
              ]}
            >
              {selected ? <Glyph name="checkmark" size={14} color={accent} /> : null}
              <Text style={[styles.stateLabel, { color: selected ? accent : ink, fontFamily: body }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>)}
    </Glass>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: controlEdge },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginLeft: -8, marginRight: -6, minHeight: 52 },
  back: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 6, gap: 5 },
  title: { fontSize: 16 },
  counter: { flex: 1, fontSize: 14, textAlign: 'center', fontVariant: ['tabular-nums'], paddingHorizontal: 3 },
  undo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 44, paddingHorizontal: 7 },
  link: { fontSize: 15, lineHeight: 23, fontWeight: '500' },
  icon: { alignItems: 'center', justifyContent: 'center', width: 44, height: 44 },
  known: { borderRadius: 16, width: 44, height: 31, alignItems: 'center', justifyContent: 'center' },
  knownLabel: { fontSize: 15, fontWeight: '500' },
  correction: { flexDirection: 'row', flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 5 },
  disabled: { opacity: .36 },
  pressed: { opacity: .55 },
  textButton: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center', paddingVertical: 6 },
  stateLabel: { fontSize: 16, fontWeight: '500', lineHeight: 24 },
  choice: { overflow: 'hidden' },
  choiceRow: { flexDirection: 'row', padding: 4 },
  gradeButton: { flex: 1, minHeight: 44, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, borderRadius: 14 },
});
