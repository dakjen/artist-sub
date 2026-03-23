import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, RefreshControl } from "react-native";
import { artworksAPI, subsAPI } from "../../api/client";
import { Screen, Rule, Label, BodyText, DisplayText, WarmCard, PrimaryButton, StatusBadge, LoadingScreen, EmptyState } from "../../components/ui";
import { colors, spacing } from "../../theme";

export default function ArtistDrop() {
  const [artworks, setArtworks] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [result, setResult] = useState(null);

  const load = async () => {
    try {
      const { data } = await artworksAPI.list({ status: "available" });
      setArtworks(data.artworks);
      // Pre-select if one is already marked as the drop
      const current = data.artworks.find((a) => a.is_drop);
      if (current) setSelected(current.id);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSendDrop = () => {
    if (!selected) return Alert.alert("Pick a piece first");
    const artwork = artworks.find((a) => a.id === selected);
    Alert.alert(
      "Send this month's drop?",
      `"${artwork?.title}" will be sent to all active subscribers. This creates one order per person.`,
      [
        { text: "Cancel" },
        {
          text: "Send drop",
          onPress: async () => {
            setSending(true);
            try {
              const { data } = await subsAPI.triggerDrop({ artwork_id: selected });
              setResult(data);
            } catch (e) {
              Alert.alert("Error", e?.response?.data?.error || "Could not send drop");
            } finally {
              setSending(false);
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
          <Label style={{ marginBottom: 8 }}>Monthly drop</Label>
          <DisplayText size={30}>What's this month's piece?</DisplayText>
          <BodyText italic size={13} style={{ color: colors.muted, marginTop: spacing.sm }}>
            Pick the artwork going out to all your subscribers this month, then hit send.
          </BodyText>
        </View>
        <Rule style={{ marginBottom: spacing.lg }} />

        {result && (
          <WarmCard style={{ marginBottom: spacing.lg }}>
            <Label color={colors.green} style={{ marginBottom: 6 }}>Drop sent ✓</Label>
            <Text style={{ fontFamily: "Georgia", fontSize: 22, color: colors.ink }}>
              {result.created} order{result.created !== 1 ? "s" : ""} created
            </Text>
            <BodyText italic size={13} style={{ color: colors.muted, marginTop: 4 }}>
              Out of {result.total_subscribers} active subscribers.
              {result.total_subscribers - result.created > 0 ? ` ${result.total_subscribers - result.created} already had an order for this piece.` : ""}
            </BodyText>
          </WarmCard>
        )}

        {artworks.length === 0 && (
          <EmptyState message="No available artworks." sub="Add a piece in the Shop tab first." />
        )}

        {artworks.map((artwork) => (
          <TouchableOpacity
            key={artwork.id}
            onPress={() => setSelected(artwork.id)}
            activeOpacity={0.8}
          >
            <View style={{
              paddingVertical: spacing.lg,
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.md,
            }}>
              {/* Selection indicator */}
              <View style={{
                width: 18, height: 18, borderRadius: 9,
                borderWidth: 1.5,
                borderColor: selected === artwork.id ? colors.ink : colors.rule,
                backgroundColor: selected === artwork.id ? colors.ink : "transparent",
                alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                {selected === artwork.id && (
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.paper }} />
                )}
              </View>

              <View style={{ width: 52, height: 52, backgroundColor: colors.warm, borderRadius: 2, alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Text style={{ fontSize: 24 }}>🖼</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: "Georgia", fontSize: 16, color: colors.ink, marginBottom: 2 }}>{artwork.title}</Text>
                <BodyText italic size={13} style={{ color: colors.sepia, marginBottom: 4 }}>{artwork.medium}</BodyText>
                {artwork.is_drop && <Label color={colors.green}>Current drop</Label>}
              </View>
            </View>
            <Rule />
          </TouchableOpacity>
        ))}

        {artworks.length > 0 && (
          <PrimaryButton
            onPress={handleSendDrop}
            label={sending ? "Sending..." : "Send drop to all subscribers"}
            loading={sending}
            style={{ marginTop: spacing.lg }}
          />
        )}
      </ScrollView>
    </Screen>
  );
}
