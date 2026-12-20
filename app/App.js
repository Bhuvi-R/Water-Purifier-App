import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './src/firebase';
import { registerPush } from './src/push';
import AuthScreen from './src/AuthScreen';
import { CatalogScreen, DetailsScreen } from './src/Catalog';
import { CartScreen, OrdersScreen, ServiceScreen, ProfileScreen } from './src/Account';

const Stack = createNativeStackNavigator();

export default function App() {
  const [user, setUser] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [cart, setCart] = useState([]);
  const add = p => setCart(c => c.some(i => i.id === p.id)
    ? c.map(i => i.id === p.id ? { ...i, qty: i.qty + 1 } : i)
    : [...c, { id: p.id, name: p.name, price: p.price, qty: 1 }]);
  useEffect(() => onAuthStateChanged(auth, u => { setUser(u); setProfile(null); setCart([]); }), []);
  useEffect(() => user ? onSnapshot(doc(db, 'users', user.uid), s => setProfile(s.data() || null)) : undefined, [user]);

  useEffect(() => { if (user && profile) registerPush(user.uid); }, [user, !!profile]);

  if (user === undefined || (user && !profile)) return <ActivityIndicator style={{ flex: 1 }} size="large" />;
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerTintColor: '#0757a8' }}>
        {!user ? (
          <Stack.Screen name="Sign in" component={AuthScreen} />
        ) : (
          <>
            <Stack.Screen name="Catalog">{p => <CatalogScreen {...p} profile={profile} />}</Stack.Screen>
            <Stack.Screen name="Details">{p => <DetailsScreen {...p} add={add} />}</Stack.Screen>
            <Stack.Screen name="Cart">{p => <CartScreen {...p} cart={cart} setCart={setCart} profile={profile} />}</Stack.Screen>
            <Stack.Screen name="Orders" component={OrdersScreen} />
            <Stack.Screen name="Service" component={ServiceScreen} />
            <Stack.Screen name="Profile">{() => <ProfileScreen profile={profile} />}</Stack.Screen>
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
