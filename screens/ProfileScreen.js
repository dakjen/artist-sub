import React, { useState } from "react";
import { View, ScrollView, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { useAuthStore } from "../store/authStore";
import { Screen, Rule, Label, DisplayText, BodyText, Input, PrimaryButton, GhostButton } from "../components/ui";
import { colors, spacing } from "../theme";

export default function ProfileScreen() {
  const { user, updateProfile, logout } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name:                 user?.name || "",
    handle:               user?.handle || "",
    bio:                  user?.bio || "",
    phone:                user?.phone || "",
    shipping_name:        user?.shipping_name || "",
    shipping_line1:       user?.shipping_line1 || "",
    shipping_line2:       user?.shipping_line2 || "",
    shipping_city:        user?.shipping_city || "",
    shipping_state:       user?.shipping_state || "",
    shipping_postal_code: user?.shipping_postal_code || "",
    shipping_country:     user?.shipping_country || "US",
  });
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setLoading(true);
    try {
      await updateProfile(form);
      Alert.alert("Saved", "Your profile has been updated.");
    } catch (e) {
      Alert.alert("Error", e?.response?.data?.error || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Sign out", "Are you sure?", [
      { text: "Cancel" },
      { text: "Sign out", style: "destructive", onPress: logout },
    ]);
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
          <View style={{ paddingTop: spacing.lg, marginBottom: spacing.lg }}>
            <Label style={{ marginBottom: 8 }}>Your profile</Label>
            <DisplayText size={30}>{user?.name}</DisplayText>
            <Label style={{ marginTop: 4 }}>{user?.email}</Label>
          </View>
          <Rule style={{ marginBottom: spacing.xl }} />

          <Label style={{ marginBottom: spacing.md }}>Account</Label>
          <Input label="Name" value={form.name} onChangeText={set("name")} placeholder="Maya Chen" autoCapitalize="words" />
          {user?.role === "artist" && (
            <>
              <Input label="Handle" value={form.handle} onChangeText={set("handle")} placeholder="@mayachen.art" autoCapitalize="none" />
              <Input label="Bio" value={form.bio} onChangeText={set("bio")} placeholder="A short description of your work" multiline />
            </>
          )}
          {user?.role === "subscriber" && (
            <Input label="Phone" value={form.phone} onChangeText={set("phone")} placeholder="+1 555 000 0000" keyboardType="phone-pad" />
          )}

          {user?.role === "subscriber" && (
            <>
              <Rule style={{ marginVertical: spacing.lg }} />
              <Label style={{ marginBottom: spacing.md }}>Shipping address</Label>
              <Input label="Name on package" value={form.shipping_name} onChangeText={set("shipping_name")} placeholder="Maya Chen" autoCapitalize="words" />
              <Input label="Street address" value={form.shipping_line1} onChangeText={set("shipping_line1")} placeholder="123 Main Street" />
              <Input label="Apt, suite, etc." value={form.shipping_line2} onChangeText={set("shipping_line2")} placeholder="Apt 4B" />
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
            </>
          )}

          <PrimaryButton onPress={handleSave} label="Save changes" loading={loading} style={{ marginTop: spacing.lg }} />
          <Rule style={{ marginVertical: spacing.lg }} />
          <GhostButton onPress={handleLogout} label="Sign out" />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
