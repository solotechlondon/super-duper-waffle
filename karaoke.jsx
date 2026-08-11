import React, { useEffect, useMemo, useRef, useState, useDeferredValue } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Music2,
  Plus,
  Search,
  Trash2,
  Mic2,
  Star,
  Clock3,
  CheckCircle2,
  Eye,
  ShieldCheck,
  Check,
  SkipForward,
  ListOrdered,
  Guitar,
  Tv,
  Sparkles,
  QrCode,
  BellRing,
  FastForward,
  PauseCircle,
  ArrowDownUp,
  ScanLine,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const SONG_CATALOG = [
  { song: "Dancing Queen", artist: "ABBA" },
  { song: "Highway to Hell", artist: "AC-DC" },
  { song: "Rolling in the Deep", artist: "Adele" },
  { song: "Valerie", artist: "Amy Winehouse" },
  { song: "I Bet That You Look Good On The Dancefloor", artist: "Arctic Monkeys" },
  { song: "Respect", artist: "Aretha Franklin" },
  { song: "Everybody (Backstreet's Back)", artist: "Backstreet Boys" },
  { song: "Fight for Your Right", artist: "Beastie Boys" },
  { song: "Sabotage", artist: "Beastie Boys" },
  { song: "Crazy in Love", artist: "Beyoncé" },
  { song: "All The Small Things", artist: "Blink-182" },
  { song: "What's My Age Again?", artist: "Blink-182" },
  { song: "Parklife", artist: "Blur" },
  { song: "Song 2", artist: "Blur" },
  { song: "Living on a Prayer", artist: "Bon Jovi" },
  { song: "Total Eclipse of the Heart", artist: "Bonnie Tyler" },
  { song: "Hit Me Baby One More Time", artist: "Britney Spears" },
  { song: "When You're Gone", artist: "Bryan Adams & Mel C" },
  { song: "Run to You", artist: "Bryan Adams" },
  { song: "Summer of '69", artist: "Bryan Adams" },
  { song: "Mustang Sally", artist: "Buddy Guy" },
  { song: "Genie in a Bottle", artist: "Christina Aguilera" },
  { song: "Johnny B. Goode", artist: "Chuck Berry" },
  { song: "Girls Just Want to Have Fun", artist: "Cyndi Lauper" },
  { song: "Get Lucky", artist: "Daft Punk" },
  { song: "If You're Not the One", artist: "Daniel Bedingfield" },
  { song: "Let's Dance", artist: "David Bowie" },
  { song: "Starman", artist: "David Bowie" },
  { song: "Ziggy Stardust", artist: "David Bowie" },
  { song: "Breakfast at Tiffany's", artist: "Deep Blue Something" },
  { song: "9 to 5", artist: "Dolly Parton" },
  { song: "Forget About Dre", artist: "Dr. Dre" },
  { song: "Save Tonight", artist: "Eagle Eye Cherry" },
  { song: "Thinking Out Loud", artist: "Ed Sheeran" },
  { song: "Gay Bar", artist: "Electric Six" },
  { song: "Suspicious Minds", artist: "Elvis Presley" },
  { song: "A Little Respect", artist: "Erasure" },
  { song: "Go Your Own Way", artist: "Fleetwood Mac" },
  { song: "You've Got the Love", artist: "Florence + the Machine" },
  { song: "Best of You", artist: "Foo Fighters" },
  { song: "Big Me", artist: "Foo Fighters" },
  { song: "Everlong", artist: "Foo Fighters" },
  { song: "Learn to Fly", artist: "Foo Fighters" },
  { song: "My Hero", artist: "Foo Fighters" },
  { song: "Times Like These", artist: "Foo Fighters" },
  { song: "All Right Now", artist: "Free" },
  { song: "Faith", artist: "George Michael" },
  { song: "Love Machine", artist: "Girls Aloud" },
  { song: "I Will Survive", artist: "Gloria Gaynor" },
  { song: "Crazy", artist: "Gnarls Barkley" },
  { song: "Feel Good Inc", artist: "Gorillaz" },
  { song: "Basket Case", artist: "Green Day" },
  { song: "Sweet Child O' Mine", artist: "Guns N' Roses" },
  { song: "MmmBop", artist: "Hanson" },
  { song: "I Feel Good", artist: "James Brown" },
  { song: "99 Problems", artist: "Jay-Z" },
  { song: "Are You Gonna Be My Girl", artist: "Jet" },
  { song: "You Can Leave Your Hat On", artist: "Joe Cocker" },
  { song: "Can't Stop the Feeling", artist: "Justin Timberlake" },
  { song: "I Predict a Riot", artist: "Kaiser Chiefs" },
  { song: "Walking on Sunshine", artist: "Katrina and the Waves" },
  { song: "I Kissed a Girl", artist: "Katy Perry" },
  { song: "Since You've Been Gone", artist: "Kelly Clarkson" },
  { song: "Sex on Fire", artist: "Kings of Leon" },
  { song: "Can't Get You Out of My Head", artist: "Kylie Minogue" },
  { song: "Lady Marmalade", artist: "Labelle" },
  { song: "Sweet Home Alabama", artist: "Lynyrd Skynyrd" },
  { song: "All I Want For Christmas Is You", artist: "Mariah Carey" },
  { song: "Lapdance", artist: "N.E.R.D." },
  { song: "Torn", artist: "Natalie Imbruglia" },
  { song: "Maneater", artist: "Nelly Furtado" },
  { song: "Feeling Good", artist: "Nina Simone" },
  { song: "Smells Like Teen Spirit", artist: "Nirvana" },
  { song: "Don't Look Back in Anger", artist: "Oasis" },
  { song: "Half the World Away", artist: "Oasis" },
  { song: "Live Forever", artist: "Oasis" },
  { song: "Morning Glory", artist: "Oasis" },
  { song: "Roll With It", artist: "Oasis" },
  { song: "She's Electric", artist: "Oasis" },
  { song: "Hey Ya", artist: "Outkast" },
  { song: "Fever", artist: "Peggy Lee" },
  { song: "Happy", artist: "Pharrell Williams" },
  { song: "Kiss", artist: "Prince" },
  { song: "Purple Rain", artist: "Prince" },
  { song: "Common People", artist: "Pulp" },
  { song: "Crazy Little Thing Called Love", artist: "Queen" },
  { song: "Tie Your Mother Down", artist: "Queen" },
  { song: "I Wanna Make It Wit Chu", artist: "Queens of the Stone Age" },
  { song: "Ignition (Remix)", artist: "R. Kelly" },
  { song: "Creep", artist: "Radiohead" },
  { song: "Killing in the Name", artist: "Rage Against the Machine" },
  { song: "Place Your Hands", artist: "Reef" },
  { song: "Umbrella", artist: "Rihanna" },
  { song: "Honky Tonk Woman", artist: "Rolling Stones" },
  { song: "Jumpin' Jack Flash", artist: "Rolling Stones" },
  { song: "Man! I Feel Like a Woman", artist: "Shania Twain" },
  { song: "Wannabe", artist: "Spice Girls" },
  { song: "Dakota", artist: "Stereophonics" },
  { song: "Superstition", artist: "Stevie Wonder" },
  { song: "No Scrubs", artist: "TLC" },
  { song: "Back For Good", artist: "Take That" },
  { song: "Shake It Off", artist: "Taylor Swift" },
  { song: "Fuck Her Gently", artist: "Tenacious D" },
  { song: "A Hard Day's Night", artist: "The Beatles" },
  { song: "Day Tripper", artist: "The Beatles" },
  { song: "I Saw Her Standing There", artist: "The Beatles" },
  { song: "Dreaming of You", artist: "The Coral" },
  { song: "Mr Brightside", artist: "The Killers" },
  { song: "Somebody Told Me", artist: "The Killers" },
  { song: "You Really Got Me", artist: "The Kinks" },
  { song: "Daydream Believer", artist: "The Monkees" },
  { song: "Pretty Fly (For a White Guy)", artist: "The Offspring" },
  { song: "500 Miles", artist: "The Proclaimers" },
  { song: "Last Night", artist: "The Strokes" },
  { song: "Wild Thing", artist: "The Troggs" },
  { song: "7 Nation Army", artist: "The White Stripes" },
  { song: "My Generation", artist: "The Who" },
  { song: "Free Fallin'", artist: "Tom Petty" },
  { song: "Brown Eyed Girl", artist: "Van Morrison" },
  { song: "Buddy Holly", artist: "Weezer" },
  { song: "Island in the Sun", artist: "Weezer" },
  { song: "Play That Funky Music", artist: "Wild Cherry" },
  { song: "Merry Christmas Everybody", artist: "Slade" },
  { song: "Last Christmas", artist: "George Michael" },
  { song: "Three Lions", artist: "Baddiel & Skinner" },
];

