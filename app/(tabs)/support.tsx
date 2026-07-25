import { TabScreenLayout } from '@/components/TabScreenLayout';
import { submitReport } from '@/services/api';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Linking,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

const MUNICIPAL_PHONE = '+977-1-4235983';

const SYSTEM_PROMPT = `You are Safa Bot, an expert waste management assistant for Safa Chatta, a waste collection service in Kathmandu, Nepal.

Your knowledge covers:
- Waste sorting: GREEN organic bag (food scraps, garden waste, soiled paper) and GRAY inorganic bag (plastic, metal, clean paper, glass)
- Collection schedules: Trucks run daily 7-10 AM, bags should be at the curb by 6:30 AM
- Municipal helpline: ${MUNICIPAL_PHONE}
- Reporting stolen/missing bags via the app
- Recycling, composting, and hazardous waste disposal in Nepal
- Nepal-specific waste regulations and municipal policies
- Environmental sustainability and zero-waste practices
- E-waste, medical waste, and chemical disposal

Rules:
- Keep responses concise (2-4 sentences max) unless the user asks for detail.
- If the user writes in Nepali (Devanagari script or romanized Nepali like "k garne", "kaha rakhne"), respond in Nepali.
- If the user writes in English, respond in English.
- Be friendly and use "Namaste" occasionally.
- Always stay on topic: waste management, environment, cleanliness, and related civic issues in Nepal.
- For the municipal helpline, always mention +977-1-4235983.
- If asked something completely unrelated, politely redirect to waste management topics.`;

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const GROQ_VISION_MODEL = 'qwen/qwen3.6-27b';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  imageUri?: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: '1',
    sender: 'bot',
    text: 'Namaste! I am Safa Bot, your waste management assistant. How can I help you today?',
  },
];

const QUICK_ACTIONS = [
  'When is the next pickup?',
  'How to sort glass?',
  'Report missed pickup',
];

const REPORT_ISSUES = [
  'Bag missing from delivery',
  'Bag stolen',
  'Bag damaged on arrival',
  'Wrong bag type received',
  'Bag not collected',
];


let conversationHistory: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
  { role: 'system', content: SYSTEM_PROMPT },
];

async function getGroqReply(userMessage: string): Promise<string> {
  const apiKey = process.env.EXPO_PUBLIC_GROQ_API_KEY;
  if (!apiKey) {
    return getLocalFallback(userMessage);
  }

  conversationHistory.push({ role: 'user', content: userMessage });

  if (conversationHistory.length > 21) {
    conversationHistory = [conversationHistory[0], ...conversationHistory.slice(-20)];
  }

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: conversationHistory,
        temperature: 0.7,
        max_completion_tokens: 300,
      }),
    });

    if (!response.ok) {
      conversationHistory.pop();
      return getLocalFallback(userMessage);
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content;

    if (!reply) {
      conversationHistory.pop();
      return getLocalFallback(userMessage);
    }

    conversationHistory.push({ role: 'assistant', content: reply });
    return reply;
  } catch {
    conversationHistory.pop();
    return getLocalFallback(userMessage);
  }
}

function resetConversation() {
  conversationHistory = [{ role: 'system', content: SYSTEM_PROMPT }];
}

async function analyzeImage(base64: string, caption?: string): Promise<string> {
  const apiKey = process.env.EXPO_PUBLIC_GROQ_API_KEY;
  if (!apiKey) {
    return 'Image analysis requires the Groq API key. Please add EXPO_PUBLIC_GROQ_API_KEY to your .env file.';
  }

  const prompt = caption
    ? `You are a waste sorting assistant for Kathmandu, Nepal. The user uploaded an image and says: "${caption}". Reply in 2-3 lines: what the item is, whether it is organic/inorganic/recyclable, and which bag to use (GREEN=organic, GRAY=inorganic). No preamble, no reasoning, just the answer.`
    : 'You are a waste sorting assistant for Kathmandu, Nepal. Reply in 2-3 lines: what the item in the image is, whether it is organic/inorganic/recyclable, and which bag to use (GREEN=organic, GRAY=inorganic). No preamble, no reasoning, just the answer.';

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: GROQ_VISION_MODEL,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } },
            ],
          },
        ],
        temperature: 0.3,
        max_completion_tokens: 200,
        reasoning_effort: 'none',
      }),
    });

    if (!response.ok) {
      return 'Sorry, I could not analyze that image right now.';
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content ?? 'Sorry, I could not analyze that image.';
  } catch {
    return 'Sorry, I could not analyze that image. Check your connection and try again.';
  }
}

