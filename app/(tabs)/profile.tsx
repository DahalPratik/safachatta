import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Switch,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';

export default function ProfileScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { backgroundColor: colors.surfaceBright }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={() => router.back()}
          style={styles.iconButton}
          android_ripple={{ color: colors.surfaceVariant, borderless: true }}
        >
          <MaterialIcons name="arrow-back" size={24} color={colors.onSurfaceVariant} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.onSurface }]}>Profile</Text>
        <View style={styles.iconButton} />
      </View>

      <View style={styles.content}>
        {/* User Profile Card */}
        <View
          style={[
            styles.profileCard,
            {
              backgroundColor: colors.surfaceContainerLow,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          <View style={styles.avatarSection}>
            <View style={[styles.avatarWrapper]}>
              <View
                style={[
                  styles.avatarPlaceholder,
                  {
                    backgroundColor: colors.surfaceContainerHigh,
                    borderColor: colors.surface,
                  },
                ]}
              >
                <MaterialIcons name="person" size={48} color={colors.onSurfaceVariant} />
              </View>
              <Pressable
                style={[styles.editButton, { backgroundColor: colors.primary }]}
                android_ripple={{ color: colors.surfaceTint }}
              >
                <MaterialIcons name="edit" size={16} color={colors.onPrimary} />
              </Pressable>
            </View>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: colors.onSurface }]}>
              Aarav Sharma
            </Text>
            <Text style={[styles.profileWard, { color: colors.onSurfaceVariant }]}>
              Ward 14, Kathmandu Metropolitan City
            </Text>
            <View
              style={[
                styles.accountBadge,
                {
                  backgroundColor: `${colors.tertiaryContainer}33`,
                  borderColor: `${colors.tertiaryContainer}50`,
                },
              ]}
            >
              <MaterialIcons name="security" size={14} color={colors.onSurfaceVariant} />
              <Text style={[styles.accountBadgeText, { color: colors.onSurfaceVariant }]}>
                Account Type: Civilian
              </Text>
            </View>
          </View>
        </View>

        {/* Security Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.primary }]}>SECURITY</Text>
          <View
            style={[
              styles.securityCard,
              {
                backgroundColor: colors.surfaceContainerLow,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            {/* Change MPIN */}
            <Pressable
              style={[
                styles.securityItem,
                { borderBottomColor: colors.outlineVariant },
              ]}
              android_ripple={{ color: colors.surfaceContainerHigh }}
            >
              <View style={styles.securityLeft}>
                <View
                  style={[
                    styles.securityIcon,
                    { backgroundColor: `${colors.surfaceVariant}80` },
                  ]}
                >
                  <MaterialIcons name="pin" size={20} color={colors.onSurfaceVariant} />
                </View>
                <View>
                  <Text style={[styles.securityLabel, { color: colors.onSurface }]}>
                    Change 4-Digit MPIN
                  </Text>
                  <Text style={[styles.securitySublabel, { color: colors.onSurfaceVariant }]}>
                    Update your security pin
                  </Text>
                </View>
              </View>
              <MaterialIcons
                name="chevron-right"
                size={20}
                color={colors.onSurfaceVariant}
              />
            </Pressable>

            {/* Biometric Toggle */}
            <View style={styles.securityItem}>
              <View style={styles.securityLeft}>
                <View
                  style={[
                    styles.securityIcon,
                    { backgroundColor: `${colors.surfaceVariant}80` },
                  ]}
                >
                  <MaterialIcons
                    name="fingerprint"
                    size={20}
                    color={colors.onSurfaceVariant}
                  />
                </View>
                <View>
                  <Text style={[styles.securityLabel, { color: colors.onSurface }]}>
                    Biometric Login
                  </Text>
                  <Text style={[styles.securitySublabel, { color: colors.onSurfaceVariant }]}>
                    Use fingerprint or face to login
                  </Text>
                </View>
              </View>
              <Switch
                value={biometricEnabled}
                onValueChange={setBiometricEnabled}
                trackColor={{
                  false: colors.surfaceVariant,
                  true: colors.primaryContainer,
                }}
                thumbColor={biometricEnabled ? colors.primary : colors.outline}
              />
            </View>
          </View>
        </View>

        {/* Judge Demo Mode */}
        <View
          style={[
            styles.evalCard,
            {
              backgroundColor: `${colors.secondaryContainer}1A`,
              borderColor: `${colors.secondaryContainer}4D`,
            },
          ]}
        >
          <View style={[styles.evalIcon, { backgroundColor: colors.secondaryContainer }]}>
            <MaterialIcons
              name="admin-panel-settings"
              size={24}
              color={colors.onSecondaryContainer}
            />
          </View>
          <Text style={[styles.evalTitle, { color: colors.onSurface }]}>
            Evaluation Mode
          </Text>
          <Text style={[styles.evalDesc, { color: colors.onSurfaceVariant }]}>
            Switch to the administrative view to scan facility QR codes and bypass standard
            civilian flows.
          </Text>
          <Pressable
            style={[styles.evalButton, { backgroundColor: colors.tertiary }]}
            android_ripple={{ color: `${colors.tertiary}E6` }}
          >
            <MaterialIcons name="qr-code-scanner" size={20} color={colors.onTertiary} />
            <Text style={[styles.evalButtonText, { color: colors.onTertiary }]}>
              Switch to Facility Scanner
            </Text>
          </Pressable>
          <Text style={[styles.evalNote, { color: colors.outline }]}>
            (Judge Demo Mode)
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
  iconButton: {
    padding: 8,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
    gap: 24,
    alignItems: 'center',
  },
  profileCard: {
    width: '100%',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  avatarSection: {
    flexShrink: 0,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
  },
  editButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileInfo: {
    flex: 1,
    gap: 4,
    justifyContent: 'center',
  },
  profileName: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
  },
  profileWard: {
    fontSize: 14,
    lineHeight: 20,
  },
  accountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: 1,
    marginTop: 4,
  },
  accountBadgeText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  section: {
    width: '100%',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    letterSpacing: 0.05,
    paddingLeft: 8,
    textTransform: 'uppercase',
  },
  securityCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  securityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  securityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  securityIcon: {
    width: 40,
    height: 40,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityLabel: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
  },
  securitySublabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  evalCard: {
    width: '100%',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  evalIcon: {
    width: 48,
    height: 48,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  evalTitle: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
  evalDesc: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  evalButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginTop: 8,
  },
  evalButtonText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    letterSpacing: 0.01,
  },
  evalNote: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
});
