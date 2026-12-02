import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/theme';
import { Cow } from '../db/database';

export function Screen({
  children,
  noTop = false,
}: {
  children: React.ReactNode;
  noTop?: boolean;
}) {
  return (
    <SafeAreaView style={s.screen} edges={noTop ? [] : ['top']}>
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export const Title = ({ children }: { children: React.ReactNode }) => (
  <Text style={s.title}>{children}</Text>
);

export const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <Text style={s.section}>{children}</Text>
);

export const Muted = ({ children }: { children: React.ReactNode }) => (
  <Text style={s.muted}>{children}</Text>
);

export function Card({
  children,
  style,
  onPress,
  onLongPress,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  onLongPress?: () => void;
}) {
  if (onPress || onLongPress) {
    return (
      <Pressable onPress={onPress} onLongPress={onLongPress} style={[s.card, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, style]}>{children}</View>;
}

export function Btn({
  title,
  onPress,
  kind = 'primary',
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
}) {
  const bg =
    kind === 'primary' ? colors.primary : kind === 'danger' ? colors.danger : colors.card;
  const fg = kind === 'secondary' ? colors.primary : '#fff';
  return (
    <Pressable
      onPress={onPress}
      style={[s.btn, { backgroundColor: bg }, kind === 'secondary' && s.btnBorder]}
    >
      <Text numberOfLines={2} style={[s.btnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        {...props}
        style={[s.input, props.style]}
      />
    </View>
  );
}

export function DateField({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
}) {
  return (
    <Field
      label={`${label} (YYYY-MM-DD)`}
      value={value}
      onChangeText={onChangeText}
      placeholder="2026-12-01"
      keyboardType="numbers-and-punctuation"
      maxLength={10}
    />
  );
}

export function Chips<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Pressable
              key={String(o.value)}
              onPress={() => onChange(o.value)}
              style={[s.chip, active && s.chipActive]}
            >
              <Text numberOfLines={2} style={[s.chipText, active && { color: '#fff' }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function SegmentedTabs<T extends string | number>(props: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  label?: string;
}) {
  return <Chips {...props} />;
}

/** Pick a cow by tag. `allowNone` adds a "None" option (value null). */
export function CowPicker({
  label,
  cows,
  value,
  onChange,
  allowNone = false,
}: {
  label: string;
  cows: Cow[];
  value: number | null;
  onChange: (v: number | null) => void;
  allowNone?: boolean;
}) {
  const options: { value: number; label: string }[] = [
    ...(allowNone ? [{ value: 0, label: 'None' }] : []),
    ...cows.map((c) => ({ value: c.id, label: c.name ? `${c.tag_number} ${c.name}` : c.tag_number })),
  ];
  return (
    <Chips<number>
      label={label}
      options={options}
      value={value === null ? (allowNone ? 0 : null) : value}
      onChange={(v) => onChange(v === 0 ? null : v)}
    />
  );
}

export function Badge({ text, color = colors.warn }: { text: string; color?: string }) {
  return (
    <View style={[s.badge, { backgroundColor: color }]}>
      <Text numberOfLines={2} style={s.badgeText}>{text}</Text>
    </View>
  );
}

export function StatusBadge({ text, color = colors.warn }: { text: string; color?: string }) {
  return <Badge text={text} color={color} />;
}

export const Row = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, style]}>{children}</View>
);

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  pad: { padding: 16, paddingBottom: 48 },
  title: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: 12 },
  section: { fontSize: 17, fontWeight: '600', color: colors.text, marginTop: 16, marginBottom: 8 },
  muted: { color: colors.muted, fontSize: 13 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btn: { paddingVertical: 13, borderRadius: 10, alignItems: 'center', marginVertical: 6 },
  btnBorder: { borderWidth: 1, borderColor: colors.primary },
  btnText: { fontWeight: '600', fontSize: 15, flexShrink: 1, textAlign: 'center' },
  label: { fontSize: 13, color: colors.muted, marginBottom: 4 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#fff',
    marginRight: 8,
    maxWidth: 160,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 14, flexShrink: 1, textAlign: 'center' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, flexShrink: 1, maxWidth: 160 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '600', flexShrink: 1, textAlign: 'center' },
});
