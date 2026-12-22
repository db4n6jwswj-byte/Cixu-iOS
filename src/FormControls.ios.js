import React from 'react';
import {View, useWindowDimensions} from 'react-native';
import {SwiftMark} from './Symbols.ios';
import {
  Button, DisclosureGroup, Form, Group as SwiftGroup, Host, HStack, Image, Label, Link, Menu,
  NavigationStack, Picker, RNHostView, Section, Stepper, Text, TextField,
  Toolbar, ToolbarItem, useNativeState, VStack, ZStack,
} from '@expo/ui/swift-ui';
import {
  accessibilityHidden, accessibilityHint, accessibilityLabel, accessibilityValue,
  animation, Animation, autocorrectionDisabled, buttonStyle, contentShape, contentTransition, disabled, fixedSize, font,
  foregroundStyle, frame, ignoreSafeArea, keyboardType, labelsHidden, labelStyle,
  lineLimit, lineSpacing, listRowBackground, listRowInsets, listRowSeparator, listSectionSpacing,
  monospacedDigit, navigationBarTitleDisplayMode, navigationTitle, onSubmit, pickerStyle, scrollContentBackground,
  scrollDismissesKeyboard, scrollEdgeEffectStyle, shapes, submitLabel, tag, textFieldStyle,
  textInputAutocapitalization, textSelection, tint,
} from '@expo/ui/swift-ui/modifiers';
import {Scene, useTheme} from './ui';
import {feedback} from './feedback';

const secondary=foregroundStyle({type:'hierarchical',style:'secondary'});
const subhead=font({textStyle:'subheadline'});
const iconOnly=labelStyle('iconOnly');
const noFill=listRowBackground('#00000000');
const clearRow=[noFill,listRowSeparator('hidden')];
const stretch=frame({maxWidth:Infinity,alignment:'leading'});
const compactInsets=listRowInsets({top:7,bottom:7,leading:16,trailing:16});
const multiline=[lineLimit(),fixedSize({horizontal:false,vertical:true})];

// One SwiftUI host owns the navigation bar, form, focus and keyboard insets.
// Keep the action in the toolbar even while the number pad is on screen.
export function SettingsForm({children,busy,title,type,nested,onClose,action,error}) {
  const t=useTheme();
  const {height}=useWindowDimensions();
  const close=nested?'返回':'关闭';
  return <Host style={{flex:1}} colorScheme={t.dark?'dark':'light'} seedColor={t.accent}>
    <NavigationStack>
      <Toolbar>
        <ZStack modifiers={[navigationTitle(title),navigationBarTitleDisplayMode('inline')]}>
          {!t.reduceGlass&&!['goal','voice','deck','add'].includes(type)?<SwiftGroup modifiers={[ignoreSafeArea({regions:'all',edges:'all'}),accessibilityHidden()]}>
            <RNHostView><View pointerEvents="none" style={{flex:1}}>
              <Scene route={type==='history'?2:3} practice={type!=='credits'}/>
            </View></RNHostView>
          </SwiftGroup>:null}
          <Form modifiers={[scrollContentBackground('hidden'),scrollDismissesKeyboard('interactively'),
            scrollEdgeEffectStyle('soft','vertical'),
            listSectionSpacing(height<750?'compact':'default'),tint(t.accent),disabled(busy)]}>
            {error?<Text modifiers={[...clearRow,foregroundStyle(t.dark?'#ffb5ae':'#ac3027'),...multiline]}>{error}</Text>:null}
            {children}
          </Form>
        </ZStack>
        <Toolbar.Content>
          <ToolbarItem placement={nested?'topBarLeading':'cancellationAction'}>
            <Button label={close} systemImage={nested?'chevron.left':'xmark'} onPress={onClose}
              modifiers={[iconOnly,accessibilityLabel(close),disabled(busy)]}/>
          </ToolbarItem>
          {action?<ToolbarItem placement="confirmationAction">
            <Button label={action.label} systemImage="checkmark" onPress={action.onPress}
              modifiers={[iconOnly,accessibilityLabel(action.label),tint(t.accent),disabled(busy||!!action.disabled)]}/>
          </ToolbarItem>:null}
        </Toolbar.Content>
      </Toolbar>
    </NavigationStack>
  </Host>;
}

export function formRowBackground(t) {
  const surface=t.dark?'#334254':'#ffffff';
  return listRowBackground(t.reduceGlass?surface:surface+(t.dark?'be':'a6'));
}

export function Group({title='',footer='',children}) {
  const t=useTheme();
  return <Section title={title||undefined} modifiers={[formRowBackground(t)]}
    footer={footer?<Text modifiers={[...multiline]}>{footer}</Text>:undefined}>{children}</Section>;
}

