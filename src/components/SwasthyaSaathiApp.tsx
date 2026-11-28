"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  ShieldAlert,
  FileText,
  UserCheck,
  QrCode,
  Lock,
  Unlock,
  Upload,
  HeartPulse,
  Search,
  KeyRound,
  Download,
  UserPlus,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

type RoleMode = "patient" | "clinician" | "emergency" | "founder";

interface PatientRecord {
  card_id: string;
  full_name: string;
  age: number | null;
  blood_group: string;
  allergies: string;
  chronic_conditions: string;
  medications: string;
  emergency_contact: string;
}

const FOUNDER_PIN = (process.env.NEXT_PUBLIC_FOUNDER_PIN || "124485");


function useCleanLogoSrc(src = "/swasthya-saathi-logo.png") {
  const [cleanSrc, setCleanSrc] = React.useState<string>(src);
  React.useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 256;
        canvas.height = img.naturalHeight || 256;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = data.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] < 58 && d[i + 1] < 58 && d[i + 2] < 68) {
            d[i] = 255;
            d[i + 1] = 255;
            d[i + 2] = 255;
          }
        }
        ctx.putImageData(data, 0, 0);
        if (active) setCleanSrc(canvas.toDataURL("image/png"));
      } catch {
        // fallback to original src
      }
    };
    img.src = src;
    return () => {
      active = false;
    };
  }, [src]);
  return cleanSrc;
}

