export type HomeSection = "new" | "continue" | "history";
export type RunSource = "new" | "continue" | "history";

export type AppRoute =
  | { kind: "home"; section: HomeSection }
  | { kind: "designer" }
  | { kind: "help" }
  | { kind: "run"; source: RunSource; id: string };

export function parseAppRoute(pathname: string): AppRoute {
  const segments = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (segments[0] === "scenario-designer") {
    return { kind: "designer" };
  }
  if (segments[0] === "help") {
    return { kind: "help" };
  }
  if (segments[0] === "continue" && segments[1]) {
    return { kind: "run", source: "continue", id: segments[1] };
  }
  if (segments[0] === "history" && segments[1]) {
    return { kind: "run", source: "history", id: segments[1] };
  }
  if (segments[0] === "play" && segments[1]) {
    return { kind: "run", source: "new", id: segments[1] };
  }
  if (segments[0] === "continue") {
    return { kind: "home", section: "continue" };
  }
  if (segments[0] === "history") {
    return { kind: "home", section: "history" };
  }
  return { kind: "home", section: "new" };
}

export function pathForRoute(route: AppRoute): string {
  if (route.kind === "designer") return "/scenario-designer";
  if (route.kind === "help") return "/help";
  if (route.kind === "home") {
    if (route.section === "continue") return "/continue";
    if (route.section === "history") return "/history";
    return "/";
  }
  const id = encodeURIComponent(route.id);
  if (route.source === "continue") return `/continue/${id}`;
  if (route.source === "history") return `/history/${id}`;
  return `/play/${id}`;
}

export function parentRoute(route: AppRoute): AppRoute {
  if (route.kind === "run") {
    return { kind: "home", section: route.source };
  }
  return { kind: "home", section: "new" };
}

/** Label for a button that navigates back to `route`. */
export function routeBackLabel(route: AppRoute): string {
  if (route.kind === "designer") return "Back to Scenario Designer";
  if (route.kind === "home" && route.section === "continue") {
    return "Back to In-progress Runs";
  }
  if (route.kind === "home" && route.section === "history") {
    return "Back to Previous Plays";
  }
  return "Back to Start New";
}

export function parentRouteLabel(route: AppRoute): string {
  return routeBackLabel(parentRoute(route));
}
