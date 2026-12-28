import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
  type ComponentRef,
} from 'react';
import { AccessibilityInfo, Keyboard, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from 'expo-router/react-navigation';

export type BlurTarget = RefObject<ComponentRef<typeof View> | null>;
const BAR_HEIGHT = 76;
const BAR_GAP = 8;
const Context = createContext<{
  reserve: number;
  bottom: number;
  hidden: boolean;
  reduceMotion: boolean;
  reduceTransparency: boolean;
  target?: BlurTarget;
  register: (target: BlurTarget) => () => void;
} | null>(null);

export function TabSurfaceProvider({ children }: { children: ReactNode }) {
  const { bottom: inset } = useSafeAreaInsets();
  const bottom = Math.max(inset, 8) + 4;
  const [hidden, hide] = useState(false);
  const [reduceMotion, motion] = useState(false);
  const [reduceTransparency, transparency] = useState(false);
  const [target, setTarget] = useState<BlurTarget>();
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (active) motion(v);
      })
      .catch(() => {});
    if (Platform.OS === 'ios')
      void AccessibilityInfo.isReduceTransparencyEnabled()
        .then((v) => {
          if (active) transparency(v);
        })
        .catch(() => {});
    const m = AccessibilityInfo.addEventListener('reduceMotionChanged', motion);
    const t =
      Platform.OS === 'ios'
        ? AccessibilityInfo.addEventListener('reduceTransparencyChanged', transparency)
        : undefined;
    const k1 = Keyboard.addListener('keyboardDidShow', () => hide(true));
    const k2 = Keyboard.addListener('keyboardDidHide', () => hide(false));
    return () => {
      active = false;
      m.remove();
      t?.remove();
      k1.remove();
      k2.remove();
    };
  }, []);
  // Stable registration also prevents a previously focused screen from clearing the new target.
  const register = useRef((ref: BlurTarget) => {
    setTarget(ref);
    return () => setTarget((current) => (current === ref ? undefined : current));
  }).current;
  return (
    <Context.Provider
      value={{
        reserve: hidden ? 0 : bottom + BAR_HEIGHT + BAR_GAP,
        bottom,
        hidden,
        reduceMotion,
        reduceTransparency,
        target,
        register,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useTabSurface = () => useContext(Context);
export function useScreenBlurTarget() {
  const surface = useTabSurface();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const focused = useIsFocused();
  const register = surface?.register;
  useEffect(() => {
    if (Platform.OS === 'android' && focused && register) return register(ref);
  }, [focused, register]);
  return {
    ref,
    enabled: !!surface && Platform.OS === 'android',
    reserve: surface?.reserve ?? 0,
  };
}
export const tabBarHeight = BAR_HEIGHT;
