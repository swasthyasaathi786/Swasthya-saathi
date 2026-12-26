"use client";

import { useEffect } from "react";
import type { LangCode } from "../translations";

const PHRASES: Record<Exclude<LangCode, "en">, Record<string, string>> = {
  hi: {
    "Welcome to": "स्वागत है",
    "Your medical identity when your voice is absent": "जब आपकी आवाज़ न हो, तब आपकी मेडिकल पहचान",
    "Register & Log In": "पंजीकरण और लॉग इन",
    "Scan / Lookup QR ID": "QR ID स्कैन / खोजें",
    "Contact Us": "संपर्क करें",
    "About Us": "हमारे बारे में",
    "Founder / Admin Console": "फ़ाउंडर / एडमिन कंसोल",
    "Account Portal": "अकाउंट पोर्टल",
    "New Patient Register": "नया मरीज़ पंजीकरण",
    "Log In (Patient ID)": "लॉग इन (मरीज़ ID)",
    "Full Name": "पूरा नाम",
    "Age": "उम्र",
    "Locality (e.g., Doda)": "क्षेत्र (जैसे, डोडा)",
    "Phone Number": "फ़ोन नंबर",
    "Emergency Contact": "आपातकालीन संपर्क",
    "Allergies (optional)": "एलर्जी (वैकल्पिक)",
    "Chronic Conditions (optional)": "पुरानी बीमारियाँ (वैकल्पिक)",
    "Register & Open Health Portal": "पंजीकरण करें और हेल्थ पोर्टल खोलें",
    "Patient Access": "मरीज़ एक्सेस",
    "Role-Based Access": "भूमिका-आधारित पहुँच",
    "Emergency Glass-Break": "इमरजेंसी ग्लास-ब्रेक",
    "Login Locked": "लॉग इन लॉक",
    "Patient Access (Login Required)": "मरीज़ एक्सेस (लॉग इन आवश्यक)",
    "Kit Type": "किट प्रकार",
    "Both": "दोनों",
    "Wristband": "रिस्टबैंड",
    "Card": "कार्ड",
    "Open menu": "मेनू खोलें",
    "Print Pending QR Sheet": "लंबित QR शीट प्रिंट करें",
    "Print All QR Sheet": "सभी QR शीट प्रिंट करें",
    "Printed Kits": "प्रिंटेड किट्स",
    "Listen Aloud": "ज़ोर से सुनें",
    "Blood Group": "रक्त समूह",
    "Allergies": "एलर्जी",
    "Conditions": "स्थितियाँ",
  },
  ur: {
    "Welcome to": "خوش آمدید",
    "Your medical identity when your voice is absent": "جب آپ کی آواز نہ ہو تو آپ کی طبی شناخت",
    "Register & Log In": "رجسٹر اور لاگ ان",
    "Scan / Lookup QR ID": "QR ID اسکین / تلاش کریں",
    "Contact Us": "رابطہ کریں",
    "About Us": "ہمارے بارے میں",
    "Founder / Admin Console": "فاؤنڈر / ایڈمن کنسول",
    "Account Portal": "اکاؤنٹ پورٹل",
    "New Patient Register": "نئے مریض کا اندراج",
    "Log In (Patient ID)": "لاگ ان (مریض ID)",
    "Full Name": "پورا نام",
    "Age": "عمر",
    "Locality (e.g., Doda)": "علاقہ (مثلاً ڈوڈہ)",
    "Phone Number": "فون نمبر",
    "Emergency Contact": "ہنگامی رابطہ",
    "Allergies (optional)": "الرجی (اختیاری)",
    "Chronic Conditions (optional)": "دائمی بیماریاں (اختیاری)",
    "Register & Open Health Portal": "رجسٹر کریں اور ہیلتھ پورٹل کھولیں",
    "Patient Access": "مریض رسائی",
    "Role-Based Access": "رول کے مطابق رسائی",
    "Emergency Glass-Break": "ایمرجنسی گلاس بریک",
    "Login Locked": "لاگ ان مقفل",
    "Patient Access (Login Required)": "مریض رسائی (لاگ ان درکار)",
    "Kit Type": "کٹ کی قسم",
    "Both": "دونوں",
    "Wristband": "رسٹ بینڈ",
    "Card": "کارڈ",
    "Open menu": "مینو کھولیں",
    "Print Pending QR Sheet": "زیر التواء QR شیٹ پرنٹ کریں",
    "Print All QR Sheet": "تمام QR شیٹ پرنٹ کریں",
    "Printed Kits": "پرنٹ شدہ کٹس",
    "Listen Aloud": "بلند آواز میں سنیں",
    "Blood Group": "بلڈ گروپ",
    "Allergies": "الرجی",
    "Conditions": "حالات",
  },
  ml: {
    "Welcome to": "സ്വാഗതം",
    "Your medical identity when your voice is absent": "നിങ്ങളുടെ ശബ്ദം ഇല്ലാതാകുമ്പോൾ മെഡിക്കൽ ഐഡന്റിറ്റി",
    "Register & Log In": "രജിസ്റ്റർ & ലോഗിൻ",
    "Scan / Lookup QR ID": "QR ID സ്കാൻ / തിരയുക",
    "Contact Us": "ബന്ധപ്പെടുക",
    "About Us": "ഞങ്ങളെക്കുറിച്ച്",
    "Founder / Admin Console": "ഫൗണ്ടർ / അഡ്മിൻ കൺസോൾ",
    "Account Portal": "അക്കൗണ്ട് പോർട്ടൽ",
    "New Patient Register": "പുതിയ രോഗി രജിസ്ട്രേഷൻ",
    "Log In (Patient ID)": "ലോഗിൻ (രോഗി ID)",
    "Full Name": "മുഴുവൻ പേര്",
    "Age": "പ്രായം",
    "Locality (e.g., Doda)": "പ്രദേശം (ഉദാ. ദോഡ)",
    "Phone Number": "ഫോൺ നമ്പർ",
    "Emergency Contact": "അടിയന്തര ബന്ധം",
    "Allergies (optional)": "അലർജികൾ (ഓപ്ഷണൽ)",
    "Chronic Conditions (optional)": "ദീർഘകാല രോഗങ്ങൾ (ഓപ്ഷണൽ)",
    "Register & Open Health Portal": "രജിസ്റ്റർ ചെയ്ത് ഹെൽത്ത് പോർട്ടൽ തുറക്കുക",
    "Patient Access": "രോഗി ആക്സസ്",
    "Role-Based Access": "റോൾ അടിസ്ഥാനമാക്കിയുള്ള ആക്സസ്",
    "Emergency Glass-Break": "എമർജൻസി ഗ്ലാസ്-ബ്രേക്ക്",
    "Login Locked": "ലോഗിൻ ലോക്ക് ചെയ്തു",
    "Patient Access (Login Required)": "രോഗി ആക്സസ് (ലോഗിൻ ആവശ്യമാണ്)",
    "Kit Type": "കിറ്റ് തരം",
    "Both": "രണ്ടും",
    "Wristband": "റിസ്റ്റ്ബാൻഡ്",
    "Card": "കാർഡ്",
    "Open menu": "മെനു തുറക്കുക",
    "Print Pending QR Sheet": "ബാക്കിയുള്ള QR ഷീറ്റ് പ്രിന്റ് ചെയ്യുക",
    "Print All QR Sheet": "എല്ലാ QR ഷീറ്റും പ്രിന്റ് ചെയ്യുക",
    "Printed Kits": "പ്രിന്റ് ചെയ്ത കിറ്റുകൾ",
    "Listen Aloud": "ഉച്ചത്തിൽ കേൾക്കുക",
    "Blood Group": "രക്തഗ്രൂപ്പ്",
    "Allergies": "അലർജികൾ",
    "Conditions": "അവസ്ഥകൾ",
  },
};

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE", "SVG", "PATH", "CANVAS"]);
const originalTextMap = new WeakMap<Text, string>();
const originalPlaceholderMap = new WeakMap<Element, string>();
const originalAriaMap = new WeakMap<Element, string>();

