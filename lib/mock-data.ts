import type {
  AreaUnit,
  AssetCategory,
  Booking,
  Complaint,
  DevCriteria,
  Intent,
  Invoice,
  LandBrief,
  Lead,
  LeadStage,
  Listing,
  MaintenanceRequest,
  Notification,
  Organisation,
  PaymentEvent,
  Plan,
  Provider,
  ServiceRequest,
  SourceRelationship,
  Subscription,
  VerificationCase,
  VerificationCheck
} from "./types";
import { toSqft } from "./units";

/** Demo clock. All seeded timestamps are offsets from this instant (stored in UTC). */
export const DEMO_NOW = "2026-12-02T09:00:00.000Z";
export const d = (days: number, hours = 0) => new Date(new Date(DEMO_NOW).getTime() + days * 86400000 + hours * 3600000).toISOString();

export interface Locality {
  area: string;
  areaBn: string;
  district: string;
  division: string;
  lat: number;
  lng: number;
  cluster: "dhaka" | "r1";
}

export const LOCALITIES: Locality[] = [
  { area: "Gulshan", areaBn: "গুলশান", district: "Dhaka", division: "Dhaka", lat: 23.7925, lng: 90.4146, cluster: "dhaka" },
  { area: "Banani", areaBn: "বনানী", district: "Dhaka", division: "Dhaka", lat: 23.794, lng: 90.4043, cluster: "dhaka" },
  { area: "Baridhara", areaBn: "বারিধারা", district: "Dhaka", division: "Dhaka", lat: 23.801, lng: 90.4222, cluster: "dhaka" },
  { area: "Dhanmondi", areaBn: "ধানমন্ডি", district: "Dhaka", division: "Dhaka", lat: 23.7465, lng: 90.376, cluster: "dhaka" },
  { area: "Uttara", areaBn: "উত্তরা", district: "Dhaka", division: "Dhaka", lat: 23.8759, lng: 90.3795, cluster: "dhaka" },
  { area: "Bashundhara R/A", areaBn: "বসুন্ধরা আ/এ", district: "Dhaka", division: "Dhaka", lat: 23.8191, lng: 90.4526, cluster: "dhaka" },
  { area: "Purbachal", areaBn: "পূর্বাচল", district: "Narayanganj", division: "Dhaka", lat: 23.846, lng: 90.52, cluster: "dhaka" },
  { area: "Mirpur DOHS", areaBn: "মিরপুর ডিওএইচএস", district: "Dhaka", division: "Dhaka", lat: 23.8365, lng: 90.3695, cluster: "dhaka" },
  { area: "Mohammadpur", areaBn: "মোহাম্মদপুর", district: "Dhaka", division: "Dhaka", lat: 23.7662, lng: 90.3589, cluster: "dhaka" },
  { area: "Motijheel C/A", areaBn: "মতিঝিল বা/এ", district: "Dhaka", division: "Dhaka", lat: 23.733, lng: 90.4172, cluster: "dhaka" },
  { area: "Tejgaon I/A", areaBn: "তেজগাঁও শি/এ", district: "Dhaka", division: "Dhaka", lat: 23.7639, lng: 90.3985, cluster: "dhaka" },
  { area: "Khulshi", areaBn: "খুলশী", district: "Chattogram", division: "Chattogram", lat: 22.362, lng: 91.807, cluster: "r1" },
  { area: "Agrabad C/A", areaBn: "আগ্রাবাদ বা/এ", district: "Chattogram", division: "Chattogram", lat: 22.326, lng: 91.812, cluster: "r1" },
  { area: "Tongi", areaBn: "টঙ্গী", district: "Gazipur", division: "Dhaka", lat: 23.898, lng: 90.406, cluster: "r1" },
  { area: "Kaliakair", areaBn: "কালিয়াকৈর", district: "Gazipur", division: "Dhaka", lat: 24.07, lng: 90.22, cluster: "r1" },
  { area: "Rupganj", areaBn: "রূপগঞ্জ", district: "Narayanganj", division: "Dhaka", lat: 23.78, lng: 90.545, cluster: "r1" },
  { area: "Fatullah", areaBn: "ফতুল্লা", district: "Narayanganj", division: "Dhaka", lat: 23.64, lng: 90.49, cluster: "r1" },
  { area: "Zindabazar", areaBn: "জিন্দাবাজার", district: "Sylhet", division: "Sylhet", lat: 24.896, lng: 91.871, cluster: "r1" },
  { area: "Uposhohor", areaBn: "উপশহর", district: "Sylhet", division: "Sylhet", lat: 24.888, lng: 91.886, cluster: "r1" }
];

export const DISTRICTS = ["Dhaka", "Narayanganj", "Gazipur", "Chattogram", "Sylhet"];
export const DISTRICT_BN: Record<string, string> = { Dhaka: "ঢাকা", Narayanganj: "নারায়ণগঞ্জ", Gazipur: "গাজীপুর", Chattogram: "চট্টগ্রাম", Sylhet: "সিলেট" };

const loc = (area: string) => {
  const l = LOCALITIES.find((x) => x.area === area);
  if (!l) throw new Error("Unknown locality " + area);
  return l;
};

function check(kind: "contact" | "source" | "docs" | "site", date: string): VerificationCheck {
  const base = { date, validUntil: new Date(new Date(date).getTime() + 180 * 86400000).toISOString() };
  switch (kind) {
    case "contact":
      return { id: "chk-c", scope: "Publisher mobile number verified by one-time passcode", scopeBn: "প্রকাশকের মোবাইল নম্বর ওটিপি দিয়ে যাচাই", checkedBy: "PropertyNeer platform (automated OTP)", reviewerType: "platform", evidence: "OTP delivery receipt and single-use code match", ...base };
    case "source":
      return { id: "chk-s", scope: "Source relationship and authority-to-market declaration reviewed", scopeBn: "উৎস সম্পর্ক ও বিপণনের অনুমতির ঘোষণা পর্যালোচিত", checkedBy: "PropertyNeer Trust Ops (Habibur Rahman)", reviewerType: "platform", evidence: "Signed authority letter / owner declaration on file (restricted)", ...base };
    case "docs":
      return { id: "chk-d", scope: "Seller-supplied deed copy, mutation (namjari) and DCR receipt checked for consistency of names and plot reference", scopeBn: "বিক্রেতার দেওয়া দলিল, নামজারি ও ডিসিআর রসিদে নাম ও প্লট রেফারেন্সের সামঞ্জস্য পরীক্ষা", checkedBy: "Adv. Farzana Haque (independent lawyer)", reviewerType: "independent_professional", evidence: "Copies of deed, khatian and DCR supplied by publisher; originals not inspected", ...base };
    case "site":
      return { id: "chk-v", scope: "Physical existence, access road and approximate size observed on site", scopeBn: "সাইটে সম্পত্তির অস্তিত্ব, প্রবেশপথ ও আনুমানিক আকার পর্যবেক্ষণ", checkedBy: "Delta Survey & Valuation (independent surveyor)", reviewerType: "independent_professional", evidence: "Geo-tagged site photos and inspection note", ...base };
  }
}