const starterRequests = [
  {
    id: 1,
    song: "Mr Brightside",
    artist: "The Killers",
    requestedBy: "Stu",
    singers: "Stu + Jay",
    status: "pending",
    priority: "high",
    notes: "Late-night guaranteed screamer",
    addedAt: "18:45",
    confirmedAt: null,
    position: null,
  },
  {
    id: 2,
    song: "Dancing Queen",
    artist: "ABBA",
    requestedBy: "Mary",
    singers: "Mary + Bridesmaids",
    status: "queued",
    priority: "medium",
    notes: "Peak dance floor moment",
    addedAt: "19:10",
    confirmedAt: "19:22",
    position: 2,
  },
  {
    id: 3,
    song: "Angels",
    artist: "Robbie Williams",
    requestedBy: "Tyler",
    singers: "Tyler",
    status: "singing",
    priority: "high",
    notes: "Main character energy",
    addedAt: "19:20",
    confirmedAt: "19:24",
    position: 1,
  },
  {
    id: 4,
    song: "Don't Stop Me Now",
    artist: "Queen",
    requestedBy: "Hannah",
    singers: "Hannah + Table 4",
    status: "done",
    priority: "medium",
    notes: "Already brought the house down",
    addedAt: "18:30",
    confirmedAt: "18:40",
    position: null,
  },
];

const priorityStyles = {
  low: "bg-white text-slate-700 border-slate-200",
  medium: "bg-slate-100 text-slate-800 border-slate-200",
  high: "bg-slate-900 text-white border-slate-900",
};

const statusLabels = {
  pending: "Awaiting moderator",
  queued: "Confirmed",
  singing: "Now singing",
  done: "Completed",
};

const STORAGE_KEY = "tylers-wedding-karaoke-state-v5";

const BAND_SET_TEMPLATE = [
  { id: "set-1", label: "Current song", type: "current" },
  { id: "set-2", label: "Next up", type: "next" },
  { id: "set-3", label: "After that", type: "third" },
  { id: "set-4", label: "Wildcard", type: "wildcard" },
];

// ─── Pure utilities (no component deps) ──────────────────────────────────────

function normaliseText(value) {
  return String(value || "").trim().toLowerCase();
}

function getCurrentTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getSongsAway(request, requests) {
  if (request.status === "done") return "Done";
  if (request.status === "singing") return "You're on now";
  if (request.status === "pending") return "Awaiting moderator";
  const away = Math.max(0, (request.position ?? 999) - 1);
  if (away === 0) return "You're next";
  if (away === 1) return "1 song away";
  return `${away} songs away`;
}

// ─── Queue logic ──────────────────────────────────────────────────────────────

function reindexQueuedSongs(items) {
  const current = items.find((r) => r.status === "singing") || null;
  const queued = items
    .filter((r) => r.status === "queued")
    .sort((a, b) => (a.position ?? 999) - (b.position ?? 999));
  const updated = items.map((r) => {
    if (r.status === "queued") return { ...r, position: null };
    if (r.status === "singing") return { ...r, position: 1 };
    return r;
  });
  queued.forEach((q, index) => {
    const target = updated.find((r) => r.id === q.id);
    if (target) target.position = current ? index + 2 : index + 1;
  });
  return updated;
}

