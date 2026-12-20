export type LangCode = "en" | "hi" | "ur" | "ml";

export const SPEECH_LANG_MAP: Record<LangCode, string[]> = {
  en: ["en-IN", "en-US", "en-GB"],
  hi: ["hi-IN"],
  ur: ["ur-PK", "ur-IN"],
  ml: ["ml-IN"],
};

export const UI_TEXT: Record<
  LangCode,
  {
    glassBreak: string;
    roleBasedAccess: string;
    bloodGroup: string;
    allergies: string;
    conditions: string;
    listenAloud: string;
    smsAlert: string;
    callAmbulance: string;
    unknown: string;
    noneReported: string;
    speechPrefix: string;
    speechAllergies: string;
    speechConditions: string;
  }
> = {
  en: {
    glassBreak: "Emergency Glass-Break",
    roleBasedAccess: "Role-Based Access",
    bloodGroup: "Blood Group",
    allergies: "Allergies",
    conditions: "Conditions",
    listenAloud: "Listen Aloud",
    smsAlert: "SMS Alert (Low Signal)",
    callAmbulance: "Call Ambulance 108/102",
    unknown: "unknown",
    noneReported: "none reported",
    speechPrefix: "Emergency profile for",
    speechAllergies: "Allergies",
    speechConditions: "Conditions",
  },
  hi: {
    glassBreak: "आपातकालीन ग्लास-ब्रेक",
    roleBasedAccess: "भूमिका-आधारित पहुँच",
    bloodGroup: "रक्त समूह",
    allergies: "एलर्जी",
    conditions: "बीमारियाँ",
    listenAloud: "ज़ोर से सुनें",
    smsAlert: "SMS अलर्ट (कम सिग्नल)",
    callAmbulance: "एम्बुलेंस बुलाएँ 108/102",
    unknown: "अज्ञात",
    noneReported: "कोई दर्ज नहीं",
    speechPrefix: "आपातकालीन प्रोफ़ाइल",
    speechAllergies: "एलर्जी",
    speechConditions: "स्वास्थ्य स्थितियाँ",
  },
  ur: {
    glassBreak: "ایمرجنسی گلاس بریک",
    roleBasedAccess: "رول کے مطابق رسائی",
    bloodGroup: "بلڈ گروپ",
    allergies: "الرجی",
    conditions: "طبی حالت",
    listenAloud: "بلند آواز میں سنیں",
    smsAlert: "SMS الرٹ (کم سگنل)",
    callAmbulance: "ایمبولینس کال کریں 108/102",
    unknown: "نامعلوم",
    noneReported: "کوئی درج نہیں",
    speechPrefix: "ایمرجنسی پروفائل برائے",
    speechAllergies: "الرجی",
    speechConditions: "طبی کیفیات",
  },
  ml: {
    glassBreak: "അടിയന്തര ഗ്ലാസ്-ബ്രേക്ക്",
    roleBasedAccess: "റോൾ അടിസ്ഥാനമാക്കിയുള്ള ആക്സസ്",
    bloodGroup: "രക്ത ഗ്രൂപ്പ്",
    allergies: "അലർജികൾ",
    conditions: "രോഗാവസ്ഥകൾ",
    listenAloud: "ഉറക്കെ കേൾക്കുക",
    smsAlert: "SMS അലേർട്ട് (കുറഞ്ഞ സിഗ്നൽ)",
    callAmbulance: "ആംബുലൻസ് വിളിക്കുക 108/102",
    unknown: "അജ്ഞാതം",
    noneReported: "രേഖപ്പെടുത്തിയിട്ടില്ല",
    speechPrefix: "അടിയന്തര പ്രൊഫൈൽ",
    speechAllergies: "അലർജികൾ",
    speechConditions: "രോഗാവസ്ഥകൾ",
  },
};
