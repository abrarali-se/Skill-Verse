"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock3,
  Search,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { SearchInput } from "@/components/shared";

type Peer = {
  initials: string;
  name: string;
  trust: string;
  teaches: string;
  learns: string;
  detail: string;
  tone: string;
  about: string;
};

const peers: Peer[] = [
  {
    initials: "SK",
    name: "Sara Khan",
    trust: "96%",
    teaches: "Python",
    learns: "React",
    detail: "4.9 · 18 sessions",
    tone: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
    about:
      "Computer science student who enjoys making Python concepts easier to understand.",
  },
  {
    initials: "HA",
    name: "Hassan Ali",
    trust: "92%",
    teaches: "Machine Learning",
    learns: "UI Design",
    detail: "4.8 · 12 sessions",
    tone: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    about:
      "Building practical ML projects and looking to improve product design skills.",
  },
  {
    initials: "MN",
    name: "Mahnoor Noor",
    trust: "89%",
    teaches: "Figma",
    learns: "JavaScript",
    detail: "4.7 · 9 sessions",
    tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    about:
      "A product design enthusiast ready to swap Figma tips for JavaScript basics.",
  },
];

export default function PeerLearningPage() {
  const [search, setSearch] = useState("");
  const [selectedPeer, setSelectedPeer] = useState<Peer | null>(null);

  const matches = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return peers;

    return peers.filter((peer) =>
      [peer.name, peer.teaches, peer.learns].some((value) =>
        value.toLowerCase().includes(query),
      ),
    );
  }, [search]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-8">
          <Link aria-label="Skill-Verse home" href="/">
            <Brand />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link
              href="#discover"
              className="text-foreground transition-colors hover:text-foreground"
            >
              Discover
            </Link>
            <button
              disabled
              title="Coming soon"
              className="cursor-not-allowed opacity-50"
            >
              My swaps
            </button>
            <button
              disabled
              title="Coming soon"
              className="cursor-not-allowed opacity-50"
            >
              Messages
            </button>
          </nav>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link
              href="/profile/complete"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium transition-colors hover:bg-primary/90"
            >
              AA
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto flex-1 px-4 py-8 md:px-8 md:py-12">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-2 max-w-2xl">
            <Badge
              variant="secondary"
              className="mb-2 uppercase tracking-wider text-xs"
            >
              Peer Learning
            </Badge>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              Learn together, grow faster.
            </h1>
            <p className="text-muted-foreground text-lg">
              Find someone who can teach what you want to learn — and share what
              you already know in return.
            </p>
          </div>

          <Card className="bg-primary/5 border-primary/20 shrink-0">
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                <Check size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                  Profile Ready
                </span>
                <span className="text-sm font-medium">
                  2 skills to share · 2 to learn
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search Bar */}
        <form
          className="relative flex items-center w-full max-w-3xl mb-12"
          onSubmit={(e) => e.preventDefault()}
        >
          <SearchInput
            value={search}
            onChange={setSearch}
            onSearch={(query) => {
              console.log("Searching for:", query);
              // Apply your peer-search logic here.
            }}
            placeholder="Search a skill you want to learn..."
            ariaLabel="Search skills or peers"
            buttonText="Find peers"
          />
        </form>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Matches Column */}
          <div className="lg:col-span-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm text-muted-foreground">
                  Recommended for you
                </span>
                <h2 className="text-2xl font-semibold tracking-tight">
                  Strong skill matches
                </h2>
              </div>
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {matches.length} {matches.length === 1 ? "match" : "matches"}
              </p>
            </div>

            {matches.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {matches.map((peer) => (
                  <Card
                    key={peer.name}
                    className="flex flex-col hover:border-primary/50 transition-colors"
                  >
                    <CardHeader className="flex flex-row items-center gap-4 space-y-0 pb-4">
                      <div
                        className={cn(
                          "flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold relative",
                          peer.tone,
                        )}
                      >
                        {peer.initials}
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background bg-emerald-500" />
                      </div>
                      <div>
                        <h3 className="font-semibold leading-none">
                          {peer.name}
                        </h3>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1.5">
                          <Check size={12} className="text-emerald-500" />
                          {peer.trust} trust score
                        </p>
                      </div>
                    </CardHeader>

                    <CardContent className="flex-1 pb-4">
                      <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3 text-sm">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                            Can teach you
                          </span>
                          <span className="font-medium">{peer.teaches}</span>
                        </div>
                        <ArrowRight
                          className="text-muted-foreground/50"
                          size={16}
                        />
                        <div className="flex flex-col text-right">
                          <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                            Wants to learn
                          </span>
                          <span className="font-medium">{peer.learns}</span>
                        </div>
                      </div>
                    </CardContent>

                    <CardFooter className="flex items-center justify-between border-t pt-4">
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Clock3 size={14} />
                        {peer.detail}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedPeer(peer)}
                      >
                        View match
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-12 text-center">
                <Search className="text-muted-foreground mb-4" size={32} />
                <h3 className="text-lg font-semibold mb-1">
                  No peers found for "{search.trim()}"
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Try a different name or skill, such as Python or design.
                </p>
                <Button variant="outline" onClick={() => setSearch("")}>
                  Clear search
                </Button>
              </div>
            )}
          </div>

          {/* Sidebar Column */}
          <aside className="lg:col-span-4 space-y-6">
            <Card className="bg-linear-to-br from-primary/10 via-background to-background border-primary/20">
              <CardHeader>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20 text-primary mb-2">
                  <Users size={20} />
                </div>
                <h2 className="text-lg font-semibold leading-tight">
                  A good first swap starts small.
                </h2>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Choose one clear topic and schedule a 30-minute intro session
                  before making a longer plan.
                </p>
              </CardContent>
              <CardFooter>
                <Link
                  href="#swap-tips"
                  className="text-sm font-medium text-primary flex items-center gap-1 hover:underline"
                >
                  Read swap guide <ArrowRight size={14} />
                </Link>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-lg font-semibold">
                  Your learning interests
                </h2>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">Python</Badge>
                  <Badge variant="secondary">Machine Learning</Badge>
                </div>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  asChild
                >
                  <Link href="/profile/complete">
                    <UserRound size={16} />
                    Edit profile skills
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>

        {/* Footer Note */}
        <p className="mt-12 text-center text-xs text-muted-foreground">
          Sample peer matches for UI preview — connecting and messaging will be
          added later.
        </p>
      </main>

      {/* Shadcn Dialog (Modal) */}
      <Dialog
        open={!!selectedPeer}
        onOpenChange={(open: any) => !open && setSelectedPeer(null)}
      >
        <DialogContent className="sm:max-w-106.25">
          {selectedPeer && (
            <>
              <DialogHeader>
                <div
                  className={cn(
                    "mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full text-lg font-bold",
                    selectedPeer.tone,
                  )}
                >
                  {selectedPeer.initials}
                </div>
                <DialogTitle className="text-center text-xl">
                  {selectedPeer.name}
                </DialogTitle>
                <DialogDescription className="text-center text-xs font-medium uppercase tracking-wider text-primary">
                  Peer Match · {selectedPeer.trust} Trust
                </DialogDescription>
              </DialogHeader>

              <div className="py-4 space-y-6">
                <p className="text-sm text-center text-muted-foreground">
                  {selectedPeer.about}
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-muted p-3 text-center">
                    <span className="block text-[10px] font-semibold text-muted-foreground uppercase mb-1">
                      Can teach you
                    </span>
                    <strong className="text-sm">{selectedPeer.teaches}</strong>
                  </div>
                  <div className="rounded-lg bg-muted p-3 text-center">
                    <span className="block text-[10px] font-semibold text-muted-foreground uppercase mb-1">
                      Wants to learn
                    </span>
                    <strong className="text-sm">{selectedPeer.learns}</strong>
                  </div>
                </div>

                <p className="text-xs text-center text-muted-foreground bg-muted/50 p-2 rounded-md">
                  This is a UI preview. Peer requests and messaging are not
                  connected yet.
                </p>
              </div>

              <Button className="w-full" onClick={() => setSelectedPeer(null)}>
                Got it
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
