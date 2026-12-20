import { useState } from 'react';
import { Alert, ScrollView, Text, TextInput, Pressable } from 'react-native';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from 'firebase/firestore';

import { auth, db } from './firebase';
import { s } from './styles';

export default function AuthScreen() {
  const [role, setRole] = useState('Customer');
  const [isNew, setIsNew] = useState(false);

  const [f, setF] = useState({
    name: '',
    phone: '',
    email: '',
    password: ''
  });

  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  async function submit() {
    const email = f.email.trim();

    if (!email.includes('@') || f.password.length < 6) {
      return Alert.alert(
        'Check details',
        'Enter a valid email and a password of 6+ characters.'
      );
    }

    if (isNew && (!f.name.trim() || !/^\d{10}$/.test(f.phone))) {
      return Alert.alert(
        'Check details',
        'Enter your name and a 10-digit phone number.'
      );
    }

    setBusy(true);

    try {
      if (isNew) {
        const { user } = await createUserWithEmailAndPassword(
          auth,
          email,
          f.password
        );

        await setDoc(doc(db, 'users', user.uid), {
          name: f.name.trim(),
          phone: f.phone,
          email,
          role,
          status: role === 'Dealer' ? 'pending' : 'approved',
          createdAt: serverTimestamp()
        });

      } else {
        const { user } = await signInWithEmailAndPassword(
          auth,
          email,
          f.password
        );

        const snap = await getDoc(doc(db, 'users', user.uid));

        if (snap.data()?.role !== role) {
          await signOut(auth);

          Alert.alert(
            'Wrong login type',
            `This account is not a ${role} account.`
          );
        }
      }

    } catch (e) {
      Alert.alert('Could not continue', e.message);
    }

    setBusy(false);
  }

  const field = (key, label, extra = {}) => (
    <>
      <Text
        style={{
          fontSize: 14,
          fontWeight: '600',
          color: '#1f2937',
          marginTop: 8,
          marginBottom: 4
        }}
      >
        {label}
      </Text>
      <TextInput
        style={[
          s.input,
          {
            color: '#000000',
            fontSize: 16,
            backgroundColor: '#ffffff'
          }
        ]}
        placeholder={label}
        placeholderTextColor="#777777"
        value={f[key]}
        autoCapitalize="none"
        onChangeText={v =>
          setF(old => ({ ...old, [key]: v }))
        }
        {...extra}
      />
    </>
  );

  return (
    <ScrollView
      contentContainerStyle={s.page}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={s.title}>
        {role} {isNew ? 'registration' : 'login'}
      </Text>

      {isNew && field('name', 'Full name', { autoCapitalize: 'words' })}

      {isNew &&
        field('phone', 'Phone number', {
          keyboardType: 'phone-pad',
          maxLength: 10
        })}

      {field('email', 'Email', {
        keyboardType: 'email-address',
        autoCorrect: false
      })}

      {field('password', 'Password', {
        secureTextEntry: !showPw,
        autoCorrect: false,
        autoCapitalize: 'none',
        textContentType: 'password',
        placeholderTextColor: '#777777',
        selectionColor: '#0757a8'
      })}

      <Text style={s.link} onPress={() => setShowPw(!showPw)}>
        {showPw ? 'Hide password' : 'Show password'}
      </Text>

      <Pressable
        style={s.button}
        onPress={submit}
        disabled={busy}
      >
        <Text style={s.buttonText}>
          {busy
            ? 'Please wait...'
            : isNew
              ? 'Create account'
              : 'Log in'}
        </Text>
      </Pressable>

      <Text
        style={s.link}
        onPress={() => setIsNew(!isNew)}
      >
        {isNew
          ? 'I already have an account'
          : 'Create a new account'}
      </Text>

      <Text
        style={s.link}
        onPress={() =>
          setRole(role === 'Customer' ? 'Dealer' : 'Customer')
        }
      >
        Switch to {role === 'Customer' ? 'Dealer' : 'Customer'}
      </Text>
    </ScrollView>
  );
}