export function FormButton({label,icon=undefined,onPress,primary=false,destructive=false,disabled:inactive=false}) {
  const t=useTheme();
  const modifiers=[disabled(inactive)];
  if (primary) modifiers.push(font({textStyle:'body',weight:'semibold'}));
  return <Button role={destructive?'destructive':'default'} onPress={onPress} modifiers={modifiers}>
    {icon?<Label title={label} icon={<SwiftMark t={t} name={icon} size={18}/>}/>
      :<Text modifiers={[frame({maxWidth:Infinity})]}>{label}</Text>}
  </Button>;
}

const voices=[['alba','Alba','英式神经语音'],['us','系统','美式英语'],['gb','系统','英式英语']];
export function VoiceInput({value,onChange}) {
  const choose=id=>{
    if (id===value||!voices.some(([key])=>key===id)) return;
    feedback('select');
    onChange(id);
  };
  return <Picker label="朗读声音" selection={value} onSelectionChange={choose}
    modifiers={[pickerStyle('inline'),labelsHidden(),accessibilityLabel('朗读声音')]}>
    {voices.map(([id,source,voice])=><Text key={id} modifiers={[tag(id),...multiline,accessibilityLabel(source+'，'+voice)]}>
      {source}<Text modifiers={[secondary,subhead]}>{' · '+voice}</Text>
    </Text>)}
  </Picker>;
}

export function FormText({title='',text,large=false}) {
  if (!title) return <Text modifiers={multiline}>{text}</Text>;
  return <VStack alignment="leading" spacing={5} modifiers={[stretch]}>
    <Text modifiers={[font(large?{textStyle:'title',weight:'semibold'}:{textStyle:'headline'}),...multiline]}>{title}</Text>
    <Text modifiers={[secondary,...(large?multiline:[subhead,lineLimit(2)])]}>{text}</Text>
  </VStack>;
}

export function DeckPicker({items,value,onChange}) {
  return <Group>
    <Picker label="学习范围" selection={value} onSelectionChange={onChange}
      modifiers={[pickerStyle('inline'),labelsHidden(),accessibilityLabel('学习范围')]}>
      {items.map(([id,count])=><Text key={id} modifiers={[
        tag(id),...multiline,accessibilityLabel((id||'全部词库')+'，共 '+count+' 个词'),
      ]}>
        {id||'全部词库'}<Text modifiers={[secondary,subhead,monospacedDigit()]}>{' · '+count.toLocaleString()+' 词'}</Text>
      </Text>)}
    </Picker>
  </Group>;
}

export function DeckInput({value,onChange,books,label='导入到词库'}) {
  const text=useNativeState(value);
  return <>
    <TextField text={text} onTextChange={onChange} placeholder="词库名" modifiers={[
      accessibilityLabel(label),autocorrectionDisabled(),textInputAutocapitalization('never'),submitLabel('done'),
    ]}/>
    {books.length>0&&<Menu label="选取已有词库" systemImage="books.vertical">
      {books.map(([name])=><Button key={name} label={name} systemImage={name===value?'checkmark':undefined}
        onPress={()=>{text.set(name);onChange(name);}}/>)}
    </Menu>}
  </>;
}

// Let SwiftUI keep marked text while editing Chinese. Never feed state from
// an earlier render back into a live field or its insertion point will jump.
function Entry({label,value,onChange,english=false,multi=false,headline=false,
  field=undefined,next=undefined,placeholder=label}) {
  const text=useNativeState(value||'');
  const t=useTheme();
  return <TextField ref={field} text={text} placeholder={placeholder} onTextChange={onChange}
    axis={multi?'vertical':'horizontal'} modifiers={[
      accessibilityLabel(label),textFieldStyle('plain'),foregroundStyle(t.ink),
      textInputAutocapitalization(english?'never':'sentences'),
      ...(english?[autocorrectionDisabled()]:[]),
      font(headline?{textStyle:'title2',weight:'semibold'}:{textStyle:'body'}),
      ...(multi?[lineLimit({min:2,max:8})]:[
        submitLabel(next?'next':'done'),
        ...(next?[onSubmit(()=>next.current?.focus())]:[]),
      ]),
    ]}/>;
}

export function WordFields({draft,books,onEdit,rows,updateRow,addExample}) {
  const phonetic=React.useRef(null);
  const meaning=React.useRef(null);
  return <>
    <Group>
      <Entry label="单词" value={draft.word} english headline next={phonetic} onChange={v=>onEdit('word',v)}/>
      <Entry label="音标" placeholder="音标（选填）" value={draft.phonetic} english
        field={phonetic} next={meaning} onChange={v=>onEdit('phonetic',v)}/>
      <Entry label="释义" value={draft.meaning} multi field={meaning} onChange={v=>onEdit('meaning',v)}/>
    </Group>
    <Group title="词库">
      <DeckInput label="词库" value={draft.deck} books={books} onChange={v=>onEdit('deck',v)}/>
    </Group>
    {rows.map((item,i)=><Group title={'例句 '+(i+1)} key={i}>
      <Entry label={'例句 '+(i+1)} placeholder="英文例句" value={item.en} english multi onChange={v=>updateRow(i,'en',v)}/>
      <Entry label={'例句 '+(i+1)+' 的中文译文'} placeholder="中文译文（选填）" value={item.zh}
        multi onChange={v=>updateRow(i,'zh',v)}/>
    </Group>)}
    <Button label="添加例句" systemImage="plus.circle" modifiers={[noFill]} onPress={addExample}/>
  </>;
}

