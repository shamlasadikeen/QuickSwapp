import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { QRCode } from '@/components/qr-code';
import { Badge } from '@/components/ui/badge';
import { askToConfirm, showMessage } from '@/components/ui/dialogs';
import { Icon } from '@/components/ui/icon';
import { C, initials, SHADOW } from '@/constants/ui';
import { formatDuration } from '@/services/items';
import {
  BorrowRequest,
  cancelRequest,
  confirmReturn,
  reportNotReturned,
  RETURN_CONDITIONS,
  ReturnCondition,
  dueClockTime,
  fetchRequests,
  formatTimeLeft,
  respondToRequest,
  Role,
} from '@/services/requests';

const STATUS_BADGE: Record<string, { label: string; tone: 'green' | 'purple' | 'amber' | 'grey' }> = {
  pending: { label: 'Pending', tone: 'amber' },
  accepted: { label: 'Accepted', tone: 'green' },
  on_loan: { label: 'On loan', tone: 'purple' },
  returned: { label: 'Returned', tone: 'green' },
  rejected: { label: 'Declined', tone: 'grey' },
  cancelled: { label: 'Cancelled', tone: 'grey' },
  lost: { label: 'Not returned', tone: 'amber' },
};

export default function ActivityScreen() {
  const insets = useSafeAreaInsets();
  const [role, setRole] = useState<Role>('borrowing');
  const [requests, setRequests] = useState<BorrowRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [qrFor, setQrFor] = useState<BorrowRequest | null>(null);
  const [returnFor, setReturnFor] = useState<BorrowRequest | null>(null);
  const [, setTick] = useState(0);

  const load = useCallback(async () => {
    const result = await fetchRequests(role);
    if (result.ok && result.data.requests) {
      setRequests(result.data.requests);
      setError('');
    } else {
      setError(result.message);
    }
    setLoading(false);
    setRefreshing(false);
  }, [role]);

  // Reload whenever the tab is opened (e.g. after scanning a QR code)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Refresh the "time left" text every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const switchRole = (next: Role) => {
    if (next === role) return;
    setLoading(true);
    setRequests([]);
    setRole(next);
  };

  const respond = async (request: BorrowRequest, action: 'accept' | 'decline') => {
    setBusyId(request.request_id);
    const result = await respondToRequest(request.request_id, action);
    setBusyId(null);
    showMessage(result.ok ? (action === 'accept' ? 'Request accepted' : 'Request declined') : 'Something went wrong', result.message);
    load();
  };

  const confirmDecline = (request: BorrowRequest) =>
    askToConfirm(
      'Decline request?',
      `${request.borrower.username} will be told you can't lend ${request.item.title}.`,
      'Decline',
      () => respond(request, 'decline'),
    );

  const confirmCancel = (request: BorrowRequest) =>
    askToConfirm('Cancel request?', `You won't borrow ${request.item.title}.`, 'Cancel request', async () => {
      setBusyId(request.request_id);
      const result = await cancelRequest(request.request_id);
      setBusyId(null);
      if (!result.ok) showMessage('Something went wrong', result.message);
      load();
    });

  const open = requests.filter((r) => ['pending', 'accepted', 'on_loan'].includes(r.status));
  const past = requests.filter((r) => !['pending', 'accepted', 'on_loan'].includes(r.status));

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <Text style={styles.title}>My Activity</Text>
        <TouchableOpacity style={styles.scanButton} onPress={() => router.push('/scan')} accessibilityLabel="Scan QR code">
          <Icon name="qr" size={20} color={C.purple} />
          <Text style={styles.scanText}>Scan QR</Text>
        </TouchableOpacity>
      </View>

      {/* ---------- Borrowing / Lending switch ---------- */}
      <View style={styles.switch}>
        {(['borrowing', 'lending'] as Role[]).map((r) => (
          <TouchableOpacity key={r} style={[styles.switchOption, role === r && styles.switchOn]} onPress={() => switchRole(r)}>
            <Text style={[styles.switchText, role === r && styles.switchTextOn]}>
              {r === 'borrowing' ? 'I’m borrowing' : 'I’m lending'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color={C.purple} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: 30 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.purple} />}
        >
          {error ? <Text style={styles.error}>{error}</Text> : null}

          {!error && requests.length === 0 ? (
            <View style={styles.empty}>
              <Icon name={role === 'borrowing' ? 'borrow' : 'lend'} size={40} color={C.purpleLight} />
              <Text style={styles.emptyTitle}>{role === 'borrowing' ? 'No requests yet' : 'No one has asked yet'}</Text>
              <Text style={styles.emptyText}>
                {role === 'borrowing'
                  ? 'Find a gadget on Home and tap Send Borrow Request.'
                  : 'When a student requests one of your gadgets, you can accept it here.'}
              </Text>
            </View>
          ) : null}

          {open.length > 0 ? <Text style={styles.section}>Active</Text> : null}
          {open.map((r) => (
            <RequestCard
              key={r.request_id}
              request={r}
              role={role}
              busy={busyId === r.request_id}
              onAccept={() => respond(r, 'accept')}
              onDecline={() => confirmDecline(r)}
              onCancel={() => confirmCancel(r)}
              onShowQr={() => setQrFor(r)}
              onConfirmReturn={() => setReturnFor(r)}
            />
          ))}

          {past.length > 0 ? <Text style={styles.section}>History</Text> : null}
          {past.map((r) => (
            <RequestCard key={r.request_id} request={r} role={role} busy={false} />
          ))}
        </ScrollView>
      )}

      {/* ---------- Borrower's QR code ---------- */}
      <Modal visible={qrFor !== null} transparent animationType="fade" onRequestClose={() => setQrFor(null)}>
        <Pressable style={styles.qrBackdrop} onPress={() => setQrFor(null)}>
          <Pressable style={styles.qrCard}>
            <Text style={styles.qrTitle}>Show this to {qrFor?.owner.username}</Text>
            <Text style={styles.qrSub}>They scan it to hand over {qrFor?.item.title}.</Text>
            <View style={styles.qrFrame}>{qrFor?.qr_token ? <QRCode value={qrFor.qr_token} size={230} /> : null}</View>
            <View style={styles.qrInfo}>
              <Icon name="location" size={16} color={C.purple} />
              <Text style={styles.qrInfoText}>{qrFor?.item.location}</Text>
            </View>
            <View style={styles.qrInfo}>
              <Icon name="time" size={16} color={C.purple} />
              <Text style={styles.qrInfoText}>
                Your {qrFor ? formatDuration(qrFor.lend_minutes) : ''} starts when the code is scanned
              </Text>
            </View>
            <Text style={styles.qrDeposit}>Bring the Rs. {qrFor?.deposit_amount.toLocaleString()} deposit</Text>
            <TouchableOpacity style={styles.qrClose} onPress={() => setQrFor(null)}>
              <Text style={styles.qrCloseText}>Done</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ---------- Lender confirms the return ---------- */}
      <ReturnSheet
        request={returnFor}
        onClose={() => setReturnFor(null)}
        onDone={() => {
          setReturnFor(null);
          load();
        }}
      />
    </View>
  );
}

