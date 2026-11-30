import { NextResponse } from "next/server";

const ALLOWED_TOPICS = new Set(["Question", "Doubt", "Feedback", "Query"]);
const DESTINATION_EMAIL = "swasthyasaathi.connect@gmail.com";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const topic = ALLOWED_TOPICS.has(body?.topic) ? String(body.topic) : "Query";
    const message = typeof body?.message === "string" ? body.message.trim() : "";

    if (!name || !message) {
      return NextResponse.json(
        { error: "Name and message are required." },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Email service is not configured yet (RESEND_API_KEY missing). Add RESEND_API_KEY to .env.local to deliver messages to swasthyasaathi.connect@gmail.com.",
        },
        { status: 503 }
      );
    }

    const fromAddress =
      process.env.CONTACT_FROM_EMAIL?.trim() || "Swasthya Saathi <onboarding@resend.dev>";

    const textBody = [
      `Type: ${topic}`,
      `From: ${name}`,
      `Reply Email: ${email || "Not provided"}`,
      "",
      "Message:",
      message,
    ].join("\n");

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [DESTINATION_EMAIL],
        ...(email ? { reply_to: email } : {}),
        subject: `[Swasthya Saathi ${topic}] from ${name}`,
        text: textBody,
      }),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text();
      return NextResponse.json(
        { error: `Email delivery failed: ${errText || resendRes.statusText}` },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unable to process contact submission." },
      { status: 500 }
    );
  }
}
