import { Tabs } from 'expo-router';
import {
  Calendar,
  ClipboardPlus,
  GlassWater,
  Home,
  User,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: {
          borderTopWidth: 1,
          borderTopColor: '#e5e7eb',
          backgroundColor: '#fff',
          minHeight: 62,
          paddingTop: 5,
          paddingBottom: 5,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '500',
        },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="crear-rutina"
        options={{
          title: 'Crear rutina',
          tabBarIcon: ({ size, color }) => (
            <ClipboardPlus size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: 'Rutinas',
          tabBarIcon: ({ size, color }) => (
            <Home size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="cuenta"
        options={{
          title: 'Mi cuenta',
          tabBarIcon: ({ size, color }) => (
            <User size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="seguimiento"
        options={{
          title: 'Seguimiento',
          tabBarIcon: ({ size, color }) => (
            <Calendar size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="timer"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="vaso"
        options={{
          title: 'Vaso',
          tabBarIcon: ({ size, color }) => (
            <View style={styles.tabIconContainer}>
              <GlassWater size={size} color={color} />
              <View style={styles.newFeatureDot} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabIconContainer: {
    position: 'relative',
  },
  newFeatureDot: {
    position: 'absolute',
    top: -3,
    right: -6,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#f59e0b',
    borderWidth: 1,
    borderColor: '#fff',
  },
});