const SORTED_ENTRIES: Record<Exclude<LangCode, "en">, Array<[string, string]>> = {
  hi: Object.entries(PHRASES.hi).sort((a, b) => b[0].length - a[0].length),
  ur: Object.entries(PHRASES.ur).sort((a, b) => b[0].length - a[0].length),
  ml: Object.entries(PHRASES.ml).sort((a, b) => b[0].length - a[0].length),
};

function translateText(raw: string, lang: LangCode): string {
  if (lang === "en" || !raw.trim()) return raw;
  if (/^HV-JK-[A-Z0-9-]+$/i.test(raw.trim())) return raw;

  let out = raw;
  for (const [enKey, translated] of SORTED_ENTRIES[lang]) {
    if (out.includes(enKey)) {
      out = out.split(enKey).join(translated);
    }
  }
  return out;
}

function applyTranslations(lang: LangCode) {
  if (typeof document === "undefined") return;
  const root = document.body;
  if (!root) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const textNode = node as Text;
    const parent = textNode.parentElement;
    if (!parent || SKIP_TAGS.has(parent.tagName)) continue;
    if (parent.closest("[data-no-translate='true']")) continue;

    if (!originalTextMap.has(textNode)) {
      originalTextMap.set(textNode, textNode.nodeValue ?? "");
    }
    const base = originalTextMap.get(textNode) ?? "";
    const next = lang === "en" ? base : translateText(base, lang);
    if (textNode.nodeValue !== next) {
      textNode.nodeValue = next;
    }
  }

  const els = root.querySelectorAll("input[placeholder], [aria-label]");
  els.forEach((el) => {
    if (el.closest("[data-no-translate='true']")) return;

    const ph = el.getAttribute("placeholder");
    if (ph !== null) {
      if (!originalPlaceholderMap.has(el)) {
        originalPlaceholderMap.set(el, ph);
      }
      const basePh = originalPlaceholderMap.get(el) ?? "";
      const nextPh = lang === "en" ? basePh : translateText(basePh, lang);
      if (ph !== nextPh) el.setAttribute("placeholder", nextPh);
    }

    const aria = el.getAttribute("aria-label");
    if (aria !== null) {
      if (!originalAriaMap.has(el)) {
        originalAriaMap.set(el, aria);
      }
      const baseAria = originalAriaMap.get(el) ?? "";
      const nextAria = lang === "en" ? baseAria : translateText(baseAria, lang);
      if (aria !== nextAria) el.setAttribute("aria-label", nextAria);
    }
  });
}

export function PageTranslator({ lang }: { lang: LangCode }) {
  useEffect(() => {
    let rafId = 0;
    const schedule = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => applyTranslations(lang));
    };

    schedule();

    const observer = new MutationObserver(() => {
      schedule();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [lang]);

  return null;
}
