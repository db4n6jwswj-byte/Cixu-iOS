import React,{useEffect,useRef,useState} from 'react';
import {AppState,KeyboardAvoidingView,Platform,ScrollView,TextInput,View} from 'react-native';
import {Action,IconButton,Label,SectionTitle,useTheme} from './ui';
import {modelCapabilities,releaseModels} from './modelCapabilities';
import {createModelDownloads} from './modelDownloads';

export function ModelSettings({onClose}){
  const t=useTheme(), downloads=useRef(createModelDownloads()).current;
  const mounted=useRef(true), running=useRef(false), installing=useRef(false);
  const lifecycle=useRef(0), refreshRequest=useRef(0);
  const [caps,setCaps]=useState(null), [versions,setVersions]=useState({voice:[],meaning:[]});
  const [json,setJson]=useState(''),[signature,setSignature]=useState('');
  const [busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[message,setMessage]=useState('');
  const refresh=async()=>{
    const epoch=lifecycle.current, request=++refreshRequest.current;
    const next=await modelCapabilities();
    const [voice,meaning]=await Promise.all([downloads.versions('voice'),downloads.versions('meaning')]);
    if(mounted.current&&epoch===lifecycle.current&&request===refreshRequest.current){setCaps(next);setVersions({voice,meaning});}
  };
  useEffect(()=>{
    mounted.current=true;lifecycle.current++;void refresh();
    const watcher=AppState.addEventListener('change',state=>{if(state!=='active')void downloads.pause();});
    return ()=>{mounted.current=false;lifecycle.current++;refreshRequest.current++;watcher.remove();if(installing.current)void downloads.pause();};
  },[]);
  const act=async fn=>{
    if(running.current)return;
    running.current=true;setBusy(true);setMessage('');
    const epoch=lifecycle.current, live=()=>mounted.current&&lifecycle.current===epoch;
    try{await fn(live);}catch(e){if(live())setMessage(e.message||'模型操作失败，原版本未改变。');}
    finally{running.current=false;if(live()){setBusy(false);void refresh();}}
  };
  const install=()=>act(async live=>{
    setProgress(0);installing.current=true;
    try{
    const ok=await downloads.install(json,signature.trim(),p=>{
      if(live())setProgress(Math.floor(Math.min(100,p.received*100/p.total)));
    });
    if(live())setMessage(ok?'已验证并切换到新模型。':'下载已停止；完整校验的文件保留，有可用断点数据时可续传。');
    }finally{installing.current=false;}
  });
  const pause=async()=>{
    const epoch=lifecycle.current;
    let ok=false;try{ok=await downloads.pause();}catch{}
    if(!ok&&mounted.current&&epoch===lifecycle.current)setMessage('当前可能正在最终校验或切换，暂不能暂停。');
  };
  const select=(kind,version)=>act(async live=>{
    const ok=await downloads.select(kind,version);
    if(live())setMessage(ok?'模型已切换。':'当前安装包不支持该操作。');
  });
  return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={{flex:1}}>
    <View style={{flexDirection:'row',alignItems:'center',padding:12}}>
      <IconButton name="chevron.left" label="返回" onPress={onClose}/>
      <Label accessibilityRole="header" style={{fontSize:18,fontWeight:'600',flex:1,textAlign:'center'}}>本地模型</Label>
      <View style={{width:44}}/>
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:24,paddingBottom:Math.max(40,t.bottom+20),gap:12}}>
      <SectionTitle>原生能力</SectionTitle>
      <Label>本地语音：{caps==null?'检查中':caps.voice?'本机语音模型资源可用':'未附语音权重，回退原录音或系统朗读'}</Label>
      <Label>语义搜索：{caps==null?'检查中':caps.meaning?'已提供模型接口':'现有离线词典回退'}</Label>
      <Action title="释放模型内存" onPress={()=>act(async live=>{await releaseModels();if(live())setMessage('已释放，下一次使用时重新加载。');})} disabled={busy}/>
      {caps?.externalModels?<><SectionTitle>签名模型更新</SectionTitle>
      <Label style={{color:t.muted}}>仅接受安装包中固定发布者签署的兼容模型清单。旧模型会保留，验证失败不会切换。</Label>
      <TextInput accessibilityLabel="已签名模型清单原始 JSON" value={json} onChangeText={setJson} multiline editable={!busy} autoCapitalize="none" autoCorrect={false}
        placeholder="粘贴清单原文（不要重新格式化）" style={{minHeight:92,padding:12,borderRadius:14,color:t.ink,backgroundColor:t.soft}}/>
      <TextInput accessibilityLabel="Ed25519 签名 Base64" value={signature} onChangeText={setSignature} multiline editable={!busy} autoCapitalize="none" autoCorrect={false}
        placeholder="粘贴签名 Base64" style={{minHeight:60,padding:12,borderRadius:14,color:t.ink,backgroundColor:t.soft}}/>
      <Action title="验证并下载" primary onPress={install} disabled={busy||!json||!signature}/>
      {busy&&installing.current?<><Label accessibilityLiveRegion="polite">下载进度：{progress}%</Label><Action title="暂停下载" onPress={pause}/></>:busy?<Label accessibilityLiveRegion="polite">正在处理模型资源…</Label>:null}
      {['voice','meaning'].map(kind=><View key={kind} style={{gap:8}}>
        <SectionTitle>{kind==='voice'?'语音模型版本':'语义模型版本'}</SectionTitle>
        <Action title={kind==='voice'?'切回内置或录音回退':'切换到内置模型'} onPress={()=>select(kind,'')} disabled={busy}/>
        {versions[kind].map(version=><Action key={version} title={'使用 '+version} onPress={()=>select(kind,version)} disabled={busy}/>)}
      </View>)}
      </>:<Label style={{color:t.muted}}>外部模型更新未启用：需要重新编译带有可信发布者公钥的 IPA。内置模型及原有功能不受影响。</Label>}
      {message?<Label accessibilityLiveRegion="polite">{message}</Label>:null}
    </ScrollView>
  </KeyboardAvoidingView>;
}
