"use client";

import { useEffect, useMemo, useState } from "react";
import { Pencil, RefreshCw } from "lucide-react";
import type { StorageMode } from "@/lib/storage";
import type { ParticipantVote, UpsertVoteInput } from "../types";
import { computeDateSummaries } from "../utils";
import { TopDatesCard } from "./TopDatesCard";
import { VoteForm } from "./VoteForm";
import { VoteMatrix } from "./VoteMatrix";

const LOCAL_VOTE_ID_KEY = "hs26sep:my-vote-id";

interface TerminModuleProps {
  initialVotes: ParticipantVote[];
  initialStorageMode: StorageMode;
  onVotesChange?: (votes: ParticipantVote[]) => void;
}

export function TerminModule({
  initialVotes,
  initialStorageMode,
  onVotesChange,
}: TerminModuleProps) {
  const [votes, setVotes] = useState<ParticipantVote[]>(initialVotes);
  const [storageMode, setStorageMode] =
    useState<StorageMode>(initialStorageMode);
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

  const updateVotes = (nextVotes: ParticipantVote[], mode?: StorageMode) => {
    setVotes(nextVotes);
    if (mode) setStorageMode(mode);
    onVotesChange?.(nextVotes);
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
        updateVotes(data.votes, data.storageMode);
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
      updateVotes(data.votes, data.storageMode);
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
      updateVotes(data.votes, data.storageMode);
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
          <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-2 text-xs text-indigo-900">
            <span>
              Du hast bereits als <strong>{myVote.name}</strong> abgestimmt.
            </span>
            <button
              type="button"
              onClick={() => handleStartEdit(myVote)}
              className="inline-flex items-center gap-1 font-semibold text-indigo-700 underline underline-offset-2 hover:text-indigo-900"
            >
              <Pencil className="h-3 w-3" />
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
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
          />
          Aktualisieren
        </button>
      </div>

      {/* 1. Best Dates Ranking */}
      <TopDatesCard summaries={summaries} participantCount={votes.length} />

      {/* 2. Voting Form */}
      <VoteForm
        existingVotes={votes}
        editingVote={editingVote}
        onCancelEdit={() => setEditingVote(null)}
        onLoadExisting={handleStartEdit}
        onSubmit={handleSubmit}
      />

      {/* 3. Full Participant Matrix */}
      <VoteMatrix
        votes={votes}
        summaries={summaries}
        myVoteId={myVoteId}
        onEdit={handleStartEdit}
        onDelete={handleDelete}
      />

      {storageMode === "local-file" && (
        <p className="text-center text-[11px] text-slate-400">
          Lokaler Entwicklungsmodus aktiv (Datei-Speicher). Auf Vercel wird
          automatisch Upstash Redis verwendet.
        </p>
      )}
    </div>
  );
}
