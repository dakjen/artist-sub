import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, RefreshControl, StyleSheet } from "react-native";
import { subsAPI } from "../../api/client";
import { useAuthStore } from "../../store/authStore";
import { Screen, Rule, Label, BodyText, WarmCard, Input, PrimaryButton, GhostButton, LoadingScreen } from "../../components/ui";
import { colors, spacing } from "../../theme";

// ── Fee constants ─────────────────────────────────────────────────────────
const STRIPE_PCT   = 0.029;   // 2.9%
const STRIPE_FIXED = 0.30;    // $0.30
const PLATFORM_PCT = 0.05;    // 5%

function calcBreakdown(priceStr) {
  const gross = parseFloat(priceStr);
  if (!priceStr || isNaN(gross) || gross <= 0) return null;

  const stripeFee    = gross * STRIPE_PCT + STRIPE_FIXED;
  const platformFee  = gross * PLATFORM_PCT;
  const net          = gross - stripeFee - platformFee;

  return {
    gross,
    stripeFee:   Math.round(stripeFee   * 100) / 100,
    platformFee: Math.round(platformFee * 100) / 100,
    net:         Math.round(net         * 100) / 100,
  };
}

// ── Fee Breakdown component ───────────────────────────────────────────────
function FeeBreakdown({ priceStr, tier }) {
  const b = calcBreakdown(priceStr);
  if (!b) return null;

  const rows = [
    { label: "Subscriber pays",  value: b.gross,       bold: false, color: colors.ink   },
    { label: "Stripe (2.9% + $0.30)", value: -b.stripeFee,  bold: false, color: colors.muted },
    { label: "Platform fee (5%)", value: -b.platformFee, bold: false, color: colors.muted },
  ];

  return (
    <View style={styles.breakdown}>
      <Label style={{ marginBottom: 12 }}>Your payout breakdown</Label>

      {rows.map((row) => (
        <View key={row.label} style={styles.breakdownRow}>
          <BodyText size={13} style={{ color: row.color }}>{row.label}</BodyText>
          <BodyText size={13} style={{ color: row.color }}>
            {row.value < 0 ? "−" : ""}${Math.abs(row.value).toFixed(2)}
          </BodyText>
        </View>
      ))}

      <View style={styles.breakdownDivider} />

      <View style={styles.breakdownRow}>
        <Text style={styles.netLabel}>You receive</Text>
        <Text style={[styles.netLabel, b.net < 0 && { color: colors.red }]}>
          ${b.net.toFixed(2)}<Text style={{ fontSize: 12, fontWeight: "400", color: colors.muted }}>/mo per subscriber</Text>
        </Text>
      </View>

      {tier === "charity" && b.net > 0 && (
        <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.rule }}>
          <BodyText size={12} italic style={{ color: colors.muted }}>
            ♥ With {Math.ceil(b.gross / (b.gross * 2 - b.stripeFee * 2 - b.platformFee * 2))} charity subscribers, you'd cover 1 free spot and still earn ${(b.net).toFixed(2)}/mo net per paying subscriber.
          </BodyText>
        </View>
      )}

      {b.net < 0 && (
        <BodyText size={12} italic style={{ color: colors.red, marginTop: 8 }}>
          This price is too low — fees exceed the subscription cost.
        </BodyText>
      )}
    </View>
  );
}

// ── Tier metadata ─────────────────────────────────────────────────────────
const TIER_INFO = {
  regular: {
    title: "Regular",
    description: "Your standard monthly price. What most subscribers will pay.",
    placeholder: "e.g. 18",
  },
  charity: {
    title: "Charity tier",
    description: "A higher price for subscribers who want to sponsor someone on the free waitlist. Each charity subscriber automatically activates one free spot.",
    placeholder: "e.g. 35",
  },
  free: {
    title: "Free waitlist",
    description: "People can sign up to receive your work for free. They're matched automatically when a charity subscriber joins.",
    placeholder: null,
  },
};

