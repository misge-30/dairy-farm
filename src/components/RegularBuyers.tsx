import { useMemo, useState } from 'react';
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Badge, Btn, Card, Chips, Field, Muted, Row, SectionTitle } from './ui';
import {
  Buyer, BuyerBillingCycle, BuyerWithBalance, buyers, buyerTransactions,
} from '../db/database';
import { useLoad } from '../hooks/useLoad';
import { formatBuyerStatement } from '../constants/i18n';
import { useLanguage } from '../context/LanguageContext';
import { normalizeEthiopianPhone } from '../utils/phones';
import { toISODate } from '../utils/dates';
import { colors } from '../constants/theme';

type BuyerAction = { buyerId: number; type: 'delivery' | 'payment' } | null;

const CYCLE_VALUES: BuyerBillingCycle[] = ['Weekly', 'Monthly', 'Flexible'];
export function RegularBuyers() {
  const { language, t, formatETB } = useLanguage();
  const [showBuyerForm, setShowBuyerForm] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [phone, setPhone] = useState('');
  const [price, setPrice] = useState('');
  const [cycle, setCycle] = useState<BuyerBillingCycle>('Weekly');
  const [selectedBuyerId, setSelectedBuyerId] = useState<number | null>(null);
  const [action, setAction] = useState<BuyerAction>(null);
  const [liters, setLiters] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');

  const [buyerRows, reloadBuyers] = useLoad(() => buyers.getAllWithBalances());
  const [transactions, reloadTransactions] = useLoad(
    () => selectedBuyerId === null ? Promise.resolve([]) : buyerTransactions.getForBuyer(selectedBuyerId),
    String(selectedBuyerId ?? ''),
  );
  const selectedBuyer = buyerRows?.find((buyer) => buyer.id === selectedBuyerId) ?? null;
  const totalBalance = useMemo(() => (buyerRows ?? []).reduce((total, buyer) => ({
    liters: total.liters + buyer.unpaid_liters,
    etb: total.etb + buyer.unpaid_etb,
  }), { liters: 0, etb: 0 }), [buyerRows]);

  const saveBuyer = async () => {
    const amount = Number(price.replace(',', '.'));
    if (!buyerName.trim()) return Alert.alert(t('buyerName').replace(' *', ''));
    if (!Number.isFinite(amount) || amount <= 0) return Alert.alert(t('pricePerLiter'), 'Enter a price greater than 0.');
    const cleanPhone = phone.trim() ? normalizeEthiopianPhone(phone) : '';
    if (phone.trim() && !cleanPhone) return Alert.alert(t('phoneInvalid'), t('regularBuyerPhoneInvalid'));
    try {
      await buyers.create({
        name: buyerName.trim(),
        phone: cleanPhone ?? '',
        price_per_liter: amount,
        billing_cycle: cycle,
        is_active: 1,
      });
      setBuyerName(''); setPhone(''); setPrice(''); setCycle('Weekly'); setShowBuyerForm(false);
      await reloadBuyers();
    } catch (error) {
      Alert.alert('Could not save buyer', String(error));
    }
  };

  const startAction = (buyer: BuyerWithBalance, type: 'delivery' | 'payment') => {
    setSelectedBuyerId(null);
    setAction({ buyerId: buyer.id, type });
    setLiters(''); setDeliveryNotes('');
    setPaymentAmount(type === 'payment' ? '' : '');
  };

  const saveDelivery = async (buyer: Buyer) => {
    const amount = Number(liters.replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) return Alert.alert(t('litersTaken'), 'Enter liters greater than 0.');
    try {
      await buyerTransactions.recordDelivery({
        buyer_id: buyer.id,
        date: toISODate(),
        liters: amount,
        unit_price: buyer.price_per_liter,
        notes: deliveryNotes,
      });
      setAction(null); setLiters(''); setDeliveryNotes('');
      await reloadBuyers();
    } catch (error) {
      Alert.alert('Could not save delivery', String(error));
    }
  };

  const savePayment = async (buyer: BuyerWithBalance) => {
    const amount = Number(paymentAmount.replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) return Alert.alert(t('paymentAmount'), 'Enter an amount greater than 0.');
    try {
      await buyerTransactions.recordPayment({ buyer_id: buyer.id, date: toISODate(), amount_etb: amount });
      setAction(null); setPaymentAmount('');
      await Promise.all([reloadBuyers(), reloadTransactions()]);
    } catch (error) {
      Alert.alert('Could not save payment', String(error instanceof Error ? error.message : error));
    }
  };

  const shareStatement = async (buyer: BuyerWithBalance, rows: typeof transactions) => {
    const message = formatBuyerStatement(language, buyer, rows ?? [], buyer);
    try {
      const copied = await Clipboard.setStringAsync(message, { android: { isSensitive: true } });
      if (!copied) throw new Error('Clipboard is unavailable.');
      Alert.alert(t('statementCopied'));
    } catch (error) {
      Alert.alert(t('shareStatement'), String(error instanceof Error ? error.message : error));
    }
  };

  const toggleActive = async (buyer: BuyerWithBalance) => {
    await buyers.update(buyer.id, { is_active: buyer.is_active ? 0 : 1 });
    await reloadBuyers();
  };

  return (
    <View>
      <Card style={s.summary}>
        <Text style={s.summaryTitle}>{t('allBuyers')}</Text>
        <Row style={s.summaryRow}>
          <View style={s.summaryMetric}>
            <Muted>{t('totalUnpaidLiters')}</Muted>
            <Text style={[s.summaryValue, totalBalance.etb > 0 && s.owing]}>{totalBalance.liters.toFixed(2)} L</Text>
          </View>
          <View style={s.summaryMetric}>
            <Muted>{t('totalUnpaidBalance')}</Muted>
            <Text style={[s.summaryValue, totalBalance.etb > 0 && s.owing]}>{formatETB(totalBalance.etb)}</Text>
          </View>
        </Row>
      </Card>

      {selectedBuyer ? (
        <Modal visible transparent animationType="slide" onRequestClose={() => setSelectedBuyerId(null)}>
          <View style={s.modalBackdrop}>
            <View style={s.modalPanel}>
              <ScrollView keyboardShouldPersistTaps="handled">
          <Btn title={t('back')} kind="secondary" onPress={() => setSelectedBuyerId(null)} />
          <SectionTitle>{t('statement')}</SectionTitle>
          <Card>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Text style={s.buyerName}>{selectedBuyer.name}</Text>
                {selectedBuyer.phone ? <Muted>{selectedBuyer.phone}</Muted> : null}
              </View>
              {!selectedBuyer.is_active && <Badge text={t('inactive')} color={colors.muted} />}
            </Row>
            <Muted>{t('pricePerLiter')}: {formatETB(selectedBuyer.price_per_liter)} · {t(selectedBuyer.billing_cycle.toLowerCase() as 'weekly' | 'monthly' | 'flexible')}</Muted>
            {selectedBuyer.phone ? <Btn title={t('callBuyer')} kind="secondary" onPress={() => Linking.openURL(`tel:${selectedBuyer.phone}`).catch(() => Alert.alert(t('phoneInvalid')))} /> : null}
            <View style={s.balanceBox}>
                <Text style={[s.balanceText, selectedBuyer.unpaid_etb > 0 && s.owing]}>{t('unpaidLiters')}: {selectedBuyer.unpaid_liters.toFixed(2)} L</Text>
              <Text style={[s.balanceText, s.owing]}>{t('unpaidBalance')}: {formatETB(selectedBuyer.unpaid_etb)}</Text>
            </View>
            <Btn title={t('shareStatement')} kind="secondary" onPress={() => shareStatement(selectedBuyer, transactions)} />
            <Btn
              title={selectedBuyer.is_active ? t('deactivate') : t('activate')}
              kind="secondary"
              onPress={() => toggleActive(selectedBuyer)}
            />
          </Card>
          <SectionTitle>{t('transactionHistory')}</SectionTitle>
          {transactions?.length === 0 && <Muted>{t('noTransactions')}</Muted>}
          {transactions?.map((transaction) => (
            <Card key={transaction.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={s.transactionLabel}>
                  {transaction.type === 'DELIVERY' ? t('delivery') : t('payment')}
                </Text>
                <Text style={[s.transactionAmount, transaction.type === 'DELIVERY' ? s.owing : s.paid]}>
                  {transaction.type === 'DELIVERY' ? '+' : '−'}{formatETB(transaction.total_etb)}
                </Text>
              </Row>
              <Muted>
                {transaction.date}
                {transaction.type === 'DELIVERY' ? ` · ${transaction.liters.toFixed(2)} L × ${formatETB(transaction.unit_price)}/L` : ''}
              </Muted>
              {transaction.notes ? <Muted>{transaction.notes}</Muted> : null}
            </Card>
          ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      ) : (
        <>
          <Btn
            title={showBuyerForm ? t('cancel') : t('addBuyer')}
            kind={showBuyerForm ? 'secondary' : 'primary'}
            onPress={() => setShowBuyerForm((shown) => !shown)}
          />
          {showBuyerForm && (
            <Card>
              <Field label={t('buyerName')} value={buyerName} onChangeText={setBuyerName} />
              <Field label={t('phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <Field label={`${t('pricePerLiter')} (ETB)`} value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
              <Chips
                label={t('billingCycle')}
                options={CYCLE_VALUES.map((value) => ({
                  value,
                  label: t(value.toLowerCase() as 'weekly' | 'monthly' | 'flexible'),
                }))}
                value={cycle}
                onChange={setCycle}
              />
              <Btn title={t('saveBuyer')} onPress={saveBuyer} />
            </Card>
          )}

          <SectionTitle>{t('regularBuyers')}</SectionTitle>
          {buyerRows?.length === 0 && <Muted>{t('noBuyers')}</Muted>}
          {buyerRows?.map((buyer) => (
            <Card key={buyer.id}>
              <View style={s.buyerHeading}>
                <View style={{ flex: 1 }}>
                  <Pressable onPress={() => setSelectedBuyerId(buyer.id)}>
                    <Text style={s.buyerName}>{buyer.name}</Text>
                    {buyer.phone ? <Muted>{buyer.phone}</Muted> : null}
                  </Pressable>
                </View>
                {!buyer.is_active && <Badge text={t('inactive')} color={colors.muted} />}
              </View>
              <View style={s.buyerMeta}>
                <Text style={s.rate}>{t('pricePerLiter')}: {formatETB(buyer.price_per_liter)}/L</Text>
                <Badge text={t(buyer.billing_cycle.toLowerCase() as 'weekly' | 'monthly' | 'flexible')} />
              </View>
              <View style={[s.balanceBox, buyer.unpaid_etb > 0 && s.balanceOwing]}>
                <Text style={[s.balanceText, buyer.unpaid_etb > 0 && s.owing]}>{t('unpaidLiters')}: {buyer.unpaid_liters.toFixed(2)} L</Text>
                <Text style={[s.balanceText, buyer.unpaid_etb > 0 && s.owing]}>{t('unpaidBalance')}: {formatETB(buyer.unpaid_etb)}</Text>
              </View>
              <Btn title={t('transactionHistory')} kind="secondary" onPress={() => setSelectedBuyerId(buyer.id)} />
              {buyer.is_active ? (
                <Row style={s.actionRow}>
                  <View style={s.actionButton}>
                    <Btn title={t('logMilkTaken')} onPress={() => startAction(buyer, 'delivery')} />
                  </View>
                  <View style={s.actionButton}>
                    <Btn title={t('receivePayment')} kind="secondary" onPress={() => startAction(buyer, 'payment')} />
                  </View>
                </Row>
              ) : null}
              {action?.buyerId === buyer.id && action.type === 'delivery' && (
                <View style={s.actionForm}>
                  <SectionTitle>{t('logMilkTaken')}</SectionTitle>
                  <Field label={t('litersTaken')} value={liters} onChangeText={setLiters} keyboardType="decimal-pad" />
                  <Muted>{t('unitPrice')}: {formatETB(buyer.price_per_liter)}</Muted>
                  <Text style={s.totalPreview}>{t('totalOwed')}: {formatETB((Number(liters.replace(',', '.')) || 0) * buyer.price_per_liter)}</Text>
                  <Field label={t('notes')} value={deliveryNotes} onChangeText={setDeliveryNotes} />
                  <Btn title={t('saveDelivery')} onPress={() => saveDelivery(buyer)} />
                  <Btn title={t('cancel')} kind="secondary" onPress={() => setAction(null)} />
                </View>
              )}
              {action?.buyerId === buyer.id && action.type === 'payment' && (
                <View style={s.actionForm}>
                  <SectionTitle>{t('receivePayment')}</SectionTitle>
                  <Muted>{t('unpaidBalance')}: {formatETB(buyer.unpaid_etb)}</Muted>
                  {buyer.unpaid_etb > 0 && (
                    <Btn
                      title={t('payFullBalance')}
                      kind="secondary"
                      onPress={() => setPaymentAmount(buyer.unpaid_etb.toFixed(2))}
                    />
                  )}
                  <Field label={t('paymentAmount')} value={paymentAmount} onChangeText={setPaymentAmount} keyboardType="decimal-pad" />
                  <Btn title={t('savePayment')} onPress={() => savePayment(buyer)} />
                  <Btn title={t('cancel')} kind="secondary" onPress={() => setAction(null)} />
                </View>
              )}
            </Card>
          ))}
          {!buyerRows && <Muted>Loading buyers…</Muted>}
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(17,24,39,0.4)' },
  modalPanel: { maxHeight: '90%', backgroundColor: colors.bg, padding: 16, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  summary: { backgroundColor: '#fff8e8', borderColor: '#f4c27a' },
  summaryTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: 10 },
  summaryRow: { alignItems: 'flex-start' },
  summaryMetric: { flex: 1, gap: 3 },
  summaryValue: { fontSize: 20, fontWeight: '800', color: colors.text },
  owing: { color: colors.warn },
  paid: { color: colors.income },
  buyerHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  buyerName: { color: colors.text, fontSize: 17, fontWeight: '700', marginBottom: 2 },
  buyerMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  rate: { color: colors.text, fontWeight: '600' },
  balanceBox: { backgroundColor: '#f6f7f5', borderRadius: 8, padding: 10, marginTop: 10, gap: 4 },
  balanceOwing: { backgroundColor: '#fff3e0', borderColor: '#f4c27a', borderWidth: 1 },
  balanceText: { color: colors.text, fontWeight: '600' },
  actionRow: { alignItems: 'stretch', marginTop: 2 },
  actionButton: { flex: 1 },
  actionForm: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 8, paddingTop: 4 },
  totalPreview: { color: colors.text, fontWeight: '700', marginBottom: 10 },
  transactionLabel: { color: colors.text, fontWeight: '700' },
  transactionAmount: { fontWeight: '700' },
});
