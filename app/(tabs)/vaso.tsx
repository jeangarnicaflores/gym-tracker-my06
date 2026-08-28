import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GlassWater } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CoachEntryButton } from '@/components/CoachEntryButton';

export default function WaterGlassPlaceholderScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Vaso de agua</Text>
        <CoachEntryButton />
      </View>

      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <GlassWater size={42} color="#2563eb" strokeWidth={2.1} />
        </View>

        <Text style={styles.title}>Vaso de agua</Text>

        <View style={styles.badge}>
          <Text style={styles.badgeText}>Pronto</Text>
        </View>

        <Text style={styles.subtitle}>
          Pronto podrás llevar el registro de tu consumo diario de agua.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    minHeight: 72,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    color: '#111827',
    fontSize: 26,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    paddingBottom: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dbeafe',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  title: {
    marginTop: 20,
    color: '#111827',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  badge: {
    marginTop: 10,
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#fef3c7',
  },
  badgeText: {
    color: '#b45309',
    fontSize: 13,
    fontWeight: '700',
  },
  subtitle: {
    maxWidth: 330,
    marginTop: 14,
    color: '#6b7280',
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
  },
});
