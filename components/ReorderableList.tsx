import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as Haptics from 'expo-haptics';

/*
  Lista que se reordena manteniendo presionado un elemento y arrastrandolo.
  - Un toque normal no se ve afectado (abre el detalle, etc.).
  - Un deslizamiento rapido sigue haciendo scroll en la pantalla.
  - Tras ~0,3 s presionado, el elemento se "levanta" y sigue al dedo; los
    demas se corren para mostrar donde quedara al soltarlo.
*/

const LONG_PRESS_MS = 300;

type RowLayout = { y: number; height: number };

type ReorderableListProps<T> = {
  items: readonly T[];
  keyExtractor: (item: T) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
  onReorder: (fromIndex: number, toIndex: number) => void;
  /** Avisa al padre para que desactive el scroll mientras se arrastra. */
  onDragStateChange?: (dragging: boolean) => void;
  /** Espacio vertical entre elementos (debe coincidir con el estilo). */
  gap?: number;
};

/** Posicion final del elemento arrastrado segun su centro actual. */
const getTargetIndex = (
  layouts: (RowLayout | undefined)[],
  activeIndex: number,
  dragY: number
) => {
  'worklet';
  const active = layouts[activeIndex];
  if (!active) return activeIndex;
  const center = active.y + active.height / 2 + dragY;
  let target = 0;
  for (let index = 0; index < layouts.length; index += 1) {
    if (index === activeIndex) continue;
    const row = layouts[index];
    if (row && row.y + row.height / 2 < center) target += 1;
  }
  return target;
};

export function ReorderableList<T>({
  items,
  keyExtractor,
  renderItem,
  onReorder,
  onDragStateChange,
  gap = 12,
}: ReorderableListProps<T>) {
  // Las medidas viven en JS (fuente de verdad) y se copian al hilo de UI
  // completas, para que mediciones simultaneas no se pisen entre si.
  const layoutsRef = useRef<(RowLayout | undefined)[]>([]);
  const layouts = useSharedValue<(RowLayout | undefined)[]>([]);
  const activeIndex = useSharedValue(-1);
  const dragY = useSharedValue(0);

  useEffect(() => {
    layoutsRef.current = layoutsRef.current.slice(0, items.length);
    layouts.value = layoutsRef.current.slice();
  }, [items.length, layouts]);

  const handleLayout = useCallback(
    (index: number, event: LayoutChangeEvent) => {
      const { y, height } = event.nativeEvent.layout;
      layoutsRef.current[index] = { y, height };
      layouts.value = layoutsRef.current.slice();
    },
    [layouts]
  );

  const handleDragStart = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
      () => undefined
    );
    onDragStateChange?.(true);
  }, [onDragStateChange]);

  // El destino se calcula en JS con las medidas completas y el desplazamiento
  // final del dedo.
  const handleDrop = useCallback(
    (fromIndex: number, finalDragY: number) => {
      const toIndex = getTargetIndex(layoutsRef.current, fromIndex, finalDragY);
      onDragStateChange?.(false);
      if (toIndex !== fromIndex) {
        void Haptics.selectionAsync().catch(() => undefined);
        onReorder(fromIndex, toIndex);
      }
      // Se limpia junto con el nuevo orden para que la lista no parpadee.
      activeIndex.value = -1;
      dragY.value = 0;
    },
    [activeIndex, dragY, onDragStateChange, onReorder]
  );

  return (
    <View style={{ gap }}>
      {items.map((item, index) => (
        <ReorderableRow
          key={keyExtractor(item)}
          index={index}
          gap={gap}
          layouts={layouts}
          activeIndex={activeIndex}
          dragY={dragY}
          onLayout={handleLayout}
          onDragStart={handleDragStart}
          onDrop={handleDrop}
        >
          {renderItem(item, index)}
        </ReorderableRow>
      ))}
    </View>
  );
}

type ReorderableRowProps = {
  index: number;
  gap: number;
  layouts: SharedValue<(RowLayout | undefined)[]>;
  activeIndex: SharedValue<number>;
  dragY: SharedValue<number>;
  onLayout: (index: number, event: LayoutChangeEvent) => void;
  onDragStart: () => void;
  onDrop: (fromIndex: number, finalDragY: number) => void;
  children: React.ReactNode;
};

function ReorderableRow({
  index,
  gap,
  layouts,
  activeIndex,
  dragY,
  onLayout,
  onDragStart,
  onDrop,
  children,
}: ReorderableRowProps) {
  // Memorizado: si el gesto se recrea mientras se arrastra (por ejemplo,
  // cuando la pantalla desactiva el scroll), Android lo cancela.
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activateAfterLongPress(LONG_PRESS_MS)
        .onStart(() => {
          activeIndex.value = index;
          dragY.value = 0;
          scheduleOnRN(onDragStart);
        })
        .onUpdate((event) => {
          if (activeIndex.value === index) dragY.value = event.translationY;
        })
        .onFinalize(() => {
          // Al soltar (o si el sistema corta el gesto) el elemento queda
          // donde esta el dedo.
          if (activeIndex.value !== index) return;
          scheduleOnRN(onDrop, index, dragY.value);
        }),
    [activeIndex, dragY, index, onDragStart, onDrop]
  );

  const animatedStyle = useAnimatedStyle(() => {
    const active = activeIndex.value;

    if (active === index) {
      return {
        zIndex: 10,
        transform: [{ translateY: dragY.value }, { scale: 1.03 }],
        shadowOpacity: 0.18,
        elevation: 8,
      };
    }

    // Sin arrastre: posicion natural, sin animar (evita saltos al soltar).
    if (active < 0) {
      return {
        zIndex: 0,
        transform: [{ translateY: 0 }, { scale: 1 }],
        shadowOpacity: 0,
        elevation: 0,
      };
    }

    let shift = 0;
    const target = getTargetIndex(layouts.value, active, dragY.value);
    const activeHeight = (layouts.value[active]?.height ?? 0) + gap;
    if (active < index && index <= target) shift = -activeHeight;
    else if (target <= index && index < active) shift = activeHeight;

    return {
      zIndex: 0,
      transform: [{ translateY: withTiming(shift, { duration: 150 }) }, { scale: 1 }],
      shadowOpacity: 0,
      elevation: 0,
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.row, animatedStyle]}
        onLayout={(event) => onLayout(index, event)}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  row: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
  },
});