interface Seed {
  t: string;
  tb: string;
  cat: AssetCategory;
  sub: string;
  intent: Intent;
  area: string;
  price: number;
  size: number;
  unit: AreaUnit;
  bed?: number;
  bath?: number;
  floor?: string;
  age?: number;
  pub: string;
  org: string;
  src: SourceRelationship;
  sponsored?: boolean;
  featured?: boolean;
  precise?: boolean;
  checks?: ("contact" | "source" | "docs" | "site")[];
  pubDays: number;
  confDays: number;
  rent?: "monthly" | "yearly";
  q?: number;
  util?: string[];
  ind?: Listing["industrial"];
  desc?: string;
  descBn?: string;
}

const SEEDS: Seed[] = [
  { t: "Lake-view 4-bed apartment, Gulshan 2", tb: "লেক-ভিউ ৪ বেডের অ্যাপার্টমেন্ট, গুলশান ২", cat: "residential", sub: "Apartment", intent: "sale", area: "Gulshan", price: 78500000, size: 3150, unit: "sqft", bed: 4, bath: 5, floor: "7th of 12", age: 3, pub: "sadia", org: "org-gulshan", src: "authorised_agent", sponsored: true, featured: true, checks: ["contact", "source", "docs"], pubDays: -21, confDays: -4, q: 94, util: ["Generator backup", "Lift", "Gas line", "24/7 security", "Rooftop pool"] },
  { t: "Furnished 3-bed apartment near Road 11, Banani", tb: "রোড ১১-এর কাছে সুসজ্জিত ৩ বেড, বনানী", cat: "rental", sub: "Apartment", intent: "rent", area: "Banani", price: 185000, size: 2200, unit: "sqft", bed: 3, bath: 4, floor: "5th of 9", age: 6, pub: "imran", org: "org-gulshan", src: "authorised_agent", checks: ["contact", "source"], pubDays: -9, confDays: -2, rent: "monthly", q: 88, util: ["Generator backup", "Lift", "Gas line", "Furnished"] },
  { t: "Diplomatic-zone duplex, Baridhara", tb: "কূটনৈতিক এলাকার ডুপ্লেক্স, বারিধারা", cat: "residential", sub: "Duplex", intent: "sale", area: "Baridhara", price: 165000000, size: 5400, unit: "sqft", bed: 5, bath: 6, floor: "Ground + 1", age: 8, pub: "sadia", org: "org-gulshan", src: "authorised_agent", featured: true, checks: ["contact", "source", "docs", "site"], pubDays: -40, confDays: -6, q: 91, util: ["Private garden", "Generator backup", "Servant quarters", "Gas line"] },
  { t: "Family apartment by Rabindra Sarobar, Dhanmondi", tb: "রবীন্দ্র সরোবরের পাশে পারিবারিক অ্যাপার্টমেন্ট, ধানমন্ডি", cat: "residential", sub: "Apartment", intent: "sale", area: "Dhanmondi", price: 32500000, size: 1850, unit: "sqft", bed: 3, bath: 3, floor: "4th of 10", age: 5, pub: "karim", org: "ind-karim", src: "owner", checks: ["contact"], pubDays: -12, confDays: -3, q: 79, util: ["Lift", "Gas line", "Generator backup"] },
  { t: "Compact 2-bed starter home, Mohammadpur", tb: "কমপ্যাক্ট ২ বেডের বাসা, মোহাম্মদপুর", cat: "residential", sub: "Apartment", intent: "sale", area: "Mohammadpur", price: 9800000, size: 1050, unit: "sqft", bed: 2, bath: 2, floor: "3rd of 7", age: 9, pub: "imran", org: "org-gulshan", src: "authorised_agent", checks: ["contact"], pubDays: -30, confDays: -11, q: 72, util: ["Lift", "Gas line"] },
  { t: "Sector 7 apartment, walk to Uttara metro", tb: "সেক্টর ৭ অ্যাপার্টমেন্ট, মেট্রোর কাছে, উত্তরা", cat: "residential", sub: "Apartment", intent: "sale", area: "Uttara", price: 16500000, size: 1450, unit: "sqft", bed: 3, bath: 3, floor: "6th of 9", age: 4, pub: "imran", org: "org-gulshan", src: "authorised_agent", sponsored: true, checks: ["contact", "source"], pubDays: -7, confDays: -1, q: 86, util: ["Lift", "Generator backup", "Car parking"] },
  { t: "Bright 3-bed for rent, Uttara Sector 4", tb: "আলো-বাতাসপূর্ণ ৩ বেড ভাড়া, উত্তরা সেক্টর ৪", cat: "rental", sub: "Apartment", intent: "rent", area: "Uttara", price: 42000, size: 1350, unit: "sqft", bed: 3, bath: 2, floor: "2nd of 6", age: 7, pub: "mahmud", org: "org-urbannest", src: "property_manager", checks: ["contact", "source"], pubDays: -5, confDays: -1, rent: "monthly", q: 83, util: ["Gas line", "Water reserve", "Lift"] },
  { t: "Studio for professionals, Bashundhara Block C", tb: "পেশাজীবীদের জন্য স্টুডিও, বসুন্ধরা ব্লক সি", cat: "rental", sub: "Studio", intent: "rent", area: "Bashundhara R/A", price: 24000, size: 620, unit: "sqft", bed: 1, bath: 1, floor: "8th of 10", age: 2, pub: "mahmud", org: "org-urbannest", src: "property_manager", checks: ["contact"], pubDays: -3, confDays: -1, rent: "monthly", q: 77, util: ["Lift", "Generator backup", "Furnished"] },
  { t: "Corner residential plot, Bashundhara Block N", tb: "কর্নার আবাসিক প্লট, বসুন্ধরা ব্লক এন", cat: "land", sub: "Residential plot", intent: "sale", area: "Bashundhara R/A", price: 120000000, size: 5, unit: "katha", pub: "sadia", org: "org-gulshan", src: "authorised_agent", featured: true, checks: ["contact", "source", "docs"], pubDays: -18, confDays: -5, q: 90, util: ["30 ft road", "Corner plot", "Electricity nearby"] },
  { t: "RAJUK plot in Sector 22, Purbachal New Town", tb: "পূর্বাচল নতুন শহর সেক্টর ২২-এ রাজউক প্লট", cat: "land", sub: "Residential plot", intent: "sale", area: "Purbachal", price: 48000000, size: 5, unit: "katha", pub: "karim", org: "ind-karim", src: "owner", checks: ["contact", "source"], pubDays: -25, confDays: -8, q: 84, util: ["40 ft road", "Lake-side sector"] },
  { t: "Land for joint development, Purbachal Sector 9", tb: "যৌথ উন্নয়নের জন্য জমি, পূর্বাচল সেক্টর ৯", cat: "land", sub: "Development land", intent: "jv", area: "Purbachal", price: 0, size: 10, unit: "katha", pub: "karim", org: "ind-karim", src: "owner", checks: ["contact"], pubDays: -14, confDays: -4, q: 81, util: ["60 ft road", "Commercial-residential zone (user-supplied)"], desc: "Owner seeks a reputed developer for a 60:40 (developer:owner) joint development. Plot dimensions and land-use are as supplied by the owner; independent confirmation advised.", descBn: "মালিক ৬০:৪০ (ডেভেলপার:মালিক) যৌথ উন্নয়নের জন্য স্বনামধন্য ডেভেলপার খুঁজছেন। জমির মাপ ও ব্যবহার মালিকের দেওয়া তথ্য; স্বাধীন যাচাই প্রয়োজন।" },
  { t: "Agricultural-to-residential land, Rupganj", tb: "রূপগঞ্জে আবাসিক উপযোগী জমি", cat: "land", sub: "Land", intent: "sale", area: "Rupganj", price: 26000000, size: 1.5, unit: "bigha", pub: "karim", org: "ind-karim", src: "owner", checks: ["contact"], pubDays: -50, confDays: -20, q: 68, util: ["20 ft road", "Low-lying (user-supplied)"] },
  { t: "Grade-A office floor, Gulshan Avenue", tb: "গ্রেড-এ অফিস ফ্লোর, গুলশান অ্যাভিনিউ", cat: "commercial", sub: "Office", intent: "lease", area: "Gulshan", price: 1450000, size: 6800, unit: "sqft", floor: "11th of 18", age: 2, pub: "sadia", org: "org-gulshan", src: "authorised_agent", sponsored: true, checks: ["contact", "source", "site"], pubDays: -11, confDays: -2, rent: "monthly", q: 92, util: ["Central AC", "Full generator", "Fire-rated stairs", "6 car parks"] },
  { t: "Retail frontage on Kemal Ataturk Avenue, Banani", tb: "কামাল আতাতুর্ক অ্যাভিনিউতে রিটেইল স্পেস, বনানী", cat: "commercial", sub: "Retail", intent: "rent", area: "Banani", price: 650000, size: 2400, unit: "sqft", floor: "Ground", age: 10, pub: "imran", org: "org-gulshan", src: "authorised_agent", checks: ["contact", "source"], pubDays: -16, confDays: -6, rent: "monthly", q: 80, util: ["Road frontage", "Generator backup"] },
  { t: "Corporate office suite, Motijheel C/A", tb: "কর্পোরেট অফিস স্যুট, মতিঝিল", cat: "commercial", sub: "Office", intent: "sale", area: "Motijheel C/A", price: 54000000, size: 4200, unit: "sqft", floor: "9th of 20", age: 14, pub: "shirin", org: "org-bengal", src: "institution", checks: ["contact", "source", "docs"], pubDays: -33, confDays: -10, q: 85, util: ["Lift", "Central AC", "Bank-grade security"] },
  { t: "Meghna Riverside Residences — Tower A", tb: "মেঘনা রিভারসাইড রেসিডেন্সেস — টাওয়ার এ", cat: "project", sub: "Developer project", intent: "sale", area: "Bashundhara R/A", price: 14500000, size: 1650, unit: "sqft", bed: 3, bath: 3, pub: "tanvir", org: "org-meghna", src: "developer", sponsored: true, featured: true, checks: ["contact", "source"], pubDays: -60, confDays: -3, q: 93, util: ["Handover Q4 2027", "RAJUK approval ref. supplied", "Gym", "Community hall"] },
  { t: "Meghna Green Court, Mirpur DOHS", tb: "মেঘনা গ্রিন কোর্ট, মিরপুর ডিওএইচএস", cat: "project", sub: "Developer project", intent: "sale", area: "Mirpur DOHS", price: 11200000, size: 1400, unit: "sqft", bed: 3, bath: 3, pub: "tanvir", org: "org-meghna", src: "developer", checks: ["contact", "source"], pubDays: -45, confDays: -7, q: 87, util: ["Handover Q2 2027", "Lift", "Solar-assisted common areas"] },
  { t: "Bonded warehouse with 6 loading docks, Kaliakair", tb: "৬টি লোডিং ডকসহ বন্ডেড গুদাম, কালিয়াকৈর", cat: "industrial", sub: "Warehouse", intent: "lease", area: "Kaliakair", price: 1100000, size: 42000, unit: "sqft", age: 5, pub: "shirin", org: "org-bengal", src: "institution", checks: ["contact", "source", "site"], pubDays: -22, confDays: -9, rent: "monthly", q: 88, util: ["Dhaka–Tangail highway access"], ind: { powerKva: 500, gas: "Titas connection (supplied)", water: "Deep tube-well", loadingDocks: 6, clearHeightFt: 32, roadAccess: "40 ft road, 1.2 km to N4", zoning: "Industrial (user-supplied)", updated: d(-9) } },
  { t: "Operational knit-dyeing factory, Fatullah", tb: "চালু নিট-ডাইং কারখানা, ফতুল্লা", cat: "industrial", sub: "Factory", intent: "sale", area: "Fatullah", price: 385000000, size: 3, unit: "acre", age: 12, pub: "shirin", org: "org-bengal", src: "institution", featured: true, checks: ["contact", "source", "docs"], pubDays: -35, confDays: -12, q: 86, util: ["ETP installed (supplied)", "Fire licence copy supplied"], ind: { powerKva: 1600, gas: "Industrial gas line 2 PSI (supplied)", water: "2 deep tube-wells + ETP", loadingDocks: 4, clearHeightFt: 24, roadAccess: "Dhaka–Narayanganj link road", zoning: "Industrial (user-supplied)", updated: d(-12) } },
  { t: "Logistics yard near Tongi BSCIC", tb: "টঙ্গী বিসিক এর কাছে লজিস্টিকস ইয়ার্ড", cat: "industrial", sub: "Logistics", intent: "lease", area: "Tongi", price: 380000, size: 60, unit: "decimal", pub: "imran", org: "org-gulshan", src: "authorised_agent", checks: ["contact"], pubDays: -19, confDays: -7, rent: "monthly", q: 74, util: ["Container truck access"], ind: { powerKva: 150, gas: "Not available", water: "Supply line", loadingDocks: 2, clearHeightFt: 0, roadAccess: "Tongi–Ashulia road", zoning: "Mixed (user-supplied)", updated: d(-7) } },
  { t: "Industrial land for factory, Kaliakair", tb: "কারখানার জন্য শিল্প জমি, কালিয়াকৈর", cat: "industrial", sub: "Industrial land", intent: "sale", area: "Kaliakair", price: 95000000, size: 4, unit: "bigha", pub: "karim", org: "ind-karim", src: "owner", checks: ["contact"], pubDays: -28, confDays: -10, q: 70, util: ["Near Hi-Tech Park"], ind: { powerKva: 0, gas: "Applied (supplied)", water: "Not yet", loadingDocks: 0, clearHeightFt: 0, roadAccess: "24 ft road", zoning: "Industrial (user-supplied)", updated: d(-10) } },
  { t: "Hill-view apartment in Khulshi", tb: "খুলশীতে পাহাড়-ভিউ অ্যাপার্টমেন্ট", cat: "residential", sub: "Apartment", intent: "sale", area: "Khulshi", price: 21000000, size: 1900, unit: "sqft", bed: 3, bath: 3, floor: "6th of 8", age: 4, pub: "imran", org: "org-gulshan", src: "authorised_agent", checks: ["contact", "source"], pubDays: -15, confDays: -5, q: 82, util: ["Lift", "Generator backup", "Hill view"] },
  { t: "Commercial space in Agrabad", tb: "আগ্রাবাদে বাণিজ্যিক স্পেস", cat: "commercial", sub: "Office", intent: "rent", area: "Agrabad C/A", price: 220000, size: 2600, unit: "sqft", floor: "4th of 12", age: 11, pub: "shirin", org: "org-bengal", src: "institution", checks: ["contact"], pubDays: -24, confDays: -9, rent: "monthly", q: 76, util: ["Lift", "Central AC"] },
  { t: "Townhouse near Zindabazar, Sylhet", tb: "জিন্দাবাজারের কাছে টাউনহাউস, সিলেট", cat: "residential", sub: "House", intent: "sale", area: "Zindabazar", price: 27500000, size: 3.5, unit: "katha", bed: 5, bath: 4, floor: "G+2", age: 6, pub: "karim", org: "ind-karim", src: "owner", checks: ["contact", "source"], pubDays: -20, confDays: -6, q: 78, util: ["Rooftop", "Gas line", "Car parking"] },
  { t: "NRB-ready 3-bed apartment, Uposhohor Sylhet", tb: "প্রবাসীদের উপযোগী ৩ বেড, উপশহর সিলেট", cat: "residential", sub: "Apartment", intent: "sale", area: "Uposhohor", price: 12800000, size: 1550, unit: "sqft", bed: 3, bath: 3, floor: "3rd of 7", age: 1, pub: "tanvir", org: "org-meghna", src: "developer", sponsored: true, checks: ["contact", "source"], pubDays: -10, confDays: -2, q: 89, util: ["Virtual tour available", "Lift", "Generator backup"] },
  { t: "Ready flat with park view, Mirpur DOHS", tb: "পার্ক ভিউ রেডি ফ্ল্যাট, মিরপুর ডিওএইচএস", cat: "residential", sub: "Apartment", intent: "sale", area: "Mirpur DOHS", price: 19500000, size: 1700, unit: "sqft", bed: 3, bath: 3, floor: "5th of 8", age: 2, pub: "sadia", org: "org-gulshan", src: "authorised_agent", checks: ["contact", "source"], pubDays: -6, confDays: -1, q: 85, util: ["Lift", "Generator backup", "Gas line"] },
  { t: "Showroom on Tejgaon–Gulshan Link Road", tb: "তেজগাঁও–গুলশান লিংক রোডে শোরুম", cat: "commercial", sub: "Showroom", intent: "lease", area: "Tejgaon I/A", price: 480000, size: 3800, unit: "sqft", floor: "Ground + Mezzanine", age: 7, pub: "sadia", org: "org-gulshan", src: "authorised_agent", checks: ["contact", "source"], pubDays: -13, confDays: -4, rent: "monthly", q: 81, util: ["Road frontage", "High ceiling"] },
  { t: "Family flat for rent, Dhanmondi 27", tb: "পরিবারের জন্য ভাড়া ফ্ল্যাট, ধানমন্ডি ২৭", cat: "rental", sub: "Apartment", intent: "rent", area: "Dhanmondi", price: 68000, size: 1800, unit: "sqft", bed: 3, bath: 3, floor: "6th of 9", age: 8, pub: "mahmud", org: "org-urbannest", src: "property_manager", checks: ["contact", "source"], pubDays: -4, confDays: -1, rent: "monthly", q: 84, util: ["Lift", "Gas line", "Generator backup"] },
  { t: "Penthouse with terrace, Gulshan 1", tb: "টেরেসসহ পেন্টহাউস, গুলশান ১", cat: "residential", sub: "Penthouse", intent: "sale", area: "Gulshan", price: 125000000, size: 4600, unit: "sqft", bed: 4, bath: 5, floor: "14th (top)", age: 1, pub: "tanvir", org: "org-meghna", src: "developer", checks: ["contact", "source", "docs"], pubDays: -8, confDays: -2, q: 90, util: ["Private terrace", "Lift", "Pool", "Smart home"] },
  { t: "Plot near Uttara Sector 15 (3rd phase)", tb: "উত্তরা ৩য় পর্ব সেক্টর ১৫-এর কাছে প্লট", cat: "land", sub: "Residential plot", intent: "sale", area: "Uttara", price: 36000000, size: 3, unit: "katha", pub: "imran", org: "org-gulshan", src: "authorised_agent", checks: ["contact"], pubDays: -17, confDays: -6, q: 75, util: ["30 ft road"] }
];

