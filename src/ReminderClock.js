import React from 'react';
import {clockText} from './reminderPlan';

export function ReminderClock({label,minutes,onChange,t}){
  return <input type="time" aria-label={label} value={clockText(minutes)}
    onChange={event=>{
      const time=event.target.value;
      if(/^\d\d:\d\d$/.test(time)){
        const [h,m]=time.split(':').map(Number);
        onChange(h*60+m);
      }
    }}
    style={{fontSize:18,padding:'7px 10px',fontFamily:'system-ui',color:t.ink,
      background:t.soft,border:0,borderRadius:8,colorScheme:t.dark?'dark':'light'}}/>;
}
