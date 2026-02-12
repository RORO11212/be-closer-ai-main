import { useState, useEffect, useRef } from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { useAppTheme } from "../theme";
import { Ionicons } from "@expo/vector-icons";
import { Audio } from "expo-av";

type Props = {
  onReading: (db: number) => void;
};

export default function DecibelMeter({ onReading }: Props) {
  const { colors, spacing, radius, typography } = useAppTheme();
  const [decibel, setDecibel] = useState(0);
  const [hasPermission, setHasPermission] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let mounted = true;

    const setup = async () => {
      if (Platform.OS === "web") {
        setHasPermission(false);
        return;
      }

      try {
        const { granted } = await Audio.requestPermissionsAsync();
        if (!granted || !mounted) return;
        setHasPermission(true);

        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });

        const recording = new Audio.Recording();
        await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
        await recording.startAsync();
        recordingRef.current = recording;

        intervalRef.current = setInterval(async () => {
          if (!mounted || !recordingRef.current) return;
          try {
            const status = await recordingRef.current.getStatusAsync();
            if (status.isRecording && status.metering != null) {
              const raw = status.metering;
              const normalized = Math.max(0, Math.min(120, raw + 120));
              setDecibel(normalized);
              onReading(normalized);
            }
          } catch {}
        }, 500);
      } catch {}
    };

    setup();

    return () => {
      mounted = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, [onReading]);

  const getLevel = () => {
    if (decibel < 40) return { label: "Quiet", color: colors.success };
    if (decibel < 70) return { label: "Normal", color: colors.warning };
    return { label: "Loud", color: colors.danger };
  };

  const level = getLevel();

  if (!hasPermission && Platform.OS !== "web") {
    return (
      <View style={[styles.container, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md }]}>
        <Ionicons name="mic-off-outline" size={18} color={colors.textTertiary} />
        <Text style={[typography.caption, { color: colors.textTertiary, marginLeft: spacing.sm }]}>
          Microphone access needed for volume tracking
        </Text>
      </View>
    );
  }

  if (Platform.OS === "web") {
    return (
      <View style={[styles.container, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md }]}>
        <Ionicons name="mic-outline" size={18} color={colors.textTertiary} />
        <Text style={[typography.caption, { color: colors.textTertiary, marginLeft: spacing.sm }]}>
          Volume tracking available on mobile devices
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[styles.container, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md }]}
      accessibilityLabel={`Volume level: ${decibel} decibels, ${level.label}`}
    >
      <View style={styles.row}>
        <Ionicons name="mic" size={18} color={level.color} />
        <Text style={[typography.bodyBold, { color: colors.text }]}>{decibel} dB</Text>
        <View style={[styles.levelBadge, { backgroundColor: level.color, borderRadius: radius.sm }]}>
          <Text style={[styles.levelText, { color: colors.onPrimary }]}>{level.label}</Text>
        </View>
      </View>
      <View style={[styles.barBg, { backgroundColor: colors.border, borderRadius: radius.sm }]}>
        <View
          style={[
            styles.barFill,
            { backgroundColor: level.color, width: `${Math.min(100, (decibel / 120) * 100)}%`, borderRadius: radius.sm },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  levelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: "auto",
  },
  levelText: { fontSize: 11, fontWeight: "600" },
  barBg: { height: 6, overflow: "hidden" },
  barFill: { height: "100%" },
});
