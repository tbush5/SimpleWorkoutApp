import { colors } from '@/styles/global';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sections, type Section } from './model';
import { AddScheduledWorkout } from './AddScheduledWorkout';

export type OpenCard = {
  section: Section;
  origin: { x: number; y: number; width: number; height: number };
};

type Props = OpenCard & {
  initial: string;
  onSave: (value: string) => void;
  onClose: () => void;
  date?: Date;
};

export function CardEditor({ section, origin, initial, onSave, onClose, date }: Props) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);
  const reduced = useRef(false);
  const { title, icon, label, placeholder } = sections[section];
  const multiline = section === 'week' || section === 'goals';
  const ready = size.width > 0;

  useEffect(() => {
    if (!ready) return;
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((enabled) => {
        if (!mounted || closing.current) return;
        reduced.current = enabled;
        Animated.timing(progress, {
          toValue: 1,
          duration: enabled ? 0 : 310,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start();
      });
    return () => {
      mounted = false;
      progress.stopAnimation();
    };
  }, [ready, progress]);

  function close(save: boolean) {
    if (closing.current) return;

    if (save) {
      try {
        onSave(draft);
      } catch {
        setError('Could not save. Your changes are still here. Please try again.');
        return;
      }
    }
    closing.current = true;
    Keyboard.dismiss();
    Animated.timing(progress, {
      toValue: 0,
      duration: reduced.current ? 0 : 220,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => onClose());
  }

  const interpolate = (from: number, to: number) =>
    progress.interpolate({ inputRange: [0, 1], outputRange: [from, to] });

  return (
    <Modal
      transparent
      visible
      animationType='none'
      statusBarTranslucent
      onRequestClose={() => close(false)}
    >
      <View style={s.fill} onLayout={({ nativeEvent: { layout } }) => setSize(layout)}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: progress }]}
        />
        {ready && (
          <Animated.View
            style={[
              s.panel,
              {
                left: interpolate(origin.x, 0),
                top: interpolate(origin.y, 0),
                width: interpolate(origin.width, size.width),
                height: interpolate(origin.height, size.height),
                borderRadius: interpolate(20, 0),
                backgroundColor: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [colors.surface, colors.background],
                }),
              },
            ]}
          >
            <Animated.View
              style={[
                s.content,
                {
                  width: size.width,
                  height: size.height,
                  paddingTop: interpolate(16, insets.top + 16),
                  paddingBottom: insets.bottom + 12,
                },
              ]}
            >
              <View style={s.header}>
                <Ionicons name={icon} size={25} color={colors.primary} />
                <Text accessibilityRole='header' style={s.heading}>
                  {title}
                </Text>
                {section === 'week' && (
                  <Pressable accessibilityRole='button' accessibilityLabel='Close weekly plan' onPress={() => close(false)} hitSlop={10}>
                    <Ionicons name='close' size={26} color={colors.text} />
                  </Pressable>
                )}
              </View>
              <Animated.View
                style={[
                  s.fill,
                  {
                    opacity: progress.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [0, 0, 1],
                    }),
                  },
                ]}
              >
                <KeyboardAvoidingView
                  style={s.fill}
                  behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                  <ScrollView contentContainerStyle={s.list} keyboardShouldPersistTaps='handled'>
                    {section === 'week' ? (
                      <AddScheduledWorkout date={date ?? new Date()} value={draft} onChange={(value) => {
                        try {
                          onSave(value);
                          setDraft(value);
                          setError('');
                          return true;
                        } catch {
                          setError('Could not save your changes. Please try again.');
                          return false;
                        }
                      }} />
                    ) : (
                      <>
                        <Text style={s.label}>{label}</Text>
                        <TextInput
                          style={[s.input, multiline && s.notes]}
                          accessibilityLabel={label}
                          placeholder={placeholder}
                          placeholderTextColor={colors.textSecondary}
                          value={draft}
                          multiline={multiline}
                          maxLength={multiline ? 1000 : 9}
                          keyboardType={
                            multiline ? 'default' : section === 'data' ? 'number-pad' : 'decimal-pad'
                          }
                          onChangeText={(text) => {
                            if (multiline) return setDraft(text);
                            const number = text.replace(',', '.').replace(/^\./, '0.');
                            if ((section === 'data' ? /^\d*$/ : /^\d*(\.\d{0,2})?$/).test(number))
                              setDraft(number);
                          }}
                        />
                      </>
                    )}
                  </ScrollView>
                  {!!error && <Text style={{ color: colors.alert }}>{error}</Text>}
                  {section !== 'week' && <View style={s.footer}>
                    <Pressable
                      style={[s.button, s.fill]}
                      accessibilityRole='button'
                      onPress={() => close(false)}
                    >
                      <Text style={s.label}>Cancel</Text>
                    </Pressable>
                    <Pressable
                      style={[s.button, s.fill, s.selected]}
                      accessibilityRole='button'
                      onPress={() => close(true)}
                    >
                      <Text style={s.dark}>Save</Text>
                    </Pressable>
                  </View>}
                </KeyboardAvoidingView>
              </Animated.View>
            </Animated.View>
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  panel: { position: 'absolute', overflow: 'hidden' },
  content: { maxWidth: 720, alignSelf: 'center', paddingHorizontal: 18 },
  header: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: colors.divider,
    paddingBottom: 16,
  },
  heading: { flex: 1, color: colors.text, fontSize: 23, fontWeight: '700' },
  icon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  notes: { minHeight: 160, paddingVertical: 14, textAlignVertical: 'top' },
  list: { gap: 12, paddingVertical: 22 },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.divider,
    backgroundColor: colors.surface,
    color: colors.text,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  label: { color: colors.text, fontWeight: '600', fontSize: 16 },
  selected: { backgroundColor: colors.primary },
  dark: { color: colors.background, fontWeight: '700', fontSize: 16 },
  button: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  footer: { flexDirection: 'row', gap: 12, paddingTop: 12 },
});
