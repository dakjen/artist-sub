import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { notifsAPI } from "../api/client";
import { Screen, Rule, Label, BodyText, GhostButton, EmptyState, LoadingScreen } from "../components/ui";
import { colors, spacing } from "../theme";
import { formatDistanceToNow } from "date-fns";

const TYPE_ICONS = {
  order_status:     "📦",
  drop_created:     "🎨",
  charity_match:    "♥",
  charity_cancelled:"—",
};

export default function NotificationsScreen() {
  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const { data } = await notifsAPI.list();
      setNotifs(data.notifications);
      setUnread(data.unread);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleRead = async (id) => {
    await notifsAPI.read(id);
    setNotifs((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
    setUnread((u) => Math.max(0, u - 1));
  };

  const handleReadAll = async () => {
    await notifsAPI.readAll();
    setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnread(0);
  };

  if (loading) return <LoadingScreen />;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} />}
      >
        <View style={{ paddingTop: spacing.lg, flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: spacing.lg }}>
          <View>
            <Label style={{ marginBottom: 4 }}>Notifications</Label>
            {unread > 0 && <Label color={colors.ink}>{unread} unread</Label>}
          </View>
          {unread > 0 && (
            <TouchableOpacity onPress={handleReadAll}>
              <Label>Mark all read</Label>
            </TouchableOpacity>
          )}
        </View>
        <Rule />

        {notifs.length === 0 && <EmptyState message="Nothing here yet." sub="Updates about your orders and drops will show up here." />}

        {notifs.map((n) => (
          <TouchableOpacity
            key={n.id}
            onPress={() => !n.read && handleRead(n.id)}
            activeOpacity={0.8}
          >
            <View style={{
              paddingVertical: spacing.lg,
              flexDirection: "row",
              gap: spacing.md,
              opacity: n.read ? 0.55 : 1,
            }}>
              <Text style={{ fontSize: 20, marginTop: 2 }}>{TYPE_ICONS[n.type] || "•"}</Text>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <Text style={{ fontFamily: "Georgia", fontSize: 15, color: colors.ink, flex: 1 }}>{n.title}</Text>
                  {!n.read && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.ink }} />}
                </View>
                <BodyText size={13} style={{ color: colors.sepia, marginBottom: 6 }}>{n.body}</BodyText>
                <Label>{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</Label>
              </View>
            </View>
            <Rule />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </Screen>
  );
}
