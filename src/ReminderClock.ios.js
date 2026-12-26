import React,{useMemo} from 'react';
import {DatePicker,Host} from '@expo/ui/swift-ui';
import {accessibilityLabel,datePickerStyle,labelsHidden,tint} from '@expo/ui/swift-ui/modifiers';

export function ReminderClock({label,minutes,onChange,t}){
  // Use a fixed winter date so picking a time on a DST transition day
  // doesn't jump to a different hour while the user is editing it.
  const date=useMemo(()=>new Date(2026,0,15,0,minutes),[minutes]);
  return <Host matchContents colorScheme={t.dark?'dark':'light'} seedColor={t.accent}>
    <DatePicker title={label} selection={date} displayedComponents={['hourAndMinute']}
      modifiers={[labelsHidden(),datePickerStyle('compact'),accessibilityLabel(label),tint(t.accent)]}
      onDateChange={next=>onChange(next.getHours()*60+next.getMinutes())}/>
  </Host>;
}