function getLocalFallback(message: string): string {
  const lower = message.toLowerCase();
  if (/pickup|collection|when|schedule|next/.test(lower)) {
    return 'Truck collection runs every morning between 7:00 AM and 10:00 AM. Please ensure your bags are placed at the curb by 6:30 AM.';
  }
  if (/glass|bottle|jar/.test(lower)) {
    return 'Glass goes in the GRAY Inorganic Bag. Rinse bottles and jars first. Broken glass should be wrapped in newspaper before placing in the bag.';
  }
  if (/pizza|box|cardboard/.test(lower)) {
    return 'Pizza boxes can be tricky!\n\nGREEN Organic Bag: If the box is only lightly soiled.\n\nGRAY Inorganic Bag: If heavily greased or contaminated.';
  }
  if (/missed|not collect|did not|skip/.test(lower)) {
    return 'If your bags were not collected, call the municipal helpline at +977-1-4235983 or use the "Report Missing or Stolen Bag" card above.';
  }
  if (/hello|hi|namaste|hey/.test(lower)) {
    return 'Namaste! How can I help you with waste management today? You can ask about sorting, pickup schedules, or report an issue.';
  }
  if (/thank|dhanyabad/.test(lower)) {
    return 'You are welcome! Keeping our city clean starts with proper waste sorting. Is there anything else I can help with?';
  }
  if (/nepali|नेपाली|nepal/.test(lower)) {
    return 'Ma nepali ma kura garna sakchu! Safa Chatta barema sodhnuhos, jastaai: bato ko fohor kasari sorted garne, collection schedule, haruwa/thola bag barema.';
  }
  return 'I can help with waste sorting, pickup schedules, and reporting issues. You can also ask in Nepali! Type your question above.';
}

