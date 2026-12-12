import React, {useState} from 'react';
import {View,Text,Alert,TouchableOpacity,KeyboardAvoidingView,Platform,ScrollView} from 'react-native';
import {Field,Button,styles} from '../components/UI';
import {login} from '../services/auth';
import {getErrorMessage} from '../services/api';
export default function LoginScreen({navigation,onLoggedIn}) {
  const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [loading,setLoading]=useState(false);
  const submit=async()=>{
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return Alert.alert('Validation','Enter a valid email');
    if(!password) return Alert.alert('Validation','Enter password');
    setLoading(true); try { await login(email.trim(),password); onLoggedIn(); }
    catch(e){Alert.alert('Login failed',await getErrorMessage(e,'Unable to login'));} finally{setLoading(false);}
  };
  return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,backgroundColor:'#F3F7F4'}}>
    <ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'center',padding:24}}>
      <View style={{backgroundColor:'#fff',padding:24,borderRadius:22,elevation:3}}>
        <Text style={{fontSize:30,fontWeight:'800',color:'#14532D'}}>Welcome Back</Text><Text style={{color:'#6B7280',marginTop:6,marginBottom:26}}>Sign in to manage your expenses</Text>
        <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"/>
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry/>
        <Button title="Login" onPress={submit} loading={loading}/>
        <TouchableOpacity onPress={()=>navigation.navigate('Register')} style={{padding:16,alignItems:'center'}}>
          <Text style={{color:'#166534'}}>Don't have an account? <Text style={{fontWeight:'800'}}>Register</Text></Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
