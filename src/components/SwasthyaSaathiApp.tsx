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

export default function SwasthyaSaathiApp() {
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
    setStatusMessage(
      error
        ? "Upload failed: " + error.message
        : "Uploaded " + file.name + " to medical-vault/" + safeName
    );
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/90 px-4 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/swasthya-saathi-logo.png"
              alt="Swasthya Saathi"
              className="h-11 w-44 rounded-xl object-contain bg-white px-2.5 py-1"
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
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  type="password" inputMode="numeric" placeholder="Enter Founder PIN"
                  className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white"
                />
                <button
                  type="button"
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
                      <img src={qrDataUrl} alt="Patient QR" className="w-44 h-44 rounded-lg bg-white p-2" />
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
      </main>
    </div>
  );
}