function buildListing(s: Seed, i: number): Listing {
  const l = loc(s.area);
  const id = `PNB-L-26-${String(1001 + i)}`;
  const precision = s.precise || s.cat === "commercial" || s.cat === "project" ? "exact" : "approximate";
  const chk = (s.checks ?? ["contact"]).map((c) => check(c, d(s.pubDays + 1)));
  const jitter = ((i * 37) % 11) / 1000 - 0.005;
  return {
    id,
    title: s.t,
    titleBn: s.tb,
    description:
      s.desc ??
      `${s.sub} in ${l.area}, ${l.district}. ${s.bed ? `${s.bed} bedrooms, ${s.bath} bathrooms. ` : ""}Listed by a ${s.src.replace("_", " ")} who has declared authority to market. Size, price and features are as supplied by the publisher; arrange independent due diligence before any commitment.`,
    descriptionBn:
      s.descBn ??
      `${l.areaBn}, ${DISTRICT_BN[l.district]}-এ ${s.tb}। প্রকাশক বিপণনের অনুমতি ঘোষণা করেছেন। আকার, মূল্য ও সুবিধা প্রকাশকের দেওয়া তথ্য; যেকোনো প্রতিশ্রুতির আগে স্বাধীনভাবে যাচাই করুন।`,
    category: s.cat,
    subType: s.sub,
    intent: s.intent,
    division: l.division,
    district: l.district,
    area: l.area,
    areaBn: l.areaBn,
    lat: l.lat + jitter,
    lng: l.lng - jitter,
    precision,
    priceBdt: s.price,
    negotiable: i % 3 !== 0,
    rentPeriod: s.rent,
    sizeValue: s.size,
    sizeUnit: s.unit,
    sizeSqft: toSqft(s.size, s.unit),
    bedrooms: s.bed,
    bathrooms: s.bath,
    floor: s.floor,
    ageYears: s.age,
    facing: ["South", "North", "East", "South-East"][i % 4],
    parking: s.bed ? Math.max(1, Math.floor((s.bed ?? 2) / 2)) : undefined,
    utilities: s.util ?? [],
    industrial: s.ind,
    units: s.cat === "project" ? buildUnits(id, s.price, s.size) : undefined,
    publisherId: s.pub,
    orgId: s.org,
    source: s.src,
    authorityDeclared: true,
    state: "published",
    availability: i === 4 ? "under_offer" : "available",
    sponsored: !!s.sponsored,
    featured: !!s.featured,
    publishedAt: d(s.pubDays),
    lastConfirmedAt: d(s.confDays),
    expiresAt: d(s.confDays + (s.intent === "rent" ? 30 : 60)),
    createdAt: d(s.pubDays - 2),
    contactVerified: true,
    contactVerifiedAt: d(s.pubDays - 1),
    checks: chk,
    images: [`${s.cat}-${i}-a`, `${s.cat}-${i}-b`, `${s.cat}-${i}-c`],
    qualityScore: s.q ?? 75,
    history: [
      { at: d(s.pubDays - 2), actor: s.pub, action: "Draft created" },
      { at: d(s.pubDays - 1), actor: s.pub, action: "Submitted for moderation" },
      { at: d(s.pubDays), actor: "tasnim", action: "Approved and published", detail: "Checklist v3.2" },
      { at: d(s.confDays), actor: s.pub, action: "Availability reconfirmed" }
    ]
  };
}

