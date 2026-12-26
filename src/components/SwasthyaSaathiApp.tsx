"use client";
import { BRAND } from "../config/brand";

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
import { UI_TEXT, SPEECH_LANG_MAP, type LangCode } from "../translations";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { PageTranslator } from "./PageTranslator";
type RoleMode = "patient" | "clinician" | "emergency" | "founder";

interface PatientRecord {
  card_blocked?: boolean | null;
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


function useCleanLogoSrc(src = "/hayavox-logo.png") {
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

type ProvenanceTag = "Professionally Verified" | "Document Supported" | "Self-Reported";

export default function SwasthyaSaathiApp() {
  const [portalStage, setPortalStage] = React.useState<"welcome" | "auth" | "portal">("welcome");
  const [role, setRole] = useState<RoleMode>("patient");
  

  const [lang, setLang] = useState<LangCode>("en");
  useEffect(() => {
    const onLangChange = (e: Event) => {
      const next = (e as CustomEvent<LangCode>).detail;
      if (next === "en" || next === "hi" || next === "ur" || next === "ml") {
        setLang(next);
      }
    };
    window.addEventListener("hayavox:lang-change", onLangChange);
    return () => window.removeEventListener("hayavox:lang-change", onLangChange);
  }, []);
const t = UI_TEXT[lang];
  const [cardId, setCardId] = useState("HV-JK-124485");
  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(false);

  const [glassBreakUnlocked, setGlassBreakUnlocked] = useState(false);
  const [emergencyReason, setEmergencyReason] = useState("");
  const [uploading, setUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    "Pilot Portal Ready • Connected to Supabase"
  );
const [erTriageNote, setErTriageNote] = useState("");
  const [triageNoteStatus, setTriageNoteStatus] = useState("");  // Founder-only state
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
  const speakSummary = (text: string) => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const candidates = SPEECH_LANG_MAP[lang];
  const voices = window.speechSynthesis.getVoices();
  const matchedVoice = voices.find((v) =>
    candidates.some((code) => v.lang.toLowerCase().startsWith(code.toLowerCase()))
  );
  if (matchedVoice) {
    utterance.voice = matchedVoice;
    utterance.lang = matchedVoice.lang;
  } else {
    utterance.lang = candidates[0];
  }
  window.speechSynthesis.speak(utterance);
};
const [kitType, setKitType] = useState<"card" | "wristband" | "both">("both");
const [phone, setPhone] = useState("");
const [locality, setLocality] = useState("");
const [selfRegMode, setSelfRegMode] = useState(false);
const [reports, setReports] = useState<any[]>([]);
const [loadingReports, setLoadingReports] = useState(false);
const [verifierName, setVerifierName] = useState("GMC Doda Clinician");
const [adminTab, setAdminTab] = useState<"overview" | "fulfillment" | "audit">("overview");
const [fulfillmentFilter, setFulfillmentFilter] = useState<"all" | "pending" | "printed" | "delivered">("all");
const [adminSearch, setAdminSearch] = useState("");
const [allPatients, setAllPatients] = useState<any[]>([]);
  const [clinicianRole, setClinicianRole] = useState<string>("Clinician / Doctor");
  const [clinicianPin, setClinicianPin] = useState<string>("");
  const [clinicianVerified, setClinicianVerified] = useState<boolean>(false);
  const [qrScanPrompt, setQrScanPrompt] = useState<boolean>(false);
  const [patientLoginId, setPatientLoginId] = useState<string>("");
  const [patientLoginPin, setPatientLoginPin] = useState<string>("");
  const [selfRegPin, setSelfRegPin] = useState<string>("");
  const [adminRegPin, setAdminRegPin] = useState<string>("");
  const [newPatientPin, setNewPatientPin] = useState<string>("");
  const [savingPatientPin, setSavingPatientPin] = useState<boolean>(false);
  const [blockingCard, setBlockingCard] = useState<boolean>(false);
  const [patientAuthenticated, setPatientAuthenticated] = useState<boolean>(false);
  const [consentBloodGroup, setConsentBloodGroup] = useState<boolean>(true);
  const [consentAllergies, setConsentAllergies] = useState<boolean>(true);
  const [consentMedications, setConsentMedications] = useState<boolean>(true);
  const [consentConditions, setConsentConditions] = useState<boolean>(true);
  const [editBloodGroup, setEditBloodGroup] = useState<string>("");
  const [editAllergies, setEditAllergies] = useState<string>("");
  const [editMedications, setEditMedications] = useState<string>("");
  const [editConditions, setEditConditions] = useState<string>("");
  const [editEmergencyContact, setEditEmergencyContact] = useState<string>("");
  const [savingPatientEdit, setSavingPatientEdit] = useState<boolean>(false);
  const [infoModal, setInfoModal] = useState<"about" | "contact" | null>(null);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [founderDashboardOpen, setFounderDashboardOpen] = useState<boolean>(false);
  const [clinicianDashboardOpen, setClinicianDashboardOpen] = useState<boolean>(false);
  const [founderAdminDashboardOpen, setFounderAdminDashboardOpen] = useState<boolean>(false);
  const [founderAdminPinInput, setFounderAdminPinInput] = useState<string>("");
  const [founderAdminUnlocked, setFounderAdminUnlocked] = useState<boolean>(false);
  const [founderAdminError, setFounderAdminError] = useState<string>("");
  const [adminRegName, setAdminRegName] = useState<string>("");
  const [adminRegAge, setAdminRegAge] = useState<string>("");
  const [adminRegBlood, setAdminRegBlood] = useState<string>("O+");
  const [adminRegContact, setAdminRegContact] = useState<string>("");
  const [adminRegPhone, setAdminRegPhone] = useState<string>("");
  const [adminRegLocality, setAdminRegLocality] = useState<string>("");
  const [adminRegAllergies, setAdminRegAllergies] = useState<string>("");
  const [adminRegConditions, setAdminRegConditions] = useState<string>("");
  const [adminRegKitType, setAdminRegKitType] = useState<string>("card");
  const [adminRegBusy, setAdminRegBusy] = useState<boolean>(false);
  const [adminRegStatus, setAdminRegStatus] = useState<string>("");
  const [adminQrCardId, setAdminQrCardId] = useState<string>("");
  const [adminQrDataUrl, setAdminQrDataUrl] = useState<string>("");
  const [adminQrTargetUrl, setAdminQrTargetUrl] = useState<string>("");
  const [adminQrBusy, setAdminQrBusy] = useState<boolean>(false);
  const [reportProvenance, setReportProvenance] = useState<Record<string, { tag: ProvenanceTag; by: string; at: string }>>({});
  const getProvenanceBadge = (
    key: string,
    fallback: ProvenanceTag = "Self-Reported"
  ): ProvenanceTag => {
    return recordProvenance[key]?.tag || reportProvenance[key]?.tag || fallback;
  };

  const [recordProvenance, setRecordProvenance] = useState<Record<string, { tag: ProvenanceTag; by: string; at: string }>>({});
  const [patientAuditLogs, setPatientAuditLogs] = useState<any[]>([]);
  const [loadingPatientAudit, setLoadingPatientAudit] = useState<boolean>(false);
  const [contactTopic, setContactTopic] = useState<"Question" | "Doubt" | "Feedback" | "Query">("Question");
  const [sendingContact, setSendingContact] = useState<boolean>(false);
  const [contactError, setContactError] = useState<string>("");
  const [contactName, setContactName] = useState<string>("");
  const [contactEmail, setContactEmail] = useState<string>("");
  const [contactMessage, setContactMessage] = useState<string>("");
  const [contactSent, setContactSent] = useState<boolean>(false);
  const appLogoSrc = useCleanLogoSrc(BRAND.logoSrc);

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
    const rawLogoUrl = `${BRAND.logoSrc}`;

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
              <img class="logo" src="${logoUrl}" alt="{BRAND.name}" />
              <span class="band-title">HayaVox smart band</span>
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
            <span class="card-logo-box"><img class="card-logo" src="${logoUrl}" alt="{BRAND.name}" /></span>
            <span>HayaVox health card</span>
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
  <title>{BRAND.name} — Printable QR Wristband & Card Sheet</title>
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
  
.id-card {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  color: #0f172a !important;
  background: #ffffff !important;
  border: 1.5px solid #0f172a !important;
  border-radius: 10px;
  padding: 10px 12px;
  margin-top: 10px;
  break-inside: avoid;
  page-break-inside: avoid;
}
.card-header {
  display: flex !important;
  justify-content: space-between;
  align-items: center;
  visibility: visible !important;
  opacity: 1 !important;
  color: #0f172a !important;
  margin-bottom: 6px;
}

.card-qr-col, .card-info {
  visibility: visible !important;
  opacity: 1 !important;
  color: #0f172a !important;
}
.card-info {
  flex: 1;
  font-size: 11px;
  line-height: 1.45;
}

      @media print { .no-print { display: none !important; } }
      .pdf-bar { position: sticky; top: 0; z-index: 50; display: flex; gap: 10px; justify-content: flex-end; padding: 10px 14px; background: #0f172a; border-bottom: 1px solid #334155; }
      .pdf-btn { background: #10b981; color: #fff; border: 0; border-radius: 8px; padding: 8px 14px; font-weight: 600; cursor: pointer; font-size: 13px; }
      .pdf-btn:hover { background: #059669; }
    </style>
</head>
<body>
    <h2>1. HayaVox smartband (21 mm × 48 mm)</h2>
<div class="pdf-bar no-print"><button type="button" class="pdf-btn" onclick="window.print()">Print / Save as PDF</button></div>
        <div class="band-grid">${wristbandHtml}</div>
<h2>2. HayaVox QR card (85.6 mm × 54 mm)</h2>
  
        ${cardHtml}
      </body>
</html>`);
    win.document.close();
  };

const [auditLogs, setAuditLogs] = useState<any[]>([]);
const [founderRegName, setFounderRegName] = useState<string>("");
const [founderRegPhone, setFounderRegPhone] = useState<string>("");
const [founderRegBlood, setFounderRegBlood] = useState<string>("O+");
const [founderRegPin, setFounderRegPin] = useState<string>("1234");
const [founderRegKitType, setFounderRegKitType] = useState<string>("both");
const [founderRegCardId, setFounderRegCardId] = useState<string>("");
const [founderRegBusy, setFounderRegBusy] = useState<boolean>(false);
const [founderQrTargetId, setFounderQrTargetId] = useState<string>("");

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
      if (data.card_blocked) {
        setStatusMessage("ALERT: Card " + cleanId + " is BLOCKED (Reported Lost or Stolen).");
      } else {
        setStatusMessage("Loaded record for " + data.full_name + " (" + cleanId + ")");
      }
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
      lookupPatient("HV-JK-124485");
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

    function switchAccessMode(nextRole: RoleMode) {
    setRole(nextRole);
    setQrScanPrompt(false);
    if (nextRole !== "emergency") {
      setGlassBreakUnlocked(false);
    }
    if (nextRole === "patient") {
      setPatientLoginId((prev) => prev || cardId);
      setStatusMessage("Patient Access selected: verify patient login to edit details or upload reports.");
    } else if (nextRole === "clinician") {
      setStatusMessage("Role-Based Access selected: verify healthcare role to view full medical history.");
    } else if (nextRole === "emergency") {
      setStatusMessage("Emergency Glass-Break selected: consent-scoped essential emergency info only.");
    }
  }

async function handlePatientLogin(e: React.FormEvent) {
    e.preventDefault();
    const targetId = (patientLoginId || cardId).trim().toUpperCase();
    const enteredPin = patientLoginPin.trim();
    if (!targetId || enteredPin.length < 4) {
      setStatusMessage("Enter Patient Card ID and at least a 4-character access PIN/password to log in.");
      return;
    }

    const { data: authRow, error: authErr } = await supabase
      .from("patients")
      .select("card_id, access_pin")
      .eq("card_id", targetId)
      .maybeSingle();

    if (authErr || !authRow) {
      setStatusMessage(`No patient record found for ${targetId}.`);
      return;
    }

    const savedPin = (authRow.access_pin || "").trim();
    let firstTimeSetup = false;

    if (!savedPin) {
      const { error: setPinErr } = await supabase
        .from("patients")
        .update({ access_pin: enteredPin })
        .eq("card_id", targetId);

      if (setPinErr) {
        setStatusMessage(`Could not set initial PIN: ${setPinErr.message}`);
        return;
      }
      firstTimeSetup = true;
    } else if (savedPin !== enteredPin) {
      setStatusMessage("Incorrect Patient PIN or password. Please try again.");
      return;
    }

    setCardId(targetId);
    await lookupPatient(targetId);
    await loadPatientReports(targetId);
    setPatientAuthenticated(true);
    setNewPatientPin("");
    setEditBloodGroup((patient?.blood_group || bloodGroup || "").trim());
    setEditAllergies((patient?.allergies || allergies || "").trim());
    setEditMedications((patient?.medications || medications || "").trim());
    setEditEmergencyContact((patient?.emergency_contact || emergencyContact || "").trim());
    setStatusMessage(
      firstTimeSetup
        ? `Personal PIN/password set and verified for ${targetId}.`
        : `Patient session verified for ${targetId}. You can now edit details and upload reports.`
    );
  }

  async function handleUpdatePatientPin(e: React.FormEvent) {
    e.preventDefault();
    if (!patientAuthenticated) {
      setStatusMessage("Please log in as the patient first.");
      return;
    }
    const nextPin = newPatientPin.trim();
    if (nextPin.length < 4) {
      setStatusMessage("New PIN/password must be at least 4 characters.");
      return;
    }
    const targetId = cardId.trim().toUpperCase();
    setSavingPatientPin(true);
    const { error } = await supabase
      .from("patients")
      .update({ access_pin: nextPin })
      .eq("card_id", targetId);
    setSavingPatientPin(false);
    if (error) {
      setStatusMessage(`Failed to update PIN/password: ${error.message}`);
      return;
    }
    setPatientLoginPin(nextPin);
    setNewPatientPin("");
    setStatusMessage(`Updated personal access PIN/password for ${targetId}.`);
  }

  async function handleSavePatientDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!patientAuthenticated) {
      setStatusMessage("Please log in as the patient first.");
      return;
    }
    setSavingPatientEdit(true);
    const targetId = cardId.trim().toUpperCase();
    const { error } = await supabase
      .from("patients")
      .update({
        blood_group: editBloodGroup.trim() || bloodGroup,
        allergies: editAllergies.trim() || "None reported",
        medications: editMedications.trim() || "None reported",
        chronic_conditions: editConditions.trim() || "None reported",
        emergency_contact: editEmergencyContact.trim() || emergencyContact,
      })
      .eq("card_id", targetId);
    setSavingPatientEdit(false);
    if (error) {
      setStatusMessage("Failed to update patient details: " + error.message);
      return;
    }
    await lookupPatient(targetId);
    setStatusMessage("Patient details and emergency consent preferences updated.");
  }

  async function handleToggleCardBlock() {
    if (!patient?.card_id) return;
    const nextBlocked = !Boolean(patient.card_blocked);
    if (nextBlocked && !window.confirm("Block this {BRAND.name} card/wristband due to loss or theft? Public QR scans will be disabled until unblocked.")) {
      return;
    }
    setBlockingCard(true);
    const { error } = await supabase
      .from("patients")
      .update({ card_blocked: nextBlocked })
      .eq("card_id", patient.card_id);
    setBlockingCard(false);
    if (error) {
      setStatusMessage("Failed to update card block status: " + error.message);
      return;
    }
    setPatient({ ...patient, card_blocked: nextBlocked });
    setStatusMessage(
      nextBlocked
        ? "Card BLOCKED (Lost/Stolen). Public QR access is now disabled."
        : "Card UNBLOCKED. Normal QR access restored."
    );
  }

  async function handleUnlockGlassBreak() {
    if (patient?.card_blocked) {
      setGlassBreakUnlocked(false);
      setStatusMessage("Card is BLOCKED (Lost/Stolen). Emergency Glass-Break is disabled.");
      return;
    }
    if (glassBreakUnlocked) {
      setGlassBreakUnlocked(false);
      setStatusMessage("Emergency glass-break locked.");
      return;
    }
    if (!emergencyReason.trim()) {
      setStatusMessage("Enter clinical justification before unlocking glass-break.");
      return;
    }
    const cleanCard = cardId.trim().toUpperCase();
    const reasonText = emergencyReason.trim();
    const { data: insertedGb } = await supabase
      .from("emergency_audit_logs")
      .insert({ card_id: cleanCard, justification: reasonText })
      .select("*")
      .maybeSingle();
    const gbEntry = insertedGb || {
      id: `gb-${Date.now()}`,
      card_id: cleanCard,
      access_mode: "Emergency Glass-Break",
      accessed_by: "Emergency Glass-Break Responder",
      justification: reasonText,
      details: reasonText,
      created_at: new Date().toISOString(),
    };
    setAuditLogs((prev: any[]) => [gbEntry, ...(Array.isArray(prev) ? prev : [])]);
    setPatientAuditLogs((prev: any[]) =>
      String(cardId || "").trim().toUpperCase() === cleanCard
        ? [gbEntry, ...(Array.isArray(prev) ? prev : [])]
        : prev
    );
    setGlassBreakUnlocked(true);setStatusMessage("Emergency glass-break UNLOCKED & audit-logged for " + cardId);
  }

  async function handleFounderRegisterAndQr(e: React.FormEvent) {
  e.preventDefault();
  const cleanName = founderRegName.trim();
  if (!cleanName) {
    setStatusMessage("Enter patient full name to register.");
    return;
  }
  const generatedId =
    founderRegCardId.trim().toUpperCase() ||
    `HV-JK-${Math.floor(100000 + Math.random() * 900000)}`;
  const cleanPin = (founderRegPin || "1234").trim();
  const cleanPhone = founderRegPhone.trim();
  const cleanBlood = (founderRegBlood || "O+").trim();

  setFounderRegBusy(true);
  try {
    const payload: Record<string, any> = {
      card_id: generatedId,
      full_name: cleanName,
      phone: cleanPhone,
      blood_group: cleanBlood,
      pin: cleanPin,
      kit_type: founderRegKitType || "both",
      fulfillment_status: "pending",
      created_at: new Date().toISOString(),
    };

    const { data: insertedRow } = await supabase
      .from("patients")
      .insert(payload)
      .select("*")
      .maybeSingle();

    const patientRecord = insertedRow || {
      id: `founder-${Date.now()}`,
      ...payload,
    };

    setAllPatients((prev: any[]) => [
      patientRecord,
      ...(Array.isArray(prev) ? prev : []),
    ]);
    setCardId(generatedId);
    setFounderQrTargetId(generatedId);
    setFounderRegName("");
    setFounderRegPhone("");
    setFounderRegCardId("");
    setStatusMessage(`Registered ${cleanName} (${generatedId}) & generated QR.`);

    if (typeof loadAdminConsoleData === "function") {
      void loadAdminConsoleData();
    }
  } catch (err: any) {
    setStatusMessage(err?.message || "Could not register patient from Founder Console.");
  } finally {
    setFounderRegBusy(false);
  }
}

async function handleEnrollPilotPatient(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !emergencyContact.trim()) {
      setStatusMessage("Full name and emergency contact are required.");
      return;
    }
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    const newCardId = "HV-JK-" + randomNum;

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

  async function loadPatientAuditLogs(targetCardId: string) {
    const cleanId = (targetCardId || "").trim().toUpperCase();
    if (!patientAuthenticated || !cleanId) {
      setPatientAuditLogs([]);
      return;
    }
    setLoadingPatientAudit(true);
    try {
      const { data, error } = await supabase
        .from("emergency_audit_logs")
        .select("*")
        .eq("card_id", cleanId)
        .order("created_at", { ascending: false })
        .limit(30);

      const dbRows = !error && Array.isArray(data) ? data : [];
      const localMatches = (Array.isArray(auditLogs) ? auditLogs : []).filter(
        (item: any) => String(item?.card_id || "").trim().toUpperCase() === cleanId
      );

      const seen = new Set<string>();
      const merged = [...dbRows, ...localMatches].filter((row: any, idx: number) => {
        const key = String(row?.id ?? `${row?.card_id || cleanId}-${row?.created_at || row?.timestamp || idx}`);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      setPatientAuditLogs(merged);
    } finally {
      setLoadingPatientAudit(false);
    }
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


const lastLoggedRoleRef = React.useRef<string>("");
React.useEffect(() => {
  const cleanCard = (cardId || "").trim().toUpperCase();
  if (!clinicianVerified || !cleanCard) return;
  const activeRoleLabel = typeof role === "string" && role.trim() ? role.trim() : "Clinician";
  const marker = `${cleanCard}::${activeRoleLabel}`;
  if (lastLoggedRoleRef.current === marker) return;
  lastLoggedRoleRef.current = marker;

  const actorName =
    (typeof verifierName === "string" && verifierName.trim()) ||
    `Verified ${activeRoleLabel}`;

  const roleEntry = {
    id: `rb-${Date.now()}`,
    card_id: cleanCard,
    access_mode: "Role-Based Access",
    role: activeRoleLabel,
    verifier_role: activeRoleLabel,
    accessed_by: actorName,
    details: `Role-based access (${activeRoleLabel}) verified for ${cleanCard}`,
    created_at: new Date().toISOString(),
  };

  setAuditLogs((prev: any[]) => [roleEntry, ...(Array.isArray(prev) ? prev : [])]);
  setPatientAuditLogs((prev: any[]) =>
    String(cardId || "").trim().toUpperCase() === cleanCard
      ? [roleEntry, ...(Array.isArray(prev) ? prev : [])]
      : prev
  );

  void supabase.from("emergency_audit_logs").insert({
    card_id: cleanCard,
    justification: `Role-Based Access (${activeRoleLabel}) by ${actorName}`,
  });
}, [clinicianVerified, cardId]);

return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {portalStage === "welcome" && (
        <section className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-xl w-full rounded-3xl border border-slate-800 bg-slate-900/90 p-8 text-center space-y-6 shadow-2xl">
            <div className="flex justify-center"><LanguageSwitcher />
              <PageTranslator lang={lang} /></div>
            <img
              src={appLogoSrc}
              alt="{BRAND.name}"
              className="w-24 h-24 mx-auto rounded-2xl p-2 shadow-md bg-[#064e3b] bg-white object-contain"
            />
            <div className="space-y-2">
              
              <h1 className="text-2xl md:text-3xl font-bold text-white">
                Welcome to {BRAND.name}
              </h1>
              <p className="text-sm md:text-base text-slate-300">
                Your medical identity when your voice is absent
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPortalStage("auth")}
                className="w-full rounded-2xl bg-emerald-600 hover:bg-emerald-500 px-5 py-3.5 text-sm font-semibold text-white transition"
              >
                Register & Log In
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
              <span>•</span>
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
                <span>•</span>
              <button
                type="button"
                onClick={() => {
                  setContactSent(false);
                  setInfoModal("about");
                }}
                className="text-slate-300 hover:text-emerald-300 hover:underline"
              >
                About Us
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => {
                  setContactSent(false);
                  setInfoModal("contact");
                }}
                className="text-slate-300 hover:text-emerald-300 hover:underline"
              >
                Contact Us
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
                  alt="{BRAND.name}"
                  className="w-10 h-10 rounded-xl p-1 bg-[#064e3b] bg-white object-contain"
                />
                <div>
                  <div className="text-xs text-emerald-400 font-semibold">Account Portal</div>
                  <h2 className="text-lg font-bold text-white">Register & Log In</h2>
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
                  Enter Your {BRAND.name} Patient ID
                </label>
                <input
                  type="text"
                  value={cardId}
                  onChange={(e) => setCardId(e.target.value)}
                  placeholder="e.g., HV-JK-798331"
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
    if (selfRegPin.trim().length < 4) {
      setStatusMessage("Please set a Patient Access PIN/Password (minimum 4 characters).");
      return;
    }
    if (false) {
                    setStatusMessage("Please enter Full Name and Emergency Contact.");
                    return;
                  }
                  const randomNum = Math.floor(100000 + Math.random() * 900000);
                  const generatedId = "HV-JK-" + randomNum;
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
      setSelfRegPin("");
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
              <input type="password" value={selfRegPin} onChange={(e) => setSelfRegPin(e.target.value)} placeholder="Set Patient Access PIN / Password (min 4 chars) *" className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white" />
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

        {null}
        {/* Upper-Left Navigation Menu */}
        <div className="fixed top-4 left-4 z-40">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/95 text-lg font-bold text-slate-100 shadow-lg hover:border-emerald-400 hover:text-emerald-300"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="h-5 w-5"
            >
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>

          {menuOpen && (
            <div className="mt-2 w-48 rounded-2xl border border-slate-700 bg-slate-900 p-1.5 text-xs text-slate-100 shadow-2xl space-y-1">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setSelfRegMode(false);
                  setPatientAuthenticated(false);
                  switchAccessMode("patient");
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-medium hover:bg-slate-800"
              >
                <span>Log In</span>
                <span className="text-[10px] text-emerald-400">Patient</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setSelfRegMode(true);
                  setPatientAuthenticated(false);
                  switchAccessMode("patient");
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-medium hover:bg-slate-800"
              >
                <span>Sign Up</span>
                <span className="text-[10px] text-sky-400">New ID</span>
              </button>
              <div className="my-1 border-t border-slate-800" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setContactSent(false);
                  setInfoModal("about");
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-medium hover:bg-slate-800"
              >
                <span>About Us</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setContactSent(false);
                  setInfoModal("contact");
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-medium hover:bg-slate-800"
              >
                <span>Contact Us</span>
              </button>
              <div className="my-1 border-t border-slate-800" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setClinicianDashboardOpen(true);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-medium text-sky-300 hover:bg-slate-800"
              >
                <span>Clinician Dashboard</span>
                <span className="text-[10px] text-sky-400">VERIFY</span>
              </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          if (founderUnlocked) setFounderAdminUnlocked(true);
                          setFounderAdminError("");
                          setFounderAdminDashboardOpen(true);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-medium text-amber-300 hover:bg-slate-800"
                      >
                        <span>Admin Dashboard</span>
                        <span className="text-[10px] text-amber-400">FOUNDER</span>
                      </button>
            </div>
          )}
        </div>

        {/* Dedicated Healthcare Professional / Clinician Dashboard */}
        {clinicianDashboardOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 overflow-y-auto">
            <div className="w-full max-w-3xl rounded-2xl border border-sky-700/70 bg-slate-950 p-4 sm:p-5 text-slate-100 shadow-2xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div>
                  <h3 className="text-base font-bold text-sky-300">
                    Healthcare Professional / Clinician Dashboard
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Verify patient records and tag reports or clinical history as Professionally Verified, Document Supported, or Self-Reported.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setClinicianDashboardOpen(false)}
                  className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <input
                  type="text"
                  value={cardId}
                  onChange={(e) => setCardId(e.target.value.toUpperCase())}
                  placeholder="Patient Card / QR ID (e.g. HV-JK-124485)"
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white font-mono"
                />
                <input
                  type="text"
                  value={verifierName}
                  onChange={(e) => setVerifierName(e.target.value)}
                  placeholder="Clinician / Verifier Name"
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                />
                <select
                  value={clinicianRole}
                  onChange={(e) => setClinicianRole(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                >
                  <option value="Clinician / Doctor">Clinician / Doctor</option>
                  <option value="Registered Nurse">Registered Nurse</option>
                  <option value="Emergency / Trauma Officer">Emergency / Trauma Officer</option>
                </select>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs">
                <div className="font-semibold text-sky-300">
                  Clinical History Provenance Tagging ({patient?.full_name || fullName || cardId || "Patient"})
                </div>
                {(["Blood Group", "Allergies", "Chronic Conditions", "Current Medications"] as const).map((field) => {
                  const currentTag = recordProvenance[field]?.tag || "Self-Reported";
                  return (
                    <div
                      key={field}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2"
                    >
                      <div>
                        <span className="font-semibold text-slate-200">{field}</span>
                        <span className="ml-2 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-emerald-300">
                          {currentTag}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {(["Professionally Verified", "Document Supported", "Self-Reported"] as const).map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => {
                              const actor = `${verifierName || "Clinician"} (${clinicianRole})`;
                              const stamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                              setRecordProvenance((prev) => ({
                                ...prev,
                                [field]: { tag, by: actor, at: stamp },
                              }));
                              setStatusMessage(`${field} marked as ${tag}.`);
                            }}
                            className={
                              currentTag === tag
                                ? "rounded bg-sky-600 px-2 py-1 text-[10px] font-semibold text-white"
                                : "rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-slate-300 hover:bg-slate-800"
                            }
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs">
                <div className="font-semibold text-sky-300">
                  Uploaded Reports Verification ({reports.length})
                </div>
                {reports.length === 0 ? (
                  <p className="text-slate-400">No reports loaded for the current card ID yet.</p>
                ) : (
                  reports.map((rep: any, idx: number) => {
                    const key = String(rep.id ?? idx);
                    const currentTag = reportProvenance[key]?.tag || "Document Supported";
                    return (
                      <div
                        key={key}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2"
                      >
                        <div>
                          <span className="font-medium text-white">{rep.file_name || "Medical Report"}</span>
                          <span className="ml-2 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-emerald-300">
                            {currentTag}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                    {rep.public_url && (
                      <a
                        href={rep.public_url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded border border-sky-500/50 bg-sky-950/60 px-2 py-0.5 text-[10px] font-semibold text-sky-300 underline hover:bg-sky-900/60"
                      >
                        Open
                      </a>
                    )}
                          {(["Professionally Verified", "Document Supported", "Self-Reported"] as const).map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                const actor = `${verifierName || "Clinician"} (${clinicianRole})`;
                                const stamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                                setReportProvenance((prev) => ({
                                  ...prev,
                                  [key]: { tag, by: actor, at: stamp },
                                }));
                                setStatusMessage(`Report marked as ${tag}.`);
                              }}
                              className={
                                currentTag === tag
                                  ? "rounded bg-sky-600 px-2 py-1 text-[10px] font-semibold text-white"
                                  : "rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-slate-300 hover:bg-slate-800"
                              }
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* Dedicated PIN-Gated Founder Dashboard */}
          {role === "founder" && (
            <div className="rounded-xl bg-slate-950/90 border border-amber-800/60 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-amber-300">Founder / Admin Console</span>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-200">
                  {founderUnlocked ? "Founder Unlocked" : "PIN Required"}
                </span>
              </div>

              {!founderUnlocked ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (pinInput.trim() === FOUNDER_PIN) {
                      setFounderUnlocked(true);
                      await loadAdminConsoleData();
                      setStatusMessage("Founder Console unlocked.");
                    } else {
                      setStatusMessage("Invalid Founder PIN.");
                    }
                  }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    type="password"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Enter Founder PIN"
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-600 px-3.5 py-2 font-semibold text-white hover:bg-amber-500"
                  >
                    Unlock Founder Console
                  </button>
                </form>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(["overview", "fulfillment", "audit"] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setAdminTab(tab)}
                          className={
                            adminTab === tab
                              ? "rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white capitalize"
                              : "rounded-lg bg-slate-900 px-3 py-1.5 text-slate-300 hover:bg-slate-800 capitalize"
                          }
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => printQrLabelSheet(true)}
                        className="rounded-lg border border-amber-500/50 bg-slate-900 px-2.5 py-1.5 text-amber-300 hover:bg-slate-800"
                      >
                        Print Pending QR Sheet
                      </button>
                      <button
                        type="button"
                        onClick={() => printQrLabelSheet(false)}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-200 hover:bg-slate-800"
                      >
                        Print All QR Sheet
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFounderUnlocked(false);
                          setPinInput("");
                          setStatusMessage("Founder Console locked.");
                        }}
                        className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-slate-400 hover:bg-slate-800"
                      >
                        Lock
                      </button>
                    </div>
                  </div>

                  {adminTab === "fulfillment" && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <input
                          type="text"
                          value={adminSearch}
                          onChange={(e) => setAdminSearch(e.target.value)}
                          placeholder="Search card ID, name, or locality..."
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-white"
                        />
                        <div className="flex flex-wrap items-center gap-1">
                          {(["all", "pending", "printed", "delivered"] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setFulfillmentFilter(st)}
                              className={
                                fulfillmentFilter === st
                                  ? "rounded-lg bg-slate-700 px-2.5 py-1 text-white capitalize"
                                  : "rounded-lg bg-slate-900 px-2.5 py-1 text-slate-400 hover:bg-slate-800 capitalize"
                              }
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
  <div className="rounded-lg border border-amber-800/60 bg-amber-950/30 p-2">
    <div className="font-bold text-amber-300 text-sm">
      {allPatients.filter((pt: any) => (pt.fulfillment_status || "pending") === "pending").length}
    </div>
    <div className="text-[10px] text-amber-200/80">Pending Kits</div>
  </div>
  <div className="rounded-lg border border-sky-800/60 bg-sky-950/30 p-2">
    <div className="font-bold text-sky-300 text-sm">
      {allPatients.filter((pt: any) => pt.fulfillment_status === "printed").length}
    </div>
    <div className="text-[10px] text-sky-200/80">Printed Kits</div>
  </div>
  <div className="rounded-lg border border-emerald-800/60 bg-emerald-950/30 p-2">
    <div className="font-bold text-emerald-300 text-sm">
      {allPatients.filter((pt: any) => pt.fulfillment_status === "delivered").length}
    </div>
    <div className="text-[10px] text-emerald-200/80">Delivered Kits</div>
  </div>
</div>

<div className="max-h-none sm:max-h-64 overflow-y-auto space-y-2">
                        {allPatients
                          .filter((pt: any) => {
                            const status = pt.fulfillment_status || "pending";
                            const matchesStatus = fulfillmentFilter === "all" || status === fulfillmentFilter;
                            const q = adminSearch.trim().toLowerCase();
                            const matchesQuery =
                              !q ||
                              String(pt.card_id || "").toLowerCase().includes(q) ||
                              String(pt.full_name || "").toLowerCase().includes(q) ||
                              String(pt.locality || "").toLowerCase().includes(q);
                            return matchesStatus && matchesQuery;
                          })
                          .map((pt: any, idx: number) => {
                            const currentStatus = pt.fulfillment_status || "pending";
                            return (
                              <div
                                key={pt.card_id || idx}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/90 p-2.5"
                              >
                                <div>
                                  <div className="font-mono font-semibold text-amber-300">{pt.card_id}</div>
                                  <div className="text-slate-200">
                                    {pt.full_name || "Unnamed"} • Kit: {pt.kit_type || "both"} • Status:{" "}
                                    <span className="font-semibold text-white">{currentStatus}</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {(["pending", "printed", "delivered"] as const).map((nextSt) => (
                                    <button
                                      key={nextSt}
                                      type="button"
                                      onClick={() => updateFulfillmentStatus(pt.card_id, nextSt)}
                                      className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200 hover:border-amber-500 capitalize"
                                    >
                                      {nextSt}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {adminTab === "overview" && (
                    <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/90 p-3">
                      <div className="text-[11px] font-semibold text-amber-300">
                        Founder Operations Summary (Patient Medical Reports Hidden for Privacy)
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
                          <div className="text-base font-bold text-white">{allPatients.length}</div>
                          <div className="text-[10px] text-slate-400">Registered IDs</div>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
                          <div className="text-base font-bold text-amber-300">
                            {allPatients.filter((pt: any) => (pt.fulfillment_status || "pending") !== "delivered").length}
                          </div>
                          <div className="text-[10px] text-slate-400">Active Kits</div>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-950 p-2">
                          <div className="text-base font-bold text-rose-300">{auditLogs.length}</div>
                          <div className="text-[10px] text-slate-400">Audit Events</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {adminTab === "audit" && (
                    <div className="max-h-none sm:max-h-64 overflow-y-auto space-y-1.5">
                      {auditLogs.length === 0 ? (
                        <p className="text-slate-400">No emergency glass-break audit logs found.</p>
                      ) : (
                        auditLogs.map((log: any, idx: number) => (
                          <div
                            key={log.id || idx}
                            className="rounded-lg border border-slate-800 bg-slate-900/90 p-2"
                          >
                            <span className="font-mono text-rose-300">{log.card_id}</span> —{" "}
                            <span>{log.justification || "Emergency access"}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

        {/* FOUNDER_ADMIN_DASHBOARD_MODAL */}
      {founderAdminDashboardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-amber-500/40 bg-slate-900 p-5 text-slate-100 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                  Founders Only
                </div>
                <h2 className="text-lg font-bold text-white">Admin Dashboard</h2>
                <p className="text-xs text-slate-400">
                  Patient registration and QR code generation
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFounderAdminDashboardOpen(false)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                Close
              </button>
            </div>

            {!(founderAdminUnlocked || founderUnlocked) ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (founderAdminPinInput.trim() === FOUNDER_PIN) {
                    setFounderAdminUnlocked(true);
                    setFounderAdminError("");
                    setFounderAdminPinInput("");
                  } else {
                    setFounderAdminError("Invalid Founder PIN.");
                  }
                }}
                className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
              >
                <div className="text-xs font-semibold text-amber-300">
                  Founder Verification Required
                </div>
                <input
                  type="password"
                  value={founderAdminPinInput}
                  onChange={(e) => setFounderAdminPinInput(e.target.value)}
                  placeholder="Enter Founder PIN"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
                {founderAdminError && (
                  <p className="text-xs text-rose-400">{founderAdminError}</p>
                )}
                <button
                  type="submit"
                  className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  Unlock Admin Dashboard
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                {/* 1. Patient Registration */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!adminRegName.trim() || !adminRegContact.trim()) {
                      setAdminRegStatus("Please enter patient full name and emergency contact.");
                      return;
                    }
    if (adminRegPin.trim() && adminRegPin.trim().length < 4) {
      setAdminRegStatus("Patient Access PIN/Password must be at least 4 characters (or leave blank).");
      return;
    }
    setAdminRegBusy(true);
                    setAdminRegStatus("");
                    try {
                      const randomNum = Math.floor(100000 + Math.random() * 900000);
                      const generatedId = "HV-JK-" + randomNum;
                      const { error } = await supabase.from("patients").insert({
                        card_id: generatedId,
                        full_name: adminRegName.trim(),
                        age: adminRegAge ? parseInt(adminRegAge, 10) : null,
                        blood_group: adminRegBlood,
                        emergency_contact: adminRegContact.trim(),
                        allergies: adminRegAllergies.trim() || "None reported",
                        chronic_conditions: adminRegConditions.trim() || "None reported",
                        kit_type: adminRegKitType,
                        fulfillment_status: "pending",
                        phone: adminRegPhone.trim() || null,
          locality: adminRegLocality.trim() || null,
          access_pin: adminRegPin.trim() || null,
                      });
                      if (error) {
                        setAdminRegStatus("Registration failed: " + error.message);
                        return;
                      }
                      setAdminQrCardId(generatedId);
        setAdminRegPin("");
                      const origin = typeof window !== "undefined" ? window.location.origin : "";
                      const scanUrl = origin ? `${origin}/?card=${encodeURIComponent(generatedId)}` : generatedId;
                      setAdminQrTargetUrl(scanUrl);
                      const QRCodeLib = (await import("qrcode")).default;
                      const dataUrl = await QRCodeLib.toDataURL(scanUrl, { width: 220, margin: 1 });
                      setAdminQrDataUrl(dataUrl);
                      setAdminRegStatus(`Registered ${generatedId} (${adminRegName.trim()}).`);
                      setAdminRegName("");
                      setAdminRegAge("");
                      setAdminRegContact("");
                      setAdminRegPhone("");
                      setAdminRegLocality("");
                      setAdminRegAllergies("");
                      setAdminRegConditions("");
                    } catch (err: any) {
                      setAdminRegStatus("Registration error: " + (err?.message || "Unknown error"));
                    } finally {
                      setAdminRegBusy(false);
                    }
                  }}
                  className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  <div className="text-sm font-semibold text-white">Patient Registration</div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={adminRegName}
                      onChange={(e) => setAdminRegName(e.target.value)}
                      placeholder="Full Name *"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="number"
                      value={adminRegAge}
                      onChange={(e) => setAdminRegAge(e.target.value)}
                      placeholder="Age"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                    />
                    <select
                      value={adminRegBlood}
                      onChange={(e) => setAdminRegBlood(e.target.value)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                    >
                      {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                        <option key={bg} value={bg}>
                          Blood Group: {bg}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={adminRegContact}
                      onChange={(e) => setAdminRegContact(e.target.value)}
                      placeholder="Emergency Contact *"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={adminRegPhone}
                      onChange={(e) => setAdminRegPhone(e.target.value)}
                      placeholder="Phone"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={adminRegLocality}
                      onChange={(e) => setAdminRegLocality(e.target.value)}
                      placeholder="Locality / Area"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={adminRegAllergies}
                      onChange={(e) => setAdminRegAllergies(e.target.value)}
                      placeholder="Allergies"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={adminRegConditions}
                      onChange={(e) => setAdminRegConditions(e.target.value)}
                      placeholder="Chronic Conditions"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                    />
                  <input
                    type="password"
                    value={adminRegPin}
                    onChange={(e) => setAdminRegPin(e.target.value)}
                    placeholder="Patient Access PIN (min 4 chars, optional)"
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <select
                      value={adminRegKitType}
                      onChange={(e) => setAdminRegKitType(e.target.value)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
                    >
                      <option value="card">Only QR Card</option>
                      <option value="wristband">Only Wristband</option>
                      <option value="both">Both (QR Card + Wristband)</option>
                    </select>
                    <button
                      type="submit"
                      disabled={adminRegBusy}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {adminRegBusy ? "Registering..." : "Register Patient"}
                    </button>
                  </div>
                  {adminRegStatus && (
                    <p className="text-xs text-emerald-300">{adminRegStatus}</p>
                  )}
                </form>

                {/* 2. QR Code Generation */}
                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="text-sm font-semibold text-white">QR Code Generation</div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={adminQrCardId}
                      onChange={(e) => setAdminQrCardId(e.target.value)}
                      placeholder="Card ID (e.g. HV-JK-124485)"
                      className="min-w-[200px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="button"
                      disabled={adminQrBusy}
                      onClick={async () => {
                        const cleanId = adminQrCardId.trim();
                        if (!cleanId) {
                          setAdminRegStatus("Enter a Card ID to generate a QR code.");
                          return;
                        }
                        setAdminQrBusy(true);
                        try {
                          const origin = typeof window !== "undefined" ? window.location.origin : "";
                          const scanUrl = origin ? `${origin}/?card=${encodeURIComponent(cleanId)}` : cleanId;
                          setAdminQrTargetUrl(scanUrl);
                          const QRCodeLib = (await import("qrcode")).default;
                          const dataUrl = await QRCodeLib.toDataURL(scanUrl, { width: 220, margin: 1 });
                          setAdminQrDataUrl(dataUrl);
                          setAdminRegStatus(`Generated QR code for ${cleanId}.`);
                        } catch (err: any) {
                          setAdminRegStatus("QR generation failed: " + (err?.message || "Unknown error"));
                        } finally {
                          setAdminQrBusy(false);
                        }
                      }}
                      className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
                    >
                      {adminQrBusy ? "Generating..." : "Generate QR"}
                    </button>
                  </div>

                  {adminQrDataUrl && (
                    <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 p-4 text-center">
                      <img
                        src={adminQrDataUrl}
                        alt={`QR Code for ${adminQrCardId}`}
                        className="h-44 w-44 rounded-lg bg-white p-2"
                      />
                      <div className="text-xs font-semibold text-white">{adminQrCardId}</div>
                      {adminQrTargetUrl && (
                        <div className="max-w-full truncate text-[11px] text-slate-400">
                          {adminQrTargetUrl}
                        </div>
                      )}
                      <a
                        href={adminQrDataUrl}
                        download={`${adminQrCardId || "hayavox-qr"}.png`}
                        className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-slate-700"
                      >
                        Download QR PNG
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* About Us & Contact Us Modal */}
        {infoModal !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
            <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-bold text-white">
                    {infoModal === "about" ? "About HayaVox" : "Contact Us"}
                  </h3>
                  {infoModal === "about" && (
                    <p className="text-xs font-medium text-emerald-400">
                      Your medical identity when your voice is absent
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Close
                </button>
              </div>

              {infoModal === "about" ? (
                <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                  <p>
                    {BRAND.name} is an affordable and accessible healthcare identification system designed to support older adults and persons with disabilities. It acts as a voice for individuals who cannot communicate—especially during medical emergencies.
                  </p>
                  <p>
                    Our mission is to make essential health information easier to access through QR-enabled identification, wearable technology, and accessible digital services.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-slate-400">Email:</span>
                    <a
                      href="mailto:hayavox.official@yahoo.com"
                      className="font-mono font-semibold text-emerald-400 hover:underline"
                    >
                      hayavox.official@yahoo.com
                    </a>
                  </div>

                  {contactSent ? (
                    <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 text-emerald-200 space-y-2.5">
                      <div className="font-semibold">{contactTopic} recorded!</div>
                      <p className="text-slate-300">
                        Thank you, <strong className="text-white">{contactName || "friend"}</strong>. Your{" "}
                        <span className="lowercase text-emerald-300">{contactTopic}</span> has been submitted, and you can also reach us anytime at{" "}
                        <a
                          href="mailto:hayavox.official@yahoo.com"
                          className="text-emerald-300 underline"
                        >
                          hayavox.official@yahoo.com
                        </a>
                        .
                      </p>
                      <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 text-slate-300 whitespace-pre-wrap">
                        {contactMessage}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setContactSent(false);
                            setContactMessage("");
                          }}
                          className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
                        >
                          Ask Another
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setContactSent(false);
                            setContactMessage("");
                            setInfoModal(null);
                          }}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setContactError("");
                        if (!contactName.trim() || !contactMessage.trim()) {
                          const msg = "Please enter your name and your question, doubt, feedback, or query.";
                          setContactError(msg);
                          setStatusMessage(msg);
                          return;
                        }
                        setSendingContact(true);
                        try {
                          const res = await fetch("/api/contact", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              name: contactName.trim(),
                              email: contactEmail.trim(),
                              topic: contactTopic,
                              message: contactMessage.trim(),
                            }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok) {
                            const errMsg = data?.error || "Could not send message to email.";
                            setContactError(errMsg);
                            setStatusMessage(errMsg);
                            return;
                          }
                          setContactSent(true);
                          setStatusMessage(`${contactTopic} sent to hayavox.official@yahoo.com.`);
                        } catch {
                          const errMsg = "Network error while sending your message.";
                          setContactError(errMsg);
                          setStatusMessage(errMsg);
                        } finally {
                          setSendingContact(false);
                        }
                      }}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-3"
                    >
                      <div className="font-semibold text-white">
                        Ask a Question, Share a Doubt, Feedback, or Query
                      </div>
                      {contactError && (
                        <div className="rounded-lg border border-rose-500/50 bg-rose-950/50 p-2.5 text-rose-200">
                          {contactError}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        {(["Question", "Doubt", "Feedback", "Query"] as const).map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setContactTopic(item)}
                            className={
                              contactTopic === item
                                ? "rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white"
                                : "rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-slate-300 hover:bg-slate-800"
                            }
                          >
                            {item}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="Your Name *"
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                        />
                        <input
                          type="email"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="Your Email (optional)"
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                        />
                      </div>

                      <textarea
                        rows={4}
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder={`Type your ${contactTopic.toLowerCase()} for {BRAND.name}... *`}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white"
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setInfoModal(null)}
                          className="rounded-xl border border-slate-700 px-3 py-1.5 text-slate-300 hover:bg-slate-800"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={sendingContact}
                          className="rounded-xl bg-emerald-600 px-4 py-1.5 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                        >
                          {sendingContact ? "Sending..." : `Submit ${contactTopic}`}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* QR Scan Access Choice Prompt & 3-Way Mode Switcher */}
        <section className="mx-auto my-4 w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 p-4 text-slate-100 shadow-lg space-y-4">
          {qrScanPrompt && (
            <div className="rounded-xl border border-emerald-500/50 bg-slate-950 p-4 space-y-3">
              {patient?.card_blocked ? (
            <div className="rounded-2xl border border-rose-500/50 bg-rose-950/30 p-5 text-center space-y-2">
              <div className="text-base font-bold text-rose-200">Card Blocked</div>
              <p className="text-xs text-rose-100/80">
                Card <span className="font-mono font-semibold">{patient.card_id}</span> is blocked (Lost / Stolen). Patient Access, Role-Based Access, and Emergency Glass-Break are disabled until unblocked.
              </p>
            </div>
          ) : (
<div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  QR Code Scanned • {cardId}
                </p>
                <h3 className="text-base font-bold text-white">
                  Choose Access Type (3 Options)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select how you need to access this health record:
                </p>
              </div>
          )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => switchAccessMode("patient")}
                  className="rounded-xl border border-emerald-500/40 bg-slate-900 p-3 text-left hover:border-emerald-400"
                >
                  <div className="text-sm font-semibold text-emerald-300">1. Patient Access</div>
                  <div className="text-xs text-slate-400 mt-1">
                    Patient login required to edit details &amp; upload reports
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => switchAccessMode("clinician")}
                  className="rounded-xl border border-sky-500/40 bg-slate-900 p-3 text-left hover:border-sky-400"
                >
                  <div className="text-sm font-semibold text-sky-300">2. Role-Based Access</div>
                  <div className="text-xs text-slate-400 mt-1">
                    Healthcare professionals only: full medical records &amp; history
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => switchAccessMode("emergency")}
                  className="rounded-xl border border-rose-500/40 bg-slate-900 p-3 text-left hover:border-rose-400"
                >
                  <div className="text-sm font-semibold text-rose-300">3. Emergency Glass-Break</div>
                  <div className="text-xs text-slate-400 mt-1">
                    Anyone scanning QR: consented essential emergency info only
                  </div>
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <span className="text-xs text-slate-400">QR / Card ID: </span>
              <span className="font-mono text-xs font-semibold text-emerald-300">{cardId}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-950 p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => switchAccessMode("patient")}
                className={
                  role === "patient"
                    ? "rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                    : "rounded-lg px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
                }
              >
                Patient Access
              </button>
              <button
                type="button"
                onClick={() => switchAccessMode("clinician")}
                className={
                  role === "clinician"
                    ? "rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white"
                    : "rounded-lg px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
                }
              >
                Role-Based Access
              </button>
              <button
                type="button"
                onClick={() => switchAccessMode("emergency")}
                className={
                  role === "emergency"
                    ? "rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                    : "rounded-lg px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
                }
              >
                Emergency Glass-Break
              </button>
            </div>
          </div>

          {role === "patient" && (
            <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-emerald-300">Patient Access (Login Required)</span>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-200">
                  {patientAuthenticated ? "Authenticated Patient" : "Login Locked"}
                </span>
              </div>

              {!patientAuthenticated ? (
                <form onSubmit={handlePatientLogin} className="space-y-2.5">
                  <p className="text-slate-400">
                    Only the patient can log in here to edit personal details, set emergency consent, and upload medical reports.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={patientLoginId || cardId}
                      onChange={(e) => setPatientLoginId(e.target.value)}
                      placeholder="Patient Card ID (e.g. HV-JK-124485)"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-white"
                    />
                    <input
                      type="password"
                      value={patientLoginPin}
                      onChange={(e) => setPatientLoginPin(e.target.value)}
                      placeholder="Patient PIN or Password (min 4 chars)"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-3.5 py-1.5 font-semibold text-white hover:bg-emerald-500"
                  >
                    Patient Login
                  </button>
                </form>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-slate-300">
                    <span>
                      Patient: <strong className="text-white">{patient?.full_name || fullName || cardId}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPatientAuthenticated(false);
                        setPatientLoginPin("");
                        setStatusMessage("Logged out of Patient Access.");
                      }}
                      className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                    >
                      Log Out
                    </button>
                  </div>
                  <form onSubmit={handleUpdatePatientPin} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-2.5">
                    <input
                      type="password"
                      value={newPatientPin}
                      onChange={(e) => setNewPatientPin(e.target.value)}
                      placeholder="New PIN or Password (min 4 chars)"
                      className="flex-1 min-w-[180px] rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                    />
                    <button
                      type="submit"
                      disabled={savingPatientPin}
                      className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
                    >
                      {savingPatientPin ? "Updating..." : "Change PIN / Password"}
                    </button>
                  </form>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 px-3 py-2.5 text-xs">
                <div>
                  <span className="font-semibold text-rose-200">
                    Card Status: {patient?.card_blocked ? "BLOCKED (Lost / Stolen)" : "Active"}
                  </span>
                  <p className="text-[11px] text-slate-400">
                    {patient?.card_blocked
                      ? "Public QR scans are locked until you unblock this card."
                      : "Lost or stolen card/wristband? Block immediately to protect your profile."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleCardBlock}
                  disabled={blockingCard}
                  className={
                    patient?.card_blocked
                      ? "rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
                      : "rounded-lg border border-rose-500/50 bg-rose-600/25 px-3 py-1.5 font-semibold text-rose-200 hover:bg-rose-600/40 disabled:opacity-50"
                  }
                >
                  {blockingCard
                    ? "Updating..."
                    : patient?.card_blocked
                    ? "Unblock Card"
                    : "Block Card (Lost / Stolen)"}
                </button>
              </div>

                  <form onSubmit={handleSavePatientDetails} className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editBloodGroup}
                        onChange={(e) => setEditBloodGroup(e.target.value)}
                        placeholder="Blood Group"
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-white"
                      />
                      <input
                        type="text"
                        value={editEmergencyContact}
                        onChange={(e) => setEditEmergencyContact(e.target.value)}
                        placeholder="Emergency Contact"
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-white"
                      />
                      <input
                        type="text"
                        value={editAllergies}
                        onChange={(e) => setEditAllergies(e.target.value)}
                        placeholder="Allergies"
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-white"
                      />
                      <input
                        type="text"
                        value={editMedications}
                        onChange={(e) => setEditMedications(e.target.value)}
                        placeholder="Current Medications"
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={editConditions}
                      onChange={(e) => setEditConditions(e.target.value)}
                      placeholder="Chronic Conditions"
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-white"
                    />

                    <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1.5">
                      <div className="font-semibold text-slate-200">
                        Emergency Glass-Break Consent (When Unconscious / Unable to Communicate)
                      </div>
                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-300">
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" checked={consentBloodGroup} onChange={(e) => setConsentBloodGroup(e.target.checked)} />
                          Blood Group
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" checked={consentAllergies} onChange={(e) => setConsentAllergies(e.target.checked)} />
                          Allergies
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" checked={consentMedications} onChange={(e) => setConsentMedications(e.target.checked)} />
                          Current Medications
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input type="checkbox" checked={consentConditions} onChange={(e) => setConsentConditions(e.target.checked)} />
                          Chronic Diseases
                        </label>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="submit"
                        disabled={savingPatientEdit}
                        className="rounded-lg bg-emerald-600 px-3.5 py-1.5 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        {savingPatientEdit ? "Saving..." : "Save Details & Consent"}
                      </button>
                      <label className="cursor-pointer rounded-lg border border-emerald-500/50 bg-slate-900 px-3 py-1.5 font-semibold text-emerald-300 hover:bg-slate-800">
                        {uploading ? "Uploading Report..." : "Upload Medical Report"}
                        <input type="file" onChange={handleFileUpload} className="hidden" />
                      </label>
              {patientAuthenticated && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-2 text-xs mt-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-emerald-300">
                        My Access Audit Logs ({cardId || "No Card ID"})
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Who accessed your info via Emergency Glass-Break or Role-Based Access.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => loadPatientAuditLogs(cardId)}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                    >
                      {loadingPatientAudit ? "Refreshing..." : "Refresh Logs"}
                    </button>
                  </div>

                  {patientAuditLogs.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      No Emergency Glass-Break or Role-Based access events recorded yet for {cardId || "this card"}.
                    </p>
                  ) : (
                    <div className="max-h-48 overflow-y-auto space-y-1.5">
                      {patientAuditLogs.map((log: any, idx: number) => {
                        const rawMode = String(
                          log?.access_mode || log?.mode || log?.role || log?.event_type || "Access"
                        );
                        const isEmergency =
                          rawMode.toLowerCase().includes("emerg") || rawMode.toLowerCase().includes("glass");
                        const label = isEmergency
                          ? "Emergency Glass-Break"
                          : rawMode.toLowerCase().includes("clin") || rawMode.toLowerCase().includes("role")
                          ? `Role-Based Access (${log?.verifier_role || log?.role || "Clinician"})`
                          : rawMode;
                        const actor =
                          log?.accessed_by ||
                          log?.verifier_name ||
                          log?.accessor_name ||
                          log?.actor ||
                          (isEmergency ? "Emergency Responder / Scanner" : "Healthcare Provider");
                        const when = log?.created_at || log?.timestamp || log?.accessed_at || "Recent";

                        return (
                          <div
                            key={log?.id || idx}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2"
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className={
                                    isEmergency
                                      ? "rounded bg-rose-950 border border-rose-800/70 px-2 py-0.5 text-[10px] font-semibold text-rose-300"
                                      : "rounded bg-sky-950 border border-sky-800/70 px-2 py-0.5 text-[10px] font-semibold text-sky-300"
                                  }
                                >
                                  {label}
                                </span>
                                <span className="font-medium text-slate-100">{actor}</span>
                              </div>
                              {(log?.details || log?.reason || log?.summary) && (
                                <div className="text-[11px] text-slate-400">
                                  {log?.details || log?.reason || log?.summary}
                                </div>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">{String(when)}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {role === "clinician" && (
            <div className="rounded-xl bg-slate-950/90 border border-sky-900/60 p-4 space-y-3 text-xs">
              {patient?.card_blocked ? (
              <div className="rounded-2xl border border-rose-500/40 bg-rose-950/25 p-4 text-xs text-rose-200">
                Card Blocked — Role-Based Access is disabled for this card.
              </div>
            ) : (
<div className="flex items-center justify-between">
                <span className="font-semibold text-sky-300">Role-Based Access (Healthcare Professionals Only)</span>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-200">
                  {clinicianVerified ? `${clinicianRole} Verified` : "Verification Required"}
                </span>
              </div>
            )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={clinicianRole}
                  onChange={(e) => {
                    setClinicianRole(e.target.value);
                    setClinicianVerified(false);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-white"
                >
                  <option value="Clinician / Doctor">Clinician / Doctor</option>
                  <option value="Registered Nurse">Registered Nurse</option>
                  <option value="Emergency Responder">Emergency Responder</option>
                  <option value="Pharmacist / Lab">Pharmacist / Lab</option>
                </select>
                <input
                  type="password"
                  value={clinicianPin}
                  onChange={(e) => setClinicianPin(e.target.value)}
                  placeholder="Healthcare Professional PIN (min 4 chars)"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-white"
                />
              </div>

              <button
                type="button"
                onClick={async () => {
                  if (clinicianPin.trim().length >= 4) {
                    setClinicianVerified(true);
                    await lookupPatient(cardId);
                    await loadPatientReports(cardId);
                    if (patient?.card_blocked) {
                  setStatusMessage("Card is BLOCKED (Lost/Stolen). Role-Based Access is disabled.");
                  return;
                }
                setStatusMessage(`Verified ${clinicianRole}: full medical records unlocked for ${cardId}.`);
                  } else {
                    setClinicianVerified(false);
                    setStatusMessage("Enter a valid Healthcare Professional PIN (at least 4 characters).");
                  }
                }}
                className="rounded-lg bg-sky-600 px-3.5 py-1.5 font-semibold text-white hover:bg-sky-500"
              >
                Verify Healthcare Role &amp; Load History
              </button>

              {clinicianVerified && !patient?.card_blocked ? (
                <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-3 space-y-2">
                  <div className="font-semibold text-white">
                    Detailed Medical Records &amp; History — {patient?.full_name || fullName || cardId}
                  </div>
<button type="button" onClick={() => speakSummary(`${t.speechPrefix} ${patient?.full_name || fullName || cardId || t.unknown}. ${t.bloodGroup}: ${patient?.blood_group || t.unknown}. ${t.speechAllergies}: ${patient?.allergies || t.noneReported}. ${t.speechConditions}: ${patient?.chronic_conditions || t.noneReported}. ${erTriageNote ? `${t.conditions}: ${erTriageNote}.` : ""}`)} className="mb-2 inline-flex items-center gap-1.5 rounded-lg border border-sky-500/50 bg-sky-950/70 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-900/70">🔊 {t.listenAloud}</button>
<label className="block text-xs font-semibold text-slate-300">
    Add ER Triage Note
  </label>
  <textarea
    rows={2}
    value={erTriageNote}
    onChange={(e) => {
      setErTriageNote(e.target.value);
      setTriageNoteStatus("");
    }}
    placeholder="Vitals, trauma notes, or ETA for incoming ER..."
    className="mt-1.5 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-white"
  />
  <div className="mt-2 flex items-center gap-2">
    <button
      type="button"
      onClick={() => {
        const trimmed = erTriageNote.trim();
        if (!trimmed) return;
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(trimmed).catch(() => {});
        }
        setTriageNoteStatus("Saved for session & copied");
      }}
      className="rounded bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
    >
      Save Triage Note
    </button>
    {triageNoteStatus && (
      <span className="text-xs text-emerald-300">{triageNoteStatus}</span>
    )}
  </div>

                  <p className="text-slate-300">
                    Age: <span className="text-white">{patient?.age ?? (age || "—")}</span> •
                    Blood Group: <span className="text-white">{patient?.blood_group || bloodGroup || "—"}</span> •
                    Emergency Contact: <span className="text-white">{patient?.emergency_contact || emergencyContact || "—"}</span>
                  </p>
                  <p className="text-slate-300">
                    Allergies: <span className="text-white">{patient?.allergies || allergies || "None reported"}</span>
                  </p>
                  <p className="text-slate-300">
                    Chronic Conditions / Past Medical History:{" "}
                    <span className="text-white">{patient?.chronic_conditions || conditions || "None reported"}</span>
                  </p>
                  <p className="text-slate-300">
                    Current Medications: <span className="text-white">{patient?.medications || medications || "None reported"}</span>
                  </p>
                  <div className="pt-1 border-t border-slate-800">
                    <div className="font-semibold text-sky-300 mb-1">
                      Uploaded Medical Reports ({reports.length})
                    </div>
                    {reports.length === 0 ? (
                      <p className="text-slate-400">No medical reports uploaded yet for this record.</p>
                    ) : (
                      <ul className="space-y-1 text-slate-200">
                        {reports.map((rep: any, idx: number) => (
                          <li key={rep.id || idx} className="flex items-center justify-between gap-2">
                            <span>{rep.file_name || "Medical Report"}</span>
                            {rep.public_url && (
                              <a
                                href={rep.public_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sky-400 underline"
                              >
                                Open
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-slate-400">
                  Full medical history, chronic conditions, and uploaded reports remain restricted until a healthcare professional verifies their role.
                </p>
              )}
            </div>
          )}

          {role === "emergency" && (
            <div className="rounded-xl bg-rose-950/30 border border-rose-800/60 p-4 space-y-3 text-xs">
              {patient?.card_blocked ? (
              <div className="rounded-2xl border border-rose-500/40 bg-rose-950/25 p-4 text-xs text-rose-200">
                Card Blocked — Emergency Glass-Break access is disabled for this card.
              </div>
            ) : (
<div className="flex items-center justify-between">
                <span className="font-semibold text-rose-300">
                  Emergency Glass-Break Access (Consent-Scoped Essential Info)
                </span>
                <span className="rounded-full bg-rose-900/70 px-2.5 py-0.5 text-[11px] text-rose-200">
                  {glassBreakUnlocked ? "GLASS-BREAK ACTIVE" : "LOCKED"}
                </span>
              </div>
            )}
              <p className="text-slate-300">
                Available to anyone scanning the QR code when the patient is unconscious or unable to communicate—showing only essential emergency details consented by the patient.
              </p>
              <input
                type="text"
                value={emergencyReason}
                onChange={(e) => setEmergencyReason(e.target.value)}
                placeholder="Emergency justification (required for audit log)"
                className="w-full rounded-lg border border-rose-800/70 bg-slate-950 px-2.5 py-2 text-white"
              />
              <button
                type="button"
                onClick={handleUnlockGlassBreak}
                className="rounded-lg bg-rose-600 px-3.5 py-1.5 font-semibold text-white hover:bg-rose-500"
              >
                {glassBreakUnlocked ? "Lock Glass-Break Access" : "Unlock Emergency Glass-Break"}
              </button>
{/* Minimal Alert Nominee / ER Buttons (Drop-in) */}
<div className="flex flex-wrap gap-2.5 mt-3">
  <button
    type="button"
    onClick={() => {
      const targetId = patient?.card_id || cardId || "HV-JK-124485";
      const name = patient?.full_name || "Patient";
      const bg = patient?.blood_group || bloodGroup || "Unknown";
      const allergiesText = patient?.allergies || allergies || "None reported";
      const nomineePhone = (patient?.emergency_contact || "").replace(/\D/g, "");
      const openWhatsApp = (gpsText: string) => {
        const msg = encodeURIComponent(
          `EMERGENCY ALERT - ${BRAND.name}\nID: ${targetId} | Name: ${name}\nBlood Group: ${bg} | Allergies: ${allergiesText}\nLocation: ${gpsText}\nSent via Emergency Glass-Break.`
        );
        window.open(`https://wa.me/${nomineePhone}?text=${msg}`, "_blank");
      };

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => openWhatsApp(`https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}`),
          () => openWhatsApp("GPS unavailable"),
          { timeout: 4000 }
        );
      } else {
        openWhatsApp("GPS unavailable");
      }
    }}
    className="bg-green-600 text-white px-3.5 py-2.5 rounded-lg font-semibold cursor-pointer"
  >
    WhatsApp Alert Nominee / ER
  </button>

  <button
    type="button"
    onClick={() => {
      const targetId = patient?.card_id || cardId || "HV-JK-124485";
      const name = patient?.full_name || "Patient";
      const bg = patient?.blood_group || bloodGroup || "Unknown";
      const allergiesText = patient?.allergies || allergies || "None reported";
      const nomineePhone = (patient?.emergency_contact || "").replace(/\D/g, "");
      const openSms = (gpsText: string) => {
        const msg = encodeURIComponent(
          `EMERGENCY ALERT - ${BRAND.name}\nID: ${targetId} | Name: ${name}\nBlood Group: ${bg} | Allergies: ${allergiesText}\nLocation: ${gpsText}\nSent via Emergency Glass-Break.`
        );
        window.location.href = `sms:${nomineePhone}?body=${msg}`;
      };

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => openSms(`https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}`),
          () => openSms("GPS unavailable"),
          { timeout: 4000 }
        );
      } else {
        openSms("GPS unavailable");
      }
    }}
    className="bg-slate-800 text-white border border-slate-700 px-3.5 py-2.5 rounded-lg font-semibold cursor-pointer"
  >
    SMS Alert (Low Signal)
  </button><a
  href="tel:108"
  className="rounded-lg bg-red-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
