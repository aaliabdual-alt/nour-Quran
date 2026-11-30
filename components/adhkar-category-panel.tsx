import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { Linking, Text, TextInput, TouchableOpacity, View } from "react-native";
import adhkarData from "@/assets/data/adhkar.json";
import { Card, Icon } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";

type Item = {title:string;text:string;source:string;url:string;category:string};
const KEY="noor.adhkar.category-progress.v1";
const all = (adhkarData as {items:Item[]}).items;
const normalize=(s:string)=>s.replace(/[\u064B-\u065F\u0670]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي");
export function AdhkarCategoryPanel({category}:{category?:string}) {
 const {colors}=useNoor(); const [query,setQuery]=useState(""); const [counts,setCounts]=useState<Record<string,number>>({}); const [favorites,setFavorites]=useState<string[]>([]); const [loaded,setLoaded]=useState(false);
 useEffect(()=>{AsyncStorage.getItem(KEY).then((v)=>{if(v){const parsed=JSON.parse(v);setCounts(parsed.counts||{});setFavorites(parsed.favorites||[]);}}).catch(()=>{}).finally(()=>setLoaded(true));},[]);
 useEffect(()=>{if(loaded)AsyncStorage.setItem(KEY,JSON.stringify({counts,favorites})).catch(()=>{});},[counts,favorites,loaded]);
 const cats=useMemo(()=>Array.from(new Set(all.map(x=>x.category))),[]);
 const filtered=useMemo(()=>all.filter(x=>(!category||x.category===category)&&normalize(`${x.title} ${x.text} ${x.category}`).includes(normalize(query.trim()))),[category,query]);
 return <View style={{gap:10}}>
  {!category?<Card style={{gap:8}}><Text style={{color:colors.text,textAlign:"right",fontWeight:"800"}}>فئات الأذكار من الملف المحلي</Text><View style={{flexDirection:"row-reverse",flexWrap:"wrap",gap:7}}>{cats.map(c=><TouchableOpacity key={c} onPress={()=>setQuery(c)} style={{backgroundColor:colors.card,borderRadius:10,padding:8}}><Text style={{color:colors.primary,fontSize:12,fontWeight:"700"}}>{c}</Text></TouchableOpacity>)}</View></Card>:null}
  <TextInput value={query} onChangeText={setQuery} placeholder="بحث في الأذكار" placeholderTextColor={colors.muted} style={{backgroundColor:colors.card,color:colors.text,borderRadius:12,padding:11,textAlign:"right"}}/>
  {filtered.map((item,i)=>{const id=`${item.category}:${item.title}`;const count=counts[id]||0;return <Card key={`${id}-${i}`} style={{gap:8}}><View style={{flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between"}}><Text style={{color:colors.primary,fontWeight:"800",textAlign:"right",flex:1}}>{item.title}</Text><TouchableOpacity onPress={()=>setFavorites(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id])}><Icon name={favorites.includes(id)?"favorite":"favorite-border"} color={colors.accent}/></TouchableOpacity></View><Text style={{color:colors.text,textAlign:"right",fontSize:17,lineHeight:30}}>{item.text}</Text><Text style={{color:colors.muted,textAlign:"right",fontSize:11}}>{item.source}</Text><View style={{flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between"}}><TouchableOpacity onPress={()=>setCounts(old=>({...old,[id]:count+1}))} style={{backgroundColor:colors.primary,paddingVertical:9,paddingHorizontal:16,borderRadius:10}}><Text style={{color:"white",fontWeight:"800"}}>+1 • {count}</Text></TouchableOpacity><TouchableOpacity onPress={()=>setCounts(old=>({...old,[id]:0}))}><Text style={{color:colors.accent,fontWeight:"700"}}>تصفير</Text></TouchableOpacity><TouchableOpacity onPress={()=>Linking.openURL(item.url)}><Text style={{color:colors.primary,fontWeight:"700"}}>المصدر</Text></TouchableOpacity></View></Card>})}
  {filtered.length===0?<Card><Text style={{color:colors.muted,textAlign:"center"}}>لا توجد نتيجة في ملف الأذكار المحلي لهذا البحث.</Text></Card>:null}
  <Text style={{color:colors.muted,textAlign:"right",fontSize:11}}>جميع النصوص والمراجع مأخوذة من assets/data/adhkar.json دون إضافة نصوص.</Text>
 </View>;
}
