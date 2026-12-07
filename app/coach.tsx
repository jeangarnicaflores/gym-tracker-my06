import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { RefreshCw, Send, Sparkles, X } from 'lucide-react-native';
import {
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
} from '@supabase/supabase-js';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

type CoachRole = 'user' | 'assistant';

type CoachMessage = {
  id: string;
  conversationId: string | null;
  role: CoachRole;
  content: string;
  createdAt: string;
  status: string | null;
  pending?: boolean;
};

type CoachFunctionResult = {
  conversationId: string | null;
  userMessage: CoachMessage | null;
  assistantMessage: CoachMessage | null;
};

type PendingCoachRequest = {
  id: string;
  content: string;
  conversationId: string | null;
};

const TABS_ROUTE = '/(tabs)' as Href;
const MAX_VISIBLE_MESSAGES = 100;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const getString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value : null;

const getErrorCode = (value: unknown) =>
  isRecord(value) ? getString(value.code) : null;

const getConversationLoadErrorMessage = (value: unknown) => {
  const errorCode = getErrorCode(value);

  if (errorCode === 'PGRST205' || errorCode === '42P01') {
    return 'Coach Myss todavía no está habilitado en este servidor. Falta aplicar la actualización del backend.';
  }

  if (errorCode === '42501') {
    return 'Tu sesión no tiene permiso para leer el chat. Cierra sesión, vuelve a entrar e inténtalo nuevamente.';
  }

  return 'No pudimos cargar tu conversación. Comprueba tu conexión e inténtalo nuevamente.';
};

type CoachSendErrorDetails = {
  code: string | null;
  message: string;
  status: number | null;
};

const readCoachSendError = async (
  value: unknown
): Promise<CoachSendErrorDetails> => {
  if (!(value instanceof FunctionsHttpError)) {
    return {
      code: null,
      message:
        'No pudimos enviar tu mensaje. Tu texto quedó guardado para que vuelvas a intentarlo.',
      status: null,
    };
  }

  const status = value.context?.status ?? null;
  let payload: unknown = null;
  try {
    payload = await value.context?.json();
  } catch {
    // Algunas respuestas del gateway no incluyen un cuerpo JSON.
  }

  const errorPayload =
    isRecord(payload) && isRecord(payload.error) ? payload.error : payload;
  const code = getErrorCode(errorPayload);
  const serverMessage = isRecord(errorPayload)
    ? getString(errorPayload.message)
    : null;

  if (status === 401) {
    return {
      code,
      status,
      message:
        'Tu sesión expiró o no es válida. Cierra sesión, vuelve a entrar e inténtalo nuevamente.',
    };
  }

  if (status === 429 || code === 'rate_limit_exceeded') {
    return {
      code,
      status,
      message:
        serverMessage ??
        'Alcanzaste el límite temporal del Coach. Intenta nuevamente más tarde.',
    };
  }

  if (status === 503 || code === 'UNAVAILABLE' || code === 'gemini_timeout') {
    return {
      code,
      status,
      message:
        'Coach Myss está ocupado temporalmente. Espera unos segundos y vuelve a intentarlo.',
    };
  }

  return {
    code,
    status,
    message:
      serverMessage ??
      'No pudimos enviar tu mensaje. Tu texto quedó guardado para que vuelvas a intentarlo.',
  };
};

const parseRole = (value: unknown): CoachRole | null => {
  if (value === 'user') return 'user';
  if (value === 'assistant' || value === 'coach') return 'assistant';
  return null;
};

const parseMessage = (
  value: unknown,
  fallbackConversationId: string | null = null
): CoachMessage | null => {
  if (!isRecord(value)) return null;

  const id = getString(value.id);
  const role = parseRole(value.role);
  const content = getString(value.content);

  if (!id || !role || !content) return null;

  return {
    id,
    conversationId:
      getString(value.conversation_id) ??
      getString(value.conversationId) ??
      fallbackConversationId,
    role,
    content,
    createdAt:
      getString(value.created_at) ??
      getString(value.createdAt) ??
      new Date().toISOString(),
    status: getString(value.status),
  };
};

const parseMessages = (value: unknown, conversationId: string) => {
  if (!Array.isArray(value)) return [];

  return value
    .map((row) => parseMessage(row, conversationId))
    .filter((message): message is CoachMessage => message !== null)
    .reverse();
};

