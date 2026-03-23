import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Modal, Alert } from "react-native";
import { ordersAPI } from "../../api/client";
import { Screen, Rule, Label, DisplayText, BodyText, StatusBadge, PrimaryButton, GhostButton, WarmCard, EmptyState, LoadingScreen, Input } from "../../components/ui";
import { colors, spacing } from "../../theme";
import { format } from "date-fns";

const STATUS_FLOW = ["processing", "shipped", "delivered"];

function UpdateStatusModal({ order, visible, onClose, onUpdated }) {
  const [status, setStatus] = useState(order?.status);
  const [note, setNote] = useState("");
  const [tracking, setTracking] = useState(order?.tracking_number || "");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      await ordersAPI.updateStatus(order.id, { status, note, tracking_number: tracking });
      onUpdated();
      onClose();
    } catch (e) {
      Alert.alert("Error", e?.response?.data?.error || "Could not update order");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={{ flex: 1, backgroundColor: colors.paper, padding: spacing.lg, paddingTop: spacing.xxl }}>
        <Label style={{ marginBottom: spacing.md }}>Update order {order?.id?.slice(0, 8)}</Label>
        <Rule style={{ marginBottom: spacing.lg }} />

        <Label style={{ marginBottom: spacing.sm }}>Status</Label>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.lg }}>
          {STATUS_FLOW.map(s => (
            <TouchableOpacity
              key={s}
              onPress={() => setStatus(s)}
              style={{
                flex: 1, paddingVertical: 10, borderRadius: 2,
                backgroundColor: status === s ? colors.ink : colors.warm,
                alignItems: "center",
              }}
            >
              <Label color={status === s ? colors.paper : colors.muted}>
                {s === "processing" ? "Getting ready" : s === "shipped" ? "On its way" : "Delivered"}
              </Label>
            </TouchableOpacity>
          ))}
        </View>

        {status === "shipped" && (
          <Input label="Tracking number (optional)" value={tracking} onChangeText={setTracking} placeholder="1Z999AA10123456784" />
        )}

        <Input label="Note (optional)" value={note} onChangeText={setNote} placeholder="Shipped with care — enjoy!" />

        <PrimaryButton onPress={submit} label="Save update" loading={loading} style={{ marginTop: spacing.md }} />
        <GhostButton onPress={onClose} label="Cancel" style={{ marginTop: spacing.sm }} />
      </View>
    </Modal>
  );
}

export default function ArtistOrders() {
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
          <Label>Recent orders</Label>
        </View>
        <Rule />

        {orders.length === 0 && <EmptyState message="No orders yet." sub="They'll show up here once people start subscribing." />}

        {orders.map((order) => (
          <TouchableOpacity key={order.id} onPress={() => setSelected(order)} activeOpacity={0.8}>
            <View style={{ paddingVertical: spacing.lg, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1, marginRight: spacing.md }}>
                <Text style={{ fontFamily: "Georgia", fontSize: 18, fontWeight: "400", color: colors.ink, marginBottom: 4 }}>
                  {order.subscriber_name}
                </Text>
                <BodyText italic size={13} style={{ color: colors.sepia, marginBottom: 8 }}>
                  {order.artwork_title || "Subscription drop"}
                </BodyText>
                <StatusBadge status={order.status} />
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontFamily: "Georgia", fontSize: 20, color: colors.ink }}>${order.amount / 100}</Text>
                <Label style={{ marginTop: 4 }}>{format(new Date(order.created_at), "d MMM yyyy")}</Label>
                <Label style={{ marginTop: 2 }}>No. {order.id.slice(0, 6)}</Label>
              </View>
            </View>
            <Rule />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {selected && (
        <UpdateStatusModal
          order={selected}
          visible={!!selected}
          onClose={() => setSelected(null)}
          onUpdated={() => { load(); setSelected(null); }}
        />
      )}
    </Screen>
  );
}
