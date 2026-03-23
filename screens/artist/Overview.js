import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, RefreshControl } from "react-native";
import { artworksAPI } from "../../api/client";
import { useAuthStore } from "../../store/authStore";
import { Screen, Rule, Label, DisplayText, BodyText, WarmCard, LoadingScreen } from "../../components/ui";
import { colors, spacing } from "../../theme";

export default function ArtistOverview() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const { data } = await artworksAPI.stats();
      setStats(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <LoadingScreen />;

  const pctChange = stats?.revenue?.lastMonth
    ? (((stats.revenue.thisMonth - stats.revenue.lastMonth) / stats.revenue.lastMonth) * 100).toFixed(1)
    : null;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} />}
      >
        {/* Header */}
        <View style={{ paddingTop: spacing.lg, marginBottom: spacing.lg }}>
          <Label style={{ marginBottom: 8 }}>Your artist account</Label>
          <DisplayText size={34}>{user?.name}</DisplayText>
          {user?.bio && <BodyText italic size={13} style={{ color: colors.muted, marginTop: 4 }}>{user.bio}</BodyText>}
        </View>
        <Rule style={{ marginBottom: spacing.lg }} />

        {/* Revenue hero */}
        <View style={{ marginBottom: spacing.lg }}>
          <Label style={{ marginBottom: 10 }}>Earned this month</Label>
          <DisplayText size={52} style={{ lineHeight: 56 }}>
            ${(stats?.revenue?.thisMonth / 100 || 0).toLocaleString()}
          </DisplayText>
          {pctChange && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 }}>
              <Label color={Number(pctChange) >= 0 ? colors.green : colors.red}>
                {Number(pctChange) >= 0 ? "↑" : "↓"} {Math.abs(pctChange)}%
              </Label>
              <BodyText italic size={13} style={{ color: colors.muted }}>
                vs. last month (${(stats.revenue.lastMonth / 100).toLocaleString()})
              </BodyText>
            </View>
          )}
        </View>
        <Rule style={{ marginBottom: spacing.lg }} />

        {/* Stats row */}
        <View style={{ flexDirection: "row", borderLeftWidth: 1, borderLeftColor: colors.rule, marginBottom: spacing.lg }}>
          {[
            { label: "Subscribers", val: stats?.subscribers ?? 0 },
            { label: "Getting ready", val: stats?.orders?.pending ?? 0 },
            { label: "Shipped", val: stats?.orders?.shipped ?? 0 },
          ].map((s) => (
            <View key={s.label} style={{ flex: 1, paddingHorizontal: spacing.md, borderRightWidth: 1, borderRightColor: colors.rule }}>
              <DisplayText size={40}>{s.val}</DisplayText>
              <Label style={{ marginTop: 4 }}>{s.label}</Label>
            </View>
          ))}
        </View>
        <Rule style={{ marginBottom: spacing.lg }} />

        {/* All time */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: spacing.lg }}>
          <Label>All-time earnings</Label>
          <DisplayText size={24}>${(stats?.revenue?.total / 100 || 0).toLocaleString()}</DisplayText>
        </View>
        <Rule style={{ marginBottom: spacing.lg }} />

        {/* Next drop */}
        <WarmCard>
          <Label style={{ marginBottom: 12 }}>Your next drop</Label>
          <DisplayText size={26} style={{ marginBottom: 6 }}>1 April 2026</DisplayText>
          <BodyText italic size={13} style={{ color: colors.muted }}>
            {stats?.subscribers ?? 0} people are excited for this one
          </BodyText>
        </WarmCard>
      </ScrollView>
    </Screen>
  );
}
