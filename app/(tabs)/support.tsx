import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  TextInput,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
import { TabScreenLayout } from '@/components/TabScreenLayout';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: '1',
    sender: 'bot',
    text: 'Namaste! I am Safa Bot, your waste management assistant. How can I help you today?',
  },
  { id: '2', sender: 'user', text: 'Where do pizza boxes go?' },
  {
    id: '3',
    sender: 'bot',
    text: 'Pizza boxes can be tricky! Here is the breakdown:\n\nGREEN Organic Bag: If the box is only lightly soiled with small food scraps.\n\nGRAY Inorganic Bag: If the box has heavy grease stains or is heavily contaminated.',
  },
];

const QUICK_ACTIONS = [
  'When is the next pickup?',
  'How to sort glass?',
  'Report missed pickup',
];

export default function SupportScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const [inputText, setInputText] = useState('');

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
          >
            <MaterialIcons name="call" size={24} color={colors.onSecondaryContainer} />
            <View style={styles.emergencyInfo}>
              <Text style={[styles.emergencyTitle, { color: colors.onSecondaryContainer }]}>
                Call Municipal Helpline
              </Text>
              <Text style={[styles.emergencySub, { color: colors.onSecondaryContainer }]}>
                Direct line support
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
            <Pressable style={styles.settingsButton}>
              <MaterialIcons name="settings" size={20} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>

          {/* Chat Messages */}
          <View style={styles.messagesArea}>
            {INITIAL_MESSAGES.map((msg) => (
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
          </View>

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
              >
                <Text style={[styles.quickChipText, { color: colors.primary }]}>
                  {action}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Input Area */}
          <View
            style={[
              styles.inputArea,
              { borderTopColor: colors.outlineVariant },
            ]}
          >
            <Pressable style={styles.attachButton}>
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
            />
            <Pressable
              style={[
                styles.sendButton,
                {
                  backgroundColor: inputText ? colors.primary : colors.surfaceContainerHigh,
                },
              ]}
            >
              <MaterialIcons
                name="send"
                size={20}
                color={inputText ? colors.onPrimary : colors.outline}
              />
            </Pressable>
          </View>
        </View>
      </View>
    </TabScreenLayout>
  );
}

const styles = StyleSheet.create({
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
  attachButton: {
    padding: 8,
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
});