function buildUnits(listingId: string, base: number, size: number) {
  const types = ["A", "B", "C"];
  const statuses: ("available" | "booked" | "sold" | "held")[] = ["sold", "booked", "available", "available", "held", "available", "sold", "available"];
  const units = [];
  for (let f = 2; f <= 9; f++) {
    for (let t = 0; t < 3; t++) {
      const sz = size + (t - 1) * 180;
      units.push({
        id: `${listingId}-${f}${types[t]}`,
        type: `Type ${types[t]}`,
        floor: f,
        sizeSqft: sz,
        priceBdt: Math.round((base / size) * sz * (1 + (f - 2) * 0.012)),
        status: statuses[(f * 3 + t) % statuses.length]
      });
    }
  }
  return units;
}

const published = SEEDS.map(buildListing);

/** Non-public listings seeded for moderation, change-request and expiry scenarios. */
const pipelineListings: Listing[] = [
  {
    ...buildListing({ t: "3-bed apartment, Dhanmondi Road 9/A", tb: "৩ বেড অ্যাপার্টমেন্ট, ধানমন্ডি রোড ৯/এ", cat: "residential", sub: "Apartment", intent: "sale", area: "Dhanmondi", price: 29500000, size: 1750, unit: "sqft", bed: 3, bath: 3, floor: "5th of 9", age: 6, pub: "karim", org: "ind-karim", src: "owner", checks: ["contact"], pubDays: 0, confDays: 0, q: 74 }, 40),
    id: "PNB-D-26-2001",
    state: "submitted",
    publishedAt: undefined,
    lastConfirmedAt: undefined,
    expiresAt: undefined,
    sponsored: false,
    featured: false,
    createdAt: d(-1, -3),
    history: [
      { at: d(-1, -3), actor: "karim", action: "Draft created" },
      { at: d(-1, -1), actor: "karim", action: "Submitted for moderation" }
    ]
  },
  {
    ...buildListing({ t: "Gulshan 2 lake-view apartment (possible duplicate)", tb: "গুলশান ২ লেক-ভিউ অ্যাপার্টমেন্ট (সম্ভাব্য ডুপ্লিকেট)", cat: "residential", sub: "Apartment", intent: "sale", area: "Gulshan", price: 77000000, size: 3150, unit: "sqft", bed: 4, bath: 5, floor: "7th of 12", age: 3, pub: "imran", org: "org-gulshan", src: "authorised_agent", checks: ["contact"], pubDays: 0, confDays: 0, q: 70 }, 41),
    id: "PNB-D-26-2002",
    state: "submitted",
    publishedAt: undefined,
    lastConfirmedAt: undefined,
    expiresAt: undefined,
    sponsored: false,
    featured: false,
    createdAt: d(0, -6),
    history: [
      { at: d(0, -6), actor: "imran", action: "Draft created" },
      { at: d(0, -5), actor: "imran", action: "Submitted for moderation" }
    ]
  },
  {
    ...buildListing({ t: "Warehouse plot, Rupganj (missing documents)", tb: "গুদাম প্লট, রূপগঞ্জ (কাগজ অসম্পূর্ণ)", cat: "industrial", sub: "Industrial land", intent: "lease", area: "Rupganj", price: 250000, size: 80, unit: "decimal", pub: "karim", org: "ind-karim", src: "owner", checks: ["contact"], pubDays: 0, confDays: 0, rent: "monthly", q: 58, ind: { powerKva: 0, gas: "Not available", water: "Not yet", loadingDocks: 0, clearHeightFt: 0, roadAccess: "18 ft road", zoning: "Unknown (user-supplied)", updated: d(-2) } }, 42),
    id: "PNB-D-26-2003",
    state: "changes_requested",
    publishedAt: undefined,
    lastConfirmedAt: undefined,
    expiresAt: undefined,
    sponsored: false,
    featured: false,
    reasonCode: "RC-04 Incomplete location / access details",
    moderationNote: "Please add the access road width and an approximate map pin, and clarify the rental period.",
    createdAt: d(-3),
    history: [
      { at: d(-3), actor: "karim", action: "Draft created" },
      { at: d(-3, 2), actor: "karim", action: "Submitted for moderation" },
      { at: d(-2), actor: "tasnim", action: "Changes requested", detail: "RC-04 Incomplete location / access details" }
    ]
  },
  {
    ...buildListing({ t: "2-bed flat for rent, Mohammadpur (expiring)", tb: "২ বেড ফ্ল্যাট ভাড়া, মোহাম্মদপুর (মেয়াদ শেষের পথে)", cat: "rental", sub: "Apartment", intent: "rent", area: "Mohammadpur", price: 26000, size: 980, unit: "sqft", bed: 2, bath: 2, floor: "4th of 6", age: 10, pub: "karim", org: "ind-karim", src: "owner", checks: ["contact"], pubDays: -58, confDays: -29, rent: "monthly", q: 71 }, 43),
    id: "PNB-L-26-1043",
    expiresAt: d(2)
  }
];

