/**
 * The shared reading view for shabads, angs, banis and pothis. It shows either the AutoScroll view
 * (each line with its translations) or the Granth view (Gurbani only, as a page), as chosen in Settings,
 * with an auto-scroll button whose speed is also set in Settings, and a floating "Aa" button that
 * opens the reading settings over the text.
 */
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

import { GranthPage } from "@/components/gurbani-text";
import { ReadingSettingsSheet } from "@/components/reading-settings-sheet";
import { Txt } from "@/components/ui";
import { glass, selectedGlass, softShadow } from "@/constants/glass";
import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useSettings } from "@/providers/app-data";

const TICK_MS = 50;
/** Pixels scrolled per tick at speed 1; speed 10 is ten times faster. */
const PIXELS_PER_SPEED = 0.6;
const SCROLL_RETRY_MS = 100;
const FAB_SIZE = 48;

export interface ReaderLine {
  id: number;
  gurmukhi: string;
}

type Row<T> = { kind: "line"; line: T } | { kind: "page" };

interface ReaderProps<T extends ReaderLine> {
  lines: readonly T[];
  highlightId?: number | null;
  header?: ReactElement;
  footer?: ReactElement;
  /** Draws a line in the AutoScroll view. */
  renderLine: (line: T, isHighlighted: boolean) => ReactNode;
}

function useAutoScroll<T>(
  listRef: React.RefObject<FlatList<Row<T>> | null>,
  speed: number,
) {
  const [isScrolling, setScrolling] = useState(false);
  const offset = useRef(0);

  useEffect(() => {
    if (!isScrolling) return undefined;
    const id = setInterval(() => {
      offset.current += speed * PIXELS_PER_SPEED;
      listRef.current?.scrollToOffset({
        offset: offset.current,
        animated: false,
      });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [isScrolling, speed, listRef]);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.y;
  };
  return { isScrolling, setScrolling, onScroll };
}

export function Reader<T extends ReaderLine>({
  lines,
  highlightId = null,
  header,
  footer,
  renderLine,
}: ReaderProps<T>) {
  const theme = useTheme();
  const [settings] = useSettings();
  const listRef = useRef<FlatList<Row<T>>>(null);
  const autoScroll = useAutoScroll(listRef, settings.autoScrollSpeed);
  const [isSettingsOpen, setSettingsOpen] = useState(false);

  const isGranth = settings.readingView === "granth";
  const rows: Row<T>[] = isGranth
    ? [{ kind: "page" }]
    : lines.map((line) => ({ kind: "line", line }));
  const highlightIndex = isGranth
    ? -1
    : lines.findIndex((l) => l.id === highlightId);

  return (
    <View style={styles.fill}>
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(row) =>
          row.kind === "page" ? "page" : String(row.line.id)
        }
        initialNumToRender={Math.max(30, highlightIndex + 5)}
        // open with the line before the searched one at the top, so the highlighted line sits in view with context
        initialScrollIndex={highlightIndex > 1 ? highlightIndex - 1 : undefined}
        onScrollToIndexFailed={({ index }) =>
          setTimeout(
            () => listRef.current?.scrollToIndex({ index, animated: false }),
            SCROLL_RETRY_MS,
          )
        }
        onScroll={autoScroll.onScroll}
        scrollEventThrottle={32}
        onTouchStart={() => autoScroll.setScrolling(false)}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        renderItem={({ item }) => {
          if (item.kind === "page")
            return <GranthPage lines={lines} highlightId={highlightId} />;
          return <>{renderLine(item.line, item.line.id === highlightId)}</>;
        }}
      />
      {settings.autoScroll ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            autoScroll.isScrolling ? "Stop auto scroll" : "Start auto scroll"
          }
          onPress={() => autoScroll.setScrolling(!autoScroll.isScrolling)}
          style={[styles.fab, selectedGlass(theme), softShadow]}
        >
          <Txt color={theme.onInk} style={styles.fabText}>
            {autoScroll.isScrolling ? "❚❚" : "▼"}
          </Txt>
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Reading settings"
        onPress={() => {
          autoScroll.setScrolling(false);
          setSettingsOpen(true);
        }}
        // with the auto-scroll button switched off, Aa takes its place at the bottom
        style={[
          styles.fab,
          settings.autoScroll && styles.settingsFab,
          glass(theme, true, true),
          softShadow,
        ]}
      >
        <Txt color={theme.text} style={styles.fabText}>
          Aa
        </Txt>
      </Pressable>
      <ReadingSettingsSheet
        isOpen={isSettingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  fab: {
    position: "absolute",
    right: Spacing.three,
    bottom: Spacing.four,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.94,
  },
  settingsFab: { bottom: Spacing.four + FAB_SIZE + Spacing.three, opacity: 1 },
  fabText: { fontSize: 18, fontWeight: "700" },
});
