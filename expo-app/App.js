import React, { useRef, useState } from 'react';
import {
  Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StatusBar, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { calculate, groups } from './calculator';

const initial = Object.fromEntries(Object.values(groups).flat().map(([key, , value]) => [key, String(value)]));
const amount = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const measure = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 3 });
const price = value => amount.format(value) + ' TL';

function readValues(raw) {
  const values = {};
  for (const [key, title, , , positive] of Object.values(groups).flat()) {
    const input = raw[key].trim();
    const value = /^(?:\d+(?:[,.]\d*)?|[,.]\d+)$/.test(input) ? Number(input.replace(',', '.')) : NaN;
    if (!Number.isFinite(value) || (positive && value <= 0) || (key === 'count' && !Number.isSafeInteger(value))) {
      return { error: title + ' alanını kontrol et.', invalid: key };
    }
    values[key] = value;
  }
  const result = calculate(values);
  if (!result) return { error: 'Uzunluk ve genişlik iki cam kalınlığının toplamından büyük olmalı.', invalid: 'thickness' };
  if (![result.quote, result.sheets].every(Number.isFinite)) return { error: 'Girilen değerler hesaplama aralığını aşıyor.' };
  return { result, count: values.count };
}

function Field({ entry, values, onChange, invalid }) {
  const [key, label, , unit] = entry;
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputBox, invalid === key && styles.inputError]}>
        <TextInput
          accessibilityLabel={unit ? label + ' (' + unit + ')' : label}
          value={values[key]}
          onChangeText={value => onChange(key, value)}
          inputMode={key === 'count' ? 'numeric' : 'decimal'}
          keyboardType={key === 'count' ? 'number-pad' : 'decimal-pad'}
          selectTextOnFocus
          style={styles.input}
        />
        {!!unit && <Text accessible={false} style={styles.unit}>{unit}</Text>}
      </View>
    </View>
  );
}

function Disclosure({ label, open, onPress, children }) {
  return (
    <View style={styles.disclosure}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onPress} style={styles.disclosureButton}>
        <Text style={styles.disclosureLabel}>{label}</Text>
        <Text accessible={false} style={styles.disclosureIcon}>{open ? '−' : '+'}</Text>
      </Pressable>
      {open && children}
    </View>
  );
}

function DetailRow({ label, value, summary = false }) {
  return (
    <View style={[styles.detailRow, summary && styles.summaryDivider]}>
      <Text style={[styles.detailLabel, summary && styles.summaryCaption]}>{label}</Text>
      <Text style={[styles.detailValue, summary && styles.summaryAmount]}>{value}</Text>
    </View>
  );
}

