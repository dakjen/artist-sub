import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Modal, Linking } from "react-native";
import { ordersAPI } from "../../api/client";
import { Screen, Rule, Label, BodyText, StatusBadge, GhostButton, EmptyState, LoadingScreen } from "../../components/ui";
import { colors, spacing } from "../../theme";
import { format } from "date-fns";

function OrderDetail({ order, visible, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!order?.id) return;
    setLoading(true);
    ordersAPI.get(order.id)
      .then(({ data }) => setDetail(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [order?.id]);

  if (!order) return null;

  const eventLabels = {
    processing: "Order placed",
    shipped:    "Shipped",
    delivered:  "Delivered",
    cancelled:  "Cancelled",
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xxl }}>
        <Label style={{ marginBottom: spacing.md }}>Order No. {order.id?.slice(0, 8)}</Label>
        <Rule style={{ marginBottom: spacing.lg }} />

        {/* Artwork */}
        <View style={{ flexDirection: "row", gap: spacing.md, marginBottom: spacing.lg }}>
          <View style={{ width: 72, height: 72, backgroundColor: colors.warm, borderRadius: 2, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 32 }}>🖼</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: "Georgia", fontSize: 18, color: colors.ink, marginBottom: 4 }}>
              {order.artwork_title || "Monthly drop"}
            </Text>
            <BodyText italic size={13} style={{ color: colors.sepia, marginBottom: 8 }}>by {order.artist_name}</BodyText>
            <StatusBadge status={order.status} />
          </View>
        </View>
        <Rule style={{ marginBottom: spacing.lg }} />

        {/* Tracking */}
        {order.tracking_number && (
          <>
            <Label style={{ marginBottom: 8 }}>Tracking</Label>
            <BodyText style={{ marginBottom: 4 }}>{order.tracking_number}</BodyText>
            {order.tracking_url && (
              <TouchableOpacity onPress={() => Linking.openURL(order.tracking_url)}>
                <Label color={colors.blue}>Track package →</Label>
              </TouchableOpacity>
            )}
            <Rule style={{ marginVertical: spacing.lg }} />
          </>
        )}

        {/* Event timeline */}
        <Label style={{ marginBottom: spacing.md }}>Timeline</Label>
        {detail?.events?.map((evt, i) => (
          <View key={evt.id} style={{ flexDirection: "row", gap: spacing.md, marginBottom: spacing.md }}>
            <View style={{ alignItems: "center", width: 20 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: i === 0 ? colors.ink : colors.rule, marginTop: 4 }} />
              {i < (detail.events.length - 1) && <View style={{ width: 1, flex: 1, backgroundColor: colors.rule, marginTop: 4 }} />}
            </View>
            <View style={{ flex: 1, paddingBottom: spacing.sm }}>
              <Label color={i === 0 ? colors.ink : colors.muted}>{eventLabels[evt.status] || evt.status}</Label>
              {evt.note && <BodyText italic size={13} style={{ color: colors.sepia, marginTop: 3 }}>{evt.note}</BodyText>}
              <Label style={{ marginTop: 4 }}>{format(new Date(evt.created_at), "d MMM yyyy · h:mm a")}</Label>
            </View>
          </View>
        ))}

        <GhostButton onPress={onClose} label="Close" style={{ marginTop: spacing.xl, marginBottom: spacing.xxl }} />
      </ScrollView>
    </Modal>
  );
}

export default function SubscriberOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = async () => {
    try {
      const { data } = await ordersAPI.list();
      setOrders(data.orders);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <LoadingScreen />;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} />}
      >
        <View style={{ paddingTop: spacing.lg, marginBottom: spacing.lg }}>
          <Label>Order history</Label>
        </View>
        <Rule />

        {orders.length === 0 && <EmptyState message="No orders yet." sub="Your monthly drops will show up here." />}

        {orders.map((order) => (
          <TouchableOpacity key={order.id} onPress={() => setSelected(order)} activeOpacity={0.8}>
            <View style={{ paddingVertical: spacing.lg, flexDirection: "row", gap: spacing.md }}>
              <View style={{ width: 64, height: 64, backgroundColor: colors.warm, borderRadius: 2, alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Text style={{ fontSize: 28 }}>🖼</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 2 }}>
                  <Text style={{ fontFamily: "Georgia", fontSize: 16, color: colors.ink, flex: 1, marginRight: 8 }}>
                    {order.artwork_title || "Monthly drop"}
                  </Text>
                  <Text style={{ fontFamily: "Georgia", fontSize: 16, color: colors.ink }}>${order.amount / 100}</Text>
                </View>
                <BodyText italic size={13} style={{ color: colors.sepia, marginBottom: 8 }}>
                  by {order.artist_name} · {format(new Date(order.created_at), "d MMM yyyy")}
                </BodyText>
                <StatusBadge status={order.status} />
                {order.status === "processing" && (
                  <BodyText italic size={12} style={{ color: colors.muted, marginTop: 8 }}>
                    {order.artist_name?.split(" ")[0]} is working on this — it'll ship soon!
                  </BodyText>
                )}
              </View>
            </View>
            <Rule />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <OrderDetail order={selected} visible={!!selected} onClose={() => setSelected(null)} />
    </Screen>
  );
}