export default function SwasthyaSaathiApp() {
  const [portalStage, setPortalStage] = React.useState<"welcome" | "auth" | "portal">("welcome");
  const [role, setRole] = useState<RoleMode>("patient");
  const [cardId, setCardId] = useState("SS-DODA-124485");
  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(false);

  const [glassBreakUnlocked, setGlassBreakUnlocked] = useState(false);
  const [emergencyReason, setEmergencyReason] = useState("");
  const [uploading, setUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    "Pilot Portal Ready • Connected to Supabase"
  );

  // Founder-only state
  const [pinInput, setPinInput] = useState("");
  const [founderUnlocked, setFounderUnlocked] = useState(false);
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("");
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [allergies, setAllergies] = useState("");
  const [conditions, setConditions] = useState("");
  const [medications, setMedications] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [mintedId, setMintedId] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
const [kitType, setKitType] = useState<"card" | "wristband" | "both">("both");
const [phone, setPhone] = useState("");
const [locality, setLocality] = useState("");
const [selfRegMode, setSelfRegMode] = useState(false);
const [reports, setReports] = useState<any[]>([]);
const [loadingReports, setLoadingReports] = useState(false);
const [verifierName, setVerifierName] = useState("GMC Doda Clinician");
const [adminTab, setAdminTab] = useState<"fulfillment" | "reports" | "audit">("fulfillment");
const [fulfillmentFilter, setFulfillmentFilter] = useState<"all" | "pending" | "printed" | "delivered">("all");
const [adminSearch, setAdminSearch] = useState("");
const [allPatients, setAllPatients] = useState<any[]>([]);
  const [qrScanPrompt, setQrScanPrompt] = useState<boolean>(false);
  const appLogoSrc = useCleanLogoSrc("/swasthya-saathi-logo.png");

  const printQrLabelSheet = async (onlyPending: boolean) => {
    const list = onlyPending
      ? allPatients.filter((pt: any) => (pt.fulfillment_status || "pending") === "pending")
      : allPatients;
    if (!list || !list.length) {
      setStatusMessage(onlyPending ? "No pending kits to print." : "No patients found to print.");
      return;
    }
    setStatusMessage("Generating printable A4 QR label & card sheet...");
    const QRCode = (await import("qrcode")).default;
    const baseUrl = window.location.origin;
    const rawLogoUrl = `${baseUrl}/swasthya-saathi-logo.png`;

    // Strip any dark background pixels at runtime in canvas so no black box ever prints
    const logoUrl: string = await new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth || 256;
          canvas.height = img.naturalHeight || 256;
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(rawLogoUrl);
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const d = data.data;
          for (let k = 0; k < d.length; k += 4) {
            if (d[k] < 55 && d[k + 1] < 55 && d[k + 2] < 65) {
              d[k + 3] = 0;
            }
          }
          ctx.putImageData(data, 0, 0);
          resolve(canvas.toDataURL("image/png"));
        } catch {
          resolve(rawLogoUrl);
        }
      };
      img.onerror = () => resolve(rawLogoUrl);
      img.src = rawLogoUrl;
    });

    const items = await Promise.all(
      list.map(async (pt: any) => {
        const scanUrl = `${baseUrl}/?id=${encodeURIComponent(pt.card_id)}`;
        const qrImg = await QRCode.toDataURL(scanUrl, { width: 220, margin: 1 });
        return { ...pt, qrImg };
      })
    );

    const win = window.open("", "_blank");
    if (!win) {
      setStatusMessage("Pop-up blocked — allow pop-ups to open the printable A4 sheet.");
      return;
    }

    const wristbandHtml = items
      .map(
        (pt: any) => `
        <div class="band-label">
          <div class="band-qr-col">
            <img class="qr" src="${pt.qrImg}" alt="${pt.card_id}" />
            <div class="scan-sub">SCAN FOR HEALTH PROFILE</div>
          </div>
          <div class="band-meta">
            <div class="band-top">
              <img class="logo" src="${logoUrl}" alt="Swasthya Saathi" />
              <span class="band-title">Swasthyasaathi smart band</span>
            </div>
            <div class="name">${pt.full_name}</div>
            <div class="id">${pt.card_id}</div>
          </div>
        </div>`
      )
      .join("");

    const cardHtml = items
      .map(
        (pt: any) => `
        <div class="id-card">
          <div class="card-header">
            <span class="card-logo-box"><img class="card-logo" src="${logoUrl}" alt="Swasthya Saathi" /></span>
            <span>SWASTHYA SAATHI HEALTH CARD</span>
          </div>
          <div class="card-body">
            <div class="card-qr-col">
              <img class="card-qr" src="${pt.qrImg}" alt="${pt.card_id}" />
              <div class="card-scan-sub">SCAN FOR HEALTH PROFILE</div>
            </div>
            <div class="card-info">
              <div class="c-name">${pt.full_name}</div>
              <div class="c-id">${pt.card_id}</div>
            </div>
          </div>
        </div>`
      )
      .join("");

    win.document.write(`<!doctype html>
<html>
<head>
  <title>Swasthya Saathi — Printable QR Wristband & Card Sheet</title>
  <style>
    @page { size: A4; margin: 10mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #0f172a; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    h2 { font-size: 13px; margin: 12px 0 6px; text-transform: uppercase; letter-spacing: 0.05em; color: #065f46; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
    .band-grid { display: flex; flex-wrap: wrap; gap: 6mm; }
    .band-label { width: 48mm; height: 21mm; border: 1px dashed #64748b; border-radius: 3mm; display: flex; align-items: center; gap: 1.5mm; padding: 1.2mm 1.5mm; box-sizing: border-box; break-inside: avoid; background: #fff; }
    .band-qr-col { display: flex; flex-direction: column; align-items: center; flex-shrink: 0; width: 15mm; }
    .band-qr-col img.qr { width: 13.8mm; height: 13.8mm; display: block; }
    .scan-sub { font-size: 4px; font-weight: 700; color: #334155; text-align: center; line-height: 1.1; margin-top: 0.4mm; letter-spacing: 0.01em; }
    .band-meta { min-width: 0; flex: 1; }
    .band-top { display: flex; align-items: center; gap: 1.2mm; margin-bottom: 0.8mm; }
    .band-top img.logo { width: 5.5mm; height: 5.5mm; min-width: 5.5mm; min-height: 5.5mm; object-fit: contain; border-radius: 1mm; background: #ffffff; border: 0.25mm solid #cbd5e1; padding: 0.3mm; display: block; flex-shrink: 0; }
    .band-title { font-size: 4px; font-weight: 700; color: #059669; letter-spacing: 0.005em; line-height: 1.15; }
    .name { font-size: 8.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #0f172a; }
    .id { font-size: 7px; font-family: monospace; font-weight: 700; color: #334155; margin-top: 0.6mm; }
    .card-grid { display: flex; flex-wrap: wrap; gap: 6mm; margin-top: 4mm; }
    .id-card { width: 85.6mm; height: 54mm; border: 1px solid #0f172a; border-radius: 4mm; overflow: hidden; box-sizing: border-box; break-inside: avoid; background: #fff; }
    .card-header { background: #064e3b; color: #fff; font-size: 8px; font-weight: 700; padding: 2mm 3mm; display: flex; align-items: center; gap: 2mm; letter-spacing: 0.04em; }
    .card-logo-box { display: inline-flex; align-items: center; justify-content: center; width: 5.8mm; height: 5.8mm; background: #ffffff; border-radius: 1mm; padding: 0.3mm; flex-shrink: 0; }
    .card-logo-box img.card-logo { width: 5.2mm; height: 5.2mm; object-fit: contain; display: block; }
    .card-body { display: flex; align-items: center; gap: 3.5mm; padding: 3mm 3.5mm; }
    .card-qr-col { display: flex; flex-direction: column; align-items: center; flex-shrink: 0; }
    .card-qr-col img.card-qr { width: 30mm; height: 30mm; display: block; }
    .card-scan-sub { font-size: 6.5px; font-weight: 700; color: #334155; margin-top: 1mm; letter-spacing: 0.03em; text-align: center; }
    .c-name { font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 2mm; }
    .c-id { font-family: monospace; font-size: 10.5px; font-weight: 700; color: #059669; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="background:#ecfdf5;padding:8px 12px;margin-bottom:8px;border-radius:6px;font-size:12px;">
    <strong>Ready to Print:</strong> Print on A4 sticker paper (100% scale, no fit-to-page) for 21×48 mm smart band stickers and CR80 health cards.
    <button onclick="window.print()" style="margin-left:10px;padding:4px 10px;background:#059669;color:#fff;border:none;border-radius:4px;cursor:pointer;">Print Now</button>
  </div>
  <h2>1. Swasthyasaathi smart band Stickers (21 mm × 48 mm)</h2>
  <div class="band-grid">${wristbandHtml}</div>
  <h2>2. Swasthya Saathi Health Cards (85.6 mm × 54 mm)</h2>
  <div class="card-grid">${cardHtml}</div>
</body>
</html>`);
    win.document.close();
  };