function CalculatorScreen() {
  const [values, setValues] = useState(initial);
  const [expanded, setExpanded] = useState(false);
  const [details, setDetails] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const summaryBottom = useRef(Infinity);
  const { width } = useWindowDimensions();
  const { result, count, error, invalid } = readValues(values);
  const onChange = (key, value) => setValues(previous => ({ ...previous, [key]: value }));
  const field = entry => <Field key={entry[0]} {...{ entry, values, onChange, invalid }} />;
  const quote = result ? price(result.quote) : '—';
  const parts = result ? [
    { title: 'Taban', part: result.parts[0], count },
    { title: 'Ön ve arka', part: result.parts[1], count: count * 2 },
    { title: 'Sağ ve sol', part: result.parts[3], count: count * 2 },
  ] : [];

  React.useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#eeeeee" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={32}
          onScroll={({ nativeEvent }) => {
            const visible = nativeEvent.contentOffset.y >= summaryBottom.current;
            if (visible !== showSummary) setShowSummary(visible);
          }}
          contentContainerStyle={styles.screen}
        >
          <Text accessibilityRole="header" style={styles.title}>Akvaryum fiyatı</Text>
          <View style={[styles.card, styles.summaryCard]} onLayout={({ nativeEvent }) => {
            summaryBottom.current = nativeEvent.layout.y + nativeEvent.layout.height;
          }}>
            <LinearGradient
              pointerEvents="none"
              colors={['#A8792D', '#966923', '#80541B']}
              start={{ x: 1, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Text style={[styles.summaryLabel, styles.summaryCaption]}>Sipariş toplamı</Text>
            <Text accessibilityLiveRegion="polite" style={[styles.quote, styles.summaryAmount]} adjustsFontSizeToFit numberOfLines={1}>{quote}</Text>
            <DetailRow summary label="Tek akvaryum" value={result ? price(result.quote / count) : '—'} />
          </View>
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.cardTitle}>Dış ölçüler</Text>
            <View style={[styles.fields, width < 340 && styles.narrow]}>{groups.dimensions.slice(0, 3).map(field)}</View>
            <View style={styles.fields}>{groups.dimensions.slice(3).map(field)}</View>
          </View>
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.cardTitle}>Maliyet</Text>
            <View style={styles.fields}>{groups.prices.slice(0, 2).map(field)}</View>
            <Disclosure label="Silikon, levha ve ek bedel" open={expanded} onPress={() => setExpanded(!expanded)}>
              <View style={styles.fields}>{groups.prices.slice(2, 4).map(field)}</View>
              <View style={styles.fields}>{groups.sheets.map(field)}</View>
              <View style={styles.fields}>{groups.prices.slice(4).map(field)}</View>
              <Text style={styles.note}>Ek bedeli işçilik ve kâr için akvaryum başına girebilirsin.</Text>
            </Disclosure>
            <Disclosure label="Maliyet dökümü" open={details} onPress={() => setDetails(!details)}>
              {result && <View>
                <DetailRow label="Cam maliyeti" value={price(result.glass)} />
                <DetailRow label="Silikon maliyeti" value={price(result.silicone)} />
                <DetailRow label="Üretim maliyeti" value={price(result.production)} />
                <DetailRow label="Akvaryum başı maliyet" value={price(result.production / count)} />
                <DetailRow label="Cam alanı" value={measure.format(result.area) + ' m²'} />
                <DetailRow label="Fire dahil alan" value={measure.format(result.wasteArea) + ' m²'} />
                <DetailRow label="Tahmini levha" value={result.oversized ? 'Parça sığmıyor' : String(Math.max(1, result.sheets))} />
                <Text style={styles.note}>Levha adedi cam alanına göre tahmin edilir.</Text>
              </View>}
            </Disclosure>
          </View>
          {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.cardTitle}>Cam kesim listesi</Text>
            {parts.map(({ title, part: [, a, b], count: quantity }) => (
              <View key={title} style={styles.cutRow}>
                <Text style={styles.cutLabel}>{title}</Text>
                <Text style={styles.cutMeasure}>{measure.format(a)} × {measure.format(b)} cm</Text>
                <Text accessibilityLabel={quantity + ' adet'} style={styles.cutQuantity}>{quantity}</Text>
              </View>
            ))}
            <Text style={styles.note}>Kesim öncesinde montaj payını doğrula.</Text>
          </View>
        </ScrollView>
        {showSummary && !keyboardOpen && (
          <View style={styles.bottomBar}>
            <Text style={styles.summaryLabel}>Sipariş toplamı</Text><Text style={styles.bottomAmount}>{quote}</Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><CalculatorScreen /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#eeeeee' },
  flex: { flex: 1 },
  screen: { padding: 16, paddingBottom: 28, gap: 13, width: '100%', maxWidth: 560, alignSelf: 'center' },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -1.25, color: '#111111', marginBottom: 7 },
  card: { borderRadius: 22, padding: 16, backgroundColor: '#ffffff', gap: 11 },
  cardTitle: { fontSize: 21, fontWeight: '750', color: '#111111', letterSpacing: -0.55 },
  summaryCard: { backgroundColor: '#966923', overflow: 'hidden' },
  summaryCaption: { color: '#FFFFFF', textShadowColor: '#5D3B16', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  summaryAmount: { color: '#FFFFFF' },
  summaryDivider: { borderColor: 'rgba(255,255,255,0.35)' },
  summaryLabel: { fontSize: 15, color: '#454545', fontWeight: '600' },
  quote: { fontSize: 42, fontWeight: '800', letterSpacing: -1.6, color: '#111111', fontVariant: ['tabular-nums'] },
  fields: { flexDirection: 'row', gap: 9 },
  narrow: { flexWrap: 'wrap' },
  field: { flex: 1, minWidth: 70, gap: 5 },
  fieldLabel: { fontSize: 13, color: '#454545', fontWeight: '600' },
  inputBox: { minHeight: 43, flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderColor: '#dedede', borderRadius: 10, paddingHorizontal: 8, backgroundColor: '#fafafa' },
  inputError: { borderColor: '#a6332a' },
  input: { flex: 1, minWidth: 0, fontSize: 17, color: '#111111', paddingVertical: 7 },
  unit: { fontSize: 11, color: '#555555' },
  disclosure: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#d9d9d9', gap: 9 },
  disclosureButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  disclosureLabel: { color: '#191919', fontSize: 15, fontWeight: '600' },
  disclosureIcon: { color: '#333333', fontSize: 21 },
  detailRow: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#dedede', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 9 },
  detailLabel: { color: '#4a4a4a', fontSize: 14, flexShrink: 1 },
  detailValue: { color: '#111111', fontSize: 15, fontWeight: '650', textAlign: 'right', flexShrink: 1 },
  cutRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#dedede', paddingTop: 9 },
  cutLabel: { color: '#111111', fontSize: 14, fontWeight: '700', flex: 1 },
  cutMeasure: { color: '#111111', fontSize: 14, textAlign: 'right' },
  cutQuantity: { color: '#111111', fontSize: 14, minWidth: 22, textAlign: 'right' },
  note: { fontSize: 12, color: '#525252', lineHeight: 17 },
  error: { fontSize: 14, color: '#a6332a' },
  bottomBar: { backgroundColor: '#ffffff', paddingVertical: 12, paddingHorizontal: 20, borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#dedede', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  bottomAmount: { fontSize: 20, color: '#111111', fontWeight: '800', flexShrink: 1 },
});