function queueSong(items, id) {
  const next = items.map((r) =>
    r.id === id
      ? { ...r, status: "queued", confirmedAt: getCurrentTime() }
      : r
  );
  return reindexQueuedSongs(next);
}

function startSong(items, id) {
  const next = items.map((r) => {
    if (r.id === id) return { ...r, status: "singing" };
    if (r.status === "singing") return { ...r, status: "queued" };
    return r;
  });
  return reindexQueuedSongs(next);
}

function finishSong(items, id) {
  const next = items.map((r) => (r.id === id ? { ...r, status: "done", position: null } : r));
  const reindexed = reindexQueuedSongs(next);
  const firstQueued = reindexed
    .filter((r) => r.status === "queued")
    .sort((a, b) => (a.position ?? 999) - (b.position ?? 999))[0];
  return firstQueued ? startSong(reindexed, firstQueued.id) : reindexed;
}

function moveSongToNext(items, id) {
  const current = items.find((r) => r.status === "singing");
  const queueStart = current ? 2 : 1;
  const queued = items
    .filter((r) => r.status === "queued" && r.id !== id)
    .sort((a, b) => (a.position ?? 999) - (b.position ?? 999));
  const target = items.find((r) => r.id === id);
  if (!target || target.status !== "queued") return items;
  const reordered = [target, ...queued];
  const next = items.map((r) => {
    if (r.status !== "queued") return r;
    const index = reordered.findIndex((x) => x.id === r.id);
    return index >= 0 ? { ...r, position: queueStart + index } : r;
  });
  return reindexQueuedSongs(next);
}

function delayQueuedSong(items, id) {
  const target = items.find((r) => r.id === id);
  if (!target || target.status !== "queued") return items;
  const current = items.find((r) => r.status === "singing");
  const queueStart = current ? 2 : 1;
  const queued = items
    .filter((r) => r.status === "queued" && r.id !== id)
    .sort((a, b) => (a.position ?? 999) - (b.position ?? 999));
  const reordered = [...queued, target];
  const next = items.map((r) => {
    if (r.status !== "queued") return r;
    const index = reordered.findIndex((x) => x.id === r.id);
    return index >= 0 ? { ...r, position: queueStart + index } : r;
  });
  return reindexQueuedSongs(next);
}

function runQueueSelfTests() {
  const base = [
    { id: 1, status: "pending", position: null },
    { id: 2, status: "queued", position: 2 },
    { id: 3, status: "singing", position: 1 },
    { id: 4, status: "queued", position: 3 },
  ];
  const moved = moveSongToNext(base, 4);
  console.assert(moved.find((x) => x.id === 4)?.position === 2, "moveSongToNext should move target to next slot");
  const delayed = delayQueuedSong(base, 2);
  console.assert(delayed.find((x) => x.id === 2)?.position === 3, "delayQueuedSong should move target later");
  const started = startSong(base, 2);
  console.assert(started.find((x) => x.id === 2)?.status === "singing", "startSong should set selected song to singing");
  const finished = finishSong(base, 3);
  console.assert(finished.find((x) => x.id === 2)?.status === "singing", "finishSong should promote next queued song");
}

// ─── Sub-components (defined outside to keep stable identity across renders) ──

const StatCard = React.memo(function StatCard({ icon, label, value }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">{icon}</div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
});