export const SEED_LISTINGS: Listing[] = [...published, ...pipelineListings];

export const SEED_ORGS: Organisation[] = [
  { id: "org-gulshan", name: "Gulshan Prime Realty", type: "agency", plan: "plan-agency-pro", status: "active", members: [
    { personaId: "sadia", name: "Sadia Islam", email: "sadia@gulshanprime.com.bd", role: "AGENCY_ADMIN", status: "active" },
    { personaId: "imran", name: "Imran Hossain", email: "imran@gulshanprime.com.bd", role: "AGENT", status: "active" },
    { name: "Mehedi Hasan", email: "mehedi@gulshanprime.com.bd", role: "AGENT", status: "active" }
  ] },
  { id: "org-meghna", name: "Meghna Habitat Developers Ltd.", type: "developer", plan: "plan-developer", status: "active", members: [
    { personaId: "tanvir", name: "Tanvir Rahman", email: "tanvir@meghnahabitat.com", role: "DEVELOPER_ADMIN", status: "active" },
    { name: "Ayesha Siddika", email: "ayesha@meghnahabitat.com", role: "AGENT", status: "active" }
  ] },
  { id: "org-urbannest", name: "UrbanNest Property Management", type: "property_manager", plan: "plan-agency-starter", status: "active", members: [
    { personaId: "mahmud", name: "Mahmudul Hasan", email: "mahmud@urbannest.com.bd", role: "AGENCY_ADMIN", status: "active" }
  ] },
  { id: "org-bengal", name: "Bengal Textile Mills Ltd. (Estates)", type: "institution", status: "active", members: [
    { personaId: "shirin", name: "Shirin Akhter", email: "estates@bengaltextile.com", role: "AGENCY_ADMIN", status: "active" }
  ] },
  { id: "org-skyline", name: "Skyline Homes & Properties", type: "agency", plan: "plan-agency-pro", status: "active", members: [
    { name: "Rashed Karim", email: "rashed@skylinehomes.com.bd", role: "AGENCY_ADMIN", status: "active" }
  ] },
  { id: "ind-karim", name: "Abdul Karim (individual owner)", type: "agency", status: "active", members: [{ personaId: "karim", name: "Abdul Karim", email: "karim.purbachal@gmail.com", role: "OWNER", status: "active" }] }
];

export const PLANS: Plan[] = [
  { id: "plan-agency-starter", name: "Agency Starter", nameBn: "এজেন্সি স্টার্টার", audience: "Small agencies & property managers", priceBdt: 4500, term: "monthly", listings: 25, featured: 2, seats: 3, crm: true, analytics: false, leadExport: false, release: "MVP" },
  { id: "plan-agency-pro", name: "Agency Pro", nameBn: "এজেন্সি প্রো", audience: "Growing agencies & brokers", priceBdt: 12000, term: "monthly", listings: 120, featured: 10, seats: 10, crm: true, analytics: true, leadExport: true, release: "MVP" },
  { id: "plan-developer", name: "Developer Showcase", nameBn: "ডেভেলপার শোকেস", audience: "Developers with project inventory", priceBdt: 30000, term: "monthly", listings: 300, featured: 20, seats: 15, crm: true, analytics: true, leadExport: true, release: "MVP" },
  { id: "plan-enterprise", name: "Enterprise & Institutional", nameBn: "এন্টারপ্রাইজ ও প্রাতিষ্ঠানিক", audience: "Institutions with bulk portfolios", priceBdt: 300000, term: "yearly", listings: 1000, featured: 60, seats: 40, crm: true, analytics: true, leadExport: true, release: "R1" }
];

