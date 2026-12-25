declare module '@react-navigation/native' {
  export function useNavigation(): {
    dispatch: (action: any) => void;
    goBack: () => void;
    navigate: (...args: any[]) => void;
    addListener: (event: string, callback: (e: any) => void) => () => void;
  };
  export function usePreventRemove(
    preventRemove: boolean,
    callback: (options: { data: { action: any } }) => void
  ): void;
  export function useFocusEffect(callback: () => void | (() => void)): void;
  export function useIsFocused(): boolean;
  export interface Theme {
    dark: boolean;
    colors: {
      primary: string;
      background: string;
      card: string;
      text: string;
      border: string;
      notification: string;
    };
    fonts: unknown;
  }
  export const DefaultTheme: Theme;
  export const DarkTheme: Theme;
  export function ThemeProvider(props: { value: Theme; children: import('react').ReactNode }): import('react').JSX.Element;
}
