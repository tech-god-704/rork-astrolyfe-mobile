import { Heart, Briefcase, Home, Sparkles, Flame } from 'lucide-react-native';
import Colors from '@/constants/colors';
import type { PlacePlanet, Theme } from '@/services/places';

/** Colour and icon for each life area, shared by every Places surface. */
// Colours are getters, not values: the palette object is swapped when the person
// changes between dark and light, and a value read once at import would stay in
// whichever theme the app started with.
export const THEME_STYLE: Record<Theme, { readonly color: string; Icon: typeof Heart }> = {
  love: { get color() { return Colors.accent; }, Icon: Heart },
  career: { get color() { return Colors.purpleLight; }, Icon: Briefcase },
  home: { get color() { return Colors.teal; }, Icon: Home },
  luck: { get color() { return Colors.success; }, Icon: Sparkles },
  drive: { get color() { return Colors.nebulaMagenta; }, Icon: Flame },
};

export const PLANET_THEME: Record<PlacePlanet, Theme> = {
  Venus: 'love',
  Sun: 'career',
  Moon: 'home',
  Jupiter: 'luck',
  Mars: 'drive',
};

/** Short life-area names for tags and share messages. */
export const THEME_LABEL_BY_PLANET: Record<PlacePlanet, string> = {
  Venus: 'Love',
  Sun: 'Career',
  Moon: 'Home',
  Jupiter: 'Luck',
  Mars: 'Drive',
};
