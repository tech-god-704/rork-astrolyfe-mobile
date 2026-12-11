import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, Alert, ActivityIndicator, Switch, Image, Linking, type TextInput as TextInputType } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { ChevronRight, Compass, Heart, LogOut, Save, Shield, Calendar, Check, MapPin, Clock, Sparkles, Bell, MoonStar, Sun as SunIcon, Camera } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import Colors from '@/constants/colors';
import { Fonts, contentColumn } from '@/constants/theme';
import { useAuth, hasBillableSubscription } from '@/providers/AuthProvider';
import { supabase, uploadFile } from '@/lib/supabase';
import { sunSignFromBirth } from '@/services/places-birth';
import GlassCard from '@/components/GlassCard';
import { getBirthDateError } from '@/lib/validation';
import AppBackground from '@/components/AppBackground';
import { NOTIFICATION_TIME_PRESETS, requestNotificationPermission } from '@/services/notifications';
import { useThemedStyles, useTheme } from '@/providers/ThemeProvider';
import { PRIVACY_POLICY_URL, TERMS_URL, SUPPORT_URL } from '@/constants/links';
import { searchCities, matchCity, type City } from '@/data/cities';

export default function ProfileScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { profile, user, signOut, deleteAccount, refreshProfile, isAdmin } = useAuth();
  const { theme, setTheme } = useTheme();
  const [displayName, setDisplayName] = useState<string>('');
  const [birthDate, setBirthDate] = useState<string>('');
  const [birthTime, setBirthTime] = useState<string>('');
  const [birthCity, setBirthCity] = useState<string>('');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ birth?: string; time?: string; city?: string }>({});
  // The listed city the birthplace text was picked from, if any. The charts need its
  // coordinates and time zone, not just its name.
  const [pickedCity, setPickedCity] = useState<City | null>(null);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [notifEnabled, setNotifEnabled] = useState<boolean>(false);
  const [notifHour, setNotifHour] = useState<number>(8);
  const [notifMinute, setNotifMinute] = useState<number>(0);
  const [notifMessage, setNotifMessage] = useState<string | null>(null);
  const notifMessageTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const nameRef = useRef<TextInputType>(null);
  const birthRef = useRef<TextInputType>(null);
  const timeRef = useRef<TextInputType>(null);
  const cityRef = useRef<TextInputType>(null);
  const saveMessageTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (saveMessageTimer.current) clearTimeout(saveMessageTimer.current);
    };
  }, []);

  const profileFormKey = profile
    ? JSON.stringify([
        profile.email, profile.display_name, profile.birth_date, profile.birth_city,
        profile.quiz_data?.birth_hour, profile.quiz_data?.birth_minute,
      ])
    : '';

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name ?? '');
      setBirthDate(profile.birth_date ?? '');
      setBirthCity(profile.birth_city ?? '');
      setPickedCity(null);
      // Reconstruct birth time from quiz_data if available
      const qd = profile.quiz_data;
      if (qd?.birth_hour != null && qd?.birth_minute != null) {
        setBirthTime(`${String(qd.birth_hour).padStart(2, '0')}:${String(qd.birth_minute).padStart(2, '0')}`);
      }
    }
    // Keyed on the stored values, not the profile object: a fresh object arrives every
    // time the app returns to the foreground, and resetting on that wiped whatever the
    // person had typed but not yet saved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileFormKey]);

  // Its own effect: the reminder switch saves the moment it's tapped, and resetting the
  // whole form on that discarded a name or birthplace typed but not yet saved.
  useEffect(() => {
    if (!profile) return;
    setNotifEnabled(profile.notifications_enabled);
    setNotifHour(profile.notification_hour);
    setNotifMinute(profile.notification_minute);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.email, profile?.notifications_enabled, profile?.notification_hour, profile?.notification_minute]);

  useEffect(() => {
    return () => {
      if (notifMessageTimer.current) clearTimeout(notifMessageTimer.current);
    };
  }, []);

  const completeness = useMemo(() => {
    let filled = 0;
    const total = 4;
    if (displayName.trim()) filled++;
    if (birthDate.trim()) filled++;
    if (birthTime.trim()) filled++;
    if (birthCity.trim()) filled++;
    return { filled, total, percent: Math.round((filled / total) * 100) };
  }, [displayName, birthDate, birthTime, birthCity]);

  const cityChanged = birthCity.trim() !== (profile?.birth_city ?? '').trim();
  const resolvedCity = pickedCity ?? matchCity(birthCity);
  const citySuggestions = useMemo(
    () => (cityChanged && !resolvedCity ? searchCities(birthCity.split(',')[0], 5) : []),
    [cityChanged, resolvedCity, birthCity],
  );

  // The sun sign is worked out from the birth details, never picked: a hand-picked sign
  // could disagree with the chart every other screen calculates.
  const signFor = (zone: string | null | undefined, lat: unknown, lon: unknown) => {
    const tm = birthTime.trim().match(/^(\d{1,2}):(\d{2})$/);
    return sunSignFromBirth({
      birth_date: birthDate.trim(),
      timezone: zone ?? null,
      birth_lat: typeof lat === 'number' ? lat : null,
      birth_lon: typeof lon === 'number' ? lon : null,
      quiz_data: tm ? { birth_hour: parseInt(tm[1], 10), birth_minute: parseInt(tm[2], 10) } : null,
    });
  };
  const liveSign = signFor(
    cityChanged ? resolvedCity?.tz : profile?.timezone ?? resolvedCity?.tz,
    cityChanged ? resolvedCity?.lat : profile?.birth_lat,
    cityChanged ? resolvedCity?.lon : profile?.birth_lon,
  );

  const validateProfile = (): boolean => {
    const errors: { birth?: string; time?: string; city?: string } = {};
    if (cityChanged && birthCity.trim() && !resolvedCity) {
      errors.city = 'Pick your birth city from the list. The nearest big city in the same time zone gives the same result.';
    }
    if (birthDate.trim()) {
      const err = getBirthDateError(birthDate);
      if (err) errors.birth = err;
    }
    if (birthTime.trim()) {
      const tm = birthTime.trim().match(/^(\d{1,2}):(\d{2})$/);
      if (!tm) {
        errors.time = 'Please use HH:MM format';
      } else if (parseInt(tm[1], 10) > 23 || parseInt(tm[2], 10) > 59) {
        errors.time = 'Invalid time (hours 0-23, minutes 0-59)';
      }
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return false;
    }
    setFieldErrors({});
    return true;
  };

  const updateMutation = useMutation({
    mutationFn: async () => {
      setSaveMessage(null);
      if (!user?.email) throw new Error('Not authenticated');
      if (!validateProfile()) throw new Error('__validation__');

      // Parse birth time (HH:MM) for quiz_data
      const timeParts = birthTime.trim().match(/^(\d{1,2}):(\d{2})$/);
      const birthHour = timeParts ? parseInt(timeParts[1], 10) : undefined;
      const birthMinute = timeParts ? parseInt(timeParts[2], 10) : undefined;

      // Merge new values into existing quiz_data (preserve web quiz fields)
      const existingQuiz = profile?.quiz_data ?? {};
      const updatedQuiz = {
        ...existingQuiz,
        ...(birthCity.trim() ? { birth_place: birthCity.trim() } : {}),
        ...(birthHour != null ? { birth_hour: birthHour } : {}),
        ...(birthMinute != null ? { birth_minute: birthMinute } : {}),
      };

      // A new birthplace brings its coordinates and time zone with it; without them the
      // charts would keep using the old place. A cleared one clears them, rather than
      // charts quietly staying at the old place. An unchanged one that names a listed
      // city exactly fills in whatever older funnel rows lack. A zone guessed only from
      // coordinates is never saved — it could be across a zone border.
      const place: Record<string, unknown> = {};
      if (cityChanged && resolvedCity) {
        place.birth_lat = resolvedCity.lat;
        place.birth_lon = resolvedCity.lon;
        place.timezone = resolvedCity.tz;
      } else if (cityChanged && !birthCity.trim()) {
        place.birth_lat = null;
        place.birth_lon = null;
        place.timezone = null;
      } else if (!cityChanged && resolvedCity) {
        if (!profile?.timezone) place.timezone = resolvedCity.tz;
        if (profile?.birth_lat == null || profile?.birth_lon == null) {
          place.birth_lat = resolvedCity.lat;
          place.birth_lon = resolvedCity.lon;
        }
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: displayName.trim(),
          date_of_birth: birthDate.trim() || null,
          zodiac_sign:
            // `in`, not `??`: a cleared birthplace sets these to null on purpose, and
            // the sign must not fall back to the old place's zone.
            signFor(
              ('timezone' in place ? place.timezone : profile?.timezone) as string | null | undefined,
              'birth_lat' in place ? place.birth_lat : profile?.birth_lat,
              'birth_lon' in place ? place.birth_lon : profile?.birth_lon,
            ) ?? profile?.zodiac_sign ?? null,
          birth_city: birthCity.trim() || null,
          quiz_data: Object.keys(updatedQuiz).length > 0 ? updatedQuiz : null,
          ...place,
        })
        .eq('email', user.email);
      if (error) throw error;
    },
    onSuccess: () => {
      void refreshProfile();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setSaveMessage({ type: 'success', text: 'Profile updated successfully!' });
      saveMessageTimer.current = setTimeout(() => setSaveMessage(null), 3000);
    },
    onError: (error: Error) => {
      if (error.message === '__validation__') return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setSaveMessage({ type: 'error', text: error.message });
    },
  });

  // Separate from updateMutation on purpose: a notification preference should take
  // effect the moment it's tapped, not sit unsaved until the customer notices the big
  // "Save my profile" button further down the form.
  const notificationMutation = useMutation({
    mutationFn: async (next: { enabled: boolean; hour: number; minute: number }) => {
      if (!user?.email) throw new Error('Not authenticated');

      if (next.enabled) {
        const granted = await requestNotificationPermission();
        if (!granted) {
          throw new Error('Notifications are turned off for AstroLyfe in your device settings.');
        }
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          notifications_enabled: next.enabled,
          notification_hour: next.hour,
          notification_minute: next.minute,
        })
        .eq('email', user.email);
      if (error) throw error;
      return next;
    },
    onSuccess: (next) => {
      // AuthProvider's own effect schedules or cancels the OS reminder once the
      // refreshed profile carries these values — not duplicated here.
      void refreshProfile();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setNotifMessage(next.enabled ? `Daily reminder set for ${NOTIFICATION_TIME_PRESETS.find((p) => p.hour === next.hour && p.minute === next.minute)?.label ?? 'your chosen time'}.` : null);
      if (notifMessageTimer.current) clearTimeout(notifMessageTimer.current);
      if (next.enabled) {
        notifMessageTimer.current = setTimeout(() => setNotifMessage(null), 3000);
      }
    },
    onError: (error: Error, next) => {
      // Revert the switch rather than leave it showing a state the device rejected.
      setNotifEnabled(!next.enabled);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setNotifMessage(error.message);
      notifMessageTimer.current = setTimeout(() => setNotifMessage(null), 4000);
    },
  });

  const pickAvatar = useCallback(async () => {
    if (!profile?.id || avatarUploading) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Photo access needed', 'Enable photo library access in Settings to change your profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    setAvatarPreview(asset.uri);
    setAvatarUploading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      await uploadFile('profiles', profile.id, 'avatar', {
        uri: asset.uri,
        name: asset.fileName || `avatar-${profile.id}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
      await refreshProfile();
      // Otherwise this local device URI permanently shadows profile.avatar_url for the
      // life of the mounted screen — a later refreshProfile() from an unrelated flow
      // (or the photo having changed on another device) would render as if it hadn't.
      setAvatarPreview(null);
    } catch {
      setAvatarPreview(null);
      Alert.alert("Couldn't update photo", 'Please try again.');
    } finally {
      setAvatarUploading(false);
    }
  }, [profile?.id, avatarUploading, refreshProfile]);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  const confirmDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      const result = await deleteAccount();
      // The confirmation promised the subscription would be cancelled too. When the
      // server that does the cancelling was unreachable, the account is still gone —
      // but saying nothing would leave the customer believing billing had stopped.
      if (result?.subscriptionNeedsManualCancel) {
        Alert.alert(
          'Account deleted',
          "Your account and data are gone. We couldn't reach our billing server to cancel your subscription, so email support@astrolyfe.co and we'll cancel it and refund anything charged in the meantime.",
        );
      }
    } catch (e) {
      Alert.alert(
        'Something went wrong',
        e instanceof Error ? e.message : "We couldn't delete your account. Please try again or contact support.",
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleDeleteAccount = () => {
    // Deletion now cancels an active subscription as part of the same action rather
    // than refusing until support does it. That has to be said before the customer
    // taps through, not discovered afterwards on their next statement.
    const billing = hasBillableSubscription(profile?.subscription_status)
      ? '\n\nYour active subscription will be cancelled as part of this. You will lose access immediately and will not be billed again.'
      : '';
    Alert.alert(
      'Delete your account?',
      `This permanently deletes your account, birth profile, and every generated report. This cannot be undone.${billing}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Are you sure?',
              'There is no way to recover your data once this is done.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete My Account', style: 'destructive', onPress: confirmDeleteAccount },
              ],
            );
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <AppBackground />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView automaticallyAdjustKeyboardInsets contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled">
          <Text style={styles.eyebrow}>YOUR ASTROLYFE</Text>
          <Text style={styles.title}>Your profile</Text>

          {/* Avatar Section */}
          <LinearGradient
            colors={[Colors.deepViolet, Colors.heroMid, Colors.bgCardSolid]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatarSection}
          >
            <View style={styles.profileSignalRow}>
              <View style={styles.profileSignalLabel}>
                <Sparkles size={13} color={Colors.lavenderIce} />
                <Text style={styles.profileSignalText}>PROFILE COMPLETE</Text>
              </View>
              <Text style={styles.profilePercent}>{completeness.percent}%</Text>
            </View>
            <Pressable
              onPress={pickAvatar}
              disabled={avatarUploading}
              accessibilityRole="button"
              accessibilityLabel={avatarPreview ?? profile?.avatar_url ? 'Change profile picture' : 'Add a profile picture'}
            >
              <View style={styles.avatarOuter}>
                <LinearGradient
                  colors={[Colors.purple, Colors.indigoLight]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.avatarGradient}
                >
                  <View style={styles.avatarInner}>
                    {avatarPreview ?? profile?.avatar_url ? (
                      <Image source={{ uri: (avatarPreview ?? profile?.avatar_url) as string }} style={styles.avatarPhoto} />
                    ) : (
                      <Text style={styles.avatarText}>{(displayName.trim()[0] ?? '?').toUpperCase()}</Text>
                    )}
                  </View>
                </LinearGradient>
                <View style={styles.avatarEditBadge}>
                  {avatarUploading ? (
                    <ActivityIndicator size="small" color={Colors.paperInk} />
                  ) : (
                    <Camera size={13} color={Colors.paperInk} />
                  )}
                </View>
              </View>
            </Pressable>
            <Text style={styles.displayNameHeader}>{displayName || 'Traveller'}</Text>
            <Text style={styles.email}>{user?.email ?? ''}</Text>
            <View style={styles.badgeRow}>
              {isAdmin && (
                <View style={styles.adminBadge}>
                  <Shield size={12} color={Colors.gold} />
                  <Text style={styles.adminText}>Admin</Text>
                </View>
              )}
            </View>
            {/* Completeness indicator */}
            <View style={styles.completenessRow}>
              <View style={styles.completenessBar}>
                <View style={[styles.completenessFill, { width: `${completeness.percent}%` as unknown as number }]}>
                  <LinearGradient colors={[Colors.purple, Colors.indigoLight]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFillObject} />
                </View>
              </View>
              <Text style={styles.completenessText}>map accuracy</Text>
            </View>
          </LinearGradient>

          <View style={styles.profileActions}>
            <Pressable style={({ pressed }) => [styles.profileAction, pressed && styles.profileActionPressed]} onPress={() => router.push('/(app)/chart')} accessibilityRole="button" accessibilityLabel="Open your birth chart">
              <View style={styles.profileActionIcon}>
                <Compass size={18} color={Colors.lavenderIce} />
              </View>
              <View style={styles.profileActionCopy}>
                <Text style={styles.profileActionTitle}>Birth chart</Text>
                <Text style={styles.profileActionText}>The sky at the moment you were born</Text>
              </View>
              <ChevronRight size={16} color={Colors.textMuted} />
            </Pressable>
            <Pressable style={({ pressed }) => [styles.profileAction, pressed && styles.profileActionPressed]} onPress={() => router.push('/(app)/compatibility')} accessibilityRole="button" accessibilityLabel="Open your Couple Map">
              <View style={[styles.profileActionIcon, styles.profileActionIconAccent]}>
                <Heart size={18} color={Colors.accentLight} />
              </View>
              <View style={styles.profileActionCopy}>
                <Text style={styles.profileActionTitle}>Couple Map</Text>
                <Text style={styles.profileActionText}>Find your cities together</Text>
              </View>
              <ChevronRight size={16} color={Colors.textMuted} />
            </Pressable>
          </View>

          {/* Form */}
          <GlassCard style={styles.formCard}>
            <Text style={styles.sectionLabel}>BIRTH PROFILE</Text>
            <Text style={styles.sectionDescription}>Exact details make your map, compass and dates more accurate.</Text>

            <Text style={styles.fieldLabel}>Name</Text>
            <View style={[styles.inputWrap, focusedField === 'name' && styles.inputWrapFocused]}>
              <TextInput
                ref={nameRef}
                style={styles.input}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Your name"
                placeholderTextColor={Colors.textMuted}
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                onSubmitEditing={() => birthRef.current?.focus()}
                onFocus={() => setFocusedField('name')}
                onBlur={() => setFocusedField(null)}
                accessibilityLabel="Name"
              />
            </View>

            <Text style={styles.fieldLabel}>Birth Date</Text>
            <View style={[styles.inputWrap, focusedField === 'birth' && styles.inputWrapFocused, !!fieldErrors.birth && styles.inputWrapError]}>
              <Calendar size={16} color={fieldErrors.birth ? Colors.danger : focusedField === 'birth' ? Colors.purpleLight : Colors.textMuted} />
              <TextInput
                ref={birthRef}
                style={styles.input}
                value={birthDate}
                onChangeText={(t) => { setBirthDate(t); if (fieldErrors.birth) setFieldErrors((p) => ({ ...p, birth: undefined })); }}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numbers-and-punctuation"
                autoComplete="birthdate-full"
                returnKeyType="next"
                onSubmitEditing={() => timeRef.current?.focus()}
                onFocus={() => setFocusedField('birth')}
                onBlur={() => setFocusedField(null)}
                accessibilityLabel="Birth date"
              />
            </View>
            {fieldErrors.birth && <Text style={styles.fieldError}>{fieldErrors.birth}</Text>}

            <Text style={styles.fieldLabel}>Birth Time</Text>
            <View style={[styles.inputWrap, focusedField === 'time' && styles.inputWrapFocused, !!fieldErrors.time && styles.inputWrapError]}>
              <Clock size={16} color={fieldErrors.time ? Colors.danger : focusedField === 'time' ? Colors.purpleLight : Colors.textMuted} />
              <TextInput
                ref={timeRef}
                style={styles.input}
                value={birthTime}
                onChangeText={(t) => { setBirthTime(t); if (fieldErrors.time) setFieldErrors((p) => ({ ...p, time: undefined })); }}
                placeholder="HH:MM (24hr, e.g. 14:30)"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numbers-and-punctuation"
                returnKeyType="next"
                onSubmitEditing={() => cityRef.current?.focus()}
                onFocus={() => setFocusedField('time')}
                onBlur={() => setFocusedField(null)}
                accessibilityLabel="Birth time"
              />
            </View>
            {fieldErrors.time && <Text style={styles.fieldError}>{fieldErrors.time}</Text>}

            <Text style={styles.fieldLabel}>Birth City</Text>
            <View style={[styles.inputWrap, focusedField === 'city' && styles.inputWrapFocused, !!fieldErrors.city && styles.inputWrapError]}>
              <MapPin size={16} color={fieldErrors.city ? Colors.danger : focusedField === 'city' ? Colors.purpleLight : Colors.textMuted} />
              <TextInput
                ref={cityRef}
                style={styles.input}
                value={birthCity}
                onChangeText={(t) => {
                  setBirthCity(t);
                  setPickedCity(null);
                  if (fieldErrors.city) setFieldErrors((p) => ({ ...p, city: undefined }));
                }}
                placeholder="City, State/Country"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="words"
                returnKeyType="done"
                onFocus={() => setFocusedField('city')}
                onBlur={() => setFocusedField(null)}
                accessibilityLabel="Birth city"
              />
            </View>
            {citySuggestions.map((c) => (
              <Pressable
                key={c.name}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setBirthCity(`${c.name}, ${c.country}`);
                  setPickedCity(c);
                  setFieldErrors((p) => ({ ...p, city: undefined }));
                }}
                style={({ pressed }) => [styles.cityOption, pressed && styles.cityOptionPressed]}
                accessibilityRole="button"
                accessibilityLabel={`${c.name}, ${c.country}`}
              >
                <MapPin size={13} color={Colors.purpleLight} />
                <Text style={styles.cityOptionName}>{c.name}</Text>
                <Text style={styles.cityOptionCountry}>{c.country}</Text>
              </Pressable>
            ))}
            {fieldErrors.city ? (
              <Text style={styles.fieldError}>{fieldErrors.city}</Text>
            ) : cityChanged && birthCity.trim() ? (
              <Text style={styles.cityHint}>
                {resolvedCity
                  ? `Your charts will be placed at ${resolvedCity.name}, ${resolvedCity.country}.`
                  : 'Pick from the list. Not there? Choose the nearest big city in the same time zone.'}
              </Text>
            ) : null}

            {liveSign && (
              <View style={styles.signRow} accessible accessibilityLabel={`Sun sign ${liveSign}, worked out from your birth date`}>
                <Text style={styles.signRowLabel}>Sun sign</Text>
                <Text style={styles.signRowValue}>{liveSign}</Text>
                <Text style={styles.signRowNote}>from your birth date</Text>
              </View>
            )}
          </GlassCard>

          {/* Appearance */}
          <GlassCard style={styles.formCard}>
            <Text style={styles.sectionLabel}>APPEARANCE</Text>
            <Text style={styles.sectionDescription}>Dark is the default. Light keeps the same purple accents on a bright background.</Text>
            <View style={styles.appearanceRow}>
              {(['dark', 'light'] as const).map((option) => {
                const isSelected = theme === option;
                return (
                  <Pressable
                    key={option}
                    style={({ pressed }) => [styles.appearanceChip, isSelected && styles.appearanceChipActive, pressed && styles.signChipPressed]}
                    onPress={() => {
                      if (isSelected) return;
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                      setTheme(option);
                    }}
                    accessibilityRole="radio"
                    accessibilityLabel={`${option === 'dark' ? 'Dark' : 'Light'} appearance`}
                    accessibilityState={{ selected: isSelected }}
                  >
                    {option === 'dark' ? (
                      <MoonStar size={16} color={isSelected ? Colors.purpleLight : Colors.textMuted} />
                    ) : (
                      <SunIcon size={16} color={isSelected ? Colors.purpleLight : Colors.textMuted} />
                    )}
                    <Text style={[styles.signChipLabel, isSelected && { color: Colors.purpleLight }]}>{option === 'dark' ? 'Dark' : 'Light'}</Text>
                    {isSelected && (
                      <View style={[styles.checkDot, { backgroundColor: Colors.purple }]}>
                        <Check size={8} color="#fff" />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </GlassCard>

          {/* Notifications */}
          <GlassCard style={styles.formCard}>
            <View style={styles.notifHeaderRow}>
              <View style={styles.notifHeaderCopy}>
                <Text style={styles.sectionLabel}>DAILY NOTIFICATIONS</Text>
                <Text style={styles.sectionDescription}>A daily reminder with your forecast, worked out from your own chart.</Text>
              </View>
              <Switch
                value={notifEnabled}
                onValueChange={(value) => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  setNotifEnabled(value);
                  notificationMutation.mutate({ enabled: value, hour: notifHour, minute: notifMinute });
                }}
                trackColor={{ false: Colors.bgInputBorder, true: Colors.purple }}
                thumbColor="#fff"
                disabled={notificationMutation.isPending}
                accessibilityLabel="Daily notifications"
                accessibilityRole="switch"
              />
            </View>

            {notifEnabled && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.signScroll} contentContainerStyle={styles.signScrollContent}>
                {NOTIFICATION_TIME_PRESETS.map((preset) => {
                  const isSelected = notifHour === preset.hour && notifMinute === preset.minute;
                  return (
                    <Pressable
                      key={preset.label}
                      style={({ pressed }) => [styles.signChip, isSelected && { backgroundColor: Colors.purpleDim, borderColor: Colors.purple }, pressed && styles.signChipPressed]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                        setNotifHour(preset.hour);
                        setNotifMinute(preset.minute);
                        notificationMutation.mutate({ enabled: true, hour: preset.hour, minute: preset.minute });
                      }}
                      disabled={notificationMutation.isPending}
                      accessibilityRole="radio"
                      accessibilityLabel={`Send at ${preset.label}`}
                      accessibilityState={{ selected: isSelected }}
                    >
                      <Bell size={13} color={isSelected ? Colors.purpleLight : Colors.textMuted} />
                      <Text style={[styles.signChipLabel, isSelected && { color: Colors.purpleLight }]}>{preset.label}</Text>
                      {isSelected && (
                        <View style={[styles.checkDot, { backgroundColor: Colors.purple }]}>
                          <Check size={8} color="#fff" />
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {notifMessage && (
              <Text style={[styles.notifMessage, notificationMutation.isError && { color: Colors.danger }]}>{notifMessage}</Text>
            )}
          </GlassCard>

          {saveMessage && (
            <View style={[styles.saveMessageRow, saveMessage.type === 'success' ? styles.saveMessageSuccess : styles.saveMessageError]} accessibilityLiveRegion="polite">
              <Text style={[styles.saveMessageText, { color: saveMessage.type === 'success' ? Colors.success : Colors.danger }]}>{saveMessage.text}</Text>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              updateMutation.mutate();
            }}
            disabled={updateMutation.isPending}
            accessibilityRole="button"
            accessibilityLabel="Save my profile"
            accessibilityState={{ disabled: updateMutation.isPending, busy: updateMutation.isPending }}
          >
            <LinearGradient colors={[Colors.purple, Colors.indigo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveBtnInner}>
              {updateMutation.isPending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Save size={17} color="#fff" />
                  <Text style={styles.saveBtnText}>Save my profile</Text>
                </>
              )}
            </LinearGradient>
          </Pressable>

          <View style={styles.legalRow}>
            <Pressable onPress={() => Linking.openURL(PRIVACY_POLICY_URL)} accessibilityRole="link" accessibilityLabel="Privacy Policy" hitSlop={8}>
              <Text style={styles.legalLink}>Privacy Policy</Text>
            </Pressable>
            <Text style={styles.legalDivider}>·</Text>
            <Pressable onPress={() => Linking.openURL(TERMS_URL)} accessibilityRole="link" accessibilityLabel="Terms and Conditions" hitSlop={8}>
              <Text style={styles.legalLink}>Terms &amp; Conditions</Text>
            </Pressable>
            <Text style={styles.legalDivider}>·</Text>
            <Pressable onPress={() => Linking.openURL(SUPPORT_URL)} accessibilityRole="link" accessibilityLabel="Support and help" hitSlop={8}>
              <Text style={styles.legalLink}>Support</Text>
            </Pressable>
          </View>

          <Pressable style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.8 }]} onPress={handleSignOut} accessibilityRole="button" accessibilityLabel="Sign out of AstroLyfe">
            <LogOut size={17} color={Colors.danger} />
            <Text style={styles.logoutText}>Sign Out</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.deleteAccountBtn, pressed && !deletingAccount && { opacity: 0.7 }]}
            onPress={handleDeleteAccount}
            disabled={deletingAccount}
            accessibilityRole="button"
            accessibilityLabel="Delete my account"
            accessibilityState={{ disabled: deletingAccount, busy: deletingAccount }}
          >
            {deletingAccount ? (
              <ActivityIndicator size="small" color={Colors.textFaint} />
            ) : (
              <Text style={styles.deleteAccountText}>Delete Account</Text>
            )}
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const createStyles = () => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  safeArea: { flex: 1 },
  scrollContent: { ...contentColumn, paddingHorizontal: 20, paddingBottom: 100 },
  eyebrow: { color: Colors.gold, fontSize: 9, fontWeight: '900', letterSpacing: 1.55, marginTop: 8, marginBottom: 7 },
  title: { fontSize: 36, fontFamily: Fonts.display, fontWeight: '800', color: Colors.textPrimary, marginBottom: 20, letterSpacing: -1 },

  avatarSection: { alignItems: 'center', marginBottom: 12, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(192,154,235,0.24)', padding: 20, overflow: 'hidden' },
  profileSignalRow: { width: '100%' as unknown as number, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  profileSignalLabel: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  profileSignalText: { color: Colors.purpleLight, fontSize: 9, fontWeight: '900', letterSpacing: 1.35 },
  profilePercent: { color: Colors.textPrimary, fontSize: 18, fontWeight: '900' },
  avatarOuter: { marginBottom: 14 },
  avatarGradient: {
    width: 92,
    height: 92,
    borderRadius: 46,
    padding: 3,
  },
  avatarInner: {
    flex: 1,
    borderRadius: 44,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 36, color: Colors.purpleLight },
  avatarPhoto: { width: '100%' as unknown as number, height: '100%' as unknown as number, borderRadius: 44 },
  avatarEditBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.bgCardSolid,
  },
  displayNameHeader: { fontSize: 26, fontFamily: Fonts.display, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -0.55, textAlign: 'center' },
  email: { fontSize: 14, color: Colors.textMuted, marginTop: 4, textAlign: 'center' },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  adminBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: Colors.goldDim, borderRadius: 12 },
  adminText: { fontSize: 11, fontWeight: '700', color: Colors.gold, textTransform: 'uppercase', letterSpacing: 0.5 },

  profileActions: { gap: 10, marginBottom: 22 },
  profileAction: { minHeight: 70, borderRadius: 18, borderWidth: 1, borderColor: Colors.bgCardBorder, backgroundColor: 'rgba(218,200,242,0.035)', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  profileActionPressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  profileActionIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(97,56,163,0.24)', alignItems: 'center', justifyContent: 'center' },
  profileActionIconAccent: { backgroundColor: Colors.accentDim },
  profileActionCopy: { flex: 1 },
  profileActionTitle: { color: Colors.textPrimary, fontSize: 14, fontWeight: '800' },
  profileActionText: { color: Colors.textMuted, fontSize: 11, marginTop: 3 },
  formCard: { marginBottom: 20, gap: 4, borderRadius: 22 },
  appearanceRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  appearanceChip: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 12, borderRadius: 14, backgroundColor: Colors.bgInput,
    borderWidth: 1, borderColor: Colors.bgInputBorder,
  },
  appearanceChipActive: { backgroundColor: Colors.purpleDim, borderColor: Colors.purple },
  notifHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  notifHeaderCopy: { flex: 1 },
  notifMessage: { color: Colors.purpleLight, fontSize: 12, marginTop: 12, lineHeight: 17 },
  sectionLabel: { fontSize: 11, fontWeight: '900', color: Colors.purpleLight, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 5 },
  sectionDescription: { color: Colors.textMuted, fontSize: 12, lineHeight: 18, marginBottom: 8 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: 6, marginTop: 12 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgInput,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.bgInputBorder,
    paddingHorizontal: 16,
    height: 54,
    gap: 12,
  },
  signRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 16, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.bgCardBorder },
  signRowLabel: { color: Colors.textSecondary, fontSize: 13, fontWeight: '700' },
  signRowValue: { color: Colors.textPrimary, fontSize: 15, fontWeight: '800' },
  signRowNote: { color: Colors.textMuted, fontSize: 12 },
  cityOption: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.bgCardBorder },
  cityOptionPressed: { opacity: 0.7 },
  cityOptionName: { color: Colors.textPrimary, fontSize: 14, fontWeight: '700' },
  cityOptionCountry: { color: Colors.textMuted, fontSize: 13, flex: 1 },
  cityHint: { color: Colors.textMuted, fontSize: 12, lineHeight: 17, marginTop: 6 },
  inputWrapFocused: { borderColor: Colors.purpleGlow, backgroundColor: Colors.bgInputFocused },
  inputWrapError: { borderColor: Colors.danger },
  input: { flex: 1, fontSize: 15, color: Colors.textPrimary },
  fieldError: { fontSize: 12, color: Colors.danger, marginLeft: 16, marginTop: 2 },

  signScroll: { marginTop: 4, marginHorizontal: -6 },
  signScrollContent: { gap: 8, paddingVertical: 4, paddingHorizontal: 6 },
  signChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 22,
    backgroundColor: Colors.bgInput,
    borderWidth: 1,
    borderColor: Colors.bgInputBorder,
  },
  signChipPressed: { opacity: 0.72, transform: [{ scale: 0.97 }] },
  signChipLabel: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  checkDot: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginLeft: 2 },

  completenessRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, width: '88%' as unknown as number },
  completenessBar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.mapLineStrong, overflow: 'hidden' },
  completenessFill: { height: '100%' as unknown as number, borderRadius: 3, overflow: 'hidden' },
  completenessText: { fontSize: 12, color: Colors.textMuted, fontWeight: '600' },
  saveMessageRow: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 12 },
  saveMessageSuccess: { backgroundColor: Colors.successDim },
  saveMessageError: { backgroundColor: Colors.dangerDim },
  saveMessageText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  saveBtn: { borderRadius: 16, overflow: 'hidden', marginBottom: 14, shadowColor: Colors.purple, shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  saveBtnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 17, gap: 8 },
  saveBtnText: { fontSize: 15, fontWeight: '800', color: '#fff' },
  legalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 14, marginTop: 4 },
  legalLink: { fontSize: 12.5, fontWeight: '600', color: Colors.textMuted, textDecorationLine: 'underline' },
  legalDivider: { fontSize: 12.5, color: Colors.textFaint },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    backgroundColor: Colors.dangerDim,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.15)',
  },
  logoutText: { fontSize: 15, fontWeight: '600', color: Colors.danger },
  deleteAccountBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    marginTop: 4,
  },
  // Readable, not hidden: Apple requires account deletion to be easy to find (5.1.1(v)).
  deleteAccountText: { fontSize: 14, fontWeight: '700', color: Colors.danger, textDecorationLine: 'underline' },
});