export function Credits({papers,licenses,notices,summary}) {
  const t=useTheme();
  const [expanded,setExpanded]=React.useState('');
  return <>
    <Text modifiers={[...clearRow,subhead,foregroundStyle(t.muted),...multiline,lineSpacing(3)]}>{summary}</Text>
    <Group title="研究鸣谢">
      {papers.map(([title,by,id])=><Link key={id} destination={'https://doi.org/'+id}
        modifiers={[buttonStyle('plain'),compactInsets]}>
        <HStack spacing={10} modifiers={[stretch,contentShape(shapes.rectangle())]}>
          <VStack spacing={3} alignment="leading" modifiers={[stretch]}>
            <Text modifiers={[foregroundStyle(t.ink)]}>{title}</Text>
            <Text modifiers={[secondary,subhead,...multiline]}>{by}</Text>
          </VStack>
          <Image systemName="arrow.up.right" size={14} color={t.muted} modifiers={[accessibilityHidden()]}/>
        </HStack>
      </Link>)}
    </Group>
    <Group title="素材与许可">
      {licenses.map(([id,label])=><DisclosureGroup key={id} label={label} isExpanded={expanded===id}
        onIsExpandedChange={open=>setExpanded(previous=>open?id:previous===id?'':previous)}>
        <Text modifiers={[subhead,foregroundStyle(t.muted),...multiline,textSelection(true),lineSpacing(3)]}>
          {notices[id]}
        </Text>
      </DisclosureGroup>)}
    </Group>
  </>;
}

const countMotion=Animation.smooth({duration:.19});
export function GoalInput({value,onChange,presets,breakdown}) {
  const t=useTheme();
  const {fontScale,width}=useWindowDimensions();
  const large=fontScale>1.3||width<340;
  const menu=large||fontScale>1.14||width<360;
  const text=useNativeState(value);
  const field=React.useRef(null);
  const [manual,setManual]=React.useState(!presets.includes(Number(value)));
  const choose=n=>{
    if (n==='custom') {
      setManual(true);
      field.current?.focus().catch(()=>{});
      return;
    }
    setManual(false);
    field.current?.blur().catch(()=>{});
    if (Number(n)!==Number(value)) feedback('select');
    text.set(String(n));
    onChange(String(n));
  };
  const edit=raw=>{
    const digits=raw.replace(/[^0-9]/g,'').slice(0,3);
    if (raw!==digits) text.set(digits);
    onChange(digits);
  };
  const stepper=<Stepper label="调整上限" min={1} max={200} step={1} value={Math.max(1,Math.min(200,Number(value)))}
    onValueChange={choose} modifiers={[...(large?[]:[labelsHidden()]),accessibilityLabel('调整每日新词上限'),
      accessibilityValue(breakdown?value+' 个新词':'请输入 1 到 200 之间的整数')]}/>;
  return <>
    <VStack alignment="leading" spacing={3} modifiers={[stretch]}>
      <HStack spacing={8}>
        <TextField ref={field} text={text} placeholder="1–200" maxLength={3} onTextChange={edit}
          onFocusChange={focused=>setManual(focused)} modifiers={[
            keyboardType('ascii-capable-number-pad'),textFieldStyle('plain'),monospacedDigit(),
            font({textStyle:'title',weight:'semibold'}),foregroundStyle(breakdown?t.ink:t.dark?'#ffb5ae':'#ac3027'),
            frame({minHeight:44,alignment:'leading'}),accessibilityLabel('每日新词上限'),
            accessibilityHint('可输入 1 到 200 之间的整数'),
          ]}/>
        <Text modifiers={[subhead,secondary,accessibilityHidden()]}>个新词</Text>
        {!large?stepper:null}
      </HStack>
      <Text modifiers={[subhead,secondary,monospacedDigit(),...multiline,
        ...(t.lessMotion?[]:[contentTransition('numericText'),animation(countMotion,breakdown)])]}>
        {breakdown||'每组最多 5 个新词'}
      </Text>
    </VStack>
    {large?stepper:null}
    <Picker label="快捷选择" selection={manual||!presets.includes(Number(value))?'custom':String(Number(value))}
      onSelectionChange={choose} modifiers={[pickerStyle(menu?'menu':'segmented'),...(menu?[]:[labelsHidden()]),
        accessibilityLabel('选择每日新词上限')]}>
      {presets.map(n=><Text key={n} modifiers={[tag(String(n)),accessibilityLabel('每天 '+n+' 个新词')]}>{String(n)}</Text>)}
      <Text modifiers={[tag('custom')]}>自定</Text>
    </Picker>
  </>;
}