export const VAT_RATE = 0.15;

export const SEED_SUBSCRIPTIONS: Subscription[] = [
  { orgId: "org-gulshan", planId: "plan-agency-pro", status: "active", start: d(-20), end: d(10), usedListings: 17, usedFeatured: 4 },
  { orgId: "org-meghna", planId: "plan-developer", status: "active", start: d(-12), end: d(18), usedListings: 4, usedFeatured: 2 },
  { orgId: "org-urbannest", planId: "plan-agency-starter", status: "active", start: d(-25), end: d(5), usedListings: 3, usedFeatured: 0 },
  { orgId: "org-skyline", planId: "plan-agency-pro", status: "active", start: d(-3), end: d(27), usedListings: 41, usedFeatured: 6 }
];

const inv = (id: string, orgId: string, planId: string, status: Invoice["status"], gateway: Invoice["gateway"], days: number): Invoice => {
  const p = PLANS.find((x) => x.id === planId)!;
  const subtotal = p.priceBdt;
  const vat = Math.round(subtotal * VAT_RATE);
  return { id, orgId, planId, lines: [{ label: `${p.name} — ${p.term} subscription`, amountBdt: subtotal }], subtotal, vat, total: subtotal + vat, status, gateway, gatewayRef: `${gateway.toUpperCase()}-${id.slice(-4)}${days < 0 ? -days : days}`, createdAt: d(days), paidAt: status === "success" || status === "refunded" ? d(days, 1) : undefined };
};

export const SEED_INVOICES: Invoice[] = [
  inv("INV-2026-11-0412", "org-gulshan", "plan-agency-pro", "success", "bkash", -20),
  inv("INV-2026-11-0418", "org-meghna", "plan-developer", "success", "card", -12),
  inv("INV-2026-11-0420", "org-urbannest", "plan-agency-starter", "success", "nagad", -25),
  inv("INV-2026-11-0431", "org-skyline", "plan-agency-pro", "success", "sslcommerz", -3),
  inv("INV-2026-12-0007", "org-skyline", "plan-agency-starter", "refunded", "bkash", -2),
  inv("INV-2026-12-0009", "org-meghna", "plan-agency-pro", "pending", "nagad", -1)
];

export const SEED_PAYMENT_EVENTS: PaymentEvent[] = [
  { id: "pe-1", at: d(-20, 1), invoiceId: "INV-2026-11-0412", gatewayRef: SEED_INVOICES[0].gatewayRef, kind: "callback_success", idempotencyKey: "idem-0412", signatureValid: true, note: "Signed callback verified; entitlement activated" },
  { id: "pe-2", at: d(-20, 1.1), invoiceId: "INV-2026-11-0412", gatewayRef: SEED_INVOICES[0].gatewayRef, kind: "duplicate_ignored", idempotencyKey: "idem-0412", signatureValid: true, note: "Replay of processed callback; no duplicate payment" },
  { id: "pe-3", at: d(-3, 1), invoiceId: "INV-2026-11-0431", gatewayRef: SEED_INVOICES[3].gatewayRef, kind: "callback_success", idempotencyKey: "idem-0431", signatureValid: true, note: "Signed callback verified" },
  { id: "pe-4", at: d(-2, 2), invoiceId: "INV-2026-12-0007", gatewayRef: SEED_INVOICES[4].gatewayRef, kind: "refund_approved", idempotencyKey: "idem-0007-r", signatureValid: true, note: "Refund approved by Rumana Akter — duplicate purchase" },
  { id: "pe-5", at: d(-1, 3), invoiceId: "INV-2026-12-0009", gatewayRef: SEED_INVOICES[5].gatewayRef, kind: "signature_rejected", idempotencyKey: "idem-0009", signatureValid: false, note: "HMAC mismatch — security event raised; payment stays pending" }
];

const leadSeed: [string, string, string, LeadStage, string | undefined, number, string][] = [
  ["Rezwan Ahmed", "+8801711-245678", "PNB-L-26-1001", "qualified", "imran", -3, "Looking for 4-bed in Gulshan 2, budget up to 8 Cr. Wants lake view."],
  ["Mitu Begum", "+8801819-334455", "PNB-L-26-1002", "visit", "imran", -2, "Corporate let for expatriate family, from January."],
  ["Kamrul Islam", "+8801552-778899", "PNB-L-26-1006", "new", undefined, 0, "Is the price negotiable? Need bank loan."],
  ["Sharmin Sultana", "+8801913-121314", "PNB-L-26-1009", "contacted", "sadia", -1, "Interested in corner plot; want DCR copy."],
  ["Overseas: Jahid Rahman (Dubai)", "+97150-4455667", "PNB-L-26-1003", "negotiation", "sadia", -6, "NRB buyer, virtual tour completed."],
  ["Tasnuva Kabir", "+8801616-909090", "PNB-L-26-1013", "won", "sadia", -15, "Leased 11th floor for 3 years."],
  ["Ashik Mahmud", "+8801717-565656", "PNB-L-26-1014", "lost", "imran", -10, "Chose another location."],
  ["Nadim Hasan", "+8801812-232323", "PNB-L-26-1026", "new", undefined, -0.2, "Can I visit on Friday?"],
  ["Rumana Chowdhury", "+8801711-909011", "PNB-L-26-1016", "qualified", undefined, -4, "Type B unit, 3rd–5th floor."],
  ["Faisal Kabir", "+8801911-101010", "PNB-L-26-1017", "contacted", undefined, -2, "Mirpur DOHS, needs parking."],
  ["Nusrat Jahan", "+8801711-555012", "PNB-L-26-1004", "contacted", undefined, -5, "Is the Dhanmondi flat still available? We are a family of four."],
  ["Nusrat Jahan", "+8801711-555012", "PNB-L-26-1028", "visit", undefined, -2, "Would like to see the flat this weekend."],
  ["Dr. Shamima Akter", "+44 7700 900123", "PNB-L-26-1025", "qualified", "tanvir", -4, "Buying from the UK for my parents in Sylhet. Need virtual tour and PoA guidance."]
];

