import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { colors, fonts, spacing, statusColors } from "../theme";

// ── Rule (hairline divider) ──────────────────────────────
export const Rule = ({ style }) => (
  <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.rule }, style]} />
);

// ── Label (small caps mono) ──────────────────────────────
export const Label = ({ children, style, color = colors.muted }) => (
  <Text style={[{ fontFamily: fonts.mono, fontSize: 9, letterSpacing: 2, textTransform: "uppercase", color }, style]}>
    {children}
  </Text>
);

// ── Display text ─────────────────────────────────────────
export const DisplayText = ({ children, size = 32, style }) => (
  <Text style={[{ fontFamily: fonts.display, fontSize: size, fontWeight: "300", color: colors.ink, letterSpacing: -0.5 }, style]}>
    {children}
  </Text>
);

// ── Body text ────────────────────────────────────────────
export const BodyText = ({ children, italic, size = 15, style, color = colors.ink }) => (
  <Text style={[{ fontFamily: fonts.body, fontSize: size, fontStyle: italic ? "italic" : "normal", color, lineHeight: size * 1.55 }, style]}>
    {children}
  </Text>
);

// ── Status dot + label ───────────────────────────────────
export const StatusBadge = ({ status }) => {
  const cfg = statusColors[status] || statusColors.processing;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: cfg.dot }} />
      <Label color={cfg.text}>{cfg.label}</Label>
    </View>
  );
};

// ── Primary button ───────────────────────────────────────
export const PrimaryButton = ({ onPress, label, loading, style }) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.75}
    style={[{
      backgroundColor: colors.ink,
      paddingVertical: 14,
      paddingHorizontal: 24,
      alignItems: "center",
      borderRadius: 2,
    }, style]}
  >
    {loading
      ? <ActivityIndicator color={colors.paper} size="small" />
      : <Label color={colors.paper}>{label}</Label>
    }
  </TouchableOpacity>
);

// ── Ghost button ─────────────────────────────────────────
export const GhostButton = ({ onPress, label, style }) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.6}
    style={[{
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.rule,
      paddingVertical: 12,
      paddingHorizontal: 20,
      alignItems: "center",
      borderRadius: 2,
    }, style]}
  >
    <Label>{label}</Label>
  </TouchableOpacity>
);

// ── Card ─────────────────────────────────────────────────
export const Card = ({ children, style }) => (
  <View style={[{
    backgroundColor: colors.white,
    borderRadius: 4,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.rule,
  }, style]}>
    {children}
  </View>
);

// ── Warm card (tinted) ───────────────────────────────────
export const WarmCard = ({ children, style }) => (
  <View style={[{
    backgroundColor: colors.warm,
    borderRadius: 4,
    padding: spacing.md,
  }, style]}>
    {children}
  </View>
);

// ── Text input ───────────────────────────────────────────
import { TextInput } from "react-native";
export const Input = React.forwardRef(({ label: labelText, style, ...props }, ref) => (
  <View style={{ marginBottom: spacing.md }}>
    {labelText && <Label style={{ marginBottom: 8 }}>{labelText}</Label>}
    <TextInput
      ref={ref}
      style={[{
        fontFamily: fonts.body,
        fontSize: 16,
        color: colors.ink,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.rule,
        paddingVertical: 10,
      }, style]}
      placeholderTextColor={colors.muted}
      {...props}
    />
  </View>
));

// ── Loading screen ───────────────────────────────────────
export const LoadingScreen = () => (
  <View style={{ flex: 1, backgroundColor: colors.paper, alignItems: "center", justifyContent: "center" }}>
    <ActivityIndicator color={colors.muted} />
  </View>
);

// ── Empty state ──────────────────────────────────────────
export const EmptyState = ({ message, sub }) => (
  <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl }}>
    <BodyText italic style={{ color: colors.muted, textAlign: "center", marginBottom: 8 }}>{message}</BodyText>
    {sub && <Label style={{ textAlign: "center" }}>{sub}</Label>}
  </View>
);

// ── Screen wrapper ───────────────────────────────────────
import { SafeAreaView } from "react-native-safe-area-context";
export const Screen = ({ children, style }) => (
  <SafeAreaView style={[{ flex: 1, backgroundColor: colors.paper }, style]}>
    {children}
  </SafeAreaView>
);
