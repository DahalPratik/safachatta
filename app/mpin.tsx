import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Vibration,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors, Spacing } from '@/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/hooks/use-auth';

const PIN_LENGTH = 4;

export default function MPINLogin() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const enterDigit = useCallback(
    (digit: string) => {
      setError(false);
      if (pin.length < PIN_LENGTH) {
        const newPin = pin + digit;
        setPin(newPin);
        if (newPin.length === PIN_LENGTH) {
          Vibration.vibrate(100);
          const success = login(newPin);
          if (!success) {
            Vibration.vibrate([0, 50, 50, 50]);
            setError(true);
            setTimeout(() => {
              setPin('');
              setError(false);
            }, 800);
          }
        }
      }
    },
    [pin, login],
  );

  const deleteDigit = useCallback(() => {
    setError(false);
    setPin((prev) => prev.slice(0, -1));
  }, []);

  const dotColor = error ? colors.error : colors.primary;
  const borderColor = error ? colors.error : colors.outlineVariant;

  const keypadRows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['', '0', 'del'],
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + Spacing.xl }]}>
      <View style={styles.logoSection}>
        <View style={[styles.logoCircle, { backgroundColor: colors.primaryContainer }]}>
          <MaterialIcons name="eco" size={40} color={colors.onPrimaryContainer} />
        </View>
        <Text style={[styles.appTitle, { color: colors.primary }]}>Safa Chatta</Text>
        <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
          Enter your 4-digit security MPIN to unlock your wallet.
        </Text>
      </View>

      <View style={styles.pinDisplay}>
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.pinDot,
              {
                backgroundColor: i < pin.length ? dotColor : 'transparent',
                borderColor: i < pin.length ? dotColor : borderColor,
              },
            ]}
          />
        ))}
      </View>

      {error && (
        <Text style={[styles.errorText, { color: colors.error }]}>
          Incorrect MPIN. Try 1234.
        </Text>
      )}

      <View style={styles.keypad}>
        {keypadRows.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.keypadRow}>
            {row.map((key) => {
              if (key === '') {
                return <View key="empty" style={styles.keyButton} />;
              }
              if (key === 'del') {
                return (
                  <Pressable
                    key="del"
                    onPress={deleteDigit}
                    style={styles.keyButton}
                    android_ripple={{ color: colors.surfaceVariant, borderless: true }}
                  >
                    <MaterialIcons name="backspace" size={28} color={colors.onSurface} />
                  </Pressable>
                );
              }
              return (
                <Pressable
                  key={key}
                  onPress={() => enterDigit(key)}
                  style={[
                    styles.keyButton,
                    styles.keyCircle,
                    {
                      backgroundColor: colors.surface,
                      borderColor: `${colors.outlineVariant}50`,
                    },
                  ]}
                  android_ripple={{ color: colors.surfaceContainerHigh }}
                >
                  <Text style={[styles.keyText, { color: colors.onSurface }]}>{key}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.forgotSection}>
        <Pressable>
          <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot MPIN?</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.containerMargin,
  },
  logoSection: {
    alignItems: 'center',
    gap: 12,
    marginBottom: Spacing.xl,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 8,
  },
  appTitle: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 280,
  },
  pinDisplay: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: Spacing.lg,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 9999,
    borderWidth: 2,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    marginBottom: Spacing.md,
  },
  keypad: {
    width: '100%',
    maxWidth: 320,
    gap: 16,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  keyButton: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyCircle: {
    borderRadius: 9999,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  keyText: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '600',
  },
  forgotSection: {
    marginTop: 'auto',
    paddingBottom: Spacing.xl,
  },
  forgotText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