export const SEED_LEADS: Lead[] = leadSeed.map(([name, phone, listingId, stage, assignee, days, msg], i) => {
  const listing = SEED_LISTINGS.find((l) => l.id === listingId)!;
  return {
    id: `LD-26-${String(3101 + i)}`,
    requesterId: name === "Nusrat Jahan" ? "nusrat" : name.startsWith("Dr. Shamima") ? "shamima" : undefined,
    enquiryRef: `ENQ-26-${String(7101 + i)}`,
    listingId,
    orgId: listing.orgId,
    publisherId: listing.publisherId,
    name,
    phone,
    email: name.split(" ")[0].toLowerCase().replace(/[^a-z]/g, "") + "@example.com",
    intent: listing.intent === "rent" || listing.intent === "lease" ? "Rent / lease" : "Buy",
    message: msg,
    stage,
    assignee,
    createdAt: d(days),
    visitAt: stage === "visit" ? d(2, 5) : undefined,
    budgetBdt: listing.priceBdt ? Math.round(listing.priceBdt * 0.95) : undefined,
    consentShare: true,
    consentMarketing: i % 2 === 0,
    tasks: stage === "visit" ? [{ id: "t1", text: "Confirm site visit with building manager", due: d(1), done: false }] : [],
    source: name.startsWith("Overseas") || name.startsWith("Dr. Shamima") ? "nrb" : i % 4 === 0 ? "campaign" : "web",
    activity: [
      { id: "a1", at: d(days), actor: "system", kind: "created", text: `Enquiry ${`ENQ-26-${String(7101 + i)}`} received with consent; lead created` },
      { id: "a2", at: d(days, 0.01), actor: "system", kind: "notify", text: `Publisher notified by in-app + SMS` },
      ...(assignee ? [{ id: "a3", at: d(days, 1), actor: "sadia", kind: "assign" as const, text: `Assigned to ${assignee}` }] : []),
      ...(stage !== "new" ? [{ id: "a4", at: d(days, 3), actor: assignee ?? "sadia", kind: "stage" as const, text: `Stage changed to ${stage}` }] : [])
    ]
  };
});

export const SEED_CASES: VerificationCase[] = [
  {
    id: "VC-26-0451", listingId: "PNB-L-26-1009", orgId: "org-gulshan", scope: "Document consistency review (deed, mutation, DCR)", service: "document_review", reviewer: "habib", reviewerType: "platform", status: "in_review", due: d(2), createdAt: d(-3), consent: true, estimateBdt: 6500,
    checklist: [
      { id: "c1", label: "Sale deed (dolil) copy", state: "reviewed", updatedAt: d(-2), file: "deed_bashundhara_N.pdf" },
      { id: "c2", label: "Mutation / namjari khatian", state: "received", updatedAt: d(-1), file: "namjari_2019.pdf" },
      { id: "c3", label: "DCR (land development tax) receipt", state: "requested", updatedAt: d(-3) },
      { id: "c4", label: "Authority letter from owner to agency", state: "reviewed", updatedAt: d(-2), file: "authority_letter.pdf" },
      { id: "c5", label: "Encumbrance / mortgage statement", state: "na", updatedAt: d(-3) }
    ],
    accessLog: [{ at: d(-2), actor: "habib", action: "viewed", object: "deed_bashundhara_N.pdf" }]
  },
  {
    id: "VC-26-0457", listingId: "PNB-L-26-1019", orgId: "org-bengal", scope: "Site inspection (existence, access, approximate area)", service: "site_inspection", reviewer: "rezaul", reviewerType: "independent_professional", status: "awaiting_docs", due: d(4), createdAt: d(-2), consent: true, estimateBdt: 18000,
    checklist: [
      { id: "c1", label: "Site access permission", state: "received", updatedAt: d(-1), file: "access_permission.pdf" },
      { id: "c2", label: "Factory layout plan", state: "requested", updatedAt: d(-2) },
      { id: "c3", label: "Fire licence copy", state: "rejected", updatedAt: d(-1), file: "fire_licence_expired.jpg" },
      { id: "c4", label: "Geo-tagged inspection photos", state: "requested", updatedAt: d(-2) }
    ],
    accessLog: []
  },
  {
    id: "VC-26-0460", listingId: "PNB-L-26-1010", orgId: "ind-karim", scope: "Source & authority-to-market review", service: "source_authority", reviewer: "habib", reviewerType: "platform", status: "requested", due: d(3), createdAt: d(-1), consent: true, estimateBdt: 0,
    checklist: [
      { id: "c1", label: "Owner NID (restricted)", state: "received", updatedAt: d(-1), file: "nid_front_back.jpg" },
      { id: "c2", label: "RAJUK allotment letter copy", state: "requested", updatedAt: d(-1) }
    ],
    accessLog: []
  }
];

export const SEED_COMPLAINTS: Complaint[] = [
  { id: "CMP-26-0881", objectRef: "PNB-L-26-1005", category: "Unavailable / already sold", priority: "P2", owner: "sabbir", status: "investigating", createdAt: d(-1, -4), slaHours: 48, reporter: "anonymous", detail: "Called the agent, told it was sold last month.", timeline: [{ at: d(-1, -4), actor: "system", text: "Complaint received; acknowledgement CMP-26-0881 sent" }, { at: d(-1, -2), actor: "sabbir", text: "Publisher asked to reconfirm availability within 24h" }] },
  { id: "CMP-26-0884", objectRef: "PNB-L-26-1012", category: "Suspicious / possible fraud", priority: "P1", owner: "nadia", status: "open", createdAt: d(0, -5), slaHours: 24, reporter: "registered user", detail: "Same photos seen on another site with a different owner name.", timeline: [{ at: d(0, -5), actor: "system", text: "Complaint received; P1 routed to Operations Lead" }] },
  { id: "CMP-26-0870", objectRef: "PNB-L-26-1014", category: "Misleading price", priority: "P3", owner: "sabbir", status: "resolved", createdAt: d(-6), slaHours: 72, reporter: "registered user", detail: "Price on listing differs from what agent quoted.", timeline: [{ at: d(-6), actor: "system", text: "Complaint received" }, { at: d(-5), actor: "sabbir", text: "Publisher corrected price; edit history retained" }, { at: d(-5, 2), actor: "sabbir", text: "Resolved — reporter informed" }] }
];

export const SEED_PROVIDERS: Provider[] = [
  { id: "prv-farzana", name: "Adv. Farzana Haque", category: "lawyer", coverage: ["Dhaka", "Gazipur", "Narayanganj"], credential: { type: "Bangladesh Bar Council enrolment", body: "Bangladesh Bar Council", ref: "BBC/HCD/2011/4471", expiry: d(400), status: "verified" }, rating: 4.8, jobs: 126, sponsored: true, feeFrom: 8000, languages: ["Bangla", "English"] },
  { id: "prv-rezaul", name: "Delta Survey & Valuation (Engr. Rezaul Karim)", category: "surveyor", coverage: ["Dhaka", "Gazipur", "Narayanganj", "Chattogram"], credential: { type: "IEB membership & survey licence", body: "Institution of Engineers, Bangladesh", ref: "IEB/M-18822", expiry: d(220), status: "verified" }, rating: 4.6, jobs: 88, sponsored: false, feeFrom: 12000, languages: ["Bangla", "English"] },
  { id: "prv-nabila", name: "Nabila Rahman Architects", category: "architect", coverage: ["Dhaka", "Sylhet"], credential: { type: "IAB registration", body: "Institute of Architects Bangladesh", ref: "IAB/R-1290", expiry: d(150), status: "verified" }, rating: 4.9, jobs: 54, sponsored: false, feeFrom: 25000, languages: ["Bangla", "English"] },
  { id: "prv-structura", name: "Structura Engineering Consultants", category: "engineer", coverage: ["Dhaka", "Chattogram"], credential: { type: "IEB structural engineer", body: "Institution of Engineers, Bangladesh", ref: "IEB/F-7731", expiry: d(90), status: "pending" }, rating: 4.4, jobs: 31, sponsored: false, feeFrom: 15000, languages: ["Bangla", "English"] },
  { id: "prv-amin", name: "Amin & Associates Valuers", category: "valuer", coverage: ["Dhaka", "Chattogram", "Sylhet"], credential: { type: "Valuation firm enlistment (bank panel)", body: "Scheduled bank panel enlistment", ref: "Panel/2025/VAL-212", expiry: d(300), status: "verified" }, rating: 4.5, jobs: 203, sponsored: true, feeFrom: 10000, languages: ["Bangla", "English"] },
  { id: "prv-sylhet-law", name: "Adv. Moinul Islam (Sylhet Bar)", category: "lawyer", coverage: ["Sylhet"], credential: { type: "District Bar membership", body: "Sylhet District Bar Association", ref: "SDBA/2016/882", expiry: d(500), status: "pending" }, rating: 4.3, jobs: 19, sponsored: false, feeFrom: 5000, languages: ["Bangla", "Sylheti", "English"] }
];

