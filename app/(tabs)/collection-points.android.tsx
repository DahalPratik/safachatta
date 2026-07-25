import React, { useMemo, useState } from 'react';
// Android-only route: react-native-maps is provided by Expo Go on Android.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import MapView, { Callout, Marker, type Region } from 'react-native-maps';

import { TabScreenLayout } from '@/components/TabScreenLayout';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

type Coordinate = { latitude: number; longitude: number };

type CollectionPoint = Coordinate & {
  id: string;
  name: string;
  address: string;
  nextCollection: string;
};

const KATHMANDU_REGION: Region = {
  latitude: 27.7172,
  longitude: 85.324,
  latitudeDelta: 0.035,
  longitudeDelta: 0.035,
};

const COLLECTION_POINTS: CollectionPoint[] = [
  {
    id: 'ward-office',
    name: 'Ward 4 collection point',
    address: 'Ward office road',
    latitude: 27.7212,
    longitude: 85.3285,
    nextCollection: 'Tomorrow, 7:00 AM',
  },
  {
    id: 'community-hall',
    name: 'Community hall stop',
    address: 'Baluwatar community hall',
    latitude: 27.7247,
    longitude: 85.3241,
    nextCollection: 'Wednesday, 7:15 AM',
  },
  {
    id: 'market',
    name: 'Local market stop',
    address: 'Narayan Chaur area',
    latitude: 27.7148,
    longitude: 85.3198,
    nextCollection: 'Friday, 7:30 AM',
  },
];

