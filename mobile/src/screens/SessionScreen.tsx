import { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Alert,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { useAppTheme } from "../theme";
import { api as apiClient } from "../api";
import { Ionicons } from "@expo/vector-icons";
import DecibelMeter from "../components/DecibelMeter";
import { ScreenWrapper, Button } from "../components/ui";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

type Question = {
  id: string;
  text: string;
  type: "text" | "scale" | "yesno";
  options?: string[];
};

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export default function SessionScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { colors, spacing, typography, radius } = useAppTheme();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [scaleValue, setScaleValue] = useState(5);
  const decibelReadings = useRef<number[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const qs = await apiClient.getQuestions();
        setQuestions(qs);
        const session = await apiClient.startSession(String(user!.id));
        setSessionId(session.id);
      } catch (e) {
        Alert.alert("Error", "Could not start session");
        navigation.goBack();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleDecibelReading = useCallback((db: number) => {
    decibelReadings.current.push(db);
  }, []);

  const currentQuestion = questions[currentStep];
  const isLast = currentStep === questions.length - 1;

  const getCurrentAnswer = () => {
    if (!currentQuestion) return "";
    if (currentQuestion.type === "scale") return String(scaleValue);
    return answers[currentQuestion.id] || "";
  };

  const handleNext = async () => {
    if (!currentQuestion || !sessionId) return;

    const answer = getCurrentAnswer();
    if (!answer) {
      Alert.alert("Required", "Please provide an answer");
      return;
    }

    try {
      await apiClient.logStep(sessionId, {
        stepId: currentQuestion.id,
        question: currentQuestion.text,
        answer,
      });
    } catch {
      Alert.alert("Error", "Could not save response");
      return;
    }

    if (isLast) {
      setSubmitting(true);
      try {
        const readings = decibelReadings.current;
        const decibelMax = readings.length ? Math.max(...readings) : 0;
        const decibelAvg = readings.length
          ? Math.round(readings.reduce((a, b) => a + b, 0) / readings.length)
          : 0;

        const report = await apiClient.endSession(sessionId, { decibelMax, decibelAvg });
        navigation.replace("Report", { report, sessionId });
      } catch {
        Alert.alert("Error", "Could not generate report");
      } finally {
        setSubmitting(false);
      }
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  if (loading) {
    return (
      <ScreenWrapper>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.md }]}>
            Setting up your session...
          </Text>
        </View>
      </ScreenWrapper>
    );
  }

  if (submitting) {
    return (
      <ScreenWrapper>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.md }]}>
            Generating your coaching report...
          </Text>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper scroll>
      <View style={styles.progressRow}>
        <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.primary,
                width: `${((currentStep + 1) / questions.length) * 100}%`,
              },
            ]}
          />
        </View>
        <Text style={[typography.caption, { color: colors.textTertiary }]}>
          {currentStep + 1} / {questions.length}
        </Text>
      </View>

      <DecibelMeter onReading={handleDecibelReading} />

      <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.lg }]}>
        {currentQuestion?.text}
      </Text>

      {currentQuestion?.type === "text" && (
        <TextInput
          style={[
            styles.textInput,
            {
              backgroundColor: colors.surface,
              color: colors.text,
              borderColor: colors.border,
              borderRadius: radius.md,
            },
          ]}
          placeholder="Type your response..."
          placeholderTextColor={colors.textTertiary}
          value={answers[currentQuestion.id] || ""}
          onChangeText={(val) =>
            setAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }))
          }
          multiline
          textAlignVertical="top"
        />
      )}

      {currentQuestion?.type === "scale" && (
        <View style={styles.scaleContainer}>
          <Text style={[styles.scaleValue, { color: colors.primary }]}>{scaleValue}</Text>
          <View style={styles.scaleRow}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((num) => {
              const isActive = num === scaleValue;
              return (
                <TouchableOpacity
                  key={num}
                  style={[
                    styles.scaleBtn,
                    {
                      backgroundColor: isActive ? colors.primary : colors.surface,
                      borderColor: isActive ? colors.primary : colors.border,
                      borderRadius: radius.sm,
                    },
                  ]}
                  onPress={() => setScaleValue(num)}
                  accessibilityLabel={`Scale value ${num}`}
                  accessibilityRole="button"
                >
                  <Text
                    style={{
                      color: isActive ? colors.onPrimary : colors.text,
                      fontSize: 14,
                      fontWeight: "600",
                    }}
                  >
                    {num}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.scaleLabelRow}>
            <Text style={[typography.caption, { color: colors.textTertiary }]}>Low</Text>
            <Text style={[typography.caption, { color: colors.textTertiary }]}>High</Text>
          </View>
        </View>
      )}

      {currentQuestion?.type === "yesno" && (
        <View style={styles.yesnoRow}>
          {["Yes", "No"].map((opt) => {
            const isActive = answers[currentQuestion.id] === opt;
            return (
              <TouchableOpacity
                key={opt}
                style={[
                  styles.yesnoBtn,
                  {
                    backgroundColor: isActive ? colors.primary : colors.surface,
                    borderColor: isActive ? colors.primary : colors.border,
                    borderRadius: radius.md,
                  },
                ]}
                onPress={() =>
                  setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                }
                accessibilityLabel={opt}
                accessibilityRole="button"
              >
                <Ionicons
                  name={opt === "Yes" ? "checkmark-circle" : "close-circle"}
                  size={24}
                  color={isActive ? colors.onPrimary : colors.textSecondary}
                />
                <Text
                  style={{
                    color: isActive ? colors.onPrimary : colors.text,
                    fontSize: 16,
                    fontWeight: "600",
                    marginLeft: spacing.sm,
                  }}
                >
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <View style={{ marginTop: spacing.xl }}>
        <Button
          title={isLast ? "Finish & Get Report" : "Next"}
          onPress={handleNext}
          variant="primary"
          size="lg"
          fullWidth
          icon={isLast ? "checkmark" : "arrow-forward"}
          testID="button-session-next"
        />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 },
  progressBar: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 3 },
  textInput: {
    borderWidth: 1,
    padding: 14,
    fontSize: 16,
    minHeight: 120,
  },
  scaleContainer: { alignItems: "center", marginBottom: 16 },
  scaleValue: { fontSize: 48, fontWeight: "700", marginBottom: 16 },
  scaleRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  scaleBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scaleLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 6,
  },
  yesnoRow: { flexDirection: "row", gap: 12 },
  yesnoBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    borderWidth: 1,
  },
});
