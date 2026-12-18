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
}
