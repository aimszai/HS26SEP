"use client";

import { useEffect, useMemo, useState } from "react";
import { Pencil, RefreshCw } from "lucide-react";
import type { DatabaseHealth } from "@/lib/storage";
import type { ParticipantVote, UpsertVoteInput } from "../types";
import { computeDateSummaries } from "../utils";
import { TopDatesCard } from "./TopDatesCard";
import { VoteForm } from "./VoteForm";
import { VoteMatrix } from "./VoteMatrix";

const LOCAL_VOTE_ID_KEY = "hs26sep:my-vote-id";

interface TerminModuleProps {
  initialVotes: ParticipantVote[];
  onVotesChange?: (votes: ParticipantVote[]) => void;
  onDbHealthChange?: (health: DatabaseHealth) => void;
}

export function TerminModule({
  initialVotes,
  onVotesChange,
  onDbHealthChange,
}: TerminModuleProps) {
  const [votes, setVotes] = useState<ParticipantVote[]>(initialVotes);
  const [editingVote, setEditingVote] = useState<ParticipantVote | null>(null);
  const [myVoteId, setMyVoteId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    try {
      const savedId = window.localStorage.getItem(LOCAL_VOTE_ID_KEY);
      if (savedId) setMyVoteId(savedId);
    } catch {
      // ignore storage errors in private browsing
    }
  }, []);

  const updateVotes = (
    nextVotes: ParticipantVote[],
    health?: DatabaseHealth
  ) => {
    setVotes(nextVotes);
    onVotesChange?.(nextVotes);
    if (health) onDbHealthChange?.(health);
  };

  const myVote = useMemo(
    () => (myVoteId ? votes.find((v) => v.id === myVoteId) ?? null : null),
    [myVoteId, votes]
  );

  const summaries = useMemo(() => computeDateSummaries(votes), [votes]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/modules/termin", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.votes)) {
        updateVotes(data.votes, data.dbHealth);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSubmit = async (input: UpsertVoteInput) => {
    const res = await fetch("/api/modules/termin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Speichern fehlgeschlagen.");
    }

    if (Array.isArray(data.votes)) {
      updateVotes(data.votes, data.dbHealth);
    }
    if (data.vote?.id) {
      setMyVoteId(data.vote.id);
      try {
        window.localStorage.setItem(LOCAL_VOTE_ID_KEY, data.vote.id);
      } catch {
        // ignore
      }
    }
    if (editingVote) {
      setEditingVote(null);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(
      `/api/modules/termin?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Löschen fehlgeschlagen.");
    }

    if (Array.isArray(data.votes)) {
      updateVotes(data.votes, data.dbHealth);
    }
    if (editingVote?.id === id) {
      setEditingVote(null);
    }
    if (myVoteId === id) {
      setMyVoteId(null);
      try {
        window.localStorage.removeItem(LOCAL_VOTE_ID_KEY);
      } catch {
        // ignore
      }
    }
  };

  const handleStartEdit = (vote: ParticipantVote) => {
    setEditingVote(vote);
    const formEl = document.getElementById("vote-form");
    formEl?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-6">
      {/* Quick banner for returning voters + refresh action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {myVote && editingVote?.id !== myVote.id ? (
          <div className="inline-flex flex-wrap items-center gap-3 rounded-xl border-2 border-amber-300 bg-amber-50/90 px-4 py-2.5 text-sm text-amber-950">
            <span>
              Du hast bereits als <strong>{myVote.name}</strong> abgestimmt.
            </span>
            <button
              type="button"
              onClick={() => handleStartEdit(myVote)}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#231f1a] bg-[#231f1a] px-3 py-1.5 text-sm font-bold text-[#fffdf8] transition hover:bg-stone-800"
            >
              <Pencil className="h-3.5 w-3.5" />
              Eintrag anpassen
            </button>
          </div>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#cfc2ac] bg-[#fffdf8] px-4 py-2 text-sm font-bold text-[#231f1a] shadow-[2px_2px_0_#cfc2ac] transition hover:border-[#231f1a] hover:bg-[#f7efe0]"
        >
          <RefreshCw
            className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
          />
          Aktualisieren
        </button>
      </div>

      {/* 1. Voting Form (Handmade Spiral Calendar) */}
      <VoteForm
        existingVotes={votes}
        editingVote={editingVote}
        onCancelEdit={() => setEditingVote(null)}
        onLoadExisting={handleStartEdit}
        onSubmit={handleSubmit}
      />

      {/* 2. Best Dates Ranking */}
      <TopDatesCard summaries={summaries} participantCount={votes.length} />

      {/* 3. Full Participant Matrix */}
      <VoteMatrix
        votes={votes}
        summaries={summaries}
        myVoteId={myVoteId}
        onEdit={handleStartEdit}
        onDelete={handleDelete}
      />
    </div>
  );
}
