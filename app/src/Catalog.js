
import { useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
  useWindowDimensions,
  Modal
} from 'react-native';

import {
  collection,
  onSnapshot,
  query,
  where,
  doc,
  updateDoc
} from 'firebase/firestore';

import { signOut } from 'firebase/auth';

import { auth, db } from './firebase';
import { s } from './styles';
import { productImages, banners } from './images';

const categories = [
  'All',
  'Water Purifiers',
  'Water Dispensers',
  'Water Pumps',
  'Filters',
  'Spare Parts'
];

const Photo = ({ product, style }) => (
  <Image
    source={
      product.imageUrl
        ? { uri: product.imageUrl }
        : productImages[product.id]
    }
    style={style}
    resizeMode="contain"
  />
);

export function CatalogScreen({ navigation, profile }) {
  const { width } = useWindowDimensions();

  const [products, setProducts] = useState(null);
  const [dealer, setDealer] = useState({});
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loadError, setLoadError] = useState('');

  // Notification states
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState('');

  const approved =
    profile.role === 'Dealer' &&
    profile.status === 'approved';

  // Load products
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'products'),
      snapshot => {
        const list = snapshot.docs.map(item => ({
          id: item.id,
          ...item.data()
        }));

        setProducts(list);
        setLoadError('');
      },
      error => {
        setLoadError(error.message);
        Alert.alert('Product loading error', error.message);
      }
    );

    return unsubscribe;
  }, []);

  // Load dealer prices
  useEffect(() => {
    if (!approved) {
      setDealer({});
      return;
    }

    return onSnapshot(
      collection(db, 'dealerPrices'),
      snapshot => {
        setDealer(
          Object.fromEntries(
            snapshot.docs.map(item => [
              item.id,
              item.data().price
            ])
          )
        );
      },
      error => Alert.alert('Dealer price error', error.message)
    );
  }, [approved]);

  // Load notifications
  useEffect(() => {
    const uid = auth.currentUser?.uid;

    if (!uid) {
      setNotifications([]);
      return;
    }

    const notificationQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', uid)
    );

    const unsubscribe = onSnapshot(
      notificationQuery,
      snapshot => {
        const list = snapshot.docs.map(item => ({
          id: item.id,
          ...item.data()
        }));

        list.sort((a, b) => {
          const dateA = a.createdAt?.toMillis?.() || 0;
          const dateB = b.createdAt?.toMillis?.() || 0;
          return dateB - dateA;
        });

        setNotifications(list);
        setNotificationError('');
      },
      error => {
        console.log('Notification error:', error.message);
        setNotificationError(error.message);
      }
    );

    return unsubscribe;
  }, []);

  // Unread count
  const unreadCount = notifications.filter(
    item => item.read !== true
  ).length;

  // Mark notification as read
  async function markAsRead(item) {
    if (item.read === true) return;

    try {
      await updateDoc(
        doc(db, 'notifications', item.id),
        { read: true }
      );
    } catch (error) {
      Alert.alert(
        'Notification error',
        'Could not update notification. Please check Firestore permissions.'
      );
      console.log(error.message);
    }
  }

  // Format date
  function formatDate(timestamp) {
    if (!timestamp) return '';

    try {
      const date = timestamp.toDate
        ? timestamp.toDate()
        : new Date(timestamp);

      return date.toLocaleString();
    } catch {
      return '';
    }
  }

  // Filter products
  const shown = (products || [])
    .filter(product => {
      const productCategory = String(product.category || '');
      const productName = String(product.name || '');

      const matchesCategory =
        category === 'All' || productCategory === category;

      const matchesSearch = productName
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    })
    .map(product => ({
      ...product,
      price: dealer[product.id] ?? product.price
    }));

  const bannerWidth = width - 40;

  return (
    <View style={[s.screen, { flex: 1, minHeight: 0 }]}>

      {/* Dealer approval message */}
      {profile.role === 'Dealer' && !approved && (
        <Text style={s.banner}>
          Dealer account {profile.status}.
          Wholesale prices appear after Admin approval.
        </Text>
      )}

      {/* Navigation */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-around',
          alignItems: 'center',
          paddingVertical: 8
        }}
      >
        {['Cart', 'Orders', 'Service', 'Profile'].map(name => (
          <Text
            key={name}
            style={[s.link, { paddingHorizontal: 5 }]}
            onPress={() => navigation.navigate(name)}
          >
            {name}
          </Text>
        ))}
      </View>

      {/* Notification Bell - Separate Row */}
      <View
        style={{
          alignItems: 'flex-end',
          paddingHorizontal: 15,
          paddingBottom: 8
        }}
      >
        <Pressable
          onPress={() => setShowNotifications(true)}
          style={{
            backgroundColor: '#0757a8',
            paddingHorizontal: 16,
            paddingVertical: 9,
            borderRadius: 25,
            flexDirection: 'row',
            alignItems: 'center'
          }}
        >
          <Text
            style={{
              color: '#fff',
              fontSize: 17,
              fontWeight: 'bold'
            }}
          >
            🔔 Notifications
          </Text>

          {unreadCount > 0 && (
            <Text
              style={{
                color: '#fff',
                marginLeft: 8,
                fontWeight: 'bold'
              }}
            >
              ({unreadCount})
            </Text>
          )}
        </Pressable>
      </View>

      {/* Notification Modal */}
      <Modal
        visible={showNotifications}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowNotifications(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.45)',
            justifyContent: 'center',
            padding: 18
          }}
        >
          <View
            style={{
              backgroundColor: '#fff',
              borderRadius: 14,
              padding: 18,
              maxHeight: '75%'
            }}
          >
            {/* Modal Header */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 15
              }}
            >
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: 'bold',
                  color: '#0b2f57'
                }}
              >
                Notifications 🔔
              </Text>

              <Pressable
                onPress={() => setShowNotifications(false)}
              >
                <Text
                  style={{
                    fontSize: 25,
                    color: '#555'
                  }}
                >
                  ×
                </Text>
              </Pressable>
            </View>

            <Text
              style={{
                color: '#5b6b7f',
                marginBottom: 12
              }}
            >
              {unreadCount} unread notification(s)
            </Text>

            {notificationError !== '' && (
              <Text style={{ color: 'red', padding: 8 }}>
                Could not load notifications.
              </Text>
            )}

            {/* Notification List */}
            <FlatList
              data={notifications}
              keyExtractor={item => item.id}
              ListEmptyComponent={
                <Text
                  style={{
                    textAlign: 'center',
                    padding: 25,
                    color: '#777'
                  }}
                >
                  No notifications yet.
                </Text>
              }
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => markAsRead(item)}
                  style={{
                    backgroundColor:
                      item.read === true ? '#f5f5f5' : '#eaf3ff',
                    padding: 13,
                    borderRadius: 10,
                    marginBottom: 10,
                    borderLeftWidth: 4,
                    borderLeftColor:
                      item.read === true ? '#ccc' : '#0757a8'
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: 'bold',
                        color: '#0b2f57',
                        flex: 1
                      }}
                    >
                      {item.title || 'Notification'}
                    </Text>

                    {item.read !== true && (
                      <Text
                        style={{
                          color: '#0757a8',
                          fontSize: 11,
                          fontWeight: 'bold'
                        }}
                      >
                        NEW
                      </Text>
                    )}
                  </View>

                  <Text
                    style={{
                      color: '#444',
                      marginTop: 6
                    }}
                  >
                    {item.message || ''}
                  </Text>

                  <Text
                    style={{
                      color: '#888',
                      fontSize: 11,
                      marginTop: 8
                    }}
                  >
                    {formatDate(item.createdAt)}
                  </Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Search */}
      <TextInput
        style={s.input}
        placeholder="Search products"
        value={search}
        onChangeText={setSearch}
      />

      {/* Banners */}
      <View style={{ height: 145, marginTop: 8 }}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 0 }}
        >
          {['Water Purifiers', 'Filters', 'Water Pumps'].map(
            (cat, index) => (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={{
                  width: bannerWidth,
                  height: 135,
                  marginRight: 12
                }}
              >
                <Image
                  source={banners[index]}
                  resizeMode="contain"
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: 14
                  }}
                />
              </Pressable>
            )
          )}
        </ScrollView>
      </View>

      {/* Categories */}
      <View style={{ height: 52, marginTop: 5 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            alignItems: 'center',
            paddingVertical: 5,
            paddingRight: 10
          }}
        >
          {categories.map(cat => (
            <Pressable
              key={cat}
              onPress={() => setCategory(cat)}
              style={{
                backgroundColor:
                  cat === category ? '#1769AA' : '#E5EFF8',
                paddingHorizontal: 15,
                paddingVertical: 9,
                borderRadius: 22,
                marginRight: 8
              }}
            >
              <Text
                style={{
                  color: cat === category ? '#FFFFFF' : '#174B78',
                  fontSize: 13,
                  fontWeight: '600'
                }}
              >
                {cat}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Product count */}
      <Text style={[s.muted, { paddingVertical: 8 }]}>
        {products === null
          ? 'Loading products...'
          : `Products loaded: ${products.length} | Showing: ${shown.length}`}
      </Text>

      {loadError !== '' && (
        <Text style={{ color: 'red', padding: 10 }}>
          Error: {loadError}
        </Text>
      )}

      {/* Product List */}
      {products === null ? (
        <ActivityIndicator size="large" />
      ) : (
        <FlatList
          style={{ flex: 1, minHeight: 0 }}
          data={shown}
          numColumns={2}
          keyExtractor={product => product.id}
          columnWrapperStyle={{
            justifyContent: 'space-between'
          }}
          contentContainerStyle={{
            paddingBottom: 20
          }}
          ListEmptyComponent={
            <Text style={s.muted}>
              No products found.
            </Text>
          }
          renderItem={({ item }) => (
            <Pressable
              style={s.card}
              onPress={() =>
                navigation.navigate('Details', {
                  product: item
                })
              }
            >
              <Photo
                product={item}
                style={s.thumb}
              />

              <Text numberOfLines={2}>
                {item.name}
              </Text>

              <Text style={s.price}>
                ₹{item.price}
              </Text>
            </Pressable>
          )}
        />
      )}

      {/* Logout */}
      <Pressable
        onPress={() => signOut(auth)}
        style={{
          alignItems: 'center',
          paddingVertical: 10
        }}
      >
        <Text style={s.link}>Log out</Text>
      </Pressable>

    </View>
  );
}

export function DetailsScreen({ route, add }) {
  const product = route.params.product;

  return (
    <ScrollView contentContainerStyle={s.page}>
      <Photo product={product} style={s.hero} />

      <Text style={s.title}>
        {product.name}
      </Text>

      <Text style={s.price}>
        ₹{product.price}
      </Text>

      <Text style={s.muted}>
        {product.category}.{' '}
        {product.stock > 0
          ? `${product.stock} in stock`
          : 'Out of stock'}
      </Text>

      <Text>{product.description}</Text>

      <Pressable
        style={s.button}
        disabled={product.stock < 1}
        onPress={() => {
          add(product);
          Alert.alert('Added to cart', product.name);
        }}
      >
        <Text style={s.buttonText}>
          Add to cart
        </Text>
      </Pressable>
    </ScrollView>
  );
}
