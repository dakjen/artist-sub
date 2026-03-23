import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { useAuthStore } from "../store/authStore";
import { Screen, Input, PrimaryButton, Rule, Label, DisplayText, BodyText } from "../components/ui";
import { colors, spacing } from "../theme";

export default function AuthScreen() {
  const [mode, setMode] = useState("login"); // 'login' | 'register'
  const [role, setRole] = useState(null);    // 'artist' | 'subscriber'
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", handle: "" });

  const { login, register } = useAuthStore();

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (mode === "register" && !role) return Alert.alert("Pick a role first");
    if (!form.email || !form.password) return Alert.alert("Email and password required");
    setLoading(true);
    try {
      if (mode === "login") {
        await login(form.email, form.password);
      } else {
        await register({ ...form, role });
      }
    } catch (err) {
      Alert.alert("Error", err?.response?.data?.error || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  // Landing — pick role
  if (mode === "register" && !role) return (
    <Screen>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: spacing.lg }}>
        <View style={{ paddingTop: spacing.xl, marginBottom: spacing.xxl }}>
          <Label style={{ marginBottom: spacing.md }}>Welcome to</Label>
          <DisplayText size={52} style={{ lineHeight: 56 }}>Drop.</DisplayText>
          <BodyText italic style={{ color: colors.sepia, marginTop: spacing.sm }}>
            Fresh art, right to your door.
          </BodyText>
        </View>

        <Rule style={{ marginBottom: spacing.lg }} />
        <Label style={{ marginBottom: spacing.lg }}>I am...</Label>

        {[
          { r: "artist",     title: "An artist",    sub: "I want to share my work monthly" },
          { r: "subscriber", title: "A subscriber",  sub: "I want to collect art I love" },
        ].map(item => (
          <TouchableOpacity
            key={item.r}
            onPress={() => setRole(item.r)}
            activeOpacity={0.7}
            style={{
              paddingVertical: spacing.lg,
              borderBottomWidth: 1,
              borderBottomColor: colors.rule,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <View>
              <Text style={{ fontFamily: "Georgia", fontSize: 26, fontWeight: "400", color: colors.ink }}>{item.title}</Text>
              <BodyText italic size={13} style={{ color: colors.muted, marginTop: 2 }}>{item.sub}</BodyText>
            </View>
            <Text style={{ color: colors.rule, fontSize: 20 }}>→</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity onPress={() => setMode("login")} style={{ marginTop: spacing.xl }}>
          <BodyText italic style={{ color: colors.muted, textAlign: "center" }}>
            Already have an account? <Text style={{ color: colors.ink }}>Sign in</Text>
          </BodyText>
        </TouchableOpacity>
      </ScrollView>
    </Screen>
  );

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, padding: spacing.lg }}>
          <View style={{ paddingTop: spacing.xl, marginBottom: spacing.xxl }}>
            <TouchableOpacity onPress={() => { setMode("login"); setRole(null); }} style={{ marginBottom: spacing.lg }}>
              <Label>← Back</Label>
            </TouchableOpacity>
            <DisplayText size={40}>
              {mode === "login" ? "Welcome back." : role === "artist" ? "Join as an artist." : "Start collecting."}
            </DisplayText>
          </View>

          <Rule style={{ marginBottom: spacing.xl }} />

          {mode === "register" && (
            <>
              <Input label="Your name" value={form.name} onChangeText={set("name")} placeholder="Maya Chen" autoCapitalize="words" />
              {role === "artist" && (
                <Input label="Handle (optional)" value={form.handle} onChangeText={set("handle")} placeholder="@mayachen.art" autoCapitalize="none" />
              )}
            </>
          )}
          <Input label="Email" value={form.email} onChangeText={set("email")} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
          <Input label="Password" value={form.password} onChangeText={set("password")} placeholder="••••••••" secureTextEntry />

          <PrimaryButton
            onPress={handleSubmit}
            label={mode === "login" ? "Sign in" : "Create account"}
            loading={loading}
            style={{ marginTop: spacing.lg }}
          />

          <TouchableOpacity
            onPress={() => { setMode(mode === "login" ? "register" : "login"); setRole(null); }}
            style={{ marginTop: spacing.lg, alignItems: "center" }}
          >
            <BodyText italic style={{ color: colors.muted }}>
              {mode === "login" ? "New here? " : "Have an account? "}
              <Text style={{ color: colors.ink }}>
                {mode === "login" ? "Create an account" : "Sign in"}
              </Text>
            </BodyText>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
