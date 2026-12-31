// The free Kundli page: whether this account can still make one, the form,
// and the download.
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@ishavya/shared-auth";
import {
  EMPTY_BIRTH, checkBirth, fetchKundliStatus, generateKundli, kundliErrorMessage, kundliFileName, searchPlaces,
  type BirthDetails, type KundliStatus, type PlaceMatch,
} from "./api";

/** Wait this long after the last keystroke before asking for suggestions. */
export const PLACE_SEARCH_DELAY_MS = 350;

/** What to show while it works, by seconds waited. */
export const PROGRESS: [number, string][] = [
  [0, "Getting your chart ready…"],
  [4, "Calculating the planets at your moment of birth…"],
  [10, "Drawing your charts and dasha timelines…"],
  [25, "Almost there. Lots of people are making theirs right now…"],
];

export function progressAt(seconds: number): string {
  let text = PROGRESS[0][1];
  for (const [at, t] of PROGRESS) if (seconds >= at) text = t;
  return text;
}

/** Starts the browser's download of the file. */
function saveFile(url: string, fileName: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function useKundli() {
  const { isLoggedIn, user, openAuth } = useAuth();
  const signedIn = isLoggedIn && !!user?.id;
  const qc = useQueryClient();
  const statusKey = ["kundli-status", user?.id];

  const status = useQuery<KundliStatus>({
    queryKey: statusKey,
    queryFn: fetchKundliStatus,
    enabled: signedIn,
    staleTime: 60_000,
  });

  // name stays null until they type, so the account's name shows by default
  // (it may arrive after the first render).
  const [draft, setDraft] = useState<Omit<BirthDetails, "name"> & { name: string | null }>({ ...EMPTY_BIRTH, name: null });
  const fullName = user?.user_metadata?.full_name || "";
  const form: BirthDetails = { ...draft, name: draft.name ?? fullName };
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  // Kept for this visit, so they can download it again: each account gets one.
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);

  // Place suggestions, from what they've typed (until they pick one).
  const [suggestions, setSuggestions] = useState<PlaceMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const query = draft.pick ? "" : draft.place.trim();
  useEffect(() => {
    if (query.length < 3) return;
    const ctrl = new AbortController();
    const id = setTimeout(() => {
      setSearching(true);
      searchPlaces(query, ctrl.signal)
        .then(list => { setSuggestions(list); setSearchFailed(false); })
        .catch(e => { if (e?.name !== "AbortError") { setSuggestions([]); setSearchFailed(true); } })
        .finally(() => { if (!ctrl.signal.aborted) setSearching(false); });
    }, PLACE_SEARCH_DELAY_MS);
    return () => { clearTimeout(id); ctrl.abort(); };
  }, [query]);

  // Progress text while waiting.
  useEffect(() => {
    if (!loading) return;
    const started = Date.now();
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(id);
  }, [loading]);

  // Free the PDF when it's replaced or they leave the page.
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);

  const setField = <K extends keyof BirthDetails>(key: K, value: BirthDetails[K]) => {
    // Typing in the place box again drops the earlier pick.
    setDraft(f => ({ ...f, [key]: value, ...(key === "place" ? { pick: null } : {}) }));
    if (key === "place" && String(value).trim().length < 3) setSuggestions([]);
    setError("");
  };

  const choosePlace = (m: PlaceMatch) => {
    setDraft(f => ({ ...f, place: m.label, pick: m }));
    setSuggestions([]);
    setError("");
  };

  const submit = async () => {
    if (!signedIn) { openAuth(); return; }
    const problem = checkBirth(form);
    if (problem) { setError(problem); return; }
    setSeconds(0);
    setLoading(true);
    setError("");
    try {
      const blob = await generateKundli(form);
      const next = { url: URL.createObjectURL(blob), name: kundliFileName(form.name) };
      setFile(next);
      saveFile(next.url, next.name);
      qc.setQueryData(statusKey, "done");
    } catch (e: any) {
      setError(kundliErrorMessage(e));
      if (e?.status === 401) openAuth();
      // Already made, or one in progress: show the right state.
      if (e?.status === 409) void qc.invalidateQueries({ queryKey: statusKey });
    } finally {
      setLoading(false);
    }
  };

  return {
    signedIn,
    signIn: openAuth,
    /** undefined while it's being checked. */
    status: signedIn ? status.data : undefined,
    statusLoading: signedIn && status.isLoading,
    statusError: signedIn && status.isError,
    retryStatus: () => void status.refetch(),
    form,
    setField,
    /** Shown only while they're typing and haven't picked one. */
    suggestions: draft.pick || query.length < 3 ? [] : suggestions,
    searching: !draft.pick && query.length >= 3 && searching,
    searchFailed: !draft.pick && query.length >= 3 && searchFailed,
    choosePlace,
    loading,
    progress: progressAt(seconds),
    error,
    file,
    downloadAgain: () => { if (file) saveFile(file.url, file.name); },
    submit,
  };
}