const parseFunctionResult = (
  value: unknown,
  fallbackConversationId: string | null
): CoachFunctionResult => {
  if (!isRecord(value)) {
    return {
      conversationId: fallbackConversationId,
      userMessage: null,
      assistantMessage: null,
    };
  }

  const conversation = isRecord(value.conversation)
    ? value.conversation
    : null;
  const conversationId =
    getString(conversation?.id) ??
    getString(value.conversation_id) ??
    getString(value.conversationId) ??
    fallbackConversationId;

  return {
    conversationId,
    userMessage:
      parseMessage(value.userMessage, conversationId) ??
      parseMessage(value.user_message, conversationId),
    assistantMessage:
      parseMessage(value.assistantMessage, conversationId) ??
      parseMessage(value.assistant_message, conversationId),
  };
};

const formatMessageTime = (createdAt: string) => {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const createRequestId = () => {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (token) => {
    const randomValue = Math.floor(Math.random() * 16);
    const value = token === 'x' ? randomValue : (randomValue & 0x3) | 0x8;
    return value.toString(16);
  });
};

export default function CoachScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<CoachMessage>>(null);
  const pendingRequestRef = useRef<PendingCoachRequest | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorSource, setErrorSource] = useState<'load' | 'send' | null>(null);

  const loadStoredMessages = useCallback(async (targetConversationId: string) => {
    const { data, error: messagesError } = await supabase
      .from('coach_messages')
      .select('id, conversation_id, role, content, status, created_at')
      .eq('conversation_id', targetConversationId)
      .order('created_at', { ascending: false })
      .limit(MAX_VISIBLE_MESSAGES);

    if (messagesError) throw messagesError;

    const storedMessages = parseMessages(data as unknown, targetConversationId);
    setMessages(storedMessages);
    return storedMessages;
  }, []);

  const loadConversation = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setBackendUnavailable(false);
    setError(null);
    setErrorSource(null);

    try {
      const { data, error: conversationError } = await supabase
        .from('coach_conversations')
        .select('id')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (conversationError) throw conversationError;

      const nextConversationId = isRecord(data) ? getString(data.id) : null;
      setConversationId(nextConversationId);

      if (!nextConversationId) {
        setMessages([]);
        return;
      }

      await loadStoredMessages(nextConversationId);
    } catch (loadError) {
      console.info('No se pudo cargar la conversación de Coach Myss:', loadError);
      const loadErrorCode = getErrorCode(loadError);
      setBackendUnavailable(
        loadErrorCode === 'PGRST205' || loadErrorCode === '42P01'
      );
      setError(getConversationLoadErrorMessage(loadError));
      setErrorSource('load');
    } finally {
      setLoading(false);
    }
  }, [loadStoredMessages, user]);

  useEffect(() => {
    void loadConversation();
  }, [loadConversation]);

  useEffect(() => {
    if (messages.length === 0 && !sending) return;

    const frame = requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: true });
    });

    return () => cancelAnimationFrame(frame);
  }, [messages.length, sending]);

  useEffect(() => {
    const keyboardShowSubscription = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        setKeyboardVisible(true);
        requestAnimationFrame(() => {
          listRef.current?.scrollToEnd({ animated: true });
        });
      }
    );
    const keyboardHideSubscription = Keyboard.addListener(
      'keyboardDidHide',
      () => setKeyboardVisible(false)
    );

    return () => {
      keyboardShowSubscription.remove();
      keyboardHideSubscription.remove();
    };
  }, []);

  const closeCoach = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace(TABS_ROUTE);
  };

  const sendMessage = async () => {
    const content = draft.trim();
    if (!content || !user || loading || sending) return;

    const reusableRequest = pendingRequestRef.current;
    const requestId =
      reusableRequest?.content === content &&
      reusableRequest.conversationId === conversationId
        ? reusableRequest.id
        : createRequestId();
    pendingRequestRef.current = {
      id: requestId,
      content,
      conversationId,
    };
    const optimisticMessage: CoachMessage = {
      id: `pending-${requestId}`,
      conversationId,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
      status: 'pending',
      pending: true,
    };

    setDraft('');
    setError(null);
    setErrorSource(null);
    setSending(true);
    setMessages((current) => [...current, optimisticMessage]);

    try {
      const { data, error: functionError } = await supabase.functions.invoke(
        'coach-myss',
        {
          body: {
            message: content,
            conversationId: conversationId ?? undefined,
            requestId,
          },
        }
      );

      if (functionError) {
        const requestMayHaveReachedTheFunction =
          functionError instanceof FunctionsFetchError ||
          functionError instanceof FunctionsRelayError;

        if (!requestMayHaveReachedTheFunction) {
          pendingRequestRef.current = null;
        }

        throw functionError;
      }

      setBackendUnavailable(false);
      const result = parseFunctionResult(data as unknown, conversationId);
      setConversationId(result.conversationId);

      let refreshed = false;
      if (result.conversationId) {
        try {
          const storedMessages = await loadStoredMessages(result.conversationId);
          refreshed = result.assistantMessage
            ? storedMessages.some(
                (message) => message.id === result.assistantMessage?.id
              )
            : storedMessages.some((message) => message.role === 'assistant');
        } catch (refreshError) {
          console.warn(
            'Coach Myss respondió, pero no se pudieron refrescar los mensajes:',
            refreshError
          );
        }
      }

      if (!refreshed) {
        if (!result.assistantMessage) {
          throw new Error('La función no devolvió el mensaje del coach.');
        }

        setMessages((current) => {
          const withoutPending = current.filter(
            (message) => message.id !== optimisticMessage.id
          );
          const confirmedUserMessage =
            result.userMessage ?? { ...optimisticMessage, pending: false, status: 'completed' };

          const mergedMessages = [
            ...withoutPending,
            confirmedUserMessage,
            result.assistantMessage as CoachMessage,
          ];

          return Array.from(
            new Map(mergedMessages.map((message) => [message.id, message])).values()
          );
        });
      }

      pendingRequestRef.current = null;
    } catch (sendError) {
      const sendErrorDetails = await readCoachSendError(sendError);
      console.info('No se pudo enviar el mensaje a Coach Myss:', {
        code: sendErrorDetails.code,
        status: sendErrorDetails.status,
      });
      const coachFunctionMissing =
        sendError instanceof FunctionsHttpError &&
        sendError.context?.status === 404;
      setMessages((current) =>
        current.filter((message) => message.id !== optimisticMessage.id)
      );
      setDraft((current) => (current.trim().length > 0 ? current : content));
      setError(
        coachFunctionMissing
          ? 'Coach Myss todavía no está habilitado en este servidor. Falta desplegar su función antes de enviar mensajes.'
          : sendErrorDetails.message
      );
      setErrorSource('send');
      setBackendUnavailable(coachFunctionMissing);
    } finally {
      setSending(false);
    }
  };

  const sendDisabled = useMemo(
    () =>
      draft.trim().length === 0 ||
      loading ||
      sending ||
      backendUnavailable ||
      !user,
    [backendUnavailable, draft, loading, sending, user]
  );

  const renderMessage = ({ item }: { item: CoachMessage }) => {
    const isUser = item.role === 'user';
    const messageTime = formatMessageTime(item.createdAt);

    return (
      <View
        style={[
          styles.messageRow,
          isUser ? styles.userMessageRow : styles.coachMessageRow,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            isUser ? styles.userBubble : styles.coachBubble,
            item.pending && styles.pendingBubble,
          ]}
          accessible
          accessibilityLabel={`${isUser ? 'Tú' : 'Coach Myss'}: ${item.content}`}
        >
          <Text style={isUser ? styles.userMessageText : styles.coachMessageText}>
            {item.content}
          </Text>
          <Text style={isUser ? styles.userMessageTime : styles.coachMessageTime}>
            {item.pending ? 'Enviando…' : messageTime}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <SafeAreaView
        style={styles.keyboardContainer}
        edges={['top', 'left', 'right']}
      >
        <View style={styles.header}>
          <View style={styles.coachIdentity}>
            <View style={styles.coachIcon}>
              <Sparkles size={22} color="#2563eb" strokeWidth={2.2} />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Coach Myss</Text>
              <Text style={styles.headerSubtitle}>Analiza todo tu historial</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={closeCoach}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Cerrar Coach Myss"
          >
            <X size={23} color="#6b7280" />
          </TouchableOpacity>
        </View>

        {error ? (
          <View style={styles.errorBanner} accessibilityLiveRegion="polite">
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() =>
                errorSource === 'send'
                  ? void sendMessage()
                  : void loadConversation()
              }
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={
                errorSource === 'send'
                  ? 'Reenviar mensaje'
                  : 'Reintentar cargar la conversación'
              }
            >
              {errorSource === 'send' ? (
                <Send size={17} color="#1d4ed8" />
              ) : (
                <RefreshCw size={17} color="#1d4ed8" />
              )}
              <Text style={styles.retryText}>
                {errorSource === 'send' ? 'Reenviar' : 'Reintentar'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <FlatList
          ref={listRef}
          style={styles.messageList}
          contentContainerStyle={[
            styles.messageListContent,
            messages.length === 0 && styles.emptyMessageList,
          ]}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: messages.length > 0 })
          }
          ListEmptyComponent={
            loading ? (
              <View style={styles.centerState}>
                <ActivityIndicator size="large" color="#3b82f6" />
                <Text style={styles.centerStateText}>Cargando tu conversación…</Text>
              </View>
            ) : backendUnavailable ? undefined : (
              <View style={styles.welcomeBubble}>
                <Text style={styles.welcomeTitle}>Hola, soy Coach Myss</Text>
                <Text style={styles.welcomeText}>
                  Pregúntame por tus pesos, series o progresión. Usaré tu historial
                  de entrenamiento para darte una respuesta personalizada.
                </Text>
              </View>
            )
          }
          ListFooterComponent={
            sending ? (
              <View style={[styles.messageRow, styles.coachMessageRow]}>
                <View style={[styles.messageBubble, styles.coachBubble, styles.typingBubble]}>
                  <ActivityIndicator size="small" color="#3b82f6" />
                  <Text style={styles.typingText}>Coach Myss está analizando…</Text>
                </View>
              </View>
            ) : undefined
          }
        />

        <View
          style={[
            styles.composer,
            {
              paddingBottom: keyboardVisible
                ? 10
                : Math.max(10, insets.bottom),
            },
          ]}
        >
          <TextInput
            style={styles.messageInput}
            value={draft}
            onChangeText={setDraft}
            placeholder={
              backendUnavailable
                ? 'Coach no disponible hasta actualizar el servidor'
                : 'Pregúntale a tu coach…'
            }
            placeholderTextColor="#9ca3af"
            multiline
            maxLength={2000}
            textAlignVertical="top"
            editable={!backendUnavailable}
            onFocus={() =>
              requestAnimationFrame(() => {
                listRef.current?.scrollToEnd({ animated: true });
              })
            }
            accessibilityLabel="Mensaje para Coach Myss"
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              sendDisabled && styles.sendButtonDisabled,
            ]}
            onPress={() => void sendMessage()}
            disabled={sendDisabled}
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel="Enviar mensaje"
            accessibilityState={{ disabled: sendDisabled }}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Send size={20} color="#fff" strokeWidth={2.5} />
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  keyboardContainer: {
    flex: 1,
  },
  header: {
    minHeight: 72,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  coachIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  coachIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#dbeafe',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    color: '#111827',
    fontSize: 19,
    fontWeight: '700',
  },
  headerSubtitle: {
    marginTop: 2,
    color: '#6b7280',
    fontSize: 13,
  },
  closeButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#fef2f2',
    borderBottomWidth: 1,
    borderBottomColor: '#fecaca',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  errorText: {
    flex: 1,
    color: '#991b1b',
    fontSize: 13,
    lineHeight: 18,
  },
  retryButton: {
    minHeight: 36,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  retryText: {
    color: '#1d4ed8',
    fontSize: 13,
    fontWeight: '700',
  },
  messageList: {
    flex: 1,
  },
  messageListContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 20,
    gap: 12,
  },
  emptyMessageList: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  centerState: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  centerStateText: {
    color: '#6b7280',
    fontSize: 14,
  },
  welcomeBubble: {
    alignSelf: 'flex-start',
    maxWidth: '88%',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderBottomLeftRadius: 5,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  welcomeTitle: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '700',
  },
  welcomeText: {
    marginTop: 5,
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 20,
  },
  messageRow: {
    width: '100%',
    flexDirection: 'row',
  },
  userMessageRow: {
    justifyContent: 'flex-end',
  },
  coachMessageRow: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '82%',
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 8,
    borderRadius: 16,
  },
  userBubble: {
    backgroundColor: '#317bd6',
    borderBottomRightRadius: 5,
  },
  coachBubble: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderBottomLeftRadius: 5,
  },
  pendingBubble: {
    opacity: 0.78,
  },
  userMessageText: {
    color: '#fff',
    fontSize: 15,
    lineHeight: 20,
  },
  coachMessageText: {
    color: '#111827',
    fontSize: 15,
    lineHeight: 21,
  },
  userMessageTime: {
    marginTop: 5,
    color: 'rgba(255, 255, 255, 0.76)',
    fontSize: 10,
    textAlign: 'right',
  },
  coachMessageTime: {
    marginTop: 5,
    color: '#9ca3af',
    fontSize: 10,
  },
  typingBubble: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  typingText: {
    color: '#6b7280',
    fontSize: 13,
  },
  composer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  messageInput: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
    color: '#111827',
    fontSize: 15,
    lineHeight: 20,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#317bd6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#9ca3af',
    opacity: 0.72,
  },
});
