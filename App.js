import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useAuthStore } from "./store/authStore";
import { LoadingScreen } from "./components/ui";
import { colors } from "./theme";
import { notifsAPI } from "./api/client";

import AuthScreen        from "./screens/AuthScreen";
import OnboardingScreen  from "./screens/OnboardingScreen";
import ProfileScreen     from "./screens/ProfileScreen";
import NotificationsScreen from "./screens/NotificationsScreen";

// Artist screens
import ArtistOverview from "./screens/artist/Overview";
import ArtistOrders   from "./screens/artist/Orders";
import ArtistShop     from "./screens/artist/Shop";
import ArtistPlans    from "./screens/artist/Plans";
import ArtistDrop     from "./screens/artist/Drop";

// Subscriber screens
import SubscriberOrders        from "./screens/subscriber/Orders";
import SubscriberShop          from "./screens/subscriber/Shop";
import SubscriberSubscriptions from "./screens/subscriber/Subscriptions";

// ── Helpers ──────────────────────────────────────────────────────────────
function needsOnboarding(user) {
  return user?.role === "subscriber" && !user?.shipping_line1;
}

function TabBar({ tabs, active, onChange, unreadNotifs }) {
  return (
    <View style={styles.tabBar}>
      {tabs.map((t) => (
        <TouchableOpacity key={t.id} onPress={() => onChange(t.id)} style={styles.tabItem} activeOpacity={0.7}>
          <View style={{ position: "relative" }}>
            <Text style={[styles.tabLabel, active === t.id && styles.tabLabelActive]}>{t.label}</Text>
            {t.id === "notifications" && unreadNotifs > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadNotifs > 9 ? "9+" : unreadNotifs}</Text>
              </View>
            )}
          </View>
          {active === t.id && <View style={styles.tabUnderline} />}
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ── Main App ─────────────────────────────────────────────────────────────
export default function App() {
  const { init, loading, user } = useAuthStore();
  const [tab, setTab] = useState(null);
  const [unread, setUnread] = useState(0);

  useEffect(() => { init(); }, []);

  useEffect(() => {
    if (user?.role === "artist")     setTab("overview");
    if (user?.role === "subscriber") setTab("orders");
  }, [user?.id]);

  // Poll notifications every 30s
  useEffect(() => {
    if (!user) return;
    const poll = async () => {
      try {
        const { data } = await notifsAPI.list();
        setUnread(data.unread);
      } catch {}
    };
    poll();
    const interval = setInterval(poll, 30000);
    return () => clearInterval(interval);
  }, [user?.id]);

  if (loading) return <LoadingScreen />;
  if (!user)   return <AuthScreen />;
  if (needsOnboarding(user)) return <OnboardingScreen />;

  const artistTabs = [
    { id: "overview",       label: "Overview"       },
    { id: "orders",         label: "Orders"         },
    { id: "shop",           label: "Shop"           },
    { id: "drop",           label: "Drop"           },
    { id: "plans",          label: "Tiers"          },
    { id: "notifications",  label: "Updates"        },
    { id: "profile",        label: "Profile"        },
  ];

  const subscriberTabs = [
    { id: "orders",         label: "Orders"         },
    { id: "subscriptions",  label: "Subscriptions"  },
    { id: "shop",           label: "Browse"         },
    { id: "notifications",  label: "Updates"        },
    { id: "profile",        label: "Profile"        },
  ];

  const renderScreen = () => {
    if (tab === "profile")       return <ProfileScreen />;
    if (tab === "notifications") return <NotificationsScreen />;

    if (user.role === "artist") {
      if (tab === "overview") return <ArtistOverview />;
      if (tab === "orders")   return <ArtistOrders />;
      if (tab === "shop")     return <ArtistShop />;
      if (tab === "drop")     return <ArtistDrop />;
      if (tab === "plans")    return <ArtistPlans />;
    } else {
      if (tab === "orders")        return <SubscriberOrders />;
      if (tab === "subscriptions") return <SubscriberSubscriptions />;
      if (tab === "shop")          return <SubscriberShop />;
    }
    return null;
  };

  const tabs = user.role === "artist" ? artistTabs : subscriberTabs;

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      {renderScreen()}
      <TabBar tabs={tabs} active={tab} onChange={setTab} unreadNotifs={unread} />
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: "row",
    backgroundColor: colors.paper,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.rule,
    paddingBottom: 28,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    paddingTop: 14,
    paddingBottom: 6,
    gap: 4,
  },
  tabLabel: {
    fontFamily: "Courier New",
    fontSize: 8,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: colors.muted,
  },
  tabLabelActive: {
    color: colors.ink,
  },
  tabUnderline: {
    width: 16,
    height: 1,
    backgroundColor: colors.ink,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: colors.ink,
    borderRadius: 8,
    minWidth: 14,
    height: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: colors.paper,
    fontSize: 8,
    fontFamily: "Courier New",
    fontWeight: "700",
  },
});
