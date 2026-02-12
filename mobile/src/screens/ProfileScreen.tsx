import { View, Text, StyleSheet, TouchableOpacity, Alert, Switch } from "react-native";
import { useAuth } from "../context/AuthContext";
import { useAppTheme } from "../theme";
import { api as apiClient } from "../api";
import { Ionicons } from "@expo/vector-icons";
import { ScreenWrapper, Card, Badge, Button } from "../components/ui";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { colors, spacing, typography, radius, shadows } = useAppTheme();

  const handleSubscribe = async () => {
    if (!user) return;
    try {
      await apiClient.subscribe(String(user.id));
      Alert.alert("Subscribed", "You are now a premium member.");
    } catch {
      Alert.alert("Error", "Subscription failed.");
    }
  };

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log Out", style: "destructive", onPress: logout },
    ]);
  };

  const isPremium = user?.subscriptionStatus === "premium";

  return (
    <ScreenWrapper scroll>
      <View style={styles.avatarSection}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={[styles.avatarText, { color: colors.onPrimary }]}>
            {user?.username?.charAt(0).toUpperCase() || "?"}
          </Text>
        </View>
        <Text style={[typography.h2, { color: colors.text, marginTop: spacing.md }]}>
          {user?.username}
        </Text>
        <Badge
          text={isPremium ? "Premium" : "Free Plan"}
          variant={isPremium ? "success" : "default"}
          size="md"
        />
      </View>

      <View style={{ gap: spacing.sm }}>
        {!isPremium && (
          <Card variant="outlined" style={{ marginBottom: spacing.xs }}>
            <TouchableOpacity
              style={styles.settingsRow}
              onPress={handleSubscribe}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Upgrade to Premium"
            >
              <View style={styles.rowLeft}>
                <Ionicons name="star-outline" size={20} color={colors.warning} />
                <Text style={[typography.body, { color: colors.text }]}>Upgrade to Premium</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          </Card>
        )}

        <Card variant="outlined">
          <TouchableOpacity
            style={styles.settingsRow}
            onPress={handleLogout}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Log Out"
          >
            <View style={styles.rowLeft}>
              <Ionicons name="log-out-outline" size={20} color={colors.danger} />
              <Text style={[typography.body, { color: colors.danger }]}>Log Out</Text>
            </View>
          </TouchableOpacity>
        </Card>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  avatarSection: { alignItems: "center", paddingVertical: 32, gap: 8 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { fontSize: 28, fontWeight: "700" },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
});
