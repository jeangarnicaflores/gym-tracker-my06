import React, { useId } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  Stop,
} from 'react-native-svg';
import {
  BicepsFlexed,
  Dumbbell,
  Footprints,
  Hand,
  Target,
  Lock,
  type LucideIcon,
} from 'lucide-react-native';
import type { ExerciseGroupId } from '@/lib/exerciseCatalog';
import { getMedalImage, MEDAL_TIERS, type MedalTierId } from '@/lib/achievements';

type Palette = {
  ringFrom: string;
  ringTo: string;
  discFrom: string;
  discTo: string;
  accent: string;
  icon: string;
};

const TIER_PALETTES: Record<MedalTierId, Palette> = {
  bronce: { ringFrom: '#f3b27a', ringTo: '#9a4a1c', discFrom: '#c9733b', discTo: '#7c3a14', accent: '#e8955a', icon: '#fff3e8' },
  plata: { ringFrom: '#f8fafc', ringTo: '#8b95a5', discFrom: '#cbd5e1', discTo: '#64748b', accent: '#e2e8f0', icon: '#ffffff' },
  oro: { ringFrom: '#fff1a8', ringTo: '#c08a06', discFrom: '#f5c518', discTo: '#a16207', accent: '#fcd34d', icon: '#fffbeb' },
  platino: { ringFrom: '#f0f9ff', ringTo: '#5b8db8', discFrom: '#93c5fd', discTo: '#1e4f86', accent: '#bae6fd', icon: '#ffffff' },
  diamante: { ringFrom: '#e9d5ff', ringTo: '#6d28d9', discFrom: '#a78bfa', discTo: '#3b1a8f', accent: '#67e8f9', icon: '#ffffff' },
};

const LOCKED_PALETTE: Palette = {
  ringFrom: '#e5e7eb',
  ringTo: '#9ca3af',
  discFrom: '#d1d5db',
  discTo: '#9ca3af',
  accent: '#d1d5db',
  icon: '#f9fafb',
};

const GROUP_ICONS: Record<ExerciseGroupId, LucideIcon> = {
  'chest-shoulders-triceps': Dumbbell,
  'back-biceps': BicepsFlexed,
  legs: Footprints,
  forearms: Hand,
  core: Target,
};

// Estrella de 5 puntas centrada en (cx, cy).
const starPoints = (cx: number, cy: number, outer: number) => {
  const inner = outer * 0.45;
  return Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = (Math.PI / 5) * index - Math.PI / 2;
    return `${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`;
  }).join(' ');
};

type MedalProps = {
  exerciseId: string;
  groupId: ExerciseGroupId;
  tierId: MedalTierId;
  unlocked: boolean;
  size?: number;
};

export function Medal({
  exerciseId,
  groupId,
  tierId,
  unlocked,
  size = 56,
}: MedalProps) {
  const rawId = useId();
  const gradientId = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const customImage = getMedalImage(exerciseId, tierId);

  if (customImage) {
    return (
      <Image
        source={customImage}
        style={[
          { width: size, height: size },
          !unlocked && styles.lockedImage,
        ]}
        resizeMode="contain"
      />
    );
  }

  const tierIndex = MEDAL_TIERS.findIndex((tier) => tier.id === tierId);
  const palette = unlocked ? TIER_PALETTES[tierId] : LOCKED_PALETTE;
  const hasWings = tierId === 'platino' || tierId === 'diamante';
  const hasCrown = tierId === 'diamante';
  const starCount = Math.min(3, tierIndex + 1);
  const Icon = unlocked ? GROUP_ICONS[groupId] : Lock;
  const iconSize = size * 0.3;

  // Estrellas repartidas sobre el borde superior del medallon.
  const stars = Array.from({ length: starCount }, (_, index) => {
    const spread = starCount === 1 ? 0 : (index / (starCount - 1) - 0.5) * 0.9;
    const angle = -Math.PI / 2 + spread;
    return {
      x: 50 + 31 * Math.cos(angle),
      y: 56 + 31 * Math.sin(angle),
    };
  });

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={`ring${gradientId}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={palette.ringFrom} />
            <Stop offset="1" stopColor={palette.ringTo} />
          </LinearGradient>
          <LinearGradient id={`disc${gradientId}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={palette.discFrom} />
            <Stop offset="1" stopColor={palette.discTo} />
          </LinearGradient>
        </Defs>

        {hasWings ? (
          <G fill={`url(#ring${gradientId})`} opacity={unlocked ? 1 : 0.7}>
            <Path d="M24 50 C10 44 3 32 2 22 C9 30 15 33 22 34 C13 28 9 20 9 12 C16 22 22 27 28 30 Z" />
            <Path d="M76 50 C90 44 97 32 98 22 C91 30 85 33 78 34 C87 28 91 20 91 12 C84 22 78 27 72 30 Z" />
          </G>
        ) : null}

        {hasCrown ? (
          <Polygon
            points="36,22 40,8 46,16 50,4 54,16 60,8 64,22"
            fill={unlocked ? '#fcd34d' : palette.ringTo}
            stroke={unlocked ? '#b45309' : palette.ringTo}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
        ) : null}

        <Circle cx={50} cy={56} r={34} fill={`url(#ring${gradientId})`} />
        <Circle cx={50} cy={56} r={27} fill={`url(#disc${gradientId})`} />
        <Circle
          cx={50}
          cy={56}
          r={27}
          fill="none"
          stroke={palette.accent}
          strokeWidth={1.4}
          opacity={0.8}
        />

        {!hasCrown
          ? stars.map((star, index) => (
              <Polygon
                key={index}
                points={starPoints(star.x, star.y, 5.5)}
                fill={unlocked ? '#fff7cc' : '#f3f4f6'}
                stroke={palette.ringTo}
                strokeWidth={0.8}
              />
            ))
          : null}
      </Svg>

      <View
        pointerEvents="none"
        style={[styles.iconLayer, { top: size * 0.56 - iconSize / 2 }]}
      >
        <Icon size={iconSize} color={palette.icon} strokeWidth={2.3} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  iconLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  lockedImage: {
    opacity: 0.25,
  },
});
