import React, {useEffect, useState} from 'react';
import {View,Text,TextInput,Pressable,ScrollView,KeyboardAvoidingView,Platform,StyleSheet,Alert} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Msg={role:'user'|'assistant';text:string};
const C={bg:'#0B0B12',panel:'#151522',panel2:'#202033',purple:'#9B5CFF',muted:'#A4A1B5',white:'#F8F7FF',line:'#302B43'};
const providers=[{name:'OpenAI',url:'https://api.openai.com/v1',model:'gpt-4.1-mini'},{name:'DeepSeek',url:'https://api.deepseek.com',model:'deepseek-chat'},{name:'OpenRouter',url:'https://openrouter.ai/api/v1',model:'openai/gpt-4.1-mini'},{name:'Anthropic',url:'https://api.anthropic.com/v1',model:'claude-3-5-haiku-latest'},{name:'Gemini',url:'https://generativelanguage.googleapis.com/v1beta/openai',model:'gemini-2.5-flash'}];
export default function Home(){
 const [tab,setTab]=useState<'Chat'|'Models'|'Settings'>('Chat');
 const [provider,setProvider]=useState('OpenAI');
 const [base,setBase]=useState(providers[0].url);
 const [model,setModel]=useState(providers[0].model);
 const [key,setKey]=useState('');
 const [draft,setDraft]=useState('');
 const [busy,setBusy]=useState(false);
 const [messages,setMessages]=useState<Msg[]>([]);
 const [chats,setChats]=useState<string[]>(['Новый чат']);
 const [chatIndex,setChatIndex]=useState(0);
 const [menuRight,setMenuRight]=useState(false);
 const [notice,setNotice]=useState('Подключи API-провайдера в разделе «Модели».');
 useEffect(()=>{(async()=>{const p=await AsyncStorage.getItem('provider');if(p)setProvider(p);const b=await AsyncStorage.getItem('base');if(b)setBase(b);const m=await AsyncStorage.getItem('model');if(m)setModel(m);const k=await SecureStore.getItemAsync('apiKey');if(k)setKey(k);const s=await AsyncStorage.getItem('menuRight');if(s)setMenuRight(s==='true');})();},[]);
 const choose=(n:string)=>{const p=providers.find(x=>x.name===n)!;setProvider(n);setBase(p.url);setModel(p.model);};
 const save=async()=>{await AsyncStorage.setItem('provider',provider);await AsyncStorage.setItem('base',base);await AsyncStorage.setItem('model',model);await SecureStore.setItemAsync('apiKey',key);await AsyncStorage.setItem('menuRight',String(menuRight));Alert.alert('Сохранено','Настройки провайдера сохранены на устройстве.');};
 const send=async()=>{const q=draft.trim();if(!q||busy)return;if(!key){Alert.alert('Нужен API-ключ','Открой «Модели» и добавь свой API-ключ.');return;}const next=[...messages,{role:'user' as const,text:q}];setMessages(next);setDraft('');setBusy(true);
 try{
  const headers:any={'Content-Type':'application/json','Authorization':`Bearer ${key}`};
  const r=await fetch(base.replace(/\/$/, '')+'/chat/completions',{method:'POST',headers,body:JSON.stringify({model,messages:next.map(x=>({role:x.role,content:x.text})),stream:false})});
  const data=await r.json();if(!r.ok)throw new Error(data?.error?.message||`HTTP ${r.status}`);
  const answer=data?.choices?.[0]?.message?.content??'Провайдер вернул пустой ответ.';
  setMessages([...next,{role:'assistant',text:typeof answer==='string'?answer:JSON.stringify(answer)}]);
 }catch(e:any){setMessages([...next,{role:'assistant',text:`Ошибка API: ${e?.message||'Не удалось выполнить запрос'}`}]);}
 finally{setBusy(false);}
 };
 const newChat=()=>{setChats([...chats,`Чат ${chats.length+1}`]);setChatIndex(chats.length);setMessages([]);setTab('Chat');};
 return <KeyboardAvoidingView style={s.root} behavior={Platform.OS==='ios'?'padding':undefined}>
  <View style={[s.top,{flexDirection:menuRight?'row-reverse':'row'}]}>
   <Pressable onPress={()=>setMenuRight(!menuRight)} style={s.iconBtn}><Text style={s.icon}>☰</Text></Pressable>
   <View style={{flex:1}}><Text style={s.brand}>✦ NEXUS AI</Text><Text style={s.sub}>AI workspace</Text></View>
   <Pressable onPress={newChat} style={s.iconBtn}><Text style={s.icon}>＋</Text></Pressable>
  </View>
  <View style={s.tabs}>{(['Chat','Models','Settings'] as const).map(t=><Pressable key={t} onPress={()=>setTab(t)} style={[s.tab,tab===t&&s.tabOn]}><Text style={[s.tabText,tab===t&&{color:C.white}]}>{t==='Chat'?'Чат':t==='Models'?'Модели':'Настройки'}</Text></Pressable>)}</View>
  {tab==='Chat'?<><ScrollView style={{flex:1}} contentContainerStyle={{padding:16,gap:12}}>
    <View style={s.hero}><Text style={s.heroTitle}>Ваше пространство для идей и действий.</Text><Text style={s.sub}>Выбранная модель: {provider} · {model}</Text></View>
    {messages.length===0&&<Text style={s.sub}>Напиши сообщение, чтобы начать диалог. Для ответа нужен собственный API-ключ.</Text>}
    {messages.map((m,i)=><View key={i} style={[s.bubble,m.role==='user'?s.user:s.assistant]}><Text style={s.msg}>{m.text}</Text></View>)}
    {busy&&<Text style={s.sub}>Модель отвечает…</Text>}
   </ScrollView><View style={s.composer}><TextInput value={draft} onChangeText={setDraft} placeholder="Сообщение Nexus AI…" placeholderTextColor={C.muted} style={s.input} multiline/><Pressable onPress={send} style={s.send}><Text style={{color:'white',fontWeight:'800'}}>↑</Text></Pressable></View></>:
  tab==='Models'?<ScrollView contentContainerStyle={{padding:18,gap:12}}>
    <Text style={s.h1}>Провайдеры и модели</Text><Text style={s.sub}>Поддерживаются OpenAI-compatible API: OpenAI, DeepSeek, OpenRouter и совместимые адреса. Для Anthropic/Gemini используй совместимый endpoint, если он включён у провайдера.</Text>
    <Text style={s.label}>ПРОВАЙДЕР</Text><View style={s.wrap}>{providers.map(p=><Pressable key={p.name} onPress={()=>choose(p.name)} style={[s.choice,provider===p.name&&s.choiceOn]}><Text style={s.choiceText}>{p.name}</Text></Pressable>)}</View>
    <Text style={s.label}>BASE URL</Text><TextInput value={base} onChangeText={setBase} autoCapitalize="none" style={s.field}/>
    <Text style={s.label}>MODEL ID</Text><TextInput value={model} onChangeText={setModel} autoCapitalize="none" style={s.field}/>
    <Text style={s.label}>API KEY</Text><TextInput value={key} onChangeText={setKey} secureTextEntry autoCapitalize="none" placeholder="Вставь API-ключ" placeholderTextColor={C.muted} style={s.field}/>
    <Pressable style={s.primary} onPress={save}><Text style={s.primaryText}>Сохранить настройки</Text></Pressable>
    <Text style={s.sub}>Ключ сохраняется через iOS Keychain (SecureStore). Не отправляй его в чат и не публикуй в GitHub.</Text>
   </ScrollView>:<ScrollView contentContainerStyle={{padding:18,gap:14}}>
    <Text style={s.h1}>Настройки Nexus AI</Text>
    <View style={s.setting}><Text style={s.msg}>Расположение меню</Text><Pressable onPress={()=>setMenuRight(!menuRight)}><Text style={s.accent}>{menuRight?'Справа ⇄':'Слева ⇄'}</Text></Pressable></View>
    <View style={s.setting}><Text style={s.msg}>Активный чат</Text><Text style={s.sub}>{chats[chatIndex]}</Text></View>
    <Text style={s.label}>ИСТОРИЯ ЧАТОВ</Text>{chats.map((c,i)=><Pressable key={i} onPress={()=>{setChatIndex(i);setMessages([]);setTab('Chat')}} style={s.choice}><Text style={s.choiceText}>{c}</Text></Pressable>)}
    <Pressable style={s.primary} onPress={newChat}><Text style={s.primaryText}>＋ Новый чат</Text></Pressable>
    <Text style={s.sub}>Это начальная мобильная сборка. Список чатов и сообщения пока хранятся в оперативной памяти; полноценная постоянная история и агентный runtime будут следующими этапами.</Text>
   </ScrollView>}
 </KeyboardAvoidingView>
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:C.bg,paddingTop:48},top:{alignItems:'center',paddingHorizontal:16,paddingBottom:12,gap:12},brand:{color:C.white,fontSize:19,fontWeight:'900',letterSpacing:2},sub:{color:C.muted,fontSize:13,lineHeight:19},iconBtn:{width:42,height:42,borderRadius:14,backgroundColor:C.panel2,alignItems:'center',justifyContent:'center'},icon:{color:C.white,fontSize:22},tabs:{flexDirection:'row',marginHorizontal:16,padding:4,backgroundColor:C.panel,borderRadius:16},tab:{flex:1,paddingVertical:11,alignItems:'center',borderRadius:12},tabOn:{backgroundColor:C.purple},tabText:{color:C.muted,fontWeight:'700'},hero:{backgroundColor:C.panel,padding:18,borderRadius:20,gap:10},heroTitle:{color:C.white,fontSize:26,fontWeight:'800',lineHeight:32},bubble:{padding:14,borderRadius:16,maxWidth:'92%'},user:{backgroundColor:'#56318B',alignSelf:'flex-end'},assistant:{backgroundColor:C.panel2,alignSelf:'flex-start'},msg:{color:C.white,fontSize:15,lineHeight:22},composer:{flexDirection:'row',alignItems:'flex-end',gap:8,padding:12,borderTopWidth:1,borderColor:C.line},input:{flex:1,minHeight:48,maxHeight:120,color:C.white,backgroundColor:C.panel,padding:13,borderRadius:14},send:{width:48,height:48,borderRadius:14,backgroundColor:C.purple,alignItems:'center',justifyContent:'center'},h1:{color:C.white,fontSize:25,fontWeight:'900'},label:{color:C.muted,fontSize:11,fontWeight:'800',letterSpacing:1,marginTop:8},wrap:{flexDirection:'row',flexWrap:'wrap',gap:8},choice:{backgroundColor:C.panel2,padding:13,borderRadius:12},choiceOn:{borderWidth:1,borderColor:C.purple},choiceText:{color:C.white,fontWeight:'700'},field:{backgroundColor:C.panel,color:C.white,padding:14,borderRadius:12},primary:{backgroundColor:C.purple,padding:15,borderRadius:14,alignItems:'center',marginTop:8},primaryText:{color:'white',fontWeight:'900'},setting:{backgroundColor:C.panel,padding:15,borderRadius:14,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},accent:{color:C.purple,fontWeight:'800'}});