const [auditLogs, setAuditLogs] = useState<any[]>([]);
const [allReports, setAllReports] = useState<any[]>([]);

  async function lookupPatient(targetId: string) {
    const cleanId = targetId.trim().toUpperCase();
    if (!cleanId) return;
    setLoadingRecord(true);
    setGlassBreakUnlocked(false);
    const { data, error } = await supabase
      .from("patients")
      .select("*")
      .eq("card_id", cleanId)
      .maybeSingle();
    setLoadingRecord(false);

    if (error) {
      setStatusMessage("Lookup error: " + error.message);
      setPatient(null);
    } else if (!data) {
      setStatusMessage("No pilot record found for ID: " + cleanId);
      setPatient(null);
    } else {
      setPatient(data);
      setStatusMessage("Loaded record for " + data.full_name + " (" + cleanId + ")");
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const scannedId = params.get("id");
    if (scannedId) {
      setCardId(scannedId);
      setQrScanPrompt(true);
      lookupPatient(scannedId);
    } else {
      lookupPatient("SS-DODA-124485");
    }
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setStatusMessage("Uploading " + file.name + " to medical-vault...");
    const safeName = cardId.trim() + "/" + Date.now() + "-" + file.name.replace(/\s+/g, "-");
    const { error } = await supabase.storage
      .from("medical-vault")
      .upload(safeName, file, { upsert: false });
    setUploading(false);
    if (error) {
      setStatusMessage("Upload failed: " + error.message);
    } else {
      (async () => {
    const targetCard = (cardId || "RECORD").trim().toUpperCase();
    const { data: pub } = supabase.storage.from("medical-vault").getPublicUrl(safeName);
    await supabase.from("patient_reports").insert({
      card_id: targetCard,
      file_name: file.name,
      storage_path: safeName,
      public_url: pub?.publicUrl || null,
      verification_status: "self_reported"
    });
    await loadPatientReports(targetCard);
  })();
  setStatusMessage("Uploaded " + file.name + " to medical-vault/" + safeName);
    }
  }

  async function handleUnlockGlassBreak() {
    if (glassBreakUnlocked) {
      setGlassBreakUnlocked(false);
      setStatusMessage("Emergency glass-break locked.");
      return;
    }
    if (!emergencyReason.trim()) {
      setStatusMessage("Enter clinical justification before unlocking glass-break.");
      return;
    }
    await supabase.from("emergency_audit_logs").insert({
      card_id: cardId.trim().toUpperCase(),
      justification: emergencyReason.trim(),
    });
    setGlassBreakUnlocked(true);setStatusMessage("Emergency glass-break UNLOCKED & audit-logged for " + cardId);
  }

  async function handleEnrollPilotPatient(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !emergencyContact.trim()) {
      setStatusMessage("Full name and emergency contact are required.");
      return;
    }
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    const newCardId = "SS-DODA-" + randomNum;

    const { error } = await supabase.from("patients").insert({
      card_id: newCardId,
      full_name: fullName.trim(),
      age: age ? parseInt(age, 10) : null,
      blood_group: bloodGroup,
      allergies: allergies.trim() || "None reported",
      chronic_conditions: conditions.trim() || "None reported",
      kit_type: kitType,
      fulfillment_status: "pending",
      phone: phone.trim() || null,
      locality: locality.trim() || null,
      medications: medications.trim() || "None reported",
      emergency_contact: emergencyContact.trim(),
    });

    if (error) {
      setStatusMessage("Enrollment failed: " + error.message);
      return;
    }

    const scanUrl = window.location.origin + "/?id=" + newCardId;
    const dataUrl = await QRCode.toDataURL(scanUrl, {
      width: 600,
      margin: 2,
      color: { dark: "#000000", light: "#FFFFFF" },
    });

    setMintedId(newCardId);
    setQrDataUrl(dataUrl);
    setCardId(newCardId);
    setStatusMessage("Pilot patient enrolled! Generated QR for " + newCardId);
    lookupPatient(newCardId);
  }

  async function loadPatientReports(idToLoad: string) {
  const clean = idToLoad.trim().toUpperCase();
  if (!clean) return;
  setLoadingReports(true);
  const { data } = await supabase
    .from("patient_reports")
    .select("*")
    .eq("card_id", clean)
    .order("uploaded_at", { ascending: false });
  setReports(data || []);
  setLoadingReports(false);
}

async function toggleReportVerification(reportId: string, nextStatus: "verified" | "self_reported", targetCard?: string) {
  await supabase
    .from("patient_reports")
    .update({
      verification_status: nextStatus,
      verified_by: nextStatus === "verified" ? (verifierName.trim() || "Clinician") : null,
      verified_at: nextStatus === "verified" ? new Date().toISOString() : null
    })
    .eq("id", reportId);
  if (targetCard) await loadPatientReports(targetCard);
  await loadAdminConsoleData();
}

