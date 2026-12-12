import React,{useEffect,useState} from 'react';
import {ScrollView,Text,Alert,TouchableOpacity,Image,View} from 'react-native';
import {launchCamera} from 'react-native-image-picker';
import DatePicker from 'react-native-date-picker';
import {Field,Button} from '../components/UI';
import {addExpense,updateExpense,getExpense} from '../db/expenseStore';
export default function ExpenseFormScreen({route,navigation,onChanged}) {
 const id=route.params?.localId; const editing=!!id;
 const [title,setTitle]=useState(''),[amount,setAmount]=useState(''),[category,setCategory]=useState(''),[date,setDate]=useState(new Date()),[notes,setNotes]=useState(''),[imagePath,setImagePath]=useState(null),[dateOpen,setDateOpen]=useState(false),[saving,setSaving]=useState(false);
 useEffect(()=>{(async()=>{if(id){const e=await getExpense(id);if(e){setTitle(e.title);setAmount(String(e.amount));setCategory(e.category);setDate(new Date(`${e.expenseDate}T00:00:00`));setNotes(e.notes||'');setImagePath(e.imagePath);}}})();},[id]);
 const takePhoto=async()=>{const r=await launchCamera({mediaType:'photo',quality:0.8,saveToPhotos:false});if(!r.didCancel&&!r.errorCode&&r.assets?.[0]?.uri)setImagePath(r.assets[0].uri);};
 const save=async()=>{
  const n=Number(amount);
  if(!title.trim())return Alert.alert('Validation','Enter title');
  if(!amount.trim()||!Number.isFinite(n))return Alert.alert('Validation','Enter valid amount');
  if(n<=0)return Alert.alert('Validation','Amount must be greater than 0');
  if(!category.trim())return Alert.alert('Validation','Enter category');
  if(!date)return Alert.alert('Validation','Enter date');
  const payload={title:title.trim(),amount:n,category:category.trim(),expenseDate:date.toISOString().slice(0,10),notes:notes.trim(),imagePath};
  setSaving(true);try{if(editing)await updateExpense(id,payload);else await addExpense(payload);await onChanged();navigation.goBack();}
  catch(e){Alert.alert('Error',e.message||'Unable to save expense');}finally{setSaving(false);}
 };
 return <ScrollView style={{flex:1,backgroundColor:'#F3F7F4'}} contentContainerStyle={{padding:20}}>
  <Text style={{fontSize:25,fontWeight:'800',color:'#14532D',marginBottom:20}}>{editing?'Edit Expense':'Add Expense'}</Text>
  <View style={{backgroundColor:'#fff',padding:18,borderRadius:18}}>
   <Field label="Title *" value={title} onChangeText={setTitle} placeholder="e.g. Grocery"/>
   <Field label="Amount *" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00"/>
   <Field label="Category *" value={category} onChangeText={setCategory} placeholder="e.g. Food"/>
   <Text style={{fontWeight:'600',color:'#374151',marginBottom:7}}>Expense Date *</Text>
   <TouchableOpacity onPress={()=>setDateOpen(true)} style={{borderWidth:1,borderColor:'#D1D5DB',borderRadius:12,padding:14,marginBottom:14}}><Text style={{color:'#111827'}}>{date.toISOString().slice(0,10)}</Text></TouchableOpacity>
   <Field label="Notes" value={notes} onChangeText={setNotes} multiline/>
   <Button title={imagePath?'Retake Expense Photo':'Capture Expense Photo'} secondary onPress={takePhoto}/>
   {imagePath?<Image source={{uri:imagePath}} style={{height:150,borderRadius:12,marginTop:12}}/>:null}
   <Button title="Save Expense" onPress={save} loading={saving}/>
  </View>
  <DatePicker modal open={dateOpen} date={date} mode="date" maximumDate={new Date()} onConfirm={d=>{setDate(d);setDateOpen(false);}} onCancel={()=>setDateOpen(false)}/>
 </ScrollView>;
}
