import React, { useEffect } from 'react';
import { Tabs, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { Globe, Sun, Heart, BookOpen, MessageCircle, Users, Compass, User } from 'lucide-react-native';
import { Platform, View, StyleSheet } from 'react-native';
import { PlatformPressable } from '@react-navigation/elements';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import Colors from '@/constants/colors';
import SubscriptionGuard from '@/components/SubscriptionGuard';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme, useThemedStyles } from '@/providers/ThemeProvider';
import { DAILY_REMINDER_ROUTE, APP_STARTED_AT } from '@/services/notifications';

function TabBarBackground() {
  const tabStyles = useThemedStyles(createTabStyles);
  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={[StyleSheet.absoluteFill, tabStyles.background]} />
      <View style={tabStyles.topBorder} />
    </View>
  );
}

function TabIcon({ Icon, color, focused }: { Icon: typeof Globe; color: string; focused: boolean }) {
  const tabStyles = useThemedStyles(createTabStyles);
  return (
    <View style={tabStyles.iconWrap}>
      {focused && <View style={tabStyles.activeGlow} />}
      <Icon size={20} color={color} strokeWidth={focused ? 2 : 1.7} />
      {focused && <View style={tabStyles.bearing} />}
    </View>
  );
}

function TabButton({ style, ...props }: BottomTabBarButtonProps) {
  const tabStyles = useThemedStyles(createTabStyles);
  return <PlatformPressable {...props} style={[style, tabStyles.tabButton]} />;
}

/**
 * Tapping the daily reminder opens Forecast, which is no longer a tab.
 *
 * Mounted inside AppTabs, so it only acts once the user is signed in and subscribed.
 * Two sources:
 * - a tap while the signed-in app is running or backgrounded arrives on the listener;
 * - the tap that cold-launched the app is read once, and only if AppTabs mounts
 *   shortly after launch (a restored session). A tap made while signed out is not
 *   replayed after a later sign-in: it lands on sign-in as usual and is dropped.
 * Each handled tap is cleared, so a remount (e.g. a theme change) doesn't navigate
 * again. Only the reminder's own route is honoured.
 */
const COLD_LAUNCH_WINDOW_MS = 30_000;

// Taps already acted on, by request id + delivery time. The native side can hand the
// launch tap to the listener as well; this stops it opening Forecast twice.
const handledTaps = new Set<string>();

function useReminderDeepLinkNative() {
  const router = useRouter();

  useEffect(() => {
    const open = (response: Notifications.NotificationResponse | null) => {
      if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const { request, date } = response.notification;
      const key = `${request.identifier}:${date}`;
      if (handledTaps.has(key)) return;
      handledTaps.add(key);
      if (request.content.data?.url === DAILY_REMINDER_ROUTE) {
        router.push(DAILY_REMINDER_ROUTE as never);
      }
    };
    // These are native calls; a build without them must not take the signed-in app down.
    const clear = () => {
      try {
        Notifications.clearLastNotificationResponse();
      } catch {
        // Nothing to clear on this build.
      }
    };

    try {
      const launchTap = Notifications.getLastNotificationResponse();
      if (launchTap) {
        if (Date.now() - APP_STARTED_AT < COLD_LAUNCH_WINDOW_MS) open(launchTap);
        else handledTaps.add(`${launchTap.notification.request.identifier}:${launchTap.notification.date}`);
        clear();
      }
    } catch {
      // No launch-tap support on this build; live taps below still work.
    }

    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      open(response);
      clear();
    });
    return () => sub.remove();
  }, [router]);
}

/**
 * expo-notifications' getLastNotificationResponse is native-only: on web (RORK's
 * preview) the hook throws, the ErrorBoundary catches it, and the entire signed-in
 * app is replaced by the error screen. There are no notification taps on web to
 * handle anyway. Chosen once at module load, so every render calls the same hooks
 * in the same order.
 */
