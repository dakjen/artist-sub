import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, RefreshControl } from "react-native";
import { subsAPI, artworksAPI } from "../../api/client";
import { Screen, Rule, Label, BodyText, DisplayText, WarmCard, GhostButton, EmptyState, LoadingScreen } from "../../components/ui";
import { colors, spacing } from "../../theme";
import { format } from "date-fns";

const TIER_LABELS = {
  regular:  { label: "Regular",       color: colors.ink },
  charity:  { label: "Charity tier ♥", color: colors.red },
  free:     { label: "Free (sponsored)", color: colors.green },
};

export default function SubscriberSubscriptions() {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const { data } = await subsAPI.list();
      setSubs(data.subscriptions);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCancel = (sub) => {
    const isCharity = sub.plan_tier === "charity";
    Alert.alert(
      "Cancel subscription?",
      isCharity
        ? "Cancelling your charity subscription will also remove the free spot you were sponsoring."
        : "You'll stop receiving monthly drops from this artist.",
      [
        { text: "Keep it" },
        {
          text: "Cancel subscription",
          style: "destructive",
          onPress: async () => {
            try {
              await subsAPI.cancel(sub.id);
              load();
            } catch (e) {
              Alert.alert("Error", "Could not cancel subscription");
            }
          },
        },
      ]
    );
  };

  if (loading) return <LoadingScreen />;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} />}
      >
        <View style={{ paddingTop: spacing.lg, marginBottom: spacing.lg }}>
          <Label>Your subscriptions</Label>
        </View>
        <Rule />

        {subs.length === 0 && (
          <EmptyState
            message="No active subscriptions."
            sub="Browse artists in the Shop tab to find someone to subscribe to."
          />
        )}

        {subs.map((sub) => {
          const tier = TIER_LABELS[sub.plan_tier] || TIER_LABELS.regular;
          const isWaitlisted = sub.status === "waitlisted";

          return (
            <View key={sub.id}>
              <View style={{ paddingVertical: spacing.lg }}>
                {/* Artist name + tier */}
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                  <Text style={{ fontFamily: "Georgia", fontSize: 22, color: colors.ink, flex: 1 }}>{sub.artist_name}</Text>
                  <Label color={tier.color}>{tier.label}</Label>
                </View>

                {sub.artist_bio && (
                  <BodyText italic size={13} style={{ color: colors.muted, marginBottom: 10 }}>{sub.artist_bio}</BodyText>
                )}

                {/* Status */}
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: isWaitlisted ? colors.amber : colors.green }} />
                  <Label color={isWaitlisted ? colors.amber : colors.green}>
                    {isWaitlisted ? "On the waitlist" : "Active"}
                  </Label>
                </View>

                {isWaitlisted && (
                  <WarmCard style={{ marginBottom: 12 }}>
                    <BodyText italic size={13} style={{ color: colors.muted }}>
                      You're on the free waitlist. You'll be activated automatically when a charity subscriber joins.
                    </BodyText>
                  </WarmCard>
                )}

                {/* Charity match info */}
                {sub.plan_tier === "charity" && sub.charity_match_id && (
                  <WarmCard style={{ marginBottom: 12 }}>
                    <Label color={colors.green} style={{ marginBottom: 4 }}>Someone's getting art because of you ♥</Label>
                    <BodyText italic size={13} style={{ color: colors.muted }}>
                      Your charity subscription is actively sponsoring a free subscriber.
                    </BodyText>
                  </WarmCard>
                )}

                {sub.plan_tier === "charity" && !sub.charity_match_id && (
                  <WarmCard style={{ marginBottom: 12 }}>
                    <BodyText italic size={13} style={{ color: colors.muted }}>
                      Nobody on the waitlist yet — your payment goes to the artist until someone joins the free waitlist.
                    </BodyText>
                  </WarmCard>
                )}

                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={{ fontFamily: "Georgia", fontSize: 20, color: colors.ink }}>
                    ${sub.plan_price / 100}
                    <Text style={{ fontSize: 13, color: colors.muted }}>/mo</Text>
                  </Text>
                  <Label>Since {format(new Date(sub.created_at), "MMM yyyy")}</Label>
                </View>

                <GhostButton
                  onPress={() => handleCancel(sub)}
                  label="Cancel subscription"
                  style={{ marginTop: spacing.md }}
                />
              </View>
              <Rule />
            </View>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
