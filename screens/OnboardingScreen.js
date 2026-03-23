import React, { useState } from "react";
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { useAuthStore } from "../store/authStore";
import { Screen, Rule, Label, DisplayText, BodyText, Input, PrimaryButton } from "../components/ui";
import { colors, spacing } from "../theme";

export default function OnboardingScreen() {
  const { updateProfile, user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    phone: "",
    shipping_name: user?.name || "",
    shipping_line1: "",
    shipping_line2: "",
    shipping_city: "",
    shipping_state: "",
    shipping_postal_code: "",
    shipping_country: "US",
  });
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.shipping_line1 || !form.shipping_city || !form.shipping_postal_code) {
      return Alert.alert("Please fill in your address so artists know where to ship.");
    }
    setLoading(true);
    try {
      await updateProfile(form);
    } catch (e) {
      Alert.alert("Error", e?.response?.data?.error || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
          <View style={{ paddingTop: spacing.xl, marginBottom: spacing.lg }}>
            <Label style={{ marginBottom: 10 }}>One last thing</Label>
            <DisplayText size={36}>Where should we send your art?</DisplayText>
            <BodyText italic size={14} style={{ color: colors.muted, marginTop: spacing.sm }}>
              Artists need your address to ship your monthly drop. You can update this any time.
            </BodyText>
          </View>

          <Rule style={{ marginBottom: spacing.xl }} />

          <Input label="Full name (on package)" value={form.shipping_name} onChangeText={set("shipping_name")} placeholder="Maya Chen" autoCapitalize="words" />
          <Input label="Phone number" value={form.phone} onChangeText={set("phone")} placeholder="+1 555 000 0000" keyboardType="phone-pad" />

          <View style={{ height: spacing.sm }} />
          <Label style={{ marginBottom: spacing.md }}>Shipping address</Label>

          <Input label="Street address" value={form.shipping_line1} onChangeText={set("shipping_line1")} placeholder="123 Main Street" autoCapitalize="words" />
          <Input label="Apt, suite, etc. (optional)" value={form.shipping_line2} onChangeText={set("shipping_line2")} placeholder="Apt 4B" autoCapitalize="words" />
          <Input label="City" value={form.shipping_city} onChangeText={set("shipping_city")} placeholder="New York" autoCapitalize="words" />

          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Input label="State" value={form.shipping_state} onChangeText={set("shipping_state")} placeholder="NY" autoCapitalize="characters" />
            </View>
            <View style={{ flex: 1 }}>
              <Input label="ZIP code" value={form.shipping_postal_code} onChangeText={set("shipping_postal_code")} placeholder="10001" keyboardType="number-pad" />
            </View>
          </View>
          <Input label="Country" value={form.shipping_country} onChangeText={set("shipping_country")} placeholder="US" autoCapitalize="characters" />

          <PrimaryButton
            onPress={handleSubmit}
            label="Save and continue"
            loading={loading}
            style={{ marginTop: spacing.lg }}
          />

          <BodyText italic size={12} style={{ color: colors.muted, textAlign: "center", marginTop: spacing.md }}>
            Your address is only shared with artists you subscribe to.
          </BodyText>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
