// Care-team chat — one shared thread per student (therapist ↔ parent ↔ child). Reused by all three
// roles via app/chat/[code].tsx; the role decides whether we read/write as an authenticated grown-up
// (RLS-scoped table access) or as the code-only child (anon RPCs). See lib/accounts/cloud.ts and
// supabase/messages.sql. Polls every few seconds for new messages (no realtime socket needed).

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Bouncy, GlassBackground } from '@/components/app/glass';
import { Icon, T } from '@/components/app/ui';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import {
  ChatMessage,
  ChatSenderRole,
  messagesForStudentCloud,
  messagesForStudentRpc,
  sendMessageChildRpc,
  sendMessageCloud,
} from '@/lib/accounts/cloud';
import type { SessionRole } from '@/lib/accounts/session';

const INK = '#1A2A3A';
const ROLE_COLOR: Record<ChatSenderRole, string> = {
  therapist: '#1A6FA8',
  parent: CANDY.green[1],
  child: '#E8724A',
};
const ROLE_LABEL: Record<ChatSenderRole, string> = { therapist: 'Therapist', parent: 'Parent', child: 'Student' };

export function CareChat({
  code,
  role,
  title = 'Messages',
  subtitle,
  onClose,
}: {
  code: string;
  role: SessionRole;
  title?: string;
  subtitle?: string;
  onClose: () => void;
}) {
  const t = useAppTheme();
  const isChild = role === 'child';
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    const msgs = isChild ? await messagesForStudentRpc(code) : await messagesForStudentCloud(code);
    setMessages(msgs);
    setLoading(false);
  }, [code, isChild]);

  useEffect(() => {
    if (!code) {
      setLoading(false);
      return;
    }
    void load();
    const id = setInterval(() => void load(), 5000);
    return () => clearInterval(id);
  }, [code, load]);

  useEffect(() => {
    const id = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(id);
  }, [messages.length]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setText('');
    const ok = isChild ? await sendMessageChildRpc(code, body) : await sendMessageCloud(code, body);
    if (!ok) setText(body); // restore so the message isn't lost
    await load();
    setSending(false);
  };

  const mine = (m: ChatMessage) => (isChild ? m.senderRole === 'child' : m.senderRole === role);

  return (
    <View style={[styles.fill, { backgroundColor: t.bg }]}>
      <GlassBackground />
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <Bouncy onPress={onClose} accessibilityLabel="Close messages">
            <View style={[styles.square, { backgroundColor: '#FFFFFF', borderColor: t.border }]}>
              <Icon name="back" size={26} color={INK} strokeWidth={2.6} />
            </View>
          </Bouncy>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <T size={22} weight="title" color={INK}>
              {title}
            </T>
            {subtitle ? (
              <T size={14} color={t.subtext}>
                {subtitle}
              </T>
            ) : null}
          </View>
        </View>

        <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            ref={scrollRef}
            style={styles.fill}
            contentContainerStyle={styles.thread}
            showsVerticalScrollIndicator={false}>
            {loading ? (
              <ActivityIndicator style={{ marginTop: 40 }} color={t.subtext} />
            ) : messages.length === 0 ? (
              <View style={styles.empty}>
                <Icon name="message" size={34} color={t.subtext} strokeWidth={2.2} />
                <T size={16} weight="titleSoft" color={INK} style={{ textAlign: 'center' }}>
                  No messages yet
                </T>
                <T size={14} color={t.subtext} style={{ textAlign: 'center' }}>
                  Say hello to start the conversation!
                </T>
              </View>
            ) : (
              messages.map((m) => {
                const isMine = mine(m);
                const accent = ROLE_COLOR[m.senderRole];
                return (
                  <View key={m.id} style={[styles.row, { justifyContent: isMine ? 'flex-end' : 'flex-start' }]}>
                    <View
                      style={[
                        styles.bubble,
                        isMine
                          ? { backgroundColor: accent, borderBottomRightRadius: 6 }
                          : { backgroundColor: '#FFFFFF', borderColor: t.border, borderWidth: 1, borderBottomLeftRadius: 6 },
                      ]}>
                      {!isMine ? (
                        <T size={12} weight="heavy" color={accent}>
                          {m.senderName || ROLE_LABEL[m.senderRole]}
                        </T>
                      ) : null}
                      <T size={16} color={isMine ? '#FFFFFF' : INK}>
                        {m.body}
                      </T>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>

          <View style={[styles.inputBar, { borderTopColor: t.border, backgroundColor: t.bg }]}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Type a message…"
              placeholderTextColor={t.subtext}
              style={[styles.input, { backgroundColor: '#FFFFFF', borderColor: t.border, color: INK }]}
              multiline
              maxLength={2000}
            />
            <Pressable
              onPress={send}
              disabled={!text.trim() || sending}
              style={({ pressed }) => [
                styles.sendBtn,
                { backgroundColor: text.trim() ? ROLE_COLOR[isChild ? 'child' : (role as ChatSenderRole)] : t.track, opacity: pressed ? 0.7 : 1 },
              ]}
              accessibilityLabel="Send message">
              <Icon name="chevron" size={24} color={text.trim() ? '#FFFFFF' : t.subtext} strokeWidth={3} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  square: { width: 48, height: 48, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  thread: { padding: 16, gap: 10, flexGrow: 1 },
  empty: { alignItems: 'center', gap: 10, marginTop: 60 },
  row: { flexDirection: 'row' },
  bubble: { maxWidth: '82%', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, gap: 2 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, padding: 12, borderTopWidth: 1 },
  input: { flex: 1, minHeight: 48, maxHeight: 120, borderWidth: 2, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 12, fontSize: 16 },
  sendBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
