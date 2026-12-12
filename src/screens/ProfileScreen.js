import React,{useEffect,useState} from 'react';
import {ScrollView,Text,Alert,TouchableOpacity,Image} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import DatePicker from 'react-native-date-picker';
import {Field,Button} from '../components/UI';
import {saveProfile,loadProfile} from '../db/expenseStore';
export default function ProfileScreen() {
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[phone,setPhone]=useState(''),[dob,setDob]=useState(new Date()),[address,setAddress]=useState(''),[gender,setGender]=useState(''),[imageUri,setImageUri]=useState(null),[open,setOpen]=useState(false);
 useEffect(()=>{(async()=>{const p=await loadProfile();if(p){setName(p.name||'');setEmail(p.email||'');setPhone(p.phone||'');setAddress(p.address||'');setGender(p.gender||'');setImageUri(p.imageUri);if(p.dob){const [d,m,y]=p.dob.split('/');setDob(new Date(Number(y),Number(m)-1,Number(d)));}}})();},[]);
 const pick=async()=>{const r=await launchImageLibrary({mediaType:'photo',quality:0.8});if(r.assets?.[0]?.uri)setImageUri(r.assets[0].uri);};
 const save=async()=>{if(!name.trim())return Alert.alert('Validation','Please enter name');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return Alert.alert('Validation','Please enter valid email');if(!/^\d{10}$/.test(phone))return Alert.alert('Validation','Phone number must be 10 digits');if(!gender)return Alert.alert('Validation','Please select gender');if(!address.trim())return Alert.alert('Validation','Please enter address');
 await saveProfile({name,email,phone,dob:`${dob.getDate()}/${dob.getMonth()+1}/${dob.getFullYear()}`,address,gender,imageUri});Alert.alert('Success','Profile saved successfully');};
 return <ScrollView style={{flex:1,backgroundColor:'#F3F7F4'}} contentContainerStyle={{padding:20}}>
  <Text style={{fontSize:25,fontWeight:'800',color:'#14532D',marginBottom:16}}>User Profile</Text>
  <TouchableOpacity onPress={pick} style={{alignSelf:'center',marginBottom:18}}>{imageUri?<Image source={{uri:imageUri}} style={{width:90,height:90,borderRadius:45}}/>:<Text style={{backgroundColor:'#DCFCE7',padding:24,borderRadius:50,color:'#166534'}}>Select Photo</Text>}</TouchableOpacity>
  <Field label="Name *" value={name} onChangeText={setName}/><Field label="Email *" value={email} onChangeText={setEmail} keyboardType="email-address"/>
  <Field label="Phone *" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={10}/>
  <Text style={{fontWeight:'600',color:'#374151',marginBottom:6}}>Date of Birth *</Text><TouchableOpacity onPress={()=>setOpen(true)} style={{padding:14,backgroundColor:'#fff',borderRadius:12,marginBottom:14}}><Text style={{color:'#111827'}}>{dob.toLocaleDateString()}</Text></TouchableOpacity>
  <Text style={{fontWeight:'600',color:'#374151',marginBottom:8}}>Gender *</Text><Text style={{color:'#374151',marginBottom:14}}>{['Male','Female','Other'].map(x=><Text key={x} onPress={()=>setGender(x)} style={{color:gender===x?'#15803D':'#6B7280',fontWeight:gender===x?'800':'500',marginRight:18}}>  {x}  </Text>)}</Text>
  <Field label="Address *" value={address} onChangeText={setAddress} multiline/><Button title="Save Profile" onPress={save}/>
  <DatePicker modal open={open} date={dob} mode="date" maximumDate={new Date()} onConfirm={d=>{setDob(d);setOpen(false);}} onCancel={()=>setOpen(false)}/>
 </ScrollView>;
}
