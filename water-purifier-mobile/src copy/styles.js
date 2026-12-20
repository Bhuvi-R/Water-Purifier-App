import { StyleSheet } from 'react-native';
const blue = '#0757a8';
export const s = StyleSheet.create({
  screen: { flex: 1, padding: 12, backgroundColor: '#f2f7fd' },
  page: { padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: '#0b2f57' },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#c5d8ee', borderRadius: 8, padding: 12, marginBottom: 6, color: '#000000', },
  button: { backgroundColor: blue, borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
  link: { color: blue, textAlign: 'center', padding: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  promo: { width: 300, height: 100, borderRadius: 12, marginRight: 8, marginBottom: 8 },
  promoTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  promoText: { color: '#fff', marginTop: 4 },
  banner: { backgroundColor: '#fff3cd', padding: 10, borderRadius: 8, marginBottom: 8 },
  chip: { padding: 8, marginRight: 6, marginBottom: 8, borderRadius: 16, backgroundColor: '#fff', color: blue },
  chipOn: { backgroundColor: blue, color: '#fff' },
  card: { width: '48%', margin: '1%', backgroundColor: '#fff', borderRadius: 10, padding: 10, gap: 4 },
  thumb: { width: '100%', height: 100 },
  hero: { width: '100%', height: 240 },
  noPhoto: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#e3eefb' },
  price: { color: blue, fontWeight: '700', fontSize: 16 },
  muted: { color: '#5b6b7f' },
});