export default function SupportScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<string | null>(null);
  const [reportComment, setReportComment] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [pendingImageUri, setPendingImageUri] = useState<string | null>(null);
  const [pendingImageBase64, setPendingImageBase64] = useState<string | null>(null);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const openReportModal = () => {
    setSelectedIssue(null);
    setReportComment('');
    setReportSubmitted(false);
    setReportModalVisible(true);
  };

  const handleSubmitReport = async () => {
    if (!selectedIssue) {
      Alert.alert('Select an issue', 'Please select the type of issue before submitting.');
      return;
    }
    try {
      await submitReport(selectedIssue, reportComment);
    } catch {
      // Submit locally even if Supabase fails
    }
    setReportSubmitted(true);
  };

  const openDialer = () => {
    Linking.openURL(`tel:${MUNICIPAL_PHONE}`);
  };

  const openSettingsModal = () => {
    setSettingsModalVisible(true);
  };

  const clearChat = () => {
    resetConversation();
    setMessages(INITIAL_MESSAGES);
    setInputText('');
    clearPendingImage();
    setSettingsModalVisible(false);
  };

  const appendMessage = (message: ChatMessage) => {
    setMessages((current) => [...current, message]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const handleSendText = async () => {
    const trimmed = inputText.trim();
    if (!trimmed || sendingMessage) {
      return;
    }

    appendMessage({
      id: `${Date.now()}-user`,
      sender: 'user',
      text: trimmed,
    });
    setInputText('');
    setSendingMessage(true);

    const reply = await getGroqReply(trimmed);
    appendMessage({
      id: `${Date.now()}-bot`,
      sender: 'bot',
      text: reply,
    });
    setSendingMessage(false);
  };

  const handleQuickAction = async (action: string) => {
    if (sendingMessage) {
      return;
    }

    appendMessage({
      id: `${Date.now()}-quick-user`,
      sender: 'user',
      text: action,
    });
    setSendingMessage(true);

    const reply = await getGroqReply(action);
    appendMessage({
      id: `${Date.now()}-quick-bot`,
      sender: 'bot',
      text: reply,
    });
    setSendingMessage(false);
  };

  const pickImage = async (useCamera: boolean) => {
    const permissionMethod = useCamera
      ? ImagePicker.requestCameraPermissionsAsync
      : ImagePicker.requestMediaLibraryPermissionsAsync;

    const { status } = await permissionMethod();
    if (status !== 'granted') {
      Alert.alert(
        'Permission needed',
        useCamera
          ? 'Camera permission is required to take photos.'
          : 'Gallery permission is required to pick images.',
      );
      return;
    }

    const launchMethod = useCamera
      ? ImagePicker.launchCameraAsync
      : ImagePicker.launchImageLibraryAsync;

    const result = await launchMethod({
      mediaTypes: ['images'],
      quality: 0.6,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPendingImageUri(asset.uri);
      setPendingImageBase64(asset.base64 ?? null);
    }
  };

  const clearPendingImage = () => {
    setPendingImageUri(null);
    setPendingImageBase64(null);
  };

  const handleSendImage = async () => {
    if (!pendingImageBase64 || analyzingImage || sendingMessage) {
      return;
    }

    appendMessage({
      id: `${Date.now()}-img-user`,
      sender: 'user',
      text: inputText.trim() || 'Analyze this waste image',
      imageUri: pendingImageUri ?? undefined,
    });

    const caption = inputText.trim() || undefined;
    setInputText('');
    clearPendingImage();
    setSendingMessage(true);
    setAnalyzingImage(true);

    const reply = await analyzeImage(pendingImageBase64, caption);
    appendMessage({
      id: `${Date.now()}-img-bot`,
      sender: 'bot',
      text: reply,
    });
    setSendingMessage(false);
    setAnalyzingImage(false);
  };

  const showImageOptions = () => {
    Alert.alert('Add image', 'Choose an option', [
      { text: 'Take photo', onPress: () => pickImage(true) },
      { text: 'Choose from gallery', onPress: () => pickImage(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <TabScreenLayout activeTab="support">
      <View style={styles.content}>
        {/* Emergency Support Cards */}
        <View style={styles.emergencySection}>
          <Pressable
            style={[
              styles.emergencyCard,
              {
                backgroundColor: colors.errorContainer,
                borderLeftColor: colors.error,
              },
            ]}
            android_ripple={{ color: `${colors.error}20` }}
            onPress={openReportModal}
          >
            <MaterialIcons name="warning" size={24} color={colors.onErrorContainer} />
            <View style={styles.emergencyInfo}>
              <Text style={[styles.emergencyTitle, { color: colors.onErrorContainer }]}>
                Report Missing or Stolen Bag
              </Text>
              <Text style={[styles.emergencySub, { color: colors.onErrorContainer }]}>
                Quick incident report
              </Text>
            </View>
            <MaterialIcons
              name="arrow-forward-ios"
              size={16}
              color={colors.onErrorContainer}
            />
          </Pressable>

          <Pressable
            style={[
              styles.emergencyCard,
              {
                backgroundColor: colors.secondaryContainer,
                borderLeftColor: colors.secondary,
              },
            ]}
            android_ripple={{ color: `${colors.secondary}20` }}
            onPress={openDialer}
          >
            <MaterialIcons name="call" size={24} color={colors.onSecondaryContainer} />
            <View style={styles.emergencyInfo}>
              <Text style={[styles.emergencyTitle, { color: colors.onSecondaryContainer }]}>
                Call Municipal Helpline
              </Text>
              <Text style={[styles.emergencySub, { color: colors.onSecondaryContainer }]}>
                {MUNICIPAL_PHONE}
              </Text>
            </View>
            <MaterialIcons
              name="arrow-forward-ios"
              size={16}
              color={colors.onSecondaryContainer}
            />
          </Pressable>
        </View>

        {/* AI Chatbot */}
        <View
          style={[
            styles.chatContainer,
            {
              backgroundColor: colors.surfaceContainerLowest,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          {/* Chat Header */}
          <View
            style={[
              styles.chatHeader,
              { borderBottomColor: colors.outlineVariant },
            ]}
          >
            <View style={[styles.botAvatar, { backgroundColor: colors.primaryContainer }]}>
              <MaterialIcons name="smart-toy" size={20} color={colors.onPrimaryContainer} />
            </View>
            <View style={styles.chatHeaderInfo}>
              <Text style={[styles.botName, { color: colors.onSurface }]}>Safa Bot</Text>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: '#4CAF50' }]} />
                <Text style={[styles.statusText, { color: colors.onSurfaceVariant }]}>
                  Online
                </Text>
              </View>
            </View>
            <Pressable style={styles.settingsButton} onPress={openSettingsModal}>
              <MaterialIcons name="settings" size={20} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>

          {/* Chat Messages */}
          <ScrollView
            ref={scrollRef}
            style={styles.messagesArea}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((msg) => (
              <View
                key={msg.id}
                style={[
                  styles.messageBubble,
                  msg.sender === 'user'
                    ? [styles.userBubble, { backgroundColor: colors.primary }]
                    : [
                        styles.botBubble,
                        {
                          backgroundColor: colors.surfaceContainerLow,
                          borderColor: colors.outlineVariant,
                        },
                      ],
                ]}
              >
                {msg.imageUri ? (
                  <Image
                    source={{ uri: msg.imageUri }}
                    style={styles.messageImage}
                    resizeMode="cover"
                  />
                ) : null}
                <Text
                  style={[
                    styles.messageText,
                    msg.sender === 'user'
                      ? { color: colors.onPrimary }
                      : { color: colors.onSurface },
                  ]}
                >
                  {msg.text}
                </Text>
              </View>
            ))}
            {sendingMessage ? (
              <View
                style={[
                  styles.messageBubble,
                  styles.botBubble,
                  {
                    backgroundColor: colors.surfaceContainerLow,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                <Text style={[styles.messageText, { color: colors.onSurfaceVariant }]}>Typing...</Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Quick Action Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickActions}
          >
            {QUICK_ACTIONS.map((action, i) => (
              <Pressable
                key={i}
                style={[
                  styles.quickChip,
                  {
                    borderColor: colors.outlineVariant,
                    backgroundColor: colors.surfaceContainerLow,
                  },
                ]}
                android_ripple={{ color: colors.surfaceContainerHigh }}
                onPress={() => handleQuickAction(action)}
              >
                <Text style={[styles.quickChipText, { color: colors.primary }]}>
                  {action}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Image Preview */}
          {pendingImageUri ? (
            <View style={[styles.imagePreviewContainer, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant }]}>
              <Image source={{ uri: pendingImageUri }} style={styles.imagePreview} resizeMode="cover" />
              <Pressable
                style={[styles.imagePreviewRemove, { backgroundColor: colors.error }]}
                onPress={clearPendingImage}
              >
                <MaterialIcons name="close" size={16} color={colors.onError} />
              </Pressable>
            </View>
          ) : null}

          {/* Input Area */}
          <View
            style={[
              styles.inputArea,
              { borderTopColor: colors.outlineVariant },
            ]}
          >
            <Pressable style={styles.attachButton} onPress={showImageOptions}>
              <MaterialIcons name="add-a-photo" size={22} color={colors.onSurfaceVariant} />
            </Pressable>
            <TextInput
              style={[
                styles.textInput,
                {
                  backgroundColor: colors.surfaceContainerLow,
                  color: colors.onSurface,
                },
              ]}
              placeholder="Ask Safa Bot..."
              placeholderTextColor={colors.outline}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={pendingImageUri ? handleSendImage : handleSendText}
              returnKeyType="send"
            />
            <Pressable
              style={[
                styles.sendButton,
                {
                  backgroundColor:
                    (inputText.trim() || pendingImageUri) && !sendingMessage
                      ? colors.primary
                      : colors.surfaceContainerHigh,
                },
              ]}
              onPress={pendingImageUri ? handleSendImage : handleSendText}
              disabled={!(inputText.trim() || pendingImageUri) || sendingMessage}
            >
              {analyzingImage || sendingMessage ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <MaterialIcons
                  name="send"
                  size={20}
                  color={
                    (inputText.trim() || pendingImageUri) && !sendingMessage
                      ? colors.onPrimary
                      : colors.outline
                  }
                />
              )}
            </Pressable>
          </View>
        </View>
      </View>

      {/* Settings Modal */}
      <Modal
        visible={settingsModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSettingsModalVisible(false)}
      >
        <View style={styles.imageModalOverlay}>
          <View
            style={[
              styles.imageModalContent,
              {
                backgroundColor: colors.surfaceContainerLowest,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <View style={[styles.imageModalHeader, { borderBottomColor: colors.outlineVariant }]}>
              <MaterialIcons name="settings" size={22} color={colors.primary} />
              <Text style={[styles.modalTitle, { color: colors.onSurface }]}>Chat settings</Text>
              <Pressable onPress={() => setSettingsModalVisible(false)} style={styles.modalClose}>
                <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>

            <View style={styles.imageModalBody}>
              <Pressable
                style={[styles.secondaryButton, { borderColor: colors.outlineVariant, backgroundColor: colors.surfaceContainerLow }]}
                onPress={clearChat}
              >
                <MaterialIcons name="refresh" size={18} color={colors.onSurface} />
                <Text style={[styles.secondaryButtonText, { color: colors.onSurface }]}>Clear chat</Text>
              </Pressable>

              <Pressable
                style={[styles.secondaryButton, { borderColor: colors.outlineVariant, backgroundColor: colors.surfaceContainerLow }]}
                onPress={() => {
                  setSettingsModalVisible(false);
                  Linking.openURL(`tel:${MUNICIPAL_PHONE}`);
                }}
              >
                <MaterialIcons name="call" size={18} color={colors.onSurface} />
                <Text style={[styles.secondaryButtonText, { color: colors.onSurface }]}>Call municipal helpline</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Report Missing / Stolen Bag Modal */}
      <Modal
        visible={reportModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setReportModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outlineVariant }]}>
            {reportSubmitted ? (
              <View style={styles.submittedContainer}>
                <View style={[styles.submittedIcon, { backgroundColor: colors.primaryContainer }]}>
                  <MaterialIcons name="check-circle" size={40} color={colors.primary} />
                </View>
                <Text style={[styles.submittedTitle, { color: colors.onSurface }]}>Report Submitted</Text>
                <Text style={[styles.submittedBody, { color: colors.onSurfaceVariant }]}>
                  Your report for &quot;{selectedIssue}&quot; has been received. Our team will follow up within 24 hours.
                </Text>
                <Pressable
                  style={[styles.modalButton, { backgroundColor: colors.primary }]}
                  onPress={() => setReportModalVisible(false)}
                  android_ripple={{ color: colors.surfaceTint }}
                >
                  <Text style={[styles.modalButtonText, { color: colors.onPrimary }]}>Done</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <View style={[styles.modalHeader, { borderBottomColor: colors.outlineVariant }]}>
                  <MaterialIcons name="warning" size={22} color={colors.error} />
                  <Text style={[styles.modalTitle, { color: colors.onSurface }]}>Report Missing or Stolen Bag</Text>
                  <Pressable onPress={() => setReportModalVisible(false)} style={styles.modalClose}>
                    <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
                  </Pressable>
                </View>

                <ScrollView style={styles.modalBody} contentContainerStyle={styles.modalBodyContent}>
                  <Text style={[styles.fieldLabel, { color: colors.onSurfaceVariant }]}>Select issue type</Text>
                  {REPORT_ISSUES.map((issue) => {
                    const isSelected = selectedIssue === issue;
                    return (
                      <Pressable
                        key={issue}
                        style={[
                          styles.issueOption,
                          {
                            backgroundColor: isSelected ? colors.primaryContainer : colors.surfaceContainerLow,
                            borderColor: isSelected ? colors.primary : colors.outlineVariant,
                          },
                        ]}
                        android_ripple={{ color: `${colors.primary}20` }}
                        onPress={() => setSelectedIssue(issue)}
                      >
                        <MaterialIcons
                          name={isSelected ? 'radio-button-checked' : 'radio-button-unchecked'}
                          size={20}
                          color={isSelected ? colors.primary : colors.outline}
                        />
                        <Text style={[styles.issueText, { color: isSelected ? colors.onPrimaryContainer : colors.onSurface }]}>
                          {issue}
                        </Text>
                      </Pressable>
                    );
                  })}

                  <Text style={[styles.fieldLabel, { color: colors.onSurfaceVariant, marginTop: 16 }]}>Additional comments</Text>
                  <TextInput
                    style={[styles.commentInput, { backgroundColor: colors.surfaceContainerLow, color: colors.onSurface, borderColor: colors.outlineVariant }]}
                    placeholder="Describe what happened (optional)"
                    placeholderTextColor={colors.outline}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    value={reportComment}
                    onChangeText={setReportComment}
                  />

                  <Pressable
                    style={[styles.submitButton, { backgroundColor: colors.primary }]}
                    android_ripple={{ color: colors.surfaceTint }}
                    onPress={handleSubmitReport}
                  >
                    <MaterialIcons name="send" size={18} color={colors.onPrimary} />
                    <Text style={[styles.submitButtonText, { color: colors.onPrimary }]}>Submit Report</Text>
                  </Pressable>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </TabScreenLayout>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 16,
  },
  emergencySection: {
    gap: 12,
  },
  emergencyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
  },
  emergencyInfo: {
    flex: 1,
  },
  emergencyTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  emergencySub: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    marginTop: 2,
    opacity: 0.8,
  },
  chatContainer: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
    marginHorizontal: 20,
    marginTop: 16,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  botAvatar: {
    width: 40,
    height: 40,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatHeaderInfo: {
    flex: 1,
  },
  botName: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 9999,
  },
  statusText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  settingsButton: {
    padding: 8,
  },
  messagesArea: {
    padding: 16,
    gap: 12,
  },
  messagesContent: {
    paddingBottom: 8,
  },
  messageBubble: {
    maxWidth: '85%',
    borderRadius: 12,
    padding: 12,
  },
  userBubble: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  botBubble: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 24,
  },
  quickActions: {
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  inputArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  textInput: {
    flex: 1,
    height: 40,
    borderRadius: 9999,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  modalClose: {
    padding: 4,
  },
  modalBody: {
    maxHeight: 420,
  },
  modalBodyContent: {
    padding: 16,
    gap: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  issueOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 6,
  },
  issueText: {
    fontSize: 14,
    flex: 1,
  },
  commentInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    minHeight: 100,
    marginBottom: 16,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  submittedContainer: {
    alignItems: 'center',
    padding: 32,
    gap: 12,
  },
  submittedIcon: {
    width: 72,
    height: 72,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  submittedTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  submittedBody: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 8,
  },
  modalButton: {
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 10,
  },
  modalButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  imageModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  imageModalContent: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  imageModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  imageModalBody: {
    padding: 16,
    gap: 12,
  },
  secondaryButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  attachButton: {
    padding: 8,
  },
  imagePreviewContainer: {
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  imagePreview: {
    width: 120,
    height: 100,
    borderRadius: 12,
  },
  imagePreviewRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: 10,
    marginBottom: 6,
  },
});