const RequestCard = React.memo(function RequestCard({ request, actions }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={priorityStyles[request.priority] ?? priorityStyles.medium}>
                  <Star className="mr-1 h-3.5 w-3.5" />
                  {request.priority}
                </Badge>
                <Badge variant="outline" className="border-slate-200 text-slate-700">
                  {statusLabels[request.status]}
                </Badge>
                <Badge variant="outline" className="border-slate-200 text-slate-700">
                  <Clock3 className="mr-1 h-3.5 w-3.5" />
                  {request.addedAt}
                </Badge>
                {request.position ? (
                  <Badge variant="outline" className="border-slate-200 text-slate-700">
                    <ListOrdered className="mr-1 h-3.5 w-3.5" />
                    Queue #{request.position}
                  </Badge>
                ) : null}
              </div>
              <div>
                <h3 className="text-xl font-semibold text-slate-900">{request.song}</h3>
                <p className="text-sm text-slate-500">{request.artist}</p>
              </div>
              <div className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Requested by</p>
                  <p className="font-medium">{request.requestedBy}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Performers</p>
                  <p className="font-medium">{request.singers}</p>
                </div>
              </div>
              {request.notes ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-white p-3 text-sm text-slate-600">
                  {request.notes}
                </div>
              ) : null}
            </div>
            <div className="flex min-w-[240px] flex-col gap-2">
              {request.status === "pending" ? (
                <>
                  <Button className="justify-start rounded-xl" onClick={() => actions.confirm(request.id)}>
                    <Check className="mr-2 h-4 w-4" />
                    Confirm request
                  </Button>
                  <Button className="justify-start rounded-xl" variant="destructive" onClick={() => actions.remove(request.id)}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Reject / remove
                  </Button>
                </>
              ) : (
                <>
                  <Button className="justify-start rounded-xl" variant="secondary" onClick={() => actions.start(request.id)}>
                    <Mic2 className="mr-2 h-4 w-4" />
                    Make current song
                  </Button>
                  {request.status === "queued" ? (
                    <Button className="justify-start rounded-xl" variant="outline" onClick={() => actions.bumpToNext(request.id)}>
                      <SkipForward className="mr-2 h-4 w-4" />
                      Move to next up
                    </Button>
                  ) : null}
                  {request.status === "singing" ? (
                    <Button className="justify-start rounded-xl" variant="outline" onClick={() => actions.complete(request.id)}>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Mark finished + pull next in
                    </Button>
                  ) : null}
                  <Button className="justify-start rounded-xl" variant="outline" onClick={() => actions.fastTrack(request.id)}>
                    <FastForward className="mr-2 h-4 w-4" />
                    Fast-track now
                  </Button>
                  {request.status === "queued" ? (
                    <Button className="justify-start rounded-xl" variant="outline" onClick={() => actions.delay(request.id)}>
                      <PauseCircle className="mr-2 h-4 w-4" />
                      Delay song
                    </Button>
                  ) : null}
                  <Button className="justify-start rounded-xl" variant="destructive" onClick={() => actions.remove(request.id)}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Remove
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
});

const GuestCard = React.memo(function GuestCard({ title, subtitle, request, accent = "bg-slate-100" }) {
  return (
    <Card className="rounded-[1.75rem] border-slate-200 shadow-sm">
      <CardContent className="p-6">
        <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${accent}`}>
          <Music2 className="h-5 w-5 text-slate-700" />
        </div>
        <div className="flex items-center gap-2">
          <p className="text-sm uppercase tracking-wide text-slate-500">{title}</p>
          {request?.status === "singing" && (
            <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
          )}
        </div>
        {request ? (
          <div className="mt-3 space-y-1">
            <h3 className="text-2xl font-bold text-slate-900">{request.song}</h3>
            <p className="text-sm text-slate-500">{request.artist}</p>
            <p className="pt-2 text-base font-medium text-slate-700">{subtitle}: {request.singers}</p>
          </div>
        ) : (
          <div className="mt-3 space-y-1">
            <h3 className="text-2xl font-bold text-slate-900">Waiting for chaos</h3>
            <p className="text-sm text-slate-500">No song in this slot yet</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
});

// ─── Main app ─────────────────────────────────────────────────────────────────

export default function TylersWeddingKaraokeApp() {
  const [requests, setRequests] = useState(starterRequests);
  const [moderationQuery, setModerationQuery] = useState("");
  const [moderationFilter, setModerationFilter] = useState("all");
  const [guestSearch, setGuestSearch] = useState("");
  const [activeView, setActiveView] = useState("moderator");
  const [displayMode, setDisplayMode] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [lastNotifiedIds, setLastNotifiedIds] = useState([]);
  const [guestSubmitted, setGuestSubmitted] = useState(false);
  const [form, setForm] = useState({
    song: "",
    artist: "",
    requestedBy: "",
    singers: "",
    priority: "medium",
    notes: "",
  });
  const [guestRequestForm, setGuestRequestForm] = useState({
    song: "",
    artist: "",
    requestedBy: "",
    singers: "",
  });

  const scrollRef = useRef(null);
  const testsRanRef = useRef(false);

  // Defer heavy search filtering until after input updates settle
  const deferredModerationQuery = useDeferredValue(moderationQuery);
  const deferredGuestSearch = useDeferredValue(guestSearch);

  useEffect(() => {
    if (!testsRanRef.current) {
      runQueueSelfTests();
      testsRanRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    try {
      setRequests(JSON.parse(saved));
    } catch {
      setRequests(starterRequests);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
  }, [requests]);

  // Stable action map — setRequests is stable so deps array stays empty
  const actions = useMemo(() => ({
    confirm: (id) => setRequests((prev) => queueSong(prev, id)),
    start: (id) => setRequests((prev) => startSong(prev, id)),
    complete: (id) => setRequests((prev) => finishSong(prev, id)),
    bumpToNext: (id) => setRequests((prev) => moveSongToNext(prev, id)),
    delay: (id) => setRequests((prev) => delayQueuedSong(prev, id)),
    fastTrack: (id) => setRequests((prev) => startSong(prev, id)),
    remove: (id) => setRequests((prev) => prev.filter((r) => r.id !== id)),
  }), []);

  const metrics = useMemo(() => {
    const pending = requests.filter((r) => r.status === "pending").length;
    const queued = requests.filter((r) => r.status === "queued").length;
    const singing = requests.filter((r) => r.status === "singing").length;
    const done = requests.filter((r) => r.status === "done").length;
    return { pending, queued, singing, done, total: requests.length };
  }, [requests]);

  const confirmedQueue = useMemo(() => {
    return requests
      .filter((r) => r.status === "queued" || r.status === "singing")
      .sort((a, b) => {
        if (a.status === "singing" && b.status !== "singing") return -1;
        if (b.status === "singing" && a.status !== "singing") return 1;
        return (a.position ?? 999) - (b.position ?? 999);
      });
  }, [requests]);

  const pendingRequests = useMemo(() => requests.filter((r) => r.status === "pending"), [requests]);

  const moderationRequests = useMemo(() => {
    const q = normaliseText(deferredModerationQuery);
    return requests
      .filter((r) => {
        const matchesQuery =
          !q ||
          normaliseText(r.song).includes(q) ||
          normaliseText(r.artist).includes(q) ||
          normaliseText(r.requestedBy).includes(q) ||
          normaliseText(r.singers).includes(q);
        const matchesFilter = moderationFilter === "all" ? true : r.status === moderationFilter;
        return matchesQuery && matchesFilter;
      })
      .sort((a, b) => {
        const order = { pending: 0, singing: 1, queued: 2, done: 3 };
        if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
        return (a.position ?? 999) - (b.position ?? 999);
      });
  }, [requests, deferredModerationQuery, moderationFilter]);

  const guestVisibleCards = useMemo(() => {
    const current = confirmedQueue.find((r) => r.status === "singing") || null;
    const nowUp = confirmedQueue.find((r) => r.status === "queued") || null;
    const q = normaliseText(deferredGuestSearch);
    const searchable = q
      ? requests.filter(
          (r) =>
            normaliseText(r.requestedBy).includes(q) ||
            normaliseText(r.singers).includes(q) ||
            normaliseText(r.song).includes(q)
        )
      : [];
    return { current, nowUp, searchable };
  }, [requests, confirmedQueue, deferredGuestSearch]);

  const bandViewSongs = useMemo(() => {
    const current = confirmedQueue.find((r) => r.status === "singing") || null;
    const upcoming = confirmedQueue.filter((r) => r.status === "queued");
    return BAND_SET_TEMPLATE.map((slot) => {
      if (slot.type === "current") return { ...slot, request: current };
      if (slot.type === "next") return { ...slot, request: upcoming[0] || null };
      if (slot.type === "third") return { ...slot, request: upcoming[1] || null };
      return { ...slot, request: upcoming[2] || null };
    });
  }, [confirmedQueue]);

  const notifySoonRequests = useMemo(() => {
    return requests.filter((r) => r.status === "queued" && (r.position === 2 || r.position === 3));
  }, [requests]);

  useEffect(() => {
    if (!autoScroll || !displayMode || activeView !== "band") return;
    const el = scrollRef.current;
    if (!el) return;
    let rafId = 0;
    let direction = 1;
    let lastTime = 0;
    const tick = (time) => {
      if (!lastTime) lastTime = time;
      const delta = time - lastTime;
      lastTime = time;
      el.scrollTop += direction * (delta * 0.03);
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) direction = -1;
      if (el.scrollTop <= 0) direction = 1;
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoScroll, displayMode, activeView, bandViewSongs]);

  useEffect(() => {
    if (!notificationsEnabled || typeof window === "undefined" || !("Notification" in window)) return;
    const eligible = notifySoonRequests.filter((r) => !lastNotifiedIds.includes(r.id));
    if (!eligible.length) return;
    if (Notification.permission === "default") {
      Notification.requestPermission();
      return;
    }
    if (Notification.permission === "granted") {
      eligible.forEach((r) => {
        const message = r.position === 2 ? "You're up next" : "You're up in 2 songs";
        new Notification(`Karaoke heads-up for ${r.singers}`, { body: `${r.song} • ${message}` });
      });
      setLastNotifiedIds((prev) => [...prev, ...eligible.map((r) => r.id)]);
    }
  }, [notifySoonRequests, notificationsEnabled, lastNotifiedIds]);

  const matchingSongs = useMemo(() => {
    const q = normaliseText(form.song);
    if (!q) return SONG_CATALOG.slice(0, 12);
    return SONG_CATALOG.filter(
      (item) => normaliseText(item.song).includes(q) || normaliseText(item.artist).includes(q)
    ).slice(0, 12);
  }, [form.song]);

  const exactSongMatch = useMemo(() => {
    const title = normaliseText(form.song);
    return SONG_CATALOG.find((item) => normaliseText(item.song) === title) || null;
  }, [form.song]);

  const duplicateRequests = useMemo(() => {
    const title = normaliseText(form.song);
    if (!title) return [];
    return requests.filter((r) => normaliseText(r.song) === title && r.status !== "done");
  }, [form.song, requests]);

  const guestMatchingSongs = useMemo(() => {
    const q = normaliseText(guestRequestForm.song);
    if (!q) return SONG_CATALOG.slice(0, 10);
    return SONG_CATALOG.filter(
      (item) => normaliseText(item.song).includes(q) || normaliseText(item.artist).includes(q)
    ).slice(0, 10);
  }, [guestRequestForm.song]);

  const guestExactSongMatch = useMemo(() => {
    const title = normaliseText(guestRequestForm.song);
    return SONG_CATALOG.find((item) => normaliseText(item.song) === title) || null;
  }, [guestRequestForm.song]);

  const guestDuplicateRequests = useMemo(() => {
    const title = normaliseText(guestRequestForm.song);
    if (!title) return [];
    return requests.filter((r) => normaliseText(r.song) === title && r.status !== "done");
  }, [guestRequestForm.song, requests]);

  const qrValue = useMemo(
    () => `Guest Requests • Open guest view on this device • Current tab: ${activeView}`,
    [activeView]
  );

  const addRequest = () => {
    if (!form.song.trim() || !form.requestedBy.trim()) return;
    const matchedSong = SONG_CATALOG.find((item) => normaliseText(item.song) === normaliseText(form.song));
    const next = {
      id: Date.now(),
      song: matchedSong?.song || form.song.trim(),
      artist: matchedSong?.artist || form.artist.trim() || "Unknown Artist",
      requestedBy: form.requestedBy.trim(),
      singers: form.singers.trim() || form.requestedBy.trim(),
      priority: form.priority,
      notes: form.notes.trim(),
      status: "pending",
      addedAt: getCurrentTime(),
      confirmedAt: null,
      position: null,
    };
    setRequests((prev) => [next, ...prev]);
    setForm({ song: "", artist: "", requestedBy: "", singers: "", priority: "medium", notes: "" });
  };

  const addGuestRequest = () => {
    if (!guestRequestForm.song.trim() || !guestRequestForm.requestedBy.trim()) return;
    const matchedSong = SONG_CATALOG.find((item) => normaliseText(item.song) === normaliseText(guestRequestForm.song));
    const next = {
      id: Date.now(),
      song: matchedSong?.song || guestRequestForm.song.trim(),
      artist: matchedSong?.artist || guestRequestForm.artist.trim() || "Unknown Artist",
      requestedBy: guestRequestForm.requestedBy.trim(),
      singers: guestRequestForm.singers.trim() || guestRequestForm.requestedBy.trim(),
      priority: "medium",
      notes: "Submitted from guest view",
      status: "pending",
      addedAt: getCurrentTime(),
      confirmedAt: null,
      position: null,
    };
    setRequests((prev) => [next, ...prev]);
    setGuestRequestForm({ song: "", artist: "", requestedBy: "", singers: "" });
    setGuestSubmitted(true);
    setTimeout(() => setGuestSubmitted(false), 4000);
  };

  const skipCurrentSong = () => {
    const current = requests.find((r) => r.status === "singing");
    if (current) setRequests((prev) => finishSong(prev, current.id));
  };

  const requestNotificationPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    setNotificationsEnabled(permission === "granted");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-amber-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-[2rem] border border-white/60 bg-white/80 shadow-xl backdrop-blur"
        >
          <div className="grid gap-6 p-6 md:grid-cols-[1.4fr_1fr] md:p-8">
            <div className="space-y-4">
              <Badge variant="outline" className="rounded-full border-rose-200 bg-rose-50 px-3 py-1 text-rose-700">
                Tyler's Wedding Karaoke Control Room
              </Badge>
              <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-5xl">
                  Moderate the madness, keep the mystery.
                </h1>
                <p className="max-w-2xl text-base text-slate-600 md:text-lg">
                  Guests can see what's on now and how far away they are, while the moderator controls what gets confirmed and what stays hidden.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <StatCard icon={<ShieldCheck className="h-5 w-5" />} label="Pending" value={metrics.pending} />
              <StatCard icon={<Clock3 className="h-5 w-5" />} label="Confirmed" value={metrics.queued} />
              <StatCard icon={<Mic2 className="h-5 w-5" />} label="Live Now" value={metrics.singing} />
              <StatCard icon={<CheckCircle2 className="h-5 w-5" />} label="Done" value={metrics.done} />
            </div>
          </div>
        </motion.div>

        <Tabs value={activeView} onValueChange={setActiveView} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 rounded-2xl">
            <TabsTrigger value="moderator" className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              Moderator dashboard
              {metrics.pending > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-xs text-white">
                  {metrics.pending}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="guest">
              <Eye className="mr-2 h-4 w-4" />
              Guest display
            </TabsTrigger>
            <TabsTrigger value="band">
              <Guitar className="mr-2 h-4 w-4" />
              Band view
            </TabsTrigger>
          </TabsList>

          {/* ── Moderator tab ── */}
          <TabsContent value="moderator" className="space-y-6">
            <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
              <Card className="rounded-[1.75rem] border-slate-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-2xl">Add request</CardTitle>
                  <CardDescription>
                    New requests land in moderation first, so nobody can sneak five Oasis songs in a row.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Input
                      list="karaoke-song-list"
                      placeholder="Song title"
                      value={form.song}
                      onChange={(e) => {
                        const value = e.target.value;
                        const match = SONG_CATALOG.find((item) => normaliseText(item.song) === normaliseText(value));
                        setForm((prev) => ({ ...prev, song: value, artist: match?.artist || prev.artist }));
                      }}
                    />
                    <datalist id="karaoke-song-list">
                      {SONG_CATALOG.map((item) => (
                        <option key={`${item.song}-${item.artist}`} value={item.song}>{item.artist}</option>
                      ))}
                    </datalist>
                    <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                      <span className="font-medium text-slate-800">Song library:</span> {SONG_CATALOG.length} songs loaded
                      {exactSongMatch ? <span className="block text-slate-500">Matched artist: {exactSongMatch.artist}</span> : null}
                    </div>
                    {matchingSongs.length ? (
                      <div className="rounded-xl border border-slate-200 p-3">
                        <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">
                          {form.song ? "Suggestions" : "Browse songs"}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {matchingSongs.map((item) => (
                            <button
                              key={`${item.song}-${item.artist}`}
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, song: item.song, artist: item.artist }))}
                              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm text-slate-700 transition hover:bg-slate-50"
                            >
                              {item.song}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {duplicateRequests.length ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                        Already requested: {duplicateRequests.map((r) => `${r.song} for ${r.singers}`).join(", ")}
                      </div>
                    ) : null}
                  </div>
                  <Input
                    placeholder="Artist"
                    value={form.artist}
                    onChange={(e) => setForm((prev) => ({ ...prev, artist: e.target.value }))}
                  />
                  <Input
                    placeholder="Requested by"
                    value={form.requestedBy}
                    onChange={(e) => setForm((prev) => ({ ...prev, requestedBy: e.target.value }))}
                  />
                  <Input
                    placeholder="Who is singing?"
                    value={form.singers}
                    onChange={(e) => setForm((prev) => ({ ...prev, singers: e.target.value }))}
                  />
                  <Select value={form.priority} onValueChange={(value) => setForm((prev) => ({ ...prev, priority: value }))}>
                    <SelectTrigger><SelectValue placeholder="Priority" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low priority</SelectItem>
                      <SelectItem value="medium">Medium priority</SelectItem>
                      <SelectItem value="high">High priority</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Notes"
                    value={form.notes}
                    onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                  />
                  <Button onClick={addRequest} className="w-full rounded-xl py-6 text-base">
                    <Plus className="mr-2 h-4 w-4" />
                    Add to moderation queue
                  </Button>
                </CardContent>
              </Card>

              <div className="space-y-4">
                <Card className="rounded-[1.75rem] border-slate-200 shadow-sm">
                  <CardContent className="grid gap-4 p-5 lg:grid-cols-[1fr_220px]">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        className="pl-9"
                        placeholder="Search songs, artists, requesters, singers"
                        value={moderationQuery}
                        onChange={(e) => setModerationQuery(e.target.value)}
                      />
                    </div>
                    <Select value={moderationFilter} onValueChange={setModerationFilter}>
                      <SelectTrigger><SelectValue placeholder="Filter status" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="pending">Awaiting moderator</SelectItem>
                        <SelectItem value="queued">Confirmed</SelectItem>
                        <SelectItem value="singing">Now singing</SelectItem>
                        <SelectItem value="done">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>

                <div className="grid gap-4 lg:grid-cols-2">
                  <Card className="rounded-[1.75rem] border-slate-200 shadow-sm">
                    <CardHeader>
                      <CardTitle>Awaiting approval</CardTitle>
                      <CardDescription>{pendingRequests.length} requests waiting for the nod.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {pendingRequests.length ? (
                        pendingRequests.map((request) => (
                          <div key={request.id} className="rounded-2xl border border-slate-200 p-4">
                            <p className="font-semibold text-slate-900">{request.song}</p>
                            <p className="text-sm text-slate-500">{request.artist}</p>
                            <p className="mt-2 text-sm text-slate-700">{request.singers}</p>
                            <div className="mt-3 flex gap-2">
                              <Button size="sm" className="rounded-xl" onClick={() => actions.confirm(request.id)}>
                                <Check className="mr-1 h-4 w-4" /> Confirm
                              </Button>
                              <Button size="sm" variant="destructive" className="rounded-xl" onClick={() => actions.remove(request.id)}>
                                <Trash2 className="mr-1 h-4 w-4" /> Remove
                              </Button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-slate-500">No pending requests. Suspiciously calm.</p>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="rounded-[1.75rem] border-slate-200 shadow-sm">
                    <CardHeader>
                      <CardTitle>Live queue</CardTitle>
                      <CardDescription>Only the moderator sees the full upcoming order.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {confirmedQueue.length ? (
                        confirmedQueue.map((request) => (
                          <div key={request.id} className="flex items-center justify-between rounded-2xl border border-slate-200 p-4">
                            <div>
                              <p className="font-semibold text-slate-900">{request.song}</p>
                              <p className="text-sm text-slate-500">{request.singers}</p>
                            </div>
                            <Badge variant="outline" className="border-slate-200 text-slate-700">
                              {request.status === "singing" ? "On now" : `#${request.position}`}
                            </Badge>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-slate-500">No confirmed songs yet.</p>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <Card className="rounded-[1.75rem] border-slate-200 shadow-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FastForward className="h-5 w-5" />
                      DJ panic controls
                    </CardTitle>
                    <CardDescription>
                      Quick rescue buttons for when the energy dips, the singer vanishes, or someone picked the wrong key and the wrong life choices.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3 md:grid-cols-3">
                    <Button className="rounded-xl" variant="secondary" onClick={skipCurrentSong}>
                      <FastForward className="mr-2 h-4 w-4" />
                      Skip current
                    </Button>
                    <Button className="rounded-xl" variant="outline" onClick={requestNotificationPermission}>
                      <BellRing className="mr-2 h-4 w-4" />
                      Enable singer alerts
                    </Button>
                    <Button className="rounded-xl" variant="outline" onClick={() => setDisplayMode((prev) => !prev)}>
                      <Tv className="mr-2 h-4 w-4" />
                      {displayMode ? "Exit display mode" : "Big-screen mode"}
                    </Button>
                  </CardContent>
                </Card>

                <div className="space-y-4">
                  <AnimatePresence mode="popLayout">
                    {moderationRequests.length ? (
                      moderationRequests.map((request) => (
                        <RequestCard key={request.id} request={request} actions={actions} />
                      ))
                    ) : (
                      <Card className="rounded-[1.75rem] border-dashed border-slate-300 bg-white/70 shadow-sm">
                        <CardContent className="p-10 text-center text-slate-500">
                          Nothing matches that search right now.
                        </CardContent>
                      </Card>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ── Guest tab ── */}
          <TabsContent value="guest" className="space-y-6">
            <Card className="rounded-[1.75rem] border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="h-5 w-5" />
                  Guest request access
                </CardTitle>
                <CardDescription>
                  Use this panel as a simple QR-style handoff so people know exactly where to go to request a song.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-28 w-28 items-center justify-center rounded-3xl border border-slate-200 bg-slate-50">
                    <div className="grid grid-cols-4 gap-1">
                      {Array.from({ length: 16 }).map((_, i) => (
                        <div
                          key={i}
                          className={`h-4 w-4 rounded-sm ${i % 3 === 0 || i % 5 === 0 ? "bg-slate-900" : "border border-slate-200 bg-white"}`}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">Scan to request a song</p>
                    <p className="text-sm text-slate-500">
                      Open the guest page on a shared device or turn this into a real QR destination later.
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600 md:max-w-md">
                  <p className="font-medium text-slate-800">QR payload preview</p>
                  <p className="mt-1 break-words">{qrValue}</p>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              <GuestCard title="Now singing" subtitle="On the mic" request={guestVisibleCards.current} accent="bg-rose-100" />
              <GuestCard title="Coming up next" subtitle="Up next" request={guestVisibleCards.nowUp} accent="bg-amber-100" />
            </div>

            <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
              <Card className="rounded-[1.75rem] border-slate-200 shadow-sm">
                <CardHeader>
                  <CardTitle>Request a song</CardTitle>
                  <CardDescription>
                    Pick from the song list and send it into moderation. Guests can request here without seeing the secret queue.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <AnimatePresence>
                    {guestSubmitted && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="flex items-center gap-2 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700"
                      >
                        <Check className="h-4 w-4 shrink-0 text-green-600" />
                        Request sent! The moderator will confirm it shortly.
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div className="space-y-2">
                    <Input
                      list="guest-karaoke-song-list"
                      placeholder="Song title"
                      value={guestRequestForm.song}
                      onChange={(e) => {
                        const value = e.target.value;
                        const match = SONG_CATALOG.find((item) => normaliseText(item.song) === normaliseText(value));
                        setGuestRequestForm((prev) => ({ ...prev, song: value, artist: match?.artist || prev.artist }));
                      }}
                    />
                    <datalist id="guest-karaoke-song-list">
                      {SONG_CATALOG.map((item) => (
                        <option key={`guest-${item.song}-${item.artist}`} value={item.song}>{item.artist}</option>
                      ))}
                    </datalist>
                    <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                      <span className="font-medium text-slate-800">Available songs:</span> {SONG_CATALOG.length}
                      {guestExactSongMatch ? (
                        <span className="block text-slate-500">Artist: {guestExactSongMatch.artist}</span>
                      ) : null}
                    </div>
                    {guestMatchingSongs.length ? (
                      <div className="rounded-xl border border-slate-200 p-3">
                        <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">
                          {guestRequestForm.song ? "Suggestions" : "Browse songs"}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {guestMatchingSongs.map((item) => (
                            <button
                              key={`suggest-${item.song}-${item.artist}`}
                              type="button"
                              onClick={() => setGuestRequestForm((prev) => ({ ...prev, song: item.song, artist: item.artist }))}
                              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm text-slate-700 transition hover:bg-slate-50"
                            >
                              {item.song}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {guestDuplicateRequests.length ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                        Already in the mix: {guestDuplicateRequests.map((r) => `${r.song} for ${r.singers}`).join(", ")}
                      </div>
                    ) : null}
                  </div>
                  <Input
                    placeholder="Artist"
                    value={guestRequestForm.artist}
                    onChange={(e) => setGuestRequestForm((prev) => ({ ...prev, artist: e.target.value }))}
                  />
                  <Input
                    placeholder="Your name"
                    value={guestRequestForm.requestedBy}
                    onChange={(e) => setGuestRequestForm((prev) => ({ ...prev, requestedBy: e.target.value }))}
                  />
                  <Input
                    placeholder="Who is singing?"
                    value={guestRequestForm.singers}
                    onChange={(e) => setGuestRequestForm((prev) => ({ ...prev, singers: e.target.value }))}
                  />
                  <Button onClick={addGuestRequest} className="w-full rounded-xl py-6 text-base">
                    <Plus className="mr-2 h-4 w-4" />
                    Send request to moderator
                  </Button>
                </CardContent>
              </Card>

              <Card className="rounded-[1.75rem] border-slate-200 shadow-sm">
                <CardHeader>
                  <CardTitle>Find your request</CardTitle>
                  <CardDescription>
                    Search by your name, singer name, or song title to see how many songs away you are. Upcoming songs stay hidden for everyone else.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="relative max-w-xl">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      className="pl-9"
                      placeholder="Search your request"
                      value={guestSearch}
                      onChange={(e) => setGuestSearch(e.target.value)}
                    />
                  </div>
                  {guestSearch ? (
                    <div className="grid gap-4 md:grid-cols-2">
                      {guestVisibleCards.searchable.length ? (
                        guestVisibleCards.searchable.map((request) => (
                          <Card key={request.id} className="rounded-2xl border-slate-200 shadow-sm">
                            <CardContent className="space-y-3 p-5">
                              <div>
                                <p className="text-lg font-semibold text-slate-900">{request.song}</p>
                                <p className="text-sm text-slate-500">{request.artist}</p>
                              </div>
                              <div className="rounded-xl bg-slate-50 p-3">
                                <p className="text-xs uppercase tracking-wide text-slate-500">Singer</p>
                                <p className="font-medium text-slate-800">{request.singers}</p>
                              </div>
                              <div className="rounded-xl bg-rose-50 p-3">
                                <p className="text-xs uppercase tracking-wide text-rose-600">Status</p>
                                <p className="font-semibold text-rose-700">{getSongsAway(request, requests)}</p>
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      ) : (
                        <p className="text-sm text-slate-500">No matches yet. Check spelling, or blame the prosecco.</p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center text-slate-500">
                      Search to see your place in the queue without revealing the full running order.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ── Band tab ── */}
          <TabsContent value="band" className="space-y-6">
            <Card className="rounded-[1.75rem] border-slate-200 shadow-sm">
              <CardContent className="flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-900">Big-screen controls</p>
                  <p className="text-sm text-slate-500">Turn this into a clean scrolling display for the band or karaoke host.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button className="rounded-xl" variant={displayMode ? "secondary" : "outline"} onClick={() => setDisplayMode((prev) => !prev)}>
                    <ScanLine className="mr-2 h-4 w-4" />
                    {displayMode ? "Exit full display" : "Enter full display"}
                  </Button>
                  <Button className="rounded-xl" variant={autoScroll ? "secondary" : "outline"} onClick={() => setAutoScroll((prev) => !prev)}>
                    <ArrowDownUp className="mr-2 h-4 w-4" />
                    {autoScroll ? "Auto-scroll on" : "Auto-scroll off"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <div className={`grid gap-4 ${displayMode ? "grid-cols-1" : "md:grid-cols-3"}`}>
              <Card className={`rounded-[1.75rem] border-slate-200 shadow-sm ${displayMode ? "" : "md:col-span-2"}`}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tv className="h-5 w-5" />
                    Dynamic set list
                  </CardTitle>
                  <CardDescription>
                    Simple band-facing running order that updates from the moderator queue. No clutter, no guesswork, fewer panic eyebrows.
                  </CardDescription>
                </CardHeader>
                <CardContent ref={scrollRef} className={displayMode ? "max-h-[70vh] space-y-4 overflow-y-auto p-8" : "space-y-3"}>
                  {bandViewSongs.map((slot, index) => (
                    <div
                      key={slot.id}
                      className={`flex items-center justify-between rounded-2xl border ${
                        slot.request?.status === "singing"
                          ? "border-rose-200 bg-rose-50"
                          : "border-slate-200"
                      } ${displayMode ? "p-6" : "p-4"}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`flex h-10 w-10 items-center justify-center rounded-2xl text-sm font-semibold ${
                          slot.request?.status === "singing"
                            ? "bg-rose-500 text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}>
                          {index + 1}
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-slate-500">{slot.label}</p>
                          <p className={`${displayMode ? "text-3xl" : "text-lg"} font-semibold text-slate-900`}>
                            {slot.request?.song || "Waiting for selection"}
                          </p>
                          <p className={`${displayMode ? "text-lg" : "text-sm"} text-slate-500`}>
                            {slot.request ? `${slot.request.artist} • ${slot.request.singers}` : "No confirmed song yet"}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          slot.request?.status === "singing"
                            ? "border-rose-300 bg-rose-100 text-rose-700"
                            : "border-slate-200 text-slate-700"
                        }
                      >
                        {slot.request?.status === "singing" ? "Live" : slot.request ? "Queued" : "Open"}
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {!displayMode ? (
                <Card className="rounded-[1.75rem] border-slate-200 shadow-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5" />
                      Band notes
                    </CardTitle>
                    <CardDescription>Quick glance view for whoever is leading the chaos.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm text-slate-600">
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-500">Current singer</p>
                      <p className="mt-1 text-base font-semibold text-slate-900">
                        {bandViewSongs[0]?.request?.singers || "Nobody yet"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-500">Next singer</p>
                      <p className="mt-1 text-base font-semibold text-slate-900">
                        {bandViewSongs[1]?.request?.singers || "Waiting"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-500">Confirmed queue</p>
                      <p className="mt-1 text-base font-semibold text-slate-900">
                        {metrics.queued + metrics.singing} songs lined up
                      </p>
                    </div>
                    <div className="rounded-xl border border-dashed border-slate-300 p-4 text-slate-500">
                      Keep this view on a tablet or side monitor for the band. It follows the moderator queue automatically.
                    </div>
                  </CardContent>
                </Card>
              ) : null}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