/** Sheet where the lender records the condition and refunds or keeps the deposit. */
function ReturnSheet({ request, onClose, onDone }: { request: BorrowRequest | null; onClose: () => void; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const [condition, setCondition] = useState<ReturnCondition | null>(null);
  const [deposit, setDeposit] = useState<'refund' | 'keep'>('refund');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'return' | 'lost'>('return');
  const [reportIt, setReportIt] = useState(false);
  const [details, setDetails] = useState('');

  // Start fresh each time the sheet opens
  useEffect(() => {
    setCondition(null);
    setDeposit('refund');
    setError('');
    setMode('return');
    setReportIt(false);
    setDetails('');
  }, [request?.request_id]);

  if (!request) return null;

  const late = request.due_in_seconds !== null && request.due_in_seconds < 0;
  const canKeep = condition === 'damaged' || late;
  const hasDeposit = request.deposit_amount > 0;

  const chooseCondition = (value: ReturnCondition) => {
    setCondition(value);
    if (value !== 'damaged' && !late) setDeposit('refund');
    if (value !== 'damaged') setReportIt(false);
    setError('');
  };

  const submit = async () => {
    if (!condition) {
      setError('Choose the condition the gadget came back in.');
      return;
    }
    if (reportIt && details.trim().length < 10) {
      setError('Describe the damage in a few words (at least 10 characters).');
      return;
    }
    setSaving(true);
    const result = await confirmReturn(request.request_id, condition, deposit, reportIt ? { details: details.trim() } : undefined);
    setSaving(false);
    if (!result.ok) {
      const e = result.data.errors;
      setError(e?.deposit || e?.condition || e?.report_details || e?.report || result.message);
      return;
    }
    const keptOrRefunded = result.data.deposit_status === 'kept' ? 'You kept the deposit.' : hasDeposit ? 'Please refund the deposit now.' : '';
    const reported = reportIt ? ' Your report was sent to QuickSwapp.' : '';
    showMessage('Return confirmed', `${request.item.title} is available again on QuickSwapp. ${keptOrRefunded}${reported}`.trim());
    onDone();
  };

  const submitLost = () => {
    if (details.trim().length < 10) {
      setError('Say briefly what happened (at least 10 characters).');
      return;
    }
    askToConfirm(
      'Report as not returned?',
      `The loan will be closed${hasDeposit ? ', you keep the deposit' : ''} and ${request.borrower.username} will be reported to QuickSwapp.`,
      'Report',
      async () => {
        setSaving(true);
        const result = await reportNotReturned(request.request_id, details.trim());
        setSaving(false);
        if (!result.ok) {
          setError(result.data.errors?.details || result.message);
          return;
        }
        showMessage(
          'Reported',
          `The loan is closed${hasDeposit ? ' and the deposit is yours' : ''}. ${request.item.title} is paused in My listings. QuickSwapp will review the report.`,
        );
        onDone();
      },
    );
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => {
      if (!saving) onClose();
    }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable style={styles.sheetBackdrop} onPress={() => !saving && onClose()} />
      <ScrollView style={styles.sheetScroll} bounces={false} keyboardShouldPersistTaps="handled">
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}>
        <View style={styles.sheetHandle} />
        <Text style={styles.sheetTitle}>{mode === 'return' ? 'Confirm return' : 'Not returned'}</Text>
        <Text style={styles.sheetSub}>
          {mode === 'return'
            ? `${request.borrower.username} is returning your ${request.item.title}.`
            : `${request.borrower.username} hasn’t given back your ${request.item.title}.`}
        </Text>

        {mode === 'lost' ? (
          <>
            <View style={styles.lostBox}>
              <Text style={styles.lostLine}>• The loan is closed as <Text style={{ fontWeight: '800' }}>not returned</Text>.</Text>
              {hasDeposit ? (
                <Text style={styles.lostLine}>• You keep the Rs. {request.deposit_amount.toLocaleString()} deposit.</Text>
              ) : null}
              <Text style={styles.lostLine}>• {request.borrower.username} is reported to QuickSwapp for review.</Text>
              <Text style={styles.lostLine}>• The gadget is paused. If it turns up, make it available again in My listings.</Text>
            </View>
            <Text style={styles.sheetLabel}>What happened?</Text>
            <TextInput
              style={styles.input}
              value={details}
              onChangeText={(t) => { setDetails(t); setError(''); }}
              placeholder="e.g. Didn't return it and stopped replying"
              placeholderTextColor={C.greyLight}
              multiline
              maxLength={1000}
            />
            <Text style={styles.sheetHint}>Try contacting the student first. Meet only in public places on campus.</Text>
            {error ? <Text style={styles.sheetError}>{error}</Text> : null}
            <TouchableOpacity style={[styles.button, styles.buttonDanger, styles.sheetButton]} onPress={submitLost} disabled={saving}>
              {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonPrimaryText}>Report not returned</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetCancel} onPress={() => { setMode('return'); setError(''); }} disabled={saving}>
              <Text style={styles.buttonSoftText}>Back</Text>
            </TouchableOpacity>
          </>
        ) : (
        <>

        <View style={[styles.due, late && styles.dueLate, { marginTop: 14 }]}>
          <Icon name="hourglass" size={16} color={late ? C.red : C.green} />
          <Text style={[styles.dueText, { color: late ? C.red : C.green }]}>
            {late && request.due_in_seconds !== null
              ? `Returned ${formatTimeLeft(request.due_in_seconds).replace(' late', '')} late`
              : 'Returned on time'}
          </Text>
        </View>

        <Text style={styles.sheetLabel}>What condition is it in?</Text>
        <View style={styles.choiceRow}>
          {RETURN_CONDITIONS.map((c) => (
            <TouchableOpacity
              key={c.value}
              style={[styles.choice, condition === c.value && (c.value === 'damaged' ? styles.choiceBad : styles.choiceOn)]}
              onPress={() => chooseCondition(c.value)}
            >
              <Text style={[styles.choiceText, condition === c.value && styles.choiceTextOn]}>{c.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {hasDeposit ? (
          <>
            <Text style={styles.sheetLabel}>Deposit · Rs. {request.deposit_amount.toLocaleString()}</Text>
            <View style={styles.choiceRow}>
              <TouchableOpacity style={[styles.choice, deposit === 'refund' && styles.choiceOn]} onPress={() => setDeposit('refund')}>
                <Text style={[styles.choiceText, deposit === 'refund' && styles.choiceTextOn]}>Refund it</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.choice, deposit === 'keep' && styles.choiceBad, !canKeep && styles.choiceDisabled]}
                disabled={!canKeep}
                onPress={() => setDeposit('keep')}
              >
                <Text style={[styles.choiceText, deposit === 'keep' && styles.choiceTextOn]}>Keep it</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.sheetHint}>
              {canKeep
                ? 'You may keep the deposit because the gadget came back damaged or late.'
                : 'Returned on time and not damaged, so the deposit is refunded.'}
            </Text>
          </>
        ) : null}

        {condition === 'damaged' ? (
          <>
            <TouchableOpacity style={styles.checkRow} onPress={() => { setReportIt(!reportIt); setError(''); }}>
              <View style={[styles.checkbox, reportIt && styles.checkboxOn]}>
                {reportIt ? <Icon name="check" size={16} color="#FFFFFF" /> : null}
              </View>
              <Text style={styles.checkText}>Report {request.borrower.username} to QuickSwapp</Text>
            </TouchableOpacity>
            {reportIt ? (
              <TextInput
                style={styles.input}
                value={details}
                onChangeText={(t) => { setDetails(t); setError(''); }}
                placeholder="Describe the damage, e.g. cable cut near the plug"
                placeholderTextColor={C.greyLight}
                multiline
                maxLength={1000}
              />
            ) : null}
          </>
        ) : null}

        {error ? <Text style={styles.sheetError}>{error}</Text> : null}

        <TouchableOpacity style={[styles.button, styles.buttonPrimary, styles.sheetButton]} onPress={submit} disabled={saving}>
          {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonPrimaryText}>Confirm return</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.lostLink} onPress={() => { setMode('lost'); setError(''); }} disabled={saving}>
          <Icon name="flag" size={16} color={C.red} />
          <Text style={styles.lostLinkText}>Gadget not returned or lost?</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sheetCancel} onPress={onClose} disabled={saving}>
          <Text style={styles.buttonSoftText}>Not yet</Text>
        </TouchableOpacity>
        </>
        )}
      </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/**
 * "Are you sure?" box. On phones this is a normal pop-up with two buttons.
 * In a web browser, pop-ups with buttons don't work, so the browser's own
 * OK / Cancel box is used instead.
 */
