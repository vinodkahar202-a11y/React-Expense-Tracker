import React,{useCallback,useState} from 'react';
import {View,Text,FlatList,TouchableOpacity,Alert,RefreshControl} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {listExpenses,deleteExpense} from '../db/expenseStore';
export default function ExpenseListScreen({navigation,onChanged}) {
 const [items,setItems]=useState([]),[refreshing,setRefreshing]=useState(false);
 const load=async()=>{setItems(await listExpenses());};
 useFocusEffect(useCallback(()=>{load();},[]));
 const remove=(item)=>Alert.alert('Delete Expense','Are you sure you want to delete this expense?',[{text:'No',style:'cancel'},{text:'Yes',style:'destructive',onPress:async()=>{await deleteExpense(item.localId);await onChanged();await load();}}]);
 const render=({item})=><View style={{backgroundColor:'#fff',padding:16,borderRadius:14,marginBottom:10,flexDirection:'row',justifyContent:'space-between'}}>
  <View style={{flex:1}}><Text style={{fontWeight:'800',fontSize:16,color:'#111827'}}>{item.title}</Text><Text style={{color:'#6B7280',marginTop:4}}>{item.category} • {item.expenseDate}</Text><Text style={{color:item.syncStatus==='SYNCED'?'#15803D':'#B45309',fontSize:12,marginTop:5}}>{item.syncStatus==='SYNCED'?'Synced':'Pending sync'}</Text></View>
  <View style={{alignItems:'flex-end',justifyContent:'space-between'}}><Text style={{fontWeight:'800',fontSize:17,color:'#14532D'}}>₹{Number(item.amount).toFixed(2)}</Text><View style={{flexDirection:'row',gap:14,marginTop:12}}><TouchableOpacity onPress={()=>navigation.navigate('ExpenseForm',{localId:item.localId})}><Text style={{color:'#2563EB',fontWeight:'700'}}>Edit</Text></TouchableOpacity><TouchableOpacity onPress={()=>remove(item)}><Text style={{color:'#DC2626',fontWeight:'700'}}>Delete</Text></TouchableOpacity></View></View>
 </View>;
 return <View style={{flex:1,backgroundColor:'#F3F7F4',padding:16}}><FlatList data={items} keyExtractor={x=>String(x.localId)} renderItem={render} ListEmptyComponent={<Text style={{textAlign:'center',marginTop:70,color:'#6B7280'}}>No expenses found</Text>} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async()=>{setRefreshing(true);await load();setRefreshing(false);}}/>}/></View>;
}
