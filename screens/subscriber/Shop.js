import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert } from "react-native";
import { artworksAPI, ordersAPI } from "../../api/client";
import { Screen, Rule, Label, BodyText, StatusBadge, PrimaryButton, EmptyState, LoadingScreen, WarmCard } from "../../components/ui";
import { colors, spacing } from "../../theme";

export default function SubscriberShop() {
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [purchasing, setPurchasing] = useState(null);

  const load = async () => {
    try {
      const { data } = await artworksAPI.list({ status: "available" });
      setArtworks(data.artworks);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleBuy = (artwork) => {
    Alert.alert(
      artwork.title,
      `Add to cart for $${artwork.price / 100}?`,
      [
        { text: "Not now" },
        {
          text: "Add to cart",
          onPress: async () => {
            setPurchasing(artwork.id);
            try {
              await ordersAPI.create({ artwork_id: artwork.id });
              Alert.alert("Nice!", "Your order is placed. The artist will be in touch soon.");
              load();
            } catch (e) {
              Alert.alert("Error", e?.response?.data?.error || "Could not place order");
            } finally {
              setPurchasing(null);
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
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} />}
      >
        <View style={{ paddingTop: spacing.lg, marginBottom: 6 }}>
          <Label>Available now</Label>
        </View>
        <BodyText italic size={14} style={{ color: colors.muted, marginBottom: spacing.lg }}>
          Extra pieces from artists you follow
        </BodyText>
        <Rule />

        {artworks.length === 0 && <EmptyState message="Nothing new right now." sub="Check back closer to drop day." />}

        {artworks.map((item) => (
          <View key={item.id}>
            <View style={{ paddingVertical: spacing.lg, flexDirection: "row", gap: spacing.md, alignItems: "center" }}>
              <View style={{ width: 64, height: 64, backgroundColor: colors.warm, borderRadius: 2, alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Text style={{ fontSize: 28 }}>🖼</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: "Georgia", fontSize: 17, color: colors.ink, marginBottom: 2 }}>{item.title}</Text>
                <BodyText italic size={13} style={{ color: colors.sepia, marginBottom: 2 }}>{item.medium}</BodyText>
                <Label>{item.artist_name} · {item.edition_size ? `${item.edition_sold}/${item.edition_size}` : "Open edition"}</Label>
              </View>
              <View style={{ alignItems: "flex-end", flexShrink: 0 }}>
                <Text style={{ fontFamily: "Georgia", fontSize: 20, color: colors.ink, marginBottom: 10 }}>${item.price / 100}</Text>
                <TouchableOpacity
                  onPress={() => handleBuy(item)}
                  disabled={purchasing === item.id}
                  style={{ backgroundColor: colors.ink, paddingVertical: 7, paddingHorizontal: 14, borderRadius: 2 }}
                >
                  <Label color={colors.paper}>{purchasing === item.id ? "..." : "Add to cart"}</Label>
                </TouchableOpacity>
              </View>
            </View>
            <Rule />
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}
