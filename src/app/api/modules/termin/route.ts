import { NextRequest, NextResponse } from "next/server";
import { deleteVote, listVotes, upsertVote } from "@/modules/termin/service";
import type { UpsertVoteInput } from "@/modules/termin/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await listVotes();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[api/modules/termin] GET error:", err);
    return NextResponse.json(
      { error: "Daten konnten nicht geladen werden." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<UpsertVoteInput>;
    if (!body || typeof body.name !== "string") {
      return NextResponse.json(
        { error: "Name ist erforderlich." },
        { status: 400 }
      );
    }

    const saved = await upsertVote({
      id: typeof body.id === "string" ? body.id : undefined,
      name: body.name,
      availability:
        body.availability && typeof body.availability === "object"
          ? body.availability
          : {},
      comment: typeof body.comment === "string" ? body.comment : undefined,
    });

    const latest = await listVotes();
    return NextResponse.json(
      { vote: saved, votes: latest.votes, storageMode: latest.storageMode },
      { status: 200 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Speichern fehlgeschlagen.";
    console.error("[api/modules/termin] POST error:", err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Parameter 'id' fehlt." },
        { status: 400 }
      );
    }

    await deleteVote(id);
    const latest = await listVotes();
    return NextResponse.json(
      { votes: latest.votes, storageMode: latest.storageMode },
      { status: 200 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Löschen fehlgeschlagen.";
    console.error("[api/modules/termin] DELETE error:", err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