type CardProps = {
  request: BorrowRequest;
  role: Role;
  busy: boolean;
  onAccept?: () => void;
  onDecline?: () => void;
  onCancel?: () => void;
  onShowQr?: () => void;
  onConfirmReturn?: () => void;
};

function RequestCard({ request: r, role, busy, onAccept, onDecline, onCancel, onShowQr, onConfirmReturn }: CardProps) {
  const badge = STATUS_BADGE[r.status] ?? { label: r.status, tone: 'grey' as const };
  const other = role === 'borrowing' ? `from ${r.owner.username}` : `${r.borrower.full_name || r.borrower.username} wants it`;
  const isOpen = ['pending', 'accepted', 'on_loan'].includes(r.status);
  const late = r.status === 'on_loan' && r.due_in_seconds !== null && r.due_in_seconds < 0;

  return (
    <View style={[styles.card, !isOpen && styles.cardPast]}>
      <TouchableOpacity
        style={styles.cardTop}
        onPress={() => router.push({ pathname: '/item/[id]', params: { id: String(r.item.item_id) } })}
      >
        {r.item.image_url ? (
          <Image source={{ uri: r.item.image_url }} style={styles.thumb} contentFit="cover" />
        ) : (
          <View style={[styles.thumb, styles.thumbEmpty]}>
            <Icon name="image" size={22} color={C.purpleLight} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle} numberOfLines={1}>{r.item.title}</Text>
            <Badge label={badge.label} tone={badge.tone} />
          </View>
          <Text style={styles.cardSub} numberOfLines={1}>{other}</Text>
          <Text style={styles.cardMeta} numberOfLines={1}>
            {formatDuration(r.lend_minutes)} · Rs. {r.deposit_amount.toLocaleString()} · {r.item.location}
          </Text>
        </View>
      </TouchableOpacity>

      {role === 'lending' && r.message && r.status === 'pending' ? (
        <View style={styles.message}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{initials(r.borrower.full_name || r.borrower.username)}</Text></View>
          <Text style={styles.messageText}>“{r.message}”</Text>
        </View>
      ) : null}

      {r.status === 'on_loan' && r.due_in_seconds !== null ? (
        <View style={[styles.due, late && styles.dueLate]}>
          <Icon name="hourglass" size={16} color={late ? C.red : C.purple} />
          <Text style={[styles.dueText, late && { color: C.red }]}>
            {formatTimeLeft(r.due_in_seconds)} · {role === 'borrowing' ? 'return' : 'due back'} by {dueClockTime(r.due_in_seconds)}
          </Text>
        </View>
      ) : null}

      {r.status === 'returned' ? (
        <View style={styles.result}>
          <Badge label={r.returned_on_time ? 'On time' : 'Late'} tone={r.returned_on_time ? 'green' : 'amber'} />
          <Badge
            label={RETURN_CONDITIONS.find((c) => c.value === r.return_condition)?.label ?? 'Returned'}
            tone={r.return_condition === 'damaged' ? 'amber' : 'purple'}
          />
          {r.deposit_amount > 0 ? (
            <Badge label={r.deposit_status === 'kept' ? 'Deposit kept' : 'Deposit refunded'} tone={r.deposit_status === 'kept' ? 'amber' : 'green'} />
          ) : null}
        </View>
      ) : null}

      {/* ---------- Buttons ---------- */}
      {busy ? <ActivityIndicator style={{ marginTop: 12 }} color={C.purple} /> : null}

      {!busy && role === 'lending' && r.status === 'pending' ? (
        <View style={styles.buttons}>
          <TouchableOpacity style={[styles.button, styles.buttonSoft]} onPress={onDecline}>
            <Text style={styles.buttonSoftText}>Decline</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.button, styles.buttonPrimary]} onPress={onAccept}>
            <Text style={styles.buttonPrimaryText}>Accept</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!busy && role === 'lending' && r.status === 'accepted' ? (
        <View style={styles.buttons}>
          <TouchableOpacity style={[styles.button, styles.buttonPrimary]} onPress={() => router.push('/scan')}>
            <Icon name="qr" size={18} color="#FFFFFF" />
            <Text style={styles.buttonPrimaryText}>Scan {r.borrower.username}’s QR code</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!busy && role === 'borrowing' && r.status === 'accepted' ? (
        <View style={styles.buttons}>
          <TouchableOpacity style={[styles.button, styles.buttonSoft]} onPress={onCancel}>
            <Text style={styles.buttonSoftText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.button, styles.buttonPrimary, { flex: 2 }]} onPress={onShowQr}>
            <Icon name="qr" size={18} color="#FFFFFF" />
            <Text style={styles.buttonPrimaryText}>Show QR code</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!busy && role === 'lending' && r.status === 'on_loan' ? (
        <View style={styles.buttons}>
          <TouchableOpacity style={[styles.button, styles.buttonPrimary]} onPress={onConfirmReturn}>
            <Icon name="check" size={18} color="#FFFFFF" />
            <Text style={styles.buttonPrimaryText}>Confirm return</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!busy && role === 'borrowing' && r.status === 'pending' ? (
        <View style={styles.buttons}>
          <TouchableOpacity style={[styles.button, styles.buttonSoft]} onPress={onCancel}>
            <Text style={styles.buttonSoftText}>Cancel request</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 26, fontWeight: '800', color: C.text },
  scanButton: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, ...SHADOW,
  },
  scanText: { color: C.purple, fontWeight: '700', fontSize: 13 },
  switch: { flexDirection: 'row', backgroundColor: C.purpleSoft, borderRadius: 16, padding: 4, marginTop: 16, marginBottom: 6 },
  switchOption: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  switchOn: { backgroundColor: C.card, ...SHADOW },
  switchText: { color: C.grey, fontWeight: '700', fontSize: 14 },
  switchTextOn: { color: C.purple },
  section: { fontSize: 13, fontWeight: '800', color: C.grey, marginTop: 18, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  error: { color: C.red, marginTop: 20, textAlign: 'center' },
  empty: { alignItems: 'center', marginTop: 60, paddingHorizontal: 30 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: C.text, marginTop: 12 },
  emptyText: { color: C.grey, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 14, marginBottom: 12, ...SHADOW },
  cardPast: { opacity: 0.75 },
  cardTop: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  thumb: { width: 58, height: 58, borderRadius: 14, backgroundColor: C.purpleSoft },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: C.text },
  cardSub: { color: C.text, marginTop: 3, fontSize: 13 },
  cardMeta: { color: C.grey, marginTop: 3, fontSize: 12 },
  message: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: C.purpleSoft, borderRadius: 14, padding: 10, marginTop: 12 },
  avatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  messageText: { flex: 1, color: C.text, fontStyle: 'italic' },
  due: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: C.purpleSoft, borderRadius: 12, padding: 10, marginTop: 12 },
  dueLate: { backgroundColor: '#FDEAEA' },
  dueText: { color: C.purple, fontWeight: '700', fontSize: 13 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 12 },
  button: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 14 },
  buttonPrimary: { backgroundColor: C.purple },
  buttonPrimaryText: { color: '#FFFFFF', fontWeight: '800' },
  buttonSoft: { backgroundColor: C.purpleSoft },
  buttonSoftText: { color: C.purple, fontWeight: '800' },
  qrBackdrop: { flex: 1, backgroundColor: 'rgba(41,36,58,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  qrCard: { backgroundColor: C.card, borderRadius: 26, padding: 22, alignItems: 'center', width: '100%', maxWidth: 360 },
  qrTitle: { fontSize: 20, fontWeight: '800', color: C.text, textAlign: 'center' },
  qrSub: { color: C.grey, marginTop: 4, textAlign: 'center' },
  qrFrame: { padding: 10, borderRadius: 20, borderWidth: 3, borderColor: C.purple, marginVertical: 18, backgroundColor: '#FFFFFF' },
  qrInfo: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch', marginTop: 6 },
  qrInfoText: { flex: 1, color: C.text, fontSize: 13 },
  qrDeposit: { marginTop: 12, color: C.amber, fontWeight: '800' },
  qrClose: { marginTop: 16, backgroundColor: C.purple, borderRadius: 14, paddingVertical: 12, alignSelf: 'stretch', alignItems: 'center' },
  qrCloseText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  result: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(41,36,58,0.5)' },
  sheetScroll: { flexGrow: 0, maxHeight: '88%', backgroundColor: C.card, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingTop: 10 },
  sheetHandle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: C.border, marginBottom: 14 },
  sheetTitle: { fontSize: 22, fontWeight: '800', color: C.text },
  sheetSub: { color: C.grey, marginTop: 4 },
  sheetLabel: { fontWeight: '800', color: C.text, marginTop: 18, marginBottom: 8 },
  sheetHint: { color: C.grey, fontSize: 12, marginTop: 8, lineHeight: 17 },
  sheetError: { color: C.red, marginTop: 12, fontWeight: '600' },
  sheetButton: { flex: 0, marginTop: 20, paddingVertical: 15 },
  sheetCancel: { alignItems: 'center', paddingVertical: 14 },
  choiceRow: { flexDirection: 'row', gap: 8 },
  choice: { flex: 1, paddingVertical: 12, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, alignItems: 'center' },
  choiceOn: { backgroundColor: C.purple, borderColor: C.purple },
  choiceBad: { backgroundColor: C.red, borderColor: C.red },
  choiceDisabled: { opacity: 0.4 },
  choiceText: { color: C.text, fontWeight: '700', fontSize: 13 },
  choiceTextOn: { color: '#FFFFFF' },
  buttonDanger: { backgroundColor: C.red },
  input: {
    borderWidth: 1.5, borderColor: C.border, borderRadius: 14, padding: 12, minHeight: 70,
    color: C.text, textAlignVertical: 'top', marginTop: 4,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, marginBottom: 6 },
  checkbox: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: C.red, alignItems: 'center', justifyContent: 'center' },
  checkboxOn: { backgroundColor: C.red },
  checkText: { color: C.text, fontWeight: '700' },
  lostBox: { backgroundColor: '#FDEAEA', borderRadius: 14, padding: 12, marginTop: 14, gap: 4 },
  lostLine: { color: C.text, fontSize: 13, lineHeight: 19 },
  lostLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 14 },
  lostLinkText: { color: C.red, fontWeight: '700' },
});