>
  Call Ambulance 108/102
</a></div>
              
<div className="mb-2 flex flex-wrap items-center gap-1.5">
  {([["en", "EN"], ["hi", "हिंदी"], ["ur", "اردو"], ["ml", "മലയാളം"]] as const).map(([code, label]) => (
    <button key={code} type="button" onClick={() => setLang(code)} className={`rounded border px-2.5 py-1 text-xs font-semibold ${lang === code ? "border-emerald-500 bg-emerald-600 text-white" : "border-slate-700 bg-slate-900 text-slate-200"}`}>{label}</button>
  ))}
</div>
{glassBreakUnlocked && (
<div dir={lang === "ur" ? "rtl" : "ltr"} className="rounded-lg border border-rose-700/60 bg-slate-950/90 p-3 space-y-1.5 text-slate-200">
```[span_1](start_span)[span_1](end_span)

<div className="font-semibold text-rose-300">
{t.glassBreak}</div>
  </div>
)}
<button type="button" onClick={() => speakSummary(`${t.speechPrefix} ${patient?.full_name || fullName || cardId || t.unknown}. ${t.bloodGroup}: ${patient?.blood_group || bloodGroup || t.unknown}. ${t.speechAllergies}: ${patient?.allergies || t.noneReported}. ${t.speechConditions}: ${patient?.chronic_conditions || t.noneReported}.`)} className="mb-2 inline-flex items-center gap-1.5 rounded-lg border border-sky-500/50 bg-sky-950/70 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-900/70">🔊 {t.listenAloud}</button>
<div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong>Blood Group:</strong>{" "}
                      {consentBloodGroup ? (patient?.blood_group || bloodGroup || "Not specified") : "Consent withheld by patient"}
                    </div>
                    {consentBloodGroup && (
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        {getProvenanceBadge("Blood Group", "Document Supported")}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong>Allergies:</strong>{" "}
                      {consentAllergies ? (patient?.allergies || allergies || "None reported") : "Consent withheld by patient"}
                    </div>
                    {consentAllergies && (
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        {getProvenanceBadge("Allergies", "Self-Reported")}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong>Current Medications:</strong>{" "}
                      {consentMedications ? (patient?.medications || medications || "None reported") : "Consent withheld by patient"}
                    </div>
                    {consentMedications && (
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        {getProvenanceBadge("Current Medications", "Self-Reported")}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong>Chronic Diseases:</strong>{" "}
                      {consentConditions ? (patient?.chronic_conditions || conditions || "None reported") : "Consent withheld by patient"}
                    </div>
                    {consentConditions && (
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        {getProvenanceBadge("Chronic Conditions", "Self-Reported")}
                      </span>
                    )}
                  </div>
                
              
            
          


          </div>
          )}
        </section>
</div>
  );
}