export const SEED_SERVICE_REQUESTS: ServiceRequest[] = [
  { id: "SR-26-0311", providerId: "prv-farzana", requester: "Nusrat Jahan", type: "Title document review", location: "Dhanmondi, Dhaka", preferredAt: d(3), status: "pending", consent: true, note: "Need review of deed chain before booking money.", createdAt: d(-1) },
  { id: "SR-26-0309", providerId: "prv-farzana", requester: "Dr. Shamima Akter (NRB)", type: "Power of attorney drafting guidance", location: "Remote (UK) / Sylhet", preferredAt: d(5), status: "clarify", consent: true, note: "Need guidance for PoA executed at High Commission.", response: "Please share which property and the attorney's details.", respondedAt: d(-1), createdAt: d(-2) },
  { id: "SR-26-0302", providerId: "prv-farzana", requester: "Farhan Chowdhury", type: "Lease agreement drafting", location: "Agrabad, Chattogram", preferredAt: d(-4), status: "accepted", consent: true, note: "Commercial lease 5 years.", response: "Accepted. Fee BDT 15,000 payable directly to chamber.", respondedAt: d(-5), createdAt: d(-6) }
];

export const SEED_BRIEFS: LandBrief[] = [
  { id: "LB-26-0091", ownerId: "karim", district: "Narayanganj", area: "Purbachal", sizeValue: 10, sizeUnit: "katha", roadWidthFt: 60, landUse: "Residential-commercial (user-supplied)", arrangement: "jv", ownerShareExpectation: 40, authorityDeclared: true, confidential: { mouza: "Ulukhola", dag: "CS 1123 / RS 2245", khatian: "RS 418", ownerName: "Abdul Karim & 2 co-owners", phone: "+8801711-000221" }, createdAt: d(-14) },
  { id: "LB-26-0094", ownerId: "karim", district: "Dhaka", area: "Mohammadpur", sizeValue: 6, sizeUnit: "katha", roadWidthFt: 25, landUse: "Residential (user-supplied)", arrangement: "jv", ownerShareExpectation: 50, authorityDeclared: true, confidential: { mouza: "Mohammadpur", dag: "RS 1880", khatian: "City 551", ownerName: "Karim family (4 heirs)", phone: "+8801711-000221" }, createdAt: d(-6) },
  { id: "LB-26-0097", ownerId: "other", district: "Gazipur", area: "Tongi", sizeValue: 2, sizeUnit: "bigha", roadWidthFt: 30, landUse: "Industrial (user-supplied)", arrangement: "sale", ownerShareExpectation: 0, authorityDeclared: true, confidential: { mouza: "Tongi", dag: "RS 330", khatian: "RS 91", ownerName: "Haji Abul Kashem", phone: "+8801819-090909" }, createdAt: d(-3) }
];

export const SEED_CRITERIA: DevCriteria[] = [
  { id: "DC-meghna-1", developerOrg: "org-meghna", districts: ["Dhaka", "Narayanganj"], minKatha: 8, minRoadFt: 30, projectType: "Mid-rise residential (G+9)", arrangements: ["jv"], maxOwnerShare: 45 }
];

export const SEED_BOOKINGS: Booking[] = [
  { id: "BK-26-1201", listingId: "PNB-L-26-1025", personaId: "shamima", kind: "virtual_visit", at: d(3, 5), tz: "Europe/London", status: "confirmed", coordinator: "Jamil Uddin (Sylhet coordinator)" },
  { id: "BK-26-1188", listingId: "PNB-L-26-1028", personaId: "nusrat", kind: "site_visit", at: d(2, 5), tz: "Asia/Dhaka", status: "requested" }
];

export const SEED_NOTIFICATIONS: Notification[] = [
  { id: "n1", at: d(-2), to: "karim", channel: "in_app", title: "Changes requested on PNB-D-26-2003", body: "RC-04 Incomplete location / access details. Edit and resubmit.", read: false },
  { id: "n2", at: d(0, -5), to: "org-gulshan", channel: "sms", title: "New enquiry ENQ-26-7108", body: "Nadim Hasan enquired on PNB-L-26-1026.", read: false },
  { id: "n3", at: d(-1), to: "shamima", channel: "email", title: "Virtual visit confirmed", body: "BK-26-1201 confirmed with your Sylhet coordinator.", read: true }
];

export const SEED_MAINTENANCE: MaintenanceRequest[] = [
  { id: "MR-26-0141", listingId: "PNB-L-26-1007", unit: "Uttara S4 · Flat 2B", tenant: "Rafiqul Hasan", issue: "Kitchen sink leaking under cabinet", category: "plumbing", priority: "medium", status: "assigned", vendor: "QuickFix Plumbing", createdAt: d(-2) },
  { id: "MR-26-0139", listingId: "PNB-L-26-1028", unit: "Dhanmondi 27 · Flat 6A", tenant: "Shirin Parvin", issue: "Lift stops between 4th and 5th floor", category: "lift", priority: "high", status: "in_progress", vendor: "Schindler BD service", createdAt: d(-3) },
  { id: "MR-26-0133", listingId: "PNB-L-26-1008", unit: "Bashundhara C · Studio 8F", tenant: "Arnob Saha", issue: "Generator changeover delay during load-shedding", category: "generator", priority: "low", status: "done", vendor: "PowerCare", createdAt: d(-9) }
];

export const FEATURE_FLAGS = [
  { key: "search.map_view", label: "Map view on search", release: "MVP", on: true },
  { key: "ai.description_enhancer", label: "AI description enhancer (pilot)", release: "R1", on: true },
  { key: "ai.duplicate_detector", label: "AI duplicate detector (pilot)", release: "R1", on: true },
  { key: "matching.land_beta", label: "Land opportunity matching beta", release: "R1", on: true },
  { key: "nrb.case_portal", label: "NRB dedicated case portal", release: "R2", on: true },
  { key: "search.natural_language", label: "Natural-language search", release: "R2", on: false },
  { key: "billing.partner_settlement", label: "Partner settlement payouts", release: "R2", on: false },
  { key: "escrow.licensed_partner", label: "Escrow via licensed partner", release: "Partner", on: false },
  { key: "gov.registry_sync", label: "Direct government land-registry sync", release: "R2", on: false }
] as const;

export const REASON_CODES = [
  "RC-01 Missing mandatory fields",
  "RC-02 Unclear or misleading price",
  "RC-03 Images do not match property",
  "RC-04 Incomplete location / access details",
  "RC-05 Authority-to-market not evidenced",
  "RC-06 Suspected duplicate of live listing",
  "RC-07 Prohibited content or contact in description",
  "RC-08 Category/intent mismatch"
];
