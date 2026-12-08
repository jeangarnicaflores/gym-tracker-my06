import React, { useId, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import {
  formatKg,
  formatLongDate,
  formatShortDate,
  type WeightLog,
} from '@/lib/weightTracking';

const PRIMARY = '#2B75F6';
const CHART_HEIGHT = 190;
const PADDING = { top: 30, right: 18, bottom: 28, left: 48 };
const HIT_SIZE = 36;
/** Con mas puntos que esto se ocultan las etiquetas de peso para no saturar. */
const MAX_VALUE_LABELS = 6;

type WeightChartProps = {
  logs: WeightLog[];
  today: string;
};

export function WeightChart({ logs, today }: WeightChartProps) {
  const [width, setWidth] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const gradientId = `area${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const plotWidth = Math.max(0, width - PADDING.left - PADDING.right);
  const plotHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom;

  const weights = logs.map((log) => log.weight_kg);
  const rawMin = Math.min(...weights);
  const rawMax = Math.max(...weights);
  // Escala del eje Y en kg enteros, con al menos 2 kg de rango.
  let yMin = Math.floor(rawMin - 0.3);
  let yMax = Math.ceil(rawMax + 0.3);
  if (yMax - yMin < 2) {
    const middle = (yMin + yMax) / 2;
    yMin = Math.floor(middle - 1);
    yMax = Math.ceil(middle + 1);
  }
  const yTicks = [yMax, Math.round((yMax + yMin) / 2), yMin];

  const xFor = (index: number) =>
    PADDING.left +
    (logs.length === 1 ? plotWidth / 2 : (plotWidth * index) / (logs.length - 1));
  const yFor = (weight: number) =>
    PADDING.top + ((yMax - weight) / (yMax - yMin)) * plotHeight;

  const points = logs.map((log, index) => ({
    log,
    x: xFor(index),
    y: yFor(log.weight_kg),
  }));

  const linePath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`)
    .join(' ');
  const baseY = PADDING.top + plotHeight;
  const areaPath =
    points.length > 1
      ? `${linePath} L${points[points.length - 1].x},${baseY} L${points[0].x},${baseY} Z`
      : '';

  // Fechas del eje X: como maximo 4, repartidas y siempre la ultima.
  const labelIndexes = new Set<number>();
  if (logs.length > 0) {
    const step = Math.max(1, Math.ceil((logs.length - 1) / 3));
    for (let index = 0; index < logs.length; index += step) labelIndexes.add(index);
    labelIndexes.add(logs.length - 1);
  }

  const showValueLabels = logs.length <= MAX_VALUE_LABELS;
  const selected = points.find((point) => point.log.id === selectedId) ?? null;

  return (
    <View
      style={styles.container}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 ? (
        <Svg width={width} height={CHART_HEIGHT}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={PRIMARY} stopOpacity={0.22} />
              <Stop offset="1" stopColor={PRIMARY} stopOpacity={0} />
            </LinearGradient>
          </Defs>

          {yTicks.map((tick) => (
            <React.Fragment key={tick}>
              <Line
                x1={PADDING.left}
                x2={width - PADDING.right}
                y1={yFor(tick)}
                y2={yFor(tick)}
                stroke="#E2E8F0"
                strokeDasharray="4 5"
              />
              <SvgText
                x={PADDING.left - 8}
                y={yFor(tick) + 4}
                fontSize={11}
                fill="#64748B"
                textAnchor="end"
              >
                {`${tick} kg`}
              </SvgText>
            </React.Fragment>
          ))}

          {areaPath ? <Path d={areaPath} fill={`url(#${gradientId})`} /> : null}
          {points.length > 1 ? (
            <Path
              d={linePath}
              stroke={PRIMARY}
              strokeWidth={2.5}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}

          {points.map((point, index) => {
            const isSelected = point.log.id === selectedId;
            return (
              <React.Fragment key={point.log.id}>
                <Circle
                  cx={point.x}
                  cy={point.y}
                  r={isSelected ? 7 : 5}
                  fill={PRIMARY}
                  stroke="#fff"
                  strokeWidth={2}
                />
                {showValueLabels && !isSelected ? (
                  <SvgText
                    x={point.x}
                    y={point.y - 12}
                    fontSize={11}
                    fontWeight="700"
                    fill="#1E293B"
                    textAnchor="middle"
                  >
                    {formatKg(point.log.weight_kg)}
                  </SvgText>
                ) : null}
                {labelIndexes.has(index) ? (
                  <SvgText
                    x={point.x}
                    y={CHART_HEIGHT - 8}
                    fontSize={11}
                    fill="#64748B"
                    textAnchor="middle"
                  >
                    {point.log.recorded_at === today
                      ? 'Hoy'
                      : formatShortDate(point.log.recorded_at)}
                  </SvgText>
                ) : null}
              </React.Fragment>
            );
          })}
        </Svg>
      ) : null}

      {/* Zonas tactiles sobre cada punto. */}
      {points.map((point) => (
        <Pressable
          key={point.log.id}
          style={[
            styles.hitArea,
            { left: point.x - HIT_SIZE / 2, top: point.y - HIT_SIZE / 2 },
          ]}
          onPress={() =>
            setSelectedId((current) =>
              current === point.log.id ? null : point.log.id
            )
          }
          accessibilityRole="button"
          accessibilityLabel={`${formatLongDate(point.log.recorded_at)}: ${formatKg(
            point.log.weight_kg
          )}`}
        />
      ))}

      {selected ? (
        <View
          pointerEvents="none"
          style={[
            styles.tooltip,
            {
              left: Math.min(
                Math.max(selected.x - 75, 0),
                Math.max(0, width - 150)
              ),
              top: Math.max(0, selected.y - 62),
            },
          ]}
        >
          <Text style={styles.tooltipWeight}>{formatKg(selected.log.weight_kg)}</Text>
          <Text style={styles.tooltipDate}>{formatLongDate(selected.log.recorded_at)}</Text>
          {selected.log.note ? (
            <Text style={styles.tooltipNote} numberOfLines={1}>
              {selected.log.note}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: CHART_HEIGHT,
    width: '100%',
  },
  hitArea: {
    position: 'absolute',
    width: HIT_SIZE,
    height: HIT_SIZE,
  },
  tooltip: {
    position: 'absolute',
    width: 150,
    backgroundColor: '#0F172A',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    alignItems: 'center',
  },
  tooltipWeight: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  tooltipDate: {
    color: '#CBD5E1',
    fontSize: 11,
    marginTop: 1,
  },
  tooltipNote: {
    color: '#93C5FD',
    fontSize: 11,
    marginTop: 2,
  },
});