function distanceInKm(from: Coordinate, to: Coordinate): number {
  const earthRadiusKm = 6371;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(to.latitude - from.latitude);
  const longitudeDelta = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(distanceKm: number): string {
  return distanceKm < 1
    ? `${Math.round(distanceKm * 1000)} m away`
    : `${distanceKm.toFixed(1)} km away`;
}

export default function CollectionPointsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const [region, setRegion] = useState<Region>(KATHMANDU_REGION);
  const [userLocation, setUserLocation] = useState<Coordinate | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('Use your location to find the closest stop.');

  const pointsWithDistance = useMemo(() => {
    const reference = userLocation ?? KATHMANDU_REGION;
    return COLLECTION_POINTS
      .map((point) => ({ ...point, distanceKm: distanceInKm(reference, point) }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [userLocation]);

  const nearestPoint = pointsWithDistance[0];

  const locateUser = async () => {
    setIsLocating(true);
    setLocationMessage('Finding your location…');

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setLocationMessage('Location permission was not granted. Showing nearby Ward 4 stops instead.');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coordinate = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      setUserLocation(coordinate);
      setRegion({ ...coordinate, latitudeDelta: 0.025, longitudeDelta: 0.025 });
      setLocationMessage('Collection points are sorted by your current location.');
    } catch {
      setLocationMessage('We could not read your location. Showing nearby Ward 4 stops instead.');
    } finally {
      setIsLocating(false);
    }
  };

  return (
    <TabScreenLayout activeTab="points" scroll={false} contentPadding={false}>
      <View style={styles.container}>
        <MapView
          style={StyleSheet.absoluteFill}
          region={region}
          onRegionChangeComplete={setRegion}
          showsUserLocation={Boolean(userLocation)}
          showsMyLocationButton={Boolean(userLocation)}
        >
          {COLLECTION_POINTS.map((point) => (
            <Marker
              key={point.id}
              coordinate={{ latitude: point.latitude, longitude: point.longitude }}
              pinColor={point.id === nearestPoint.id ? colors.primary : colors.secondary}
              title={point.name}
              description={`${point.address} · ${point.nextCollection}`}
            >
              <Callout>
                <View style={styles.callout}>
                  <Text style={styles.calloutTitle}>{point.name}</Text>
                  <Text style={styles.calloutCopy}>{point.nextCollection}</Text>
                </View>
              </Callout>
            </Marker>
          ))}
        </MapView>

        <View style={[styles.statusCard, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outlineVariant }]}>
          <View style={[styles.statusIcon, { backgroundColor: colors.primaryContainer }]}>
            <MaterialIcons name="local-shipping" size={21} color={colors.onPrimaryContainer} />
          </View>
          <View style={styles.statusCopy}>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>NEAREST COLLECTION STOP</Text>
            <Text style={[styles.nearestName, { color: colors.onSurface }]}>{nearestPoint.name}</Text>
            <Text style={[styles.nearestMeta, { color: colors.onSurfaceVariant }]}>
              {formatDistance(nearestPoint.distanceKm)} · {nearestPoint.nextCollection}
            </Text>
          </View>
        </View>

        <View style={[styles.bottomSheet, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outlineVariant }]}>
          <View style={[styles.handle, { backgroundColor: colors.outlineVariant }]} />
          <View style={styles.sheetHeader}>
            <View>
              <Text style={[styles.sheetTitle, { color: colors.onSurface }]}>Truck collection points</Text>
              <Text style={[styles.sheetSubtitle, { color: colors.onSurfaceVariant }]}>{locationMessage}</Text>
            </View>
            <Pressable
              onPress={locateUser}
              disabled={isLocating}
              style={[styles.locateButton, { backgroundColor: colors.primary }]}
              android_ripple={{ color: colors.surfaceTint }}
            >
              <MaterialIcons name="my-location" size={18} color={colors.onPrimary} />
              <Text style={[styles.locateLabel, { color: colors.onPrimary }]}>{isLocating ? 'Locating' : 'Use location'}</Text>
            </Pressable>
          </View>

          {pointsWithDistance.slice(0, 2).map((point) => (
            <View key={point.id} style={[styles.pointRow, { borderTopColor: colors.outlineVariant }]}>
              <View style={[styles.pointIcon, { backgroundColor: `${colors.primary}18` }]}>
                <MaterialIcons name="location-on" size={19} color={colors.primary} />
              </View>
              <View style={styles.pointCopy}>
                <Text style={[styles.pointName, { color: colors.onSurface }]}>{point.name}</Text>
                <Text style={[styles.pointMeta, { color: colors.onSurfaceVariant }]}>{point.nextCollection}</Text>
              </View>
              <Text style={[styles.pointDistance, { color: colors.primary }]}>{formatDistance(point.distanceKm)}</Text>
            </View>
          ))}
          <Text style={[styles.disclaimer, { color: colors.outline }]}>Collection-point data is currently illustrative; connect your municipal schedule feed for live truck tracking.</Text>
        </View>
      </View>
    </TabScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    margin: 16,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  statusIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  statusCopy: { flex: 1 },
  eyebrow: { fontSize: 10, lineHeight: 14, fontWeight: '800', letterSpacing: 0.7 },
  nearestName: { fontSize: 16, lineHeight: 22, fontWeight: '700', marginTop: 2 },
  nearestMeta: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  bottomSheet: {
    marginTop: 'auto',
    borderTopWidth: 1,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    paddingBottom: 116,
    gap: 10,
  },
  handle: { width: 38, height: 4, borderRadius: 999, alignSelf: 'center', marginBottom: 2 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  sheetTitle: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  sheetSubtitle: { fontSize: 11, lineHeight: 16, maxWidth: 190, marginTop: 1 },
  locateButton: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 10, paddingVertical: 9, borderRadius: 10 },
  locateLabel: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
  pointRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  pointIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pointCopy: { flex: 1 },
  pointName: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  pointMeta: { fontSize: 11, lineHeight: 15, marginTop: 1 },
  pointDistance: { fontSize: 12, fontWeight: '700' },
  disclaimer: { fontSize: 10, lineHeight: 14, marginTop: 1 },
  callout: { width: 180, padding: 4 },
  calloutTitle: { fontSize: 14, fontWeight: '700' },
  calloutCopy: { fontSize: 12, marginTop: 3 },
});
