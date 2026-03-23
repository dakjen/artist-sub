import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Modal, Alert } from "react-native";
import { artworksAPI } from "../../api/client";
import { Screen, Rule, Label, DisplayText, BodyText, StatusBadge, PrimaryButton, GhostButton, Input, EmptyState, LoadingScreen } from "../../components/ui";
import { colors, spacing } from "../../theme";

function ArtworkForm({ artwork, visible, onClose, onSaved }) {
  const editing = !!artwork;
  const [form, setForm] = useState({
    title: artwork?.title || "",
    medium: artwork?.medium || "",
    description: artwork?.description || "",
    price: artwork ? String(artwork.price / 100) : "",
    edition_size: artwork ? String(artwork.edition_size || "") : "",
    image_url: artwork?.image_url || "",
  });
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.title || !form.price) return Alert.alert("Title and price are required");
    setLoading(true);
    try {
      const payload = {
        ...form,
        price: Math.round(parseFloat(form.price) * 100),
        edition_size: form.edition_size ? parseInt(form.edition_size) : null,
      };
      if (editing) {
        await artworksAPI.update(artwork.id, payload);
      } else {
        await artworksAPI.create(payload);
      }
      onSaved();
      onClose();
    } catch (e) {
      Alert.alert("Error", e?.response?.data?.error || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xxl }}>
        <Label style={{ marginBottom: spacing.md }}>{editing ? "Edit artwork" : "Add a new piece"}</Label>
        <Rule style={{ marginBottom: spacing.lg }} />

        <Input label="Title" value={form.title} onChangeText={set("title")} placeholder="Golden Hour Series IV" />
        <Input label="Medium" value={form.medium} onChangeText={set("medium")} placeholder="Watercolour on paper" />
        <Input label="Description (optional)" value={form.description} onChangeText={set("description")} placeholder="A study of evening light..." multiline />
        <Input label="Price ($)" value={form.price} onChangeText={set("price")} placeholder="85" keyboardType="decimal-pad" />
        <Input label="Edition size (optional)" value={form.edition_size} onChangeText={set("edition_size")} placeholder="20" keyboardType="number-pad" />
        <Input label="Image URL (optional)" value={form.image_url} onChangeText={set("image_url")} placeholder="https://..." autoCapitalize="none" />

        <PrimaryButton onPress={submit} label={editing ? "Save changes" : "Add piece"} loading={loading} style={{ marginTop: spacing.md }} />
        <GhostButton onPress={onClose} label="Cancel" style={{ marginTop: spacing.sm, marginBottom: spacing.xxl }} />
      </ScrollView>
    </Modal>
  );
}

export default function ArtistShop() {
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    try {
      const { data } = await artworksAPI.list({ status: "all" });
      setArtworks(data.artworks);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = (id) => {
    Alert.alert("Remove artwork?", "This can't be undone.", [
      { text: "Cancel" },
      { text: "Remove", style: "destructive", onPress: async () => { await artworksAPI.delete(id); load(); } },
    ]);
  };

  if (loading) return <LoadingScreen />;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} />}
      >
        <View style={{ paddingTop: spacing.lg, flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg }}>
          <Label>Your listings</Label>
          <TouchableOpacity onPress={() => { setEditing(null); setShowForm(true); }}
            style={{ borderWidth: 1, borderColor: colors.rule, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 2 }}>
            <Label>+ Add a piece</Label>
          </TouchableOpacity>
        </View>
        <Rule />

        {artworks.length === 0 && <EmptyState message="No pieces listed yet." sub="Add your first work to get started." />}

        {artworks.map((item) => (
          <View key={item.id} style={{ opacity: item.status === "sold" ? 0.45 : 1 }}>
            <TouchableOpacity onPress={() => { setEditing(item); setShowForm(true); }} activeOpacity={0.8}>
              <View style={{ paddingVertical: spacing.lg, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flexDirection: "row", gap: spacing.md, flex: 1, marginRight: spacing.md }}>
                  <View style={{ width: 52, height: 52, backgroundColor: colors.warm, borderRadius: 2, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ fontSize: 24 }}>🖼</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: "Georgia", fontSize: 17, color: colors.ink, marginBottom: 3 }}>{item.title}</Text>
                    <BodyText italic size={13} style={{ color: colors.sepia, marginBottom: 8 }}>{item.medium}</BodyText>
                    <StatusBadge status={item.status} />
                  </View>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ fontFamily: "Georgia", fontSize: 20, color: colors.ink }}>${item.price / 100}</Text>
                  <Label style={{ marginTop: 4 }}>{item.edition_size ? `${item.edition_sold}/${item.edition_size}` : "Open ed."}</Label>
                </View>
              </View>
            </TouchableOpacity>
            <Rule />
          </View>
        ))}
      </ScrollView>

      <ArtworkForm
        artwork={editing}
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSaved={load}
      />
    </Screen>
  );
}
