import { useEffect, useRef, useState } from 'react';
import { Animated, GestureResponderEvent, LayoutRectangle, ScrollView } from 'react-native';

export function moveExercise<T>(rows: T[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) return rows;
  const next = rows.slice();
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}

// Cross a neighbor's midpoint with the leading edge of the dragged card.
export function destination(boxes: LayoutRectangle[], from: number, dy: number) {
  const source = boxes[from];
  let to = from;
  while (to > 0 && source.y + dy < boxes[to - 1].y + boxes[to - 1].height / 2) to--;
  while (to < boxes.length - 1 &&
    source.y + source.height + dy > boxes[to + 1].y + boxes[to + 1].height / 2) to++;
  return to;
}

type Drag = {
  from: number;
  to: number;
  boxes: LayoutRectangle[];
  startY: number;
  pointerY: number;
  startScroll: number;
  top?: number;
  frame?: number;
};

export function useExerciseOrder(ids: number[], move: (from: number, to: number) => void) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const viewport = useRef({ offset: 0, height: 0, content: 0 });
  const layouts = useRef(new Map<number, LayoutRectangle>());
  const drag = useRef<Drag | null>(null);
  const translation = useRef(new Animated.Value(0)).current;
  const [preview, setPreview] = useState<{ from: number; to: number; span: number } | null>(null);

  useEffect(() => () => {
    if (drag.current?.frame != null) cancelAnimationFrame(drag.current.frame);
    drag.current = null;
  }, []);

  function update(d: Drag) {
    const dy = d.pointerY - d.startY + viewport.current.offset - d.startScroll;
    translation.setValue(dy);
    const to = destination(d.boxes, d.from, dy);
    if (d.to !== to) {
      d.to = to;
      setPreview(previous => previous && { ...previous, to });
    }
  }

  function tick(d: Drag) {
    if (drag.current !== d) return;
    const view = viewport.current;
    if (d.top !== undefined && Math.abs(d.pointerY - d.startY) > 4) {
      const y = d.pointerY - d.top;
      const speed = y < 56 ? -8 : y > view.height - 56 ? 8 : 0;
      const offset = Math.max(0, Math.min(view.content - view.height, view.offset + speed));
      if (offset !== view.offset) {
        view.offset = offset;
        scroll.current?.scrollTo({ y: offset, animated: false });
        update(d);
      }
    }
    d.frame = requestAnimationFrame(() => tick(d));
  }

  function start(from: number, pageY: number) {
    const boxes = ids.map(id => layouts.current.get(id));
    if (drag.current || boxes.length < 2 || !boxes.every((box): box is LayoutRectangle => !!box)) return;
    const d: Drag = { from, to: from, boxes, startY: pageY, pointerY: pageY, startScroll: viewport.current.offset };
    drag.current = d;
    translation.setValue(0);
    const gap = boxes[1].y - boxes[0].y - boxes[0].height;
    setPreview({ from, to: from, span: boxes[from].height + gap });
    scroll.current?.measureInWindow((_, top) => { d.top = top; });
    tick(d);
  }

  function finish(commit: boolean) {
    const d = drag.current;
    if (!d) return;
    if (d.frame != null) cancelAnimationFrame(d.frame);
    drag.current = null;
    setPreview(null);
    if (commit && d.from !== d.to) move(d.from, d.to);
  }

  function cardStyle(index: number) {
    if (!preview) return;
    const { from, to, span } = preview;
    if (index === from) return { zIndex: 10, transform: [{ translateY: translation }] };
    if (index > from && index <= to) return { transform: [{ translateY: -span }] };
    if (index < from && index >= to) return { transform: [{ translateY: span }] };
  }

  return {
    scroll, viewport, layouts, cardStyle, active: preview?.from,
    handle: (index: number) => ({
      onStartShouldSetResponder: () => true,
      onResponderGrant: (event: GestureResponderEvent) => start(index, event.nativeEvent.pageY),
      onResponderMove: (event: GestureResponderEvent) => {
        if (!drag.current) return;
        drag.current.pointerY = event.nativeEvent.pageY;
        update(drag.current);
      },
      onResponderRelease: () => finish(true),
      onResponderTerminationRequest: () => false,
      onResponderTerminate: () => finish(false),
    }),
  };
}
