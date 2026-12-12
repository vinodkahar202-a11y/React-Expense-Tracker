
import React, { useState, useEffect } from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
    View,
    Text,
    FlatList,
    StyleSheet,
    TouchableOpacity,
    StatusBar,
    ActivityIndicator,
    Alert,
    RefreshControl
} from 'react-native';

const HomeScreen = ({ navigation }) => {

    const [username, setUsername] = useState('');
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Screen Load
    useEffect(() => {
        getData();
    }, []);

    // Get User Data
    const getData = async () => {

        try {

            const savedUsername = await AsyncStorage.getItem('Username');
            const savedToken = await AsyncStorage.getItem('Token');

            if (savedUsername) {
                setUsername(savedUsername);
            }

            if (savedToken) {
                await loadExpenses(savedToken);
            } else {
                setLoading(false);
                Alert.alert('Session Expired', 'Please login again.');
            }

        } catch (error) {

            setLoading(false);
            console.log('Get Data Error:', error.message);

        }
    };

    // GET Expense API
    const loadExpenses = async (token) => {

        try {

            const response = await fetch(
                'http://192.168.31.35:5237/api/Expense',
                {
                    method: 'GET',
                    headers: {
                        'Accept': '*/*',
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.ok) {

                setExpenses(Array.isArray(data) ? data : []);

                console.log('Expense API Response:', data);

            } else {

                console.log('API Error:', data);

                Alert.alert('Error', 'Unable to load expenses');

            }

        } catch (error) {

            console.log('GET API Error:', error.message);

            Alert.alert('Error', 'Something went wrong');

        } finally {

            setLoading(false);
            setRefreshing(false);

        }
    };

    // Pull To Refresh
    const onRefresh = async () => {

        setRefreshing(true);

        try {

            const token = await AsyncStorage.getItem('Token');

            if (token) {
                await loadExpenses(token);
            } else {
                setRefreshing(false);
            }

        } catch (error) {

            setRefreshing(false);
            console.log(error.message);

        }
    };

    // Logout
    const logout = async () => {

        try {

            await AsyncStorage.removeItem('Username');
            await AsyncStorage.removeItem('Email');
            await AsyncStorage.removeItem('Id');
            await AsyncStorage.removeItem('Token');

            navigation.replace('Login');

        } catch (error) {

            console.log('Logout Error:', error.message);

        }
    };

    // Total Expense
    const totalExpense = expenses.reduce(
        (total, item) => total + Number(item.amount || 0),
        0
    );

    // Average Expense
    const averageExpense = expenses.length > 0
        ? totalExpense / expenses.length
        : 0;

    // Format Amount
    const formatAmount = (amount) => {

        return Number(amount || 0).toLocaleString('en-IN');

    };

    // Format Date
    const formatDate = (date) => {

        if (!date) return '';

        const parts = date.split('-');

        if (parts.length !== 3) return date;

        const months = [
            'Jan', 'Feb', 'Mar', 'Apr',
            'May', 'Jun', 'Jul', 'Aug',
            'Sep', 'Oct', 'Nov', 'Dec'
        ];

        return `${parts[2]} ${months[Number(parts[1]) - 1]} ${parts[0]}`;

    };

    // Category Color
    const getCategoryColor = (category) => {

        const colors = {
            Recharge: '#EDE9FE',
            Bills: '#DBEAFE',
            Clothes: '#FCE7F3',
            Petrol: '#FEF3C7',
            Training: '#D1FAE5',
            Udhari: '#FEE2E2'
        };

        return colors[category] || '#F1F5F9';

    };

    // Category Text Color
    const getCategoryTextColor = (category) => {

        const colors = {
            Recharge: '#7C3AED',
            Bills: '#2563EB',
            Clothes: '#DB2777',
            Petrol: '#D97706',
            Training: '#059669',
            Udhari: '#DC2626'
        };

        return colors[category] || '#475569';

    };

    // Expense List Item
    const renderExpense = ({ item }) => {

        return (

            <View style={styles.expenseCard}>

                <View style={styles.expenseTopRow}>

                    <View style={styles.expenseLeft}>

                        <View style={styles.expenseIcon}>
                            <Text style={styles.expenseIconText}>
                                ₹
                            </Text>
                        </View>

                        <View style={styles.expenseDetails}>

                            <Text style={styles.expenseTitle}>
                                {item.title}
                            </Text>

                            <Text style={styles.expenseDate}>
                                {formatDate(item.expenseDate)}
                            </Text>

                        </View>

                    </View>

                    <Text style={styles.expenseAmount}>
                        - ₹{formatAmount(item.amount)}
                    </Text>

                </View>

                <View style={styles.expenseBottomRow}>

                    <View
                        style={[
                            styles.categoryBadge,
                            {
                                backgroundColor:
                                    getCategoryColor(item.category)
                            }
                        ]}
                    >

                        <Text
                            style={[
                                styles.categoryText,
                                {
                                    color:
                                        getCategoryTextColor(item.category)
                                }
                            ]}
                        >
                            {item.category}
                        </Text>

                    </View>

                    <Text style={styles.expenseNotes} numberOfLines={1}>
                        {item.notes}
                    </Text>

                </View>

            </View>

        );

    };

    // Dashboard Header
    const renderHeader = () => {

        return (

            <View>

                {/* Top Header */}

                <View style={styles.header}>

                    <View>

                        <Text style={styles.welcomeText}>
                            Welcome back,
                        </Text>

                        <Text style={styles.username}>
                            {username || 'User'} 👋
                        </Text>

                    </View>

                    <TouchableOpacity
                        style={styles.logoutButton}
                        onPress={logout}
                    >

                        <Text style={styles.logoutText}>
                            Logout
                        </Text>

                    </TouchableOpacity>

                </View>

                {/* Balance Card */}

                <View style={styles.totalCard}>

                    <Text style={styles.totalLabel}>
                        Total Expenses
                    </Text>

                    <Text style={styles.totalAmount}>
                        ₹{formatAmount(totalExpense)}
                    </Text>

                    <View style={styles.totalFooter}>

                        <Text style={styles.totalFooterText}>
                            Across all transactions
                        </Text>

                        <Text style={styles.totalFooterText}>
                            {expenses.length} Records
                        </Text>

                    </View>

                </View>

                {/* Statistics */}

                <View style={styles.statsContainer}>

                    <View style={styles.statCard}>

                        <Text style={styles.statLabel}>
                            Transactions
                        </Text>

                        <Text style={styles.statValue}>
                            {expenses.length}
                        </Text>

                    </View>

                    <View style={styles.statCard}>

                        <Text style={styles.statLabel}>
                            Average Expense
                        </Text>

                        <Text style={styles.statValue}>
                            ₹{formatAmount(Math.round(averageExpense))}
                        </Text>

                    </View>

                </View>

                {/* Section Title */}

                <View style={styles.sectionHeader}>

                    <View>

                        <Text style={styles.sectionTitle}>
                            Recent Transactions
                        </Text>

                        <Text style={styles.sectionSubtitle}>
                            Your expense history
                        </Text>

                    </View>

                    <Text style={styles.recordCount}>
                        {expenses.length} Records
                    </Text>

                </View>

            </View>

        );

    };

    // Loading Screen
    if (loading) {

        return (

            <View style={styles.loadingContainer}>

                <ActivityIndicator
                    size="large"
                    color="#4F46E5"
                />

                <Text style={styles.loadingText}>
                    Loading Expenses...
                </Text>

            </View>

        );

    }

    return (

        <View style={styles.container}>

            <StatusBar
                backgroundColor="#F8FAFC"
                barStyle="dark-content"
            />

            <FlatList

                data={expenses}

                keyExtractor={(item) => item.id.toString()}

                renderItem={renderExpense}

                ListHeaderComponent={renderHeader}

                ListEmptyComponent={

                    <View style={styles.emptyContainer}>

                        <Text style={styles.emptyIcon}>
                            ₹
                        </Text>

                        <Text style={styles.emptyTitle}>
                            No Expenses Found
                        </Text>

                        <Text style={styles.emptySubtitle}>
                            Your transactions will appear here.
                        </Text>

                    </View>

                }

                contentContainerStyle={styles.listContent}

                showsVerticalScrollIndicator={false}

                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={['#4F46E5']}
                    />
                }

            />

        </View>

    );

};

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: '#F8FAFC'
    },

    listContent: {
        paddingHorizontal: 18,
        paddingTop: 15,
        paddingBottom: 30
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 22
    },

    welcomeText: {
        fontSize: 14,
        color: '#64748B'
    },

    username: {
        fontSize: 23,
        fontWeight: 'bold',
        color: '#0F172A',
        marginTop: 4
    },

    logoutButton: {
        backgroundColor: '#FEE2E2',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 10
    },

    logoutText: {
        color: '#DC2626',
        fontWeight: '600',
        fontSize: 13
    },

    totalCard: {
        backgroundColor: '#4338CA',
        borderRadius: 20,
        padding: 22,
        marginBottom: 16
    },

    totalLabel: {
        fontSize: 15,
        color: '#C7D2FE'
    },

    totalAmount: {
        fontSize: 34,
        fontWeight: 'bold',
        color: '#FFFFFF',
        marginTop: 10
    },

    totalFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 22,
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#6366F1'
    },

    totalFooterText: {
        fontSize: 12,
        color: '#E0E7FF'
    },

    statsContainer: {
        flexDirection: 'row',
        marginBottom: 25,
        gap: 12
    },

    statCard: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        padding: 16,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: '#E2E8F0'
    },

    statLabel: {
        fontSize: 12,
        color: '#64748B'
    },

    statValue: {
        fontSize: 21,
        fontWeight: 'bold',
        color: '#0F172A',
        marginTop: 10
    },

    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15
    },

    sectionTitle: {
        fontSize: 19,
        fontWeight: 'bold',
        color: '#0F172A'
    },

    sectionSubtitle: {
        fontSize: 12,
        color: '#94A3B8',
        marginTop: 4
    },

    recordCount: {
        fontSize: 11,
        color: '#4F46E5',
        fontWeight: '600'
    },

    expenseCard: {
        backgroundColor: '#FFFFFF',
        padding: 15,
        borderRadius: 15,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0'
    },

    expenseTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },

    expenseLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 8
    },

    expenseIcon: {
        width: 43,
        height: 43,
        borderRadius: 13,
        backgroundColor: '#EEF2FF',
        alignItems: 'center',
        justifyContent: 'center'
    },

    expenseIconText: {
        fontSize: 21,
        color: '#4F46E5',
        fontWeight: 'bold'
    },

    expenseDetails: {
        marginLeft: 12,
        flex: 1
    },

    expenseTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#1E293B'
    },

    expenseDate: {
        fontSize: 12,
        color: '#94A3B8',
        marginTop: 5
    },

    expenseAmount: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#DC2626'
    },

    expenseBottomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 14,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9'
    },

    categoryBadge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 7
    },

    categoryText: {
        fontSize: 11,
        fontWeight: '600'
    },

    expenseNotes: {
        flex: 1,
        fontSize: 11,
        color: '#64748B',
        marginLeft: 10
    },

    loadingContainer: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        justifyContent: 'center',
        alignItems: 'center'
    },

    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: '#64748B'
    },

    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 45
    },

    emptyIcon: {
        fontSize: 35,
        fontWeight: 'bold',
        color: '#94A3B8',
        backgroundColor: '#E2E8F0',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 50,
        overflow: 'hidden'
    },

    emptyTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#334155',
        marginTop: 15
    },

    emptySubtitle: {
        fontSize: 13,
        color: '#94A3B8',
        marginTop: 7
    }

});

export default HomeScreen;