const useReminderDeepLink: () => void = Platform.OS === 'web' ? () => {} : useReminderDeepLinkNative;

function AppTabs() {
  useReminderDeepLink();
  // Subscribes to theme so screenOptions below (which read Colors.tabBarActive /
  // Colors.tabBarInactive) recompute on a theme change — this component doesn't
  // otherwise re-render when the preference flips.
  useTheme();
  return (
    <Tabs
      // Back from a screen that isn't on the tab bar (Forecast, Birth chart) returns to
      // the tab it was opened from. The default jumps to the first tab instead.
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.tabBarActive,
        tabBarInactiveTintColor: Colors.tabBarInactive,
        tabBarActiveBackgroundColor: 'transparent',
        tabBarInactiveBackgroundColor: 'transparent',
        tabBarHideOnKeyboard: true,
        tabBarButton: (props) => <TabButton {...props} />,
        tabBarBackground: () => <TabBarBackground />,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          height: Platform.OS === 'ios' ? 84 : 68,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 7,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.35,
          marginTop: 1,
        },
        tabBarIconStyle: {
          marginBottom: -2,
        },
      }}
    >
      {/* Places and Soulmate lead: they are what this app does that a horoscope app
          does not. Forecast stays, one step back, as a calculated personal reading. */}
      <Tabs.Screen
        name="(home)"
        options={{
          title: 'Places',
          tabBarIcon: ({ color, focused }) => <TabIcon Icon={Globe} color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="soulmate"
        options={{
          title: 'Soulmate',
          tabBarIcon: ({ color, focused }) => <TabIcon Icon={Heart} color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Ask',
          tabBarIcon: ({ color, focused }) => <TabIcon Icon={MessageCircle} color={color} focused={focused} />,
          // Hidden for launch: the astrologer replies are seeded personas with nothing
          // that generates a reply — see the game plan discussed for building that out
          // properly. Not deleted, same href: null pattern already used for
          // compatibility/chart above, kept routable rather than removed.
          href: null,
        }}
      />
      <Tabs.Screen
        name="compatibility"
        options={{
          title: 'Couple',
          tabBarIcon: ({ color, focused }) => <TabIcon Icon={Users} color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: 'Insights',
          tabBarIcon: ({ color, focused }) => <TabIcon Icon={BookOpen} color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="horoscope"
        options={{
          title: 'Forecast',
          tabBarIcon: ({ color, focused }) => <TabIcon Icon={Sun} color={color} focused={focused} />,
          // Off the tab bar: a daily reading is what every app in the category leads
          // with. Still reachable from Insights and from the daily reminder.
          href: null,
        }}
      />
      <Tabs.Screen
        name="chart"
        options={{
          title: 'Chart',
          tabBarIcon: ({ color, focused }) => <TabIcon Icon={Compass} color={color} focused={focused} />,
          href: null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'You',
          tabBarIcon: ({ color, focused }) => <TabIcon Icon={User} color={color} focused={focused} />,
        }}
      />
    </Tabs>
  );
}

export default function AppTabLayout() {
  const { isSubscribed } = useAuth();

  // Subscribers and admins see the full app
  if (isSubscribed) {
    return <AppTabs />;
  }

  // Non-subscribers see the paywall
  return <SubscriptionGuard><AppTabs /></SubscriptionGuard>;
}

const createTabStyles = () => StyleSheet.create({
  background: {
    backgroundColor: Colors.tabBarBg,
    shadowColor: Colors.purple,
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -8 },
  },
  tabButton: {
    outlineWidth: 0,
  },
  topBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: Colors.tabBarBorder,
  },
  iconWrap: {
    width: 38,
    height: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeGlow: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(150,98,198,0.32)',
    shadowColor: Colors.nebulaMagenta,
    shadowOpacity: 0.72,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  bearing: {
    position: 'absolute',
    bottom: -4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.tabBarActive,
    shadowColor: Colors.lavender,
    shadowOpacity: 0.95,
    shadowRadius: 7,
  },
});
