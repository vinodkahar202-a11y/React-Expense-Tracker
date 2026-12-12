import React,{useState} from 'react';
import {View,Text,Alert,ScrollView,TouchableOpacity} from 'react-native';
import {Field,Button} from '../components/UI';
import {register} from '../services/auth';
import {getErrorMessage} from '../services/api';
export default function RegisterScreen({navigation}) {
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[loading,setLoading]=useState(false);
 const submit=async()=>{
  if(name.trim().length<5)return Alert.alert('Validation','Name must be at least 5 characters');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))return Alert.alert('Validation','Enter a valid email');
  if(password.length<8)return Alert.alert('Validation','Password must be at least 8 characters');
  if(password!==confirm)return Alert.alert('Validation','Passwords do not match');
  setLoading(true);try{const data=await register(name.trim(),email.trim(),password);Alert.alert(data?.offline ? 'Account Saved Offline' : 'Success', data?.message || (data?.offline ? 'Your account is saved on this device and will sync when the server is available.' : 'Registration successful'), [{text:'OK',onPress:()=>navigation.goBack()}]);}
  catch(e){Alert.alert('Registration failed',await getErrorMessage(e,'Unable to register'));}finally{setLoading(false);}
 };
 return <ScrollView style={{flex:1,backgroundColor:'#F3F7F4'}} contentContainerStyle={{padding:24,justifyContent:'center',flexGrow:1}}>
  <View style={{backgroundColor:'#fff',padding:24,borderRadius:22}}><Text style={{fontSize:28,fontWeight:'800',color:'#14532D',marginBottom:22}}>Create Account</Text>
   <Field label="Name" value={name} onChangeText={setName}/>
   <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address"/>
   <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry/>
   <Field label="Confirm Password" value={confirm} onChangeText={setConfirm} secureTextEntry/>
   <Button title="Register" onPress={submit} loading={loading}/>
   <TouchableOpacity onPress={()=>navigation.goBack()} style={{padding:14,alignItems:'center'}}><Text style={{color:'#166534'}}>Already have an account? Login</Text></TouchableOpacity>
  </View>
 </ScrollView>;
}