async function loadAdminConsoleData() {
  const [pRes, aRes, rRes] = await Promise.all([
    supabase.from("patients").select("*").order("created_at", { ascending: false }),
    supabase.from("emergency_audit_logs").select("*").order("created_at", { ascending: false }).limit(25),
    supabase.from("patient_reports").select("*").order("uploaded_at", { ascending: false }).limit(50)
  ]);
  if (pRes.data) setAllPatients(pRes.data);
  if (aRes.data) setAuditLogs(aRes.data);
  if (rRes.data) setAllReports(rRes.data);
}

async function updateFulfillmentStatus(patientCardId: string, status: "pending" | "printed" | "delivered") {
  await supabase
    .from("patients")
    .update({ fulfillment_status: status })
    .eq("card_id", patientCardId);
  await loadAdminConsoleData();
  if (cardId.trim().toUpperCase() === patientCardId.toUpperCase()) {
    lookupPatient(patientCardId);
  }
}

React.useEffect(() => {
  if (cardId.trim()) {
    loadPatientReports(cardId);
  }
}, [cardId]);

React.useEffect(() => {
  if (founderUnlocked) {
    loadAdminConsoleData();
  }
}, [founderUnlocked]);

return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {portalStage === "welcome" && (
        <section className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-xl w-full rounded-3xl border border-slate-800 bg-slate-900/90 p-8 text-center space-y-6 shadow-2xl">
            <img
              src={appLogoSrc}
              alt="Swasthya Saathi"
              className="w-24 h-24 mx-auto rounded-2xl p-2 shadow-md bg-[#064e3b] bg-white object-contain"
            />
            <div className="space-y-2">
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 border border-emerald-800/60 px-3 py-1 rounded-full">
                WELCOME PORTAL
              </span>
              <h1 className="text-2xl md:text-3xl font-bold text-white">
                Welcome to Swasthya Saathi
              </h1>
              <p className="text-sm md:text-base text-slate-300">
                An Accessible Healthcare to Everyone
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPortalStage("auth")}
                className="w-full rounded-2xl bg-emerald-600 hover:bg-emerald-500 px-5 py-3.5 text-sm font-semibold text-white transition"
              >
                Register &amp; Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole("patient");
                setQrScanPrompt(false);
                  setPortalStage("portal");
                }}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 hover:bg-slate-800 px-5 py-3.5 text-sm font-semibold text-emerald-300 transition"
              >
                Scan / Lookup QR ID
              </button>
            </div>
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-center gap-4 text-xs text-slate-400">
              <button
                type="button"
                onClick={() => {
                  setRole("founder");
                  setPortalStage("portal");
                }}
                className="text-amber-300 hover:underline"
              >
                Founder / Admin Console
              </button>
            </div>
          </div>
        </section>
      )}

      {portalStage === "auth" && (
        <section className="flex-1 flex items-center justify-center p-4 md:p-6">
          <div className="max-w-lg w-full rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={appLogoSrc}
                  alt="Swasthya Saathi"
                  className="w-10 h-10 rounded-xl p-1 bg-[#064e3b] bg-white object-contain"
                />
                <div>
                  <div className="text-xs text-emerald-400 font-semibold">Account Portal</div>
                  <h2 className="text-lg font-bold text-white">Register &amp; Log In</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPortalStage("welcome")}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                ← Welcome
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950 p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => setSelfRegMode(false)}
                className={!selfRegMode ? "py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold" : "py-2 rounded-lg text-slate-400 text-xs font-semibold"}
              >
                Log In (Patient ID)
              </button>
              <button
                type="button"
                onClick={() => setSelfRegMode(true)}
                className={selfRegMode ? "py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold" : "py-2 rounded-lg text-slate-400 text-xs font-semibold"}
              >
                New Patient Register
              </button>
            </div>

            {statusMessage && (
              <div className="rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-300">
                {statusMessage}
              </div>
            )}

            {!selfRegMode ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await lookupPatient(cardId);
                  setRole("patient");
                setQrScanPrompt(false);
                  setPortalStage("portal");
                }}
                className="space-y-3"
              >
                <label className="block text-xs text-slate-400">
                  Enter Your Swasthya Saathi Patient ID
                </label>
                <input
                  type="text"
                  value={cardId}
                  onChange={(e) => setCardId(e.target.value)}
                  placeholder="e.g., SS-DODA-798331"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white uppercase"
                />
                <button
                  type="submit"
                  disabled={loadingRecord}
                  className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 text-sm font-semibold text-white"
                >
                  {loadingRecord ? "Logging in..." : "Log In & Open Health Portal →"}
                </button>
              </form>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!fullName.trim() || !emergencyContact.trim()) {
                    setStatusMessage("Please enter Full Name and Emergency Contact.");
                    return;
                  }
                  const randomNum = Math.floor(100000 + Math.random() * 900000);
                  const generatedId = "SS-DODA-" + randomNum;
                  const { error } = await supabase.from("patients").insert({
                    card_id: generatedId,
                    full_name: fullName.trim(),
                    age: age ? parseInt(age, 10) : null,
                    blood_group: bloodGroup,
                    emergency_contact: emergencyContact.trim(),
                    allergies: allergies.trim() || "None reported",
                    chronic_conditions: conditions.trim() || "None reported",
                    kit_type: kitType,
                    fulfillment_status: "pending",
                    phone: phone.trim() || null,
                    locality: locality.trim() || null
                  });
                  if (error) {
                    setStatusMessage("Registration failed: " + error.message);
                    return;
                  }
                  setCardId(generatedId);
                  setSelfRegMode(false);
                  setRole("patient");
                setQrScanPrompt(false);
                  setPortalStage("portal");
                  setStatusMessage("Registered " + generatedId + " and queued kit (" + kitType + ").");
                  await lookupPatient(generatedId);
                  await loadAdminConsoleData();
                }}
                className="space-y-2.5 text-xs"
              >
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name *" className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" value={age} onChange={(e) => setAge(e.target.value)} placeholder="Age" className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                  <input type="text" value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} placeholder="Blood Group (e.g., O+)" className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone Number" className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                  <input type="text" value={locality} onChange={(e) => setLocality(e.target.value)} placeholder="Locality (e.g., Doda)" className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                </div>
                <input type="text" value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} placeholder="Emergency Contact *" className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                <input type="text" value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="Allergies (optional)" className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                <input type="text" value={conditions} onChange={(e) => setConditions(e.target.value)} placeholder="Chronic Conditions (optional)" className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-slate-400">Kit Type:</span>
                  {(["card", "wristband", "both"] as const).map((k) => (
                    <button key={k} type="button" onClick={() => setKitType(k)} className={kitType === k ? "px-2.5 py-1 rounded-lg bg-emerald-600 text-white capitalize" : "px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 capitalize"}>
                      {k}
                    </button>
                  ))}
                </div>
                <button type="submit" className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 font-semibold text-white">
                  Register &amp; Open Health Portal →
                </button>
              </form>
            )}
          </div>
        </section>
      )}

      {portalStage === "portal" && (
        <>
          <div className="bg-slate-950 border-b border-slate-800 px-4 py-2">
            <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPortalStage("welcome")}
                  className="px-2.5 py-1 rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-900"
                >
                  ← Welcome
                </button>
                <button
                  type="button"
                  onClick={() => setPortalStage("auth")}
                  className="px-2.5 py-1 rounded-lg border border-slate-800 text-emerald-300 hover:bg-slate-900"
                >
                  Register / Log In
                </button>
              </div>
              <span className="text-slate-400">
                QR Scan Portal (Patient Access • Role-Based • Emergency Glass-Break)
              </span>
            </div>
          </div>
          <header className="border-b border-slate-800 bg-slate-900/90 px-4 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={appLogoSrc}
              alt="Swasthya Saathi"
              className="h-11 w-44 rounded-xl px-2.5 py-1 bg-[#064e3b] bg-white object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg text-emerald-400">Swasthya Saathi</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                  Pilot v1
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Accessible Health Information, When It Matters.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setRole("patient")}
              className={"px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 " + (role === "patient" ? "bg-emerald-600 text-white" : "text-slate-300 hover:bg-slate-800")}
            >
              <UserCheck className="w-3.5 h-3.5" />Patient
            </button>
            <button
              type="button"
              onClick={() => setRole("clinician")}
              className={"px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 " + (role === "clinician" ? "bg-sky-600 text-white" : "text-slate-300 hover:bg-slate-800")}
            >
              <FileText className="w-3.5 h-3.5" />Clinician
            </button>
            <button
              type="button"
              onClick={() => setRole("emergency")}
              className={"px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 " + (role === "emergency" ? "bg-rose-600 text-white" : "text-rose-300 hover:bg-rose-950/60")}
            >
              <ShieldAlert className="w-3.5 h-3.5" />Emergency
            </button>
            <button
              type="button"
              onClick={() => setRole("founder")}
              className={"px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 " + (role === "founder" ? "bg-amber-600 text-white" : "text-amber-300 hover:bg-amber-950/60")}
            >
              <KeyRound className="w-3.5 h-3.5" />Founder QR
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-6 space-y-6">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-xs text-slate-300">
          {statusMessage}
        </div>

        {role === "founder" ? (
          <section className="rounded-2xl border border-amber-800/60 bg-slate-900 p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-400 font-semibold">
                <KeyRound className="w-5 h-5" />
                <span>Founder Pilot Enrollment & Printable QR Generator</span>
              </div>
              <span className="text-xs text-slate-400">Restricted to Swasthya Saathi Team</span>
            </div>

            {!founderUnlocked ? (
              <div className="flex flex-col sm:flex-row gap-3 max-w-md">
                <input
                  
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  type="password" inputMode="numeric" placeholder="Enter Founder PIN"
                  className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
                />
                <button
                  
                  onClick={() => {
                    if (pinInput === FOUNDER_PIN) {
                      setFounderUnlocked(true);
                      setStatusMessage("Founder QR Console unlocked.");
                    } else {
                      setStatusMessage("Invalid Founder PIN.");
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-sm font-semibold text-white"
                >
                  Unlock Console
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <form onSubmit={handleEnrollPilotPatient} className="md:col-span-2 space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Patient Full Name *"
                      className="sm:col-span-2 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
                    />
                    <input
                      type="number"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="Age"
                      className="rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className="rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
                    >
                      {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                        <option key={bg} value={bg}>Blood Group: {bg}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      placeholder="Emergency Contact Phone *"
                      className="rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"/>
                  </div>

                  <input
                    type="text"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    placeholder="Known Allergies (e.g., Penicillin, Sulfa, None)"
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={conditions}
                    onChange={(e) => setConditions(e.target.value)}
                    placeholder="Chronic Conditions (e.g., Hypertension, Diabetes, Asthma)"
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={medications}
                    onChange={(e) => setMedications(e.target.value)}
                    placeholder="Current Medications"
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
                  />

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white flex items-center gap-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    Save Pilot Patient & Generate QR
                  </button>
                </form>

                <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 flex flex-col items-center justify-center text-center space-y-3">
                  {qrDataUrl ? (
                    <>
                      <img src={qrDataUrl} alt="Patient QR" className="w-44 h-44 rounded-lg bg-slate-950 p-2 mix-blend-lighten" />
                      <div className="font-mono text-xs text-emerald-400 font-bold">{mintedId}</div>
                      <a
                        href={qrDataUrl}
                        download={mintedId + "-card-wristband-qr.png"}
                        className="w-full px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download QR PNG for Print
                      </a>
                    </>
                  ) : (
                    <div className="text-xs text-slate-500 py-8">
                      Enroll a pilot participant on the left to generate a printable QR code for their card & wristband.
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                    <HeartPulse className="w-5 h-5" />
                    <span>QR Health Card & Record Lookup</span>
            <button
              type="button"
              onClick={() => setSelfRegMode((v) => !v)}
              className="text-xs px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700"
            >
              {selfRegMode ? "Back to Patient ID Login" : "New Patient Self-Register"}
            </button>
                  </div>
                  <QrCode className="w-5 h-5 text-slate-400" />
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={cardId}
                    onChange={(e) => setCardId(e.target.value)}
                    className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white uppercase"
                    placeholder="Enter Card ID (e.g., SS-DODA-124485)"
                  />
                  <button
                    type="button"
                    onClick={() => lookupPatient(cardId)}
                    disabled={loadingRecord}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white flex items-center gap-1.5"
                  >
                    <Search className="w-4 h-4" />
                    {loadingRecord ? "Loading..." : "Lookup"}
                  </button>
                </div>
          {selfRegMode && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!fullName.trim() || !emergencyContact.trim()) {
                  setStatusMessage("Please enter Full Name and Emergency Contact.");
                  return;
                }
                const randomNum = Math.floor(100000 + Math.random() * 900000);
                const generatedId = "SS-DODA-" + randomNum;
                const { error } = await supabase.from("patients").insert({
                  card_id: generatedId,
                  full_name: fullName.trim(),
                  age: age ? parseInt(age, 10) : null,
                  blood_group: bloodGroup,
                  emergency_contact: emergencyContact.trim(),
                  allergies: allergies.trim() || "None reported",
                  chronic_conditions: conditions.trim() || "None reported",
                  kit_type: kitType,
                  fulfillment_status: "pending",
                  phone: phone.trim() || null,
                  locality: locality.trim() || null
                });
                if (error) {
                  setStatusMessage("Registration failed: " + error.message);
                  return;
                }
                setCardId(generatedId);
                setSelfRegMode(false);
                setStatusMessage("Registered " + generatedId + " and queued kit (" + kitType + ").");
                lookupPatient(generatedId);
                await loadAdminConsoleData();
              }}
              className="mt-3 rounded-xl border border-emerald-700/60 bg-slate-950 p-4 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-emerald-300">New Patient Self-Registration</span>
                <span className="text-[11px] text-slate-400">Saves to Patients Table</span>
              </div>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name *"
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Age"
                  className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white"
                />
                <input
                  type="text"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  placeholder="Blood Group (e.g., O+)"
                  className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone Number"
                  className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white"
                />
                <input
                  type="text"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="Locality (e.g., Doda, Beoli)"
                  className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white"
                />
              </div>
              <input
                type="text"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="Emergency Contact *"
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white"
              />
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="Allergies (optional)"
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white"
              />
              <input
                type="text"
                value={conditions}
                onChange={(e) => setConditions(e.target.value)}
                placeholder="Chronic Conditions (optional)"
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white"
              />
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-slate-400">Kit Type:</span>
                {(["card", "wristband", "both"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKitType(k)}
                    className={kitType === k ? "px-2.5 py-1 rounded-lg bg-emerald-600 text-white capitalize" : "px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 capitalize"}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2 font-semibold text-white"
              >
                Register &amp; Generate Patient ID
              </button>
            </form>
          )}

                {patient ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs">
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                      <div className="text-slate-400">Patient Name</div>
                      <div className="font-semibold text-white mt-0.5">{patient.full_name}</div>
                    </div>
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                      <div className="text-slate-400">Age / Blood Group</div>
                      <div className="font-semibold text-rose-400 mt-0.5">
                        {(patient.age || "—") + " yrs • " + patient.blood_group}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                      <div className="text-slate-400">Emergency Contact</div>
                      <div className="font-semibold text-sky-400 mt-0.5">{patient.emergency_contact}</div>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 bg-slate-950 border border-slate-800 rounded-xl p-3">
                    Scan a Swasthya Saathi QR card/wristband or enter a pilot ID above and click Lookup.
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sky-400 font-semibold">
                    <Upload className="w-5 h-5" />
                    <span>Upload to Medical Vault</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Attach prescriptions or lab reports to <span className="font-mono text-slate-200">medical-vault</span>.
                  </p>
                </div>
                <label className="cursor-pointer rounded-xl border border-dashed border-slate-700 hover:border-emerald-500 bg-slate-950 p-4 text-center block">
                  <span className="text-xs font-medium text-emerald-400 block">
                    {uploading ? "Uploading..." : "Choose Report / PDF / Image"}
                  </span>
                  <span className="text-[11px] text-slate-500 block mt-1">
                    Folder: {(cardId || "record") + "/"}
                  </span>
                  <input type="file" onChange={handleFileUpload} disabled={uploading} className="hidden" />
                </label>
              </div>
            </div>

            <section className="rounded-2xl border border-rose-900/60 bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-rose-400 font-semibold">
                  {glassBreakUnlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                  <span>Emergency Glass-Break Access</span>
                </div>
                <span className="text-xs text-slate-400">Audit-logged urgent clinical override</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={emergencyReason}
                  onChange={(e) => setEmergencyReason(e.target.value)}
                  placeholder="Enter emergency justification (e.g., Trauma / Unconscious patient in ER)"
                  className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
                />
                <button type="button"
                  onClick={handleUnlockGlassBreak}
                  className={"px-4 py-2.5 rounded-xl text-sm font-semibold text-white " + (glassBreakUnlocked ? "bg-slate-800 hover:bg-slate-700" : "bg-rose-600 hover:bg-rose-500")}
                >
                  {glassBreakUnlocked ? "Lock Emergency View" : "Unlock Glass-Break"}
                </button>
              </div>

              {glassBreakUnlocked && (
                <div className="rounded-xl border border-rose-800/70 bg-rose-950/30 p-4 text-xs space-y-2">
                  <div className="font-semibold text-rose-300">
                    Critical Clinical Summary — {patient ? patient.full_name + " (" + patient.card_id + ")" : cardId}
                  </div>
                  {patient ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-200">
                      <div><span className="text-slate-400 block">Allergies:</span>{patient.allergies}</div>
                      <div><span className="text-slate-400 block">Conditions:</span>{patient.chronic_conditions}</div>
                      <div><span className="text-slate-400 block">Medications:</span>{patient.medications}</div>
                    </div>
                  ) : (
                    <div className="text-slate-300">No database profile loaded for {cardId} yet.</div>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
  <div className="flex flex-wrap items-center justify-between gap-2">
    <div>
      <h2 className="text-base font-semibold text-white">Medical Vault Reports & Clinician Verification</h2>
      <p className="text-xs text-slate-400">New uploads default to Self-Reported until verified by a clinician.</p>
    </div>
    <div className="flex items-center gap-2">
      <input
        type="text"
        value={verifierName}
        onChange={(e) => setVerifierName(e.target.value)}
        placeholder="Clinician / Verifier Name"
        className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white"
      />
      <button
        type="button"
        onClick={() => loadPatientReports(cardId)}
        className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs text-slate-200"
      >
        {loadingReports ? "Refreshing..." : "Refresh Reports"}
      </button>
    </div>
  </div>

  {reports.length === 0 ? (
    <p className="text-xs text-slate-400">No logged reports for {cardId || "this ID"} yet. Upload a report above to log it here.</p>
  ) : (
    <div className="space-y-2">
      {reports.map((rep) => {
        const isVerified = rep.verification_status === "verified";
        return (
          <div key={rep.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-medium text-white">{rep.file_name}</div>
              <div className="text-slate-400">ID: {rep.card_id} • Path: {rep.storage_path}</div>
              {isVerified && (
                <div className="text-emerald-400">Verified by {rep.verified_by || "Clinician"}</div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className={isVerified ? "px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700" : "px-2.5 py-1 rounded-full bg-amber-950 text-amber-300 border border-amber-700"}>
                {isVerified ? "Clinician Verified" : "Self-Reported"}
              </span>
              {rep.public_url && (
                <a href={rep.public_url} target="_blank" rel="noreferrer" className="px-2.5 py-1 rounded-lg bg-slate-800 text-sky-300 hover:bg-slate-700">
                  Open
                </a>
              )}
              <button
                type="button"
                onClick={() => toggleReportVerification(rep.id, isVerified ? "self_reported" : "verified", rep.card_id)}
                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
              >
                {isVerified ? "Mark Self-Reported" : "Verify Report"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  )}
</section>

{founderUnlocked && (
  <section className="rounded-2xl border border-amber-500/40 bg-slate-900 p-5 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 className="text-base font-semibold text-amber-300">Admin Operations Dashboard</h2>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => printQrLabelSheet(true)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                      >
                        Print Pending QR Wristbands &amp; Cards (A4)
                      </button>
                      <button
                        type="button"
                        onClick={() => printQrLabelSheet(false)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs"
                      >
                        Print All Patients Sheet
                      </button>
                    </div>
        <p className="text-xs text-slate-400">Track pending cards & wristbands, report verification, and emergency scans.</p>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setAdminTab("fulfillment")} className={adminTab === "fulfillment" ? "px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold" : "px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs"}>
          Cards & Wristbands ({allPatients.length})
        </button>
        <button type="button" onClick={() => setAdminTab("reports")} className={adminTab === "reports" ? "px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold" : "px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs"}>
          Reports ({allReports.length})
        </button>
        <button type="button" onClick={() => setAdminTab("audit")} className={adminTab === "audit" ? "px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold" : "px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs"}>
          Emergency Audit ({auditLogs.length})
        </button>
      </div>
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
        <div className="text-slate-400">Total Enrolled</div>
        <div className="text-lg font-bold text-white mt-0.5">{allPatients.length}</div>
      </div>
      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
        <div className="text-slate-400">Pending Kits</div>
        <div className="text-lg font-bold text-amber-400 mt-0.5">{allPatients.filter((x) => (x.fulfillment_status || "pending") === "pending").length}</div>
      </div>
      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
        <div className="text-slate-400">Printed / Ready</div>
        <div className="text-lg font-bold text-sky-400 mt-0.5">{allPatients.filter((x) => x.fulfillment_status === "printed").length}</div>
      </div>
      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
        <div className="text-slate-400">Delivered</div>
        <div className="text-lg font-bold text-emerald-400 mt-0.5">{allPatients.filter((x) => x.fulfillment_status === "delivered").length}</div>
      </div>
    </div>

    {adminTab === "fulfillment" && (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {(["all", "pending", "printed", "delivered"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFulfillmentFilter(st)}
                className={fulfillmentFilter === st ? "px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs capitalize" : "px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs capitalize"}
              >
                {st}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={adminSearch}
            onChange={(e) => setAdminSearch(e.target.value)}
            placeholder="Search ID, name, locality..."
            className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white"
          />
        </div>

        <div className="space-y-2">
          {allPatients
            .filter((pt) => {
              const st = pt.fulfillment_status || "pending";
              if (fulfillmentFilter !== "all" && st !== fulfillmentFilter) return false;
              const q = adminSearch.trim().toLowerCase();
              if (!q) return true;
              return (
                String(pt.card_id || "").toLowerCase().includes(q) ||
                String(pt.full_name || "").toLowerCase().includes(q) ||
                String(pt.locality || "").toLowerCase().includes(q)
              );
            })
            .map((pt) => (
              <div key={pt.card_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
                <div>
                  <div className="font-semibold text-white">{pt.full_name} <span className="font-mono text-emerald-400">({pt.card_id})</span></div>
                  <div className="text-slate-400">Kit: {pt.kit_type || "both"} • Blood: {pt.blood_group || "-"} • Status: {pt.fulfillment_status || "pending"}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => { setCardId(pt.card_id); lookupPatient(pt.card_id); }} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200">
                    Load
                  </button>
                  <button type="button" onClick={() => updateFulfillmentStatus(pt.card_id, "pending")} className="px-2.5 py-1 rounded-lg bg-amber-950 text-amber-300 border border-amber-800">
                    Pending
                  </button>
                  <button type="button" onClick={() => updateFulfillmentStatus(pt.card_id, "printed")} className="px-2.5 py-1 rounded-lg bg-sky-950 text-sky-300 border border-sky-800">
                    Printed
                  </button>
                  <button type="button" onClick={() => updateFulfillmentStatus(pt.card_id, "delivered")} className="px-2.5 py-1 rounded-lg bg-emerald-950 text-emerald-300 border border-emerald-800">
                    Delivered
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>
    )}

    {adminTab === "reports" && (
      <div className="space-y-2">
        {allReports.map((rep) => {
          const isVerified = rep.verification_status === "verified";
          return (
            <div key={rep.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs">
              <div>
                <span className="font-mono text-emerald-400">{rep.card_id}</span> — <span className="text-white">{rep.file_name}</span>
              </div>
              <button
                type="button"
                onClick={() => toggleReportVerification(rep.id, isVerified ? "self_reported" : "verified", rep.card_id)}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                {isVerified ? "Verified (Set Self-Reported)" : "Self-Reported (Verify)"}
              </button>
            </div>
          );
        })}
      </div>
    )}

    {adminTab === "audit" && (
      <div className="space-y-2">
        {auditLogs.map((log, idx) => (
          <div key={log.id || idx} className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-slate-300">
            <span className="font-mono text-rose-400">{log.card_id}</span> — {log.justification}
          </div>
        ))}
      </div>
    )}
  </section>
)}
</main>
        </>
      )}
    </div>
  );
}