// ── Plan Card ─────────────────────────────────────────────────────────────
function PlanCard({ tier, plan, onSave }) {
  const info        = TIER_INFO[tier];
  const isFree      = tier === "free";
  const [editing, setEditing]         = useState(false);
  const [price, setPrice]             = useState(plan ? String(plan.price / 100) : "");
  const [description, setDescription] = useState(plan?.description || "");
  const [loading, setLoading]         = useState(false);

  const handleSave = async () => {
    if (!isFree && !price) return Alert.alert("Please enter a price");
    if (!isFree) {
      const b = calcBreakdown(price);
      if (b && b.net < 0) return Alert.alert("Price too low", "This price doesn't cover the fees. Please set a higher price.");
    }
    setLoading(true);
    try {
      await subsAPI.upsertPlan({
        tier,
        price: isFree ? 0 : Math.round(parseFloat(price) * 100),
        description,
      });
      setEditing(false);
      onSave();
    } catch (e) {
      Alert.alert("Error", e?.response?.data?.error || "Could not save plan");
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async () => {
    if (!plan) { setEditing(true); return; }
    setLoading(true);
    try {
      await subsAPI.updatePlan(tier, { active: !plan.active });
      onSave();
    } catch (e) {
      Alert.alert("Error", "Could not update plan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <WarmCard style={{ marginBottom: spacing.md }}>
      {/* Header */}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: "Georgia", fontSize: 18, color: colors.ink, marginBottom: 4 }}>{info.title}</Text>
          <BodyText italic size={13} style={{ color: colors.muted }}>{info.description}</BodyText>
        </View>
        {plan && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginLeft: 12 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: plan.active ? colors.green : colors.muted }} />
            <Label color={plan.active ? colors.green : colors.muted}>{plan.active ? "On" : "Off"}</Label>
          </View>
        )}
      </View>

      {/* Saved state */}
      {plan && !editing && (
        <View style={{ marginTop: 10 }}>
          {!isFree && (
            <>
              <Text style={{ fontFamily: "Georgia", fontSize: 28, color: colors.ink, marginBottom: 2 }}>
                ${plan.price / 100}
                <Text style={{ fontSize: 14, color: colors.muted }}>/mo</Text>
              </Text>
              {/* Show compact breakdown when saved */}
              <View style={{ flexDirection: "row", gap: spacing.xl, marginTop: 6, marginBottom: 10 }}>
                {(() => {
                  const b = calcBreakdown(String(plan.price / 100));
                  if (!b) return null;
                  return (
                    <>
                      <View>
                        <Label style={{ marginBottom: 2 }}>Stripe fee</Label>
                        <BodyText size={13} style={{ color: colors.muted }}>−${b.stripeFee.toFixed(2)}</BodyText>
                      </View>
                      <View>
                        <Label style={{ marginBottom: 2 }}>Platform fee</Label>
                        <BodyText size={13} style={{ color: colors.muted }}>−${b.platformFee.toFixed(2)}</BodyText>
                      </View>
                      <View>
                        <Label style={{ marginBottom: 2 }}>You receive</Label>
                        <Text style={{ fontFamily: "Georgia", fontSize: 15, color: colors.green }}>${b.net.toFixed(2)}</Text>
                      </View>
                    </>
                  );
                })()}
              </View>
            </>
          )}
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <TouchableOpacity onPress={() => setEditing(true)} style={styles.ghostBtn}>
              <Label>Edit</Label>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleToggle} style={styles.ghostBtn}>
              <Label>{plan.active ? "Disable" : "Enable"}</Label>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Edit / create state */}
      {(!plan || editing) && (
        <View style={{ marginTop: 12 }}>
          {!isFree && (
            <>
              <Input
                label="Monthly price ($)"
                value={price}
                onChangeText={setPrice}
                placeholder={info.placeholder}
                keyboardType="decimal-pad"
              />
              {/* Live breakdown */}
              <FeeBreakdown priceStr={price} tier={tier} />
            </>
          )}
          <Input
            label="Description (optional)"
            value={description}
            onChangeText={setDescription}
            placeholder="e.g. One original print per month"
          />
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <PrimaryButton onPress={handleSave} label={plan ? "Save" : "Enable"} loading={loading} style={{ flex: 1 }} />
            {editing && <GhostButton onPress={() => setEditing(false)} label="Cancel" style={{ flex: 1 }} />}
          </View>
        </View>
      )}
    </WarmCard>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────
export default function ArtistPlans() {
  const { user } = useAuthStore();
  const [plans, setPlans]       = useState({});
  const [waitlist, setWaitlist] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadPlans = async () => {
    if (!user?.id) return;
    try {
      const { data } = await subsAPI.plans(user.id);
      const byTier = {};
      data.plans.forEach((p) => { byTier[p.tier] = p; });
      setPlans(byTier);
    } catch (e) { console.error(e); }
  };

  const loadWaitlist = async () => {
    try {
      const { data } = await subsAPI.waitlist();
      setWaitlist(data.waitlist);
    } catch (e) { console.error(e); }
  };

  const load = async () => {
    await Promise.all([loadPlans(), loadWaitlist()]);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { load(); }, []);

  const handleSave = () => load();

  if (loading) return <LoadingScreen />;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} />}
      >
        <View style={{ paddingTop: spacing.lg, marginBottom: spacing.lg }}>
          <Label style={{ marginBottom: 8 }}>Subscription tiers</Label>
          <Text style={{ fontFamily: "Georgia", fontSize: 26, color: colors.ink, marginBottom: 6 }}>Set your prices</Text>
          <BodyText italic size={13} style={{ color: colors.muted }}>
            You need at least a regular tier to start accepting subscribers.
          </BodyText>
        </View>
        <Rule style={{ marginBottom: spacing.lg }} />

        {["regular", "charity", "free"].map((tier) => (
          <PlanCard key={tier} tier={tier} plan={plans[tier] || null} onSave={handleSave} />
        ))}

        {/* Waitlist */}
        {plans.free?.active && (
          <>
            <Rule style={{ marginVertical: spacing.lg }} />
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: spacing.md }}>
              <Label>Free waitlist</Label>
              <Label>{waitlist.length} waiting</Label>
            </View>
            {waitlist.length === 0 ? (
              <BodyText italic size={13} style={{ color: colors.muted }}>
                Nobody on the waitlist yet. They'll appear here and be matched automatically when a charity subscriber joins.
              </BodyText>
            ) : (
              waitlist.map((person, i) => (
                <View key={person.id}>
                  <View style={{ paddingVertical: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Text style={{ fontFamily: "Georgia", fontSize: 16, color: colors.ink }}>{person.name}</Text>
                    <Label>#{i + 1} in line</Label>
                  </View>
                  <Rule />
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  breakdown: {
    backgroundColor: colors.paper,
    borderRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.rule,
    padding: spacing.md,
    marginBottom: spacing.md,
    marginTop: 4,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  breakdownDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.rule,
    marginVertical: 10,
  },
  netLabel: {
    fontFamily: "Georgia",
    fontSize: 17,
    color: colors.green,
    fontWeight: "400",
  },
  ghostBtn: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.rule,
    borderRadius: 2,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
});